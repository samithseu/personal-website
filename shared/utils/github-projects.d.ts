import type { ProjectItem, RawGitHubRepo } from "../types/project";

export declare const GITHUB_REPOS_URL: string;

export declare function getGitHubHeaders(
  token?: string,
  userAgent?: string,
): Record<string, string>;

export declare function normalizeGitHubRepos(
  rawRepos: RawGitHubRepo[] | unknown,
  siteUrl?: string,
): Required<ProjectItem>[];
