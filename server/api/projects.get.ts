import type { ProjectItem } from "#shared/types/project";
import type { GitHubAuthMode } from "#shared/utils/github-projects";
import {
  fetchGitHubRepos,
  normalizeGitHubRepos,
} from "#shared/utils/github-projects.mjs";

type WarmRepoCache = {
  etag: string | null;
  authMode: GitHubAuthMode;
  siteUrl: string;
  projects: ProjectItem[];
};

let warmCache: WarmRepoCache | null = null;
let warnedMissingToken = false;

async function getFallbackProjects(): Promise<ProjectItem[]> {
  try {
    const raw = await useStorage("assets:server").getItem("projects.json");
    if (raw) {
      const parsed = typeof raw === "string" ? JSON.parse(raw) : raw;
      return Array.isArray(parsed) ? (parsed as ProjectItem[]) : [];
    }
  } catch {
    // Ignore storage lookup error and return empty array
  }
  return [];
}

export default defineEventHandler(async (event): Promise<ProjectItem[]> => {
  const { githubToken } = useRuntimeConfig(event);
  const normalizedToken = typeof githubToken === "string" ? githubToken.trim() : "";
  const authMode: GitHubAuthMode = normalizedToken ? "authenticated" : "public";
  const siteUrl = getSiteConfig(event).url || "https://samith.dev";

  if (!normalizedToken && !warnedMissingToken) {
    warnedMissingToken = true;
    console.warn(
      "[api/projects] NUXT_GITHUB_TOKEN is unset; falling back to unauthenticated 60 req/hr GitHub rate limit.",
    );
  }

  const hasMatchingWarmCache = Boolean(
    warmCache &&
      warmCache.authMode === authMode &&
      warmCache.siteUrl === siteUrl &&
      warmCache.projects.length > 0,
  );
  const matchingEtag =
    hasMatchingWarmCache && warmCache?.etag ? warmCache.etag : undefined;

  let projects: ProjectItem[] = [];
  let isLiveSuccess = false;

  const result = await fetchGitHubRepos({
    token: normalizedToken,
    userAgent: "samithseu-portfolio",
    etag: matchingEtag,
    timeoutMs: 4500,
    maxPages: 5,
  });

  if (result.status === 200 && result.repos) {
    const normalized = normalizeGitHubRepos(result.repos, siteUrl);
    if (normalized.length > 0) {
      projects = normalized;
      isLiveSuccess = true;
      warmCache = {
        etag: result.etag,
        authMode,
        siteUrl,
        projects: normalized,
      };
    } else {
      console.warn("[api/projects] GitHub API returned 0 matching projects");
    }
  } else if (result.status === 304 && hasMatchingWarmCache && warmCache) {
    projects = warmCache.projects;
    isLiveSuccess = true;
  } else {
    console.warn(
      `[api/projects] GitHub API returned status ${result.status}${result.error ? `: ${result.error}` : ""}`,
    );
  }

  // If GitHub returned nothing or errored, try matching warm in-memory cache before build snapshot
  if (projects.length === 0 && hasMatchingWarmCache && warmCache) {
    projects = warmCache.projects;
  }

  if (projects.length === 0) {
    projects = await getFallbackProjects();
  }

  setHeaders(
    event,
    isLiveSuccess
      ? {
          "Cache-Control": "public, max-age=0, must-revalidate",
          "CDN-Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
          "X-Robots-Tag": "noindex, nofollow",
        }
      : {
          "Cache-Control": "no-cache",
          "CDN-Cache-Control": "public, s-maxage=30",
          "X-Robots-Tag": "noindex, nofollow",
        },
  );

  return projects;
});
