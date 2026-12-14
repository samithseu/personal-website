import type { ProjectItem, RawGitHubRepo } from "#shared/types/project";
import {
  GITHUB_REPOS_URL,
  getGitHubHeaders,
  normalizeGitHubRepos,
} from "#shared/utils/github-projects.mjs";

type WarmRepoCache = {
  etag: string;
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
  const siteUrl = getSiteConfig(event).url || "https://samith.dev";

  if (!githubToken && !warnedMissingToken) {
    warnedMissingToken = true;
    console.warn(
      "[api/projects] NUXT_GITHUB_TOKEN is unset; falling back to unauthenticated 60 req/hr GitHub rate limit.",
    );
  }

  const headers = getGitHubHeaders(githubToken, "samithseu-portfolio");
  if (warmCache?.etag && warmCache.projects.length > 0) {
    headers["If-None-Match"] = warmCache.etag;
  }

  let projects: ProjectItem[] = [];
  let isLiveSuccess = false;

  try {
    const response = await $fetch.raw<RawGitHubRepo[]>(GITHUB_REPOS_URL, {
      headers,
      timeout: 4500,
      retry: 0,
      ignoreResponseError: true,
    });

    if (response.status === 200 && Array.isArray(response._data)) {
      projects = normalizeGitHubRepos(response._data, siteUrl);
      isLiveSuccess = true;
      const newEtag = response.headers.get("etag");
      if (newEtag && projects.length > 0) {
        warmCache = { etag: newEtag, projects };
      }
    } else if (response.status === 304 && warmCache?.projects.length) {
      projects = warmCache.projects;
      isLiveSuccess = true;
    } else {
      console.warn(
        `[api/projects] GitHub API returned status ${response.status}`,
      );
    }
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn("[api/projects] Failed to fetch GitHub repositories:", message);
  }

  // If GitHub returned nothing or errored, try warm in-memory cache before build snapshot
  if (projects.length === 0 && warmCache?.projects.length) {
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
