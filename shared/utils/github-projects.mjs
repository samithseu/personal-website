export const GITHUB_OWNER = "samithseu";

export const GITHUB_PUBLIC_REPOS_URL =
  "https://api.github.com/users/samithseu/repos?per_page=100&sort=updated&direction=desc";

export const GITHUB_AUTH_REPOS_URL =
  "https://api.github.com/user/repos?visibility=all&affiliation=owner&per_page=100&sort=updated&direction=desc";

const GITHUB_API_ORIGIN = "https://api.github.com";

/**
 * Normalize a GitHub token by trimming whitespace.
 * @param {string | undefined} token
 * @returns {string}
 */
function normalizeToken(token) {
  return typeof token === "string" ? token.trim() : "";
}

/**
 * Select the authenticated or public GitHub repos endpoint based on token presence.
 * @param {string} [token]
 * @returns {string}
 */
export function getGitHubReposUrl(token = "") {
  return normalizeToken(token) ? GITHUB_AUTH_REPOS_URL : GITHUB_PUBLIC_REPOS_URL;
}

/**
 * Build standard GitHub REST API headers with optional bearer auth.
 * @param {string} [token]
 * @param {string} [userAgent]
 * @returns {Record<string, string>}
 */
export function getGitHubHeaders(token = "", userAgent = "samithseu-portfolio") {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": userAgent,
    "X-GitHub-Api-Version": "2022-11-28",
  };

  const normalizedToken = normalizeToken(token);
  if (normalizedToken) {
    headers.Authorization = `Bearer ${normalizedToken}`;
  }

  return headers;
}

/**
 * Parse a safe http/https URL or return null.
 * @param {string | null | undefined} value
 * @returns {URL | null}
 */
function parseHttpUrl(value) {
  const trimmed = typeof value === "string" ? value.trim() : "";
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed;
    }
  } catch {
    // Ignore malformed URLs
  }
  return null;
}

/**
 * Extract a safe next-page URL from a GitHub Link header.
 * Only permits https://api.github.com origin to prevent token exfiltration / SSRF.
 * @param {string | null | undefined} linkHeader
 * @returns {string | null}
 */
export function getNextLinkUrl(linkHeader = null) {
  if (typeof linkHeader !== "string" || !linkHeader.trim()) {
    return null;
  }

  for (const part of linkHeader.split(",")) {
    const match = part.match(/<([^>]+)>\s*;\s*rel\s*=\s*"?next"?/i);
    if (!match) continue;
    const candidate = match[1]?.trim();
    if (!candidate) continue;
    try {
      const parsed = new URL(candidate);
      if (parsed.protocol === "https:" && parsed.origin === GITHUB_API_ORIGIN) {
        return parsed.toString();
      }
    } catch {
      // Ignore malformed pagination URLs
    }
  }

  return null;
}

/**
 * Fetch GitHub repositories with token-aware endpoint selection, bounded pagination,
 * shared timeout deadline, and single-page ETag support.
 * @param {{
 *   token?: string;
 *   userAgent?: string;
 *   etag?: string;
 *   timeoutMs?: number;
 *   maxPages?: number;
 *   fetchImpl?: typeof fetch;
 * }} [options]
 */
export async function fetchGitHubRepos(options = {}) {
  const {
    token = "",
    userAgent = "samithseu-portfolio",
    etag,
    timeoutMs = 4500,
    maxPages = 5,
    fetchImpl = fetch,
  } = options;

  const normalizedToken = normalizeToken(token);
  const authMode = normalizedToken ? "authenticated" : "public";
  const baseHeaders = getGitHubHeaders(normalizedToken, userAgent);
  const deadline = Date.now() + timeoutMs;

  const repos = [];
  let nextUrl = getGitHubReposUrl(normalizedToken);
  let pagesFetched = 0;
  let firstPageEtag = null;

  while (nextUrl && pagesFetched < maxPages) {
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) {
      return {
        status: 0,
        repos: null,
        etag: null,
        authMode,
        error: "GitHub API request timed out",
      };
    }

    const page = pagesFetched + 1;
    const headers =
      page === 1 && etag ? { ...baseHeaders, "If-None-Match": etag } : baseHeaders;

    let response;
    try {
      response = await fetchImpl(nextUrl, {
        headers,
        signal: AbortSignal.timeout(remainingMs),
      });
    } catch (error) {
      return {
        status: 0,
        repos: null,
        etag: null,
        authMode,
        error: error instanceof Error ? error.message : String(error),
      };
    }

    if (response.status === 304 && page === 1) {
      return {
        status: 304,
        repos: null,
        etag: response.headers.get("etag") ?? etag ?? null,
        authMode,
      };
    }

    if (!response.ok) {
      return {
        status: response.status,
        repos: null,
        etag: null,
        authMode,
        error: response.statusText || `GitHub API returned status ${response.status}`,
      };
    }

    let pageData;
    try {
      pageData = await response.json();
    } catch (error) {
      return {
        status: 502,
        repos: null,
        etag: null,
        authMode,
        error: error instanceof Error ? error.message : String(error),
      };
    }

    if (!Array.isArray(pageData)) {
      return {
        status: 502,
        repos: null,
        etag: null,
        authMode,
        error: "Unexpected non-array response",
      };
    }

    repos.push(...pageData);
    pagesFetched = page;
    if (page === 1) {
      firstPageEtag = response.headers.get("etag");
    }
    nextUrl = getNextLinkUrl(response.headers.get("link"));
  }

  return {
    status: 200,
    repos,
    etag: pagesFetched === 1 && nextUrl === null ? firstPageEtag : null,
    authMode,
  };
}

/**
 * Normalize raw GitHub repository objects into portfolio ProjectItem entries.
 * Enforces owner allowlist and fail-closed privacy stripping for non-public repos.
 * @param {unknown} rawRepos
 * @param {string} [siteUrl]
 * @returns {Array<{
 *   id: number;
 *   title: string;
 *   description: string;
 *   tags: string[];
 *   liveUrl: string;
 *   isExternal: boolean;
 *   sourceUrl: string | null;
 *   language: string | null;
 * }>}
 */
export function normalizeGitHubRepos(rawRepos, siteUrl = "https://samith.dev") {
  if (!Array.isArray(rawRepos) || rawRepos.length === 0) {
    return [];
  }

  const parsedSiteUrl = parseHttpUrl(siteUrl);
  const seenIds = new Set();
  const valid = [];

  for (const repo of rawRepos) {
    if (!repo || typeof repo !== "object") continue;

    const ownerLogin = repo.owner?.login;
    if (typeof ownerLogin !== "string" || ownerLogin.toLowerCase() !== GITHUB_OWNER) {
      continue;
    }

    if (repo.fork || repo.archived || repo.disabled) continue;

    const id = Number(repo.id);
    if (!Number.isFinite(id) || seenIds.has(id)) continue;

    const topics = Array.isArray(repo.topics) ? repo.topics : [];
    const hasProjectTopic = topics.some(
      (t) => typeof t === "string" && t.toLowerCase() === "project",
    );
    if (!hasProjectTopic) continue;

    const homepageUrl = parseHttpUrl(repo.homepage);
    if (!homepageUrl) continue;

    const isPublic =
      repo.private === false &&
      (repo.visibility === undefined ||
        String(repo.visibility).toLowerCase() === "public");

    let sourceUrl = null;
    if (isPublic) {
      const parsedSourceUrl = parseHttpUrl(repo.html_url);
      if (!parsedSourceUrl) continue;
      sourceUrl = repo.html_url.trim();
    }

    seenIds.add(id);

    const filteredTopics = topics.filter(
      (t) => typeof t === "string" && t.toLowerCase() !== "project",
    );

    const isRootOfOwnSite =
      (homepageUrl.pathname === "/" || homepageUrl.pathname === "") &&
      (homepageUrl.origin === parsedSiteUrl?.origin ||
        homepageUrl.origin === "http://localhost:3000");

    const normalizedLiveUrl = isRootOfOwnSite ? "/" : repo.homepage.trim();

    valid.push({
      updatedAtMs: Date.parse(repo.updated_at || "") || 0,
      item: {
        id,
        title: String(repo.name || ""),
        description: String(repo.description ?? ""),
        tags: filteredTopics.length > 0 ? filteredTopics : ["Web"],
        liveUrl: normalizedLiveUrl,
        isExternal: !isRootOfOwnSite,
        sourceUrl,
        language: repo.language ?? null,
      },
    });
  }

  valid.sort((a, b) => b.updatedAtMs - a.updatedAtMs || b.item.id - a.item.id);
  return valid.map((entry) => entry.item);
}

/**
 * Compute a deterministic lowercase hex SHA-256 digest of normalized ProjectItem entries.
 * Canonicalizes each item's fields in exact array order and ignores extra properties.
 * @param {unknown} projects
 * @returns {Promise<string>}
 */
export async function computeProjectsHash(projects) {
  const list = Array.isArray(projects) ? projects : [];
  const canonical = list.map((item) => {
    if (!item || typeof item !== "object") {
      return null;
    }
    const tags = Array.isArray(item.tags) ? item.tags : [];
    return {
      id: item.id,
      title: item.title,
      description: item.description,
      tags: [...tags],
      liveUrl: item.liveUrl,
      isExternal: item.isExternal,
      sourceUrl: item.sourceUrl,
      language: item.language,
    };
  });

  const encoded = new TextEncoder().encode(JSON.stringify(canonical));
  const digest = await globalThis.crypto.subtle.digest("SHA-256", encoded);
  return Array.from(new Uint8Array(digest), (byte) =>
    byte.toString(16).padStart(2, "0"),
  ).join("");
}
