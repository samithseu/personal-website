import { createHash } from "node:crypto";

export const GITHUB_OWNER = "samithseu";
export const GITHUB_PUBLIC_REPOS_URL =
  "https://api.github.com/users/samithseu/repos?per_page=100&sort=updated&direction=desc";
export const GITHUB_AUTH_REPOS_URL =
  "https://api.github.com/user/repos?visibility=all&affiliation=owner&per_page=100&sort=updated&direction=desc";

const GITHUB_API_ORIGIN = "https://api.github.com";

const normalizeToken = (t) => (typeof t === "string" ? t.trim() : "");
const fail = (status, authMode, error) => ({ status, repos: null, etag: null, authMode, error });

export function getGitHubReposUrl(token = "") {
  return normalizeToken(token) ? GITHUB_AUTH_REPOS_URL : GITHUB_PUBLIC_REPOS_URL;
}

export function getGitHubHeaders(token = "", userAgent = "samithseu-portfolio") {
  const headers = {
    Accept: "application/vnd.github+json",
    "User-Agent": userAgent,
    "X-GitHub-Api-Version": "2022-11-28",
  };
  const tok = normalizeToken(token);
  if (tok) headers.Authorization = `Bearer ${tok}`;
  return headers;
}

function parseHttpUrl(value) {
  const s = typeof value === "string" ? value.trim() : "";
  if (!s) return null;
  try {
    const u = new URL(s);
    return u.protocol === "https:" || u.protocol === "http:" ? u : null;
  } catch {
    return null;
  }
}

export function getNextLinkUrl(linkHeader = null) {
  if (typeof linkHeader !== "string" || !linkHeader.trim()) return null;
  for (const part of linkHeader.split(",")) {
    const m = part.match(/<([^>]+)>\s*;\s*rel\s*=\s*"?next"?/i);
    const candidate = m?.[1]?.trim();
    if (!candidate) continue;
    try {
      const u = new URL(candidate);
      if (u.protocol === "https:" && u.origin === GITHUB_API_ORIGIN) return u.toString();
    } catch {}
  }
  return null;
}

export async function fetchGitHubRepos({
  token = "",
  userAgent = "samithseu-portfolio",
  etag,
  timeoutMs = 4500,
  maxPages = 5,
  fetchImpl = fetch,
} = {}) {
  const tok = normalizeToken(token);
  const authMode = tok ? "authenticated" : "public";
  const baseHeaders = getGitHubHeaders(tok, userAgent);
  const deadline = Date.now() + timeoutMs;

  const repos = [];
  let nextUrl = getGitHubReposUrl(tok);
  let pages = 0;
  let firstEtag = null;

  while (nextUrl && pages < maxPages) {
    const remainingMs = deadline - Date.now();
    if (remainingMs <= 0) return fail(0, authMode, "GitHub API request timed out");

    const page = pages + 1;
    const headers = page === 1 && etag ? { ...baseHeaders, "If-None-Match": etag } : baseHeaders;

    let res;
    try {
      res = await fetchImpl(nextUrl, { headers, signal: AbortSignal.timeout(remainingMs) });
    } catch (err) {
      return fail(0, authMode, err instanceof Error ? err.message : String(err));
    }

    if (res.status === 304 && page === 1) {
      return { status: 304, repos: null, etag: res.headers.get("etag") ?? etag ?? null, authMode };
    }
    if (!res.ok) return fail(res.status, authMode, res.statusText || `GitHub API returned status ${res.status}`);

    let data;
    try {
      data = await res.json();
    } catch (err) {
      return fail(502, authMode, err instanceof Error ? err.message : String(err));
    }
    if (!Array.isArray(data)) return fail(502, authMode, "Unexpected non-array response");

    repos.push(...data);
    pages = page;
    if (page === 1) firstEtag = res.headers.get("etag");
    nextUrl = getNextLinkUrl(res.headers.get("link"));
  }

  return { status: 200, repos, etag: pages === 1 && nextUrl === null ? firstEtag : null, authMode };
}

export function normalizeGitHubRepos(rawRepos, siteUrl = "https://samith.dev") {
  if (!Array.isArray(rawRepos) || rawRepos.length === 0) return [];
  const parsedSiteUrl = parseHttpUrl(siteUrl);
  const seenIds = new Set();
  const valid = [];

  for (const repo of rawRepos) {
    if (!repo || typeof repo !== "object") continue;
    const owner = repo.owner?.login;
    if (typeof owner !== "string" || owner.toLowerCase() !== GITHUB_OWNER) continue;
    if (repo.fork || repo.archived || repo.disabled) continue;

    const id = Number(repo.id);
    if (!Number.isFinite(id) || seenIds.has(id)) continue;

    const topics = Array.isArray(repo.topics) ? repo.topics : [];
    if (!topics.some((t) => typeof t === "string" && t.toLowerCase() === "project")) continue;

    const homepageUrl = parseHttpUrl(repo.homepage);
    if (!homepageUrl) continue;

    const isPublic =
      repo.private === false &&
      (repo.visibility === undefined || String(repo.visibility).toLowerCase() === "public");

    let sourceUrl = null;
    if (isPublic) {
      if (!parseHttpUrl(repo.html_url)) continue;
      sourceUrl = repo.html_url.trim();
    }

    seenIds.add(id);
    const tags = topics.filter((t) => typeof t === "string" && t.toLowerCase() !== "project");
    const isOwnRoot =
      (homepageUrl.pathname === "/" || homepageUrl.pathname === "") &&
      (homepageUrl.origin === parsedSiteUrl?.origin || homepageUrl.origin === "http://localhost:3000");

    valid.push({
      updatedAtMs: Date.parse(repo.updated_at || "") || 0,
      item: {
        id,
        title: String(repo.name || ""),
        description: String(repo.description ?? ""),
        tags: tags.length > 0 ? tags : ["Web"],
        liveUrl: isOwnRoot ? "/" : repo.homepage.trim(),
        isExternal: !isOwnRoot,
        sourceUrl,
        language: repo.language ?? null,
      },
    });
  }

  valid.sort((a, b) => b.updatedAtMs - a.updatedAtMs || b.item.id - a.item.id);
  return valid.map((e) => e.item);
}

export function computeProjectsHash(projects) {
  return createHash("sha256").update(JSON.stringify(Array.isArray(projects) ? projects : [])).digest("hex");
}
