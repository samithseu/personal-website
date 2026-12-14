export const GITHUB_REPOS_URL =
  "https://api.github.com/users/samithseu/repos?per_page=100&sort=updated&direction=desc";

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

  if (token) {
    headers.Authorization = `Bearer ${token}`;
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
 * Normalize raw GitHub repository objects into portfolio ProjectItem entries.
 * @param {unknown} rawRepos
 * @param {string} [siteUrl]
 * @returns {Array<{
 *   id: number;
 *   title: string;
 *   description: string;
 *   tags: string[];
 *   liveUrl: string;
 *   isExternal: boolean;
 *   sourceUrl: string;
 *   language: string | null;
 * }>}
 */
export function normalizeGitHubRepos(rawRepos, siteUrl = "https://samith.dev") {
  if (!Array.isArray(rawRepos) || rawRepos.length === 0) {
    return [];
  }

  const parsedSiteUrl = parseHttpUrl(siteUrl);

  const valid = [];
  for (const repo of rawRepos) {
    if (!repo || typeof repo !== "object") continue;
    if (repo.fork || repo.archived || repo.disabled) continue;

    const topics = Array.isArray(repo.topics) ? repo.topics : [];
    const hasProjectTopic = topics.some(
      (t) => typeof t === "string" && t.toLowerCase() === "project",
    );
    if (!hasProjectTopic) continue;

    const homepageUrl = parseHttpUrl(repo.homepage);
    const sourceUrl = parseHttpUrl(repo.html_url);
    if (!homepageUrl || !sourceUrl) continue;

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
        id: Number(repo.id),
        title: String(repo.name || ""),
        description: String(repo.description ?? ""),
        tags: filteredTopics.length > 0 ? filteredTopics : ["Web"],
        liveUrl: normalizedLiveUrl,
        isExternal: !isRootOfOwnSite,
        sourceUrl: repo.html_url,
        language: repo.language ?? null,
      },
    });
  }

  valid.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  return valid.map((entry) => entry.item);
}
