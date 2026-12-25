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

type FetchProjectsOutcome = {
  projects: ProjectItem[];
  isLiveSuccess: boolean;
};

let warmCache: WarmRepoCache | null = null;
let snapshotCache: ProjectItem[] | null = null;
let warnedMissingToken = false;

const inFlightFetches = new Map<string, Promise<FetchProjectsOutcome>>();

function parseProjectsPayload(raw: unknown): ProjectItem[] {
  if (Array.isArray(raw)) {
    return raw as ProjectItem[];
  }
  const text =
    typeof raw === "string"
      ? raw
      : raw instanceof Uint8Array || ArrayBuffer.isView(raw)
        ? new TextDecoder().decode(raw)
        : null;
  if (!text) {
    return [];
  }
  try {
    const parsed: unknown = JSON.parse(text);
    return Array.isArray(parsed) ? (parsed as ProjectItem[]) : [];
  } catch {
    return [];
  }
}

async function loadProjectsSnapshot(): Promise<ProjectItem[]> {
  if (!import.meta.dev && snapshotCache) {
    return snapshotCache;
  }
  try {
    const raw = await useStorage("assets:server").getItem("projects.json");
    const projects = parseProjectsPayload(raw);
    if (!import.meta.dev && projects.length > 0) {
      snapshotCache = projects;
    }
    return projects;
  } catch {
    return [];
  }
}

function applyResponseHeaders(
  event: Parameters<typeof setHeaders>[0],
  isLiveSuccess: boolean,
) {
  setHeaders(
    event,
    isLiveSuccess
      ? {
          "Cache-Control": "public, max-age=60",
          "CDN-Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
          "X-Robots-Tag": "noindex, nofollow",
        }
      : {
          "Cache-Control": "no-cache",
          "CDN-Cache-Control": "public, s-maxage=30",
          "X-Robots-Tag": "noindex, nofollow",
        },
  );
}

async function resolveRuntimeProjects(
  normalizedToken: string,
  authMode: GitHubAuthMode,
  siteUrl: string,
): Promise<FetchProjectsOutcome> {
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
    warmCache.etag = result.etag ?? warmCache.etag;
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
    projects = await loadProjectsSnapshot();
  }

  return { projects, isLiveSuccess };
}

export default defineEventHandler(async (event): Promise<ProjectItem[]> => {
  if (import.meta.prerender) {
    const snapshot = await loadProjectsSnapshot();
    if (snapshot.length > 0) {
      setHeaders(event, {
        "Cache-Control": "public, max-age=60",
        "X-Robots-Tag": "noindex, nofollow",
      });
      return snapshot;
    }
  }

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

  const cacheKey = `${authMode}:${siteUrl}`;
  let pending = inFlightFetches.get(cacheKey);
  if (!pending) {
    pending = resolveRuntimeProjects(normalizedToken, authMode, siteUrl).finally(
      () => {
        inFlightFetches.delete(cacheKey);
      },
    );
    inFlightFetches.set(cacheKey, pending);
  }

  const { projects, isLiveSuccess } = await pending;

  if (import.meta.prerender) {
    setHeaders(event, {
      "Cache-Control": "public, max-age=60",
      "X-Robots-Tag": "noindex, nofollow",
    });
    return projects;
  }

  applyResponseHeaders(event, isLiveSuccess);
  return projects;
});
