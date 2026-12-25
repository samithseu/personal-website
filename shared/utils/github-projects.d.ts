import type { ProjectItem, RawGitHubRepo } from "../types/project";

export type GitHubAuthMode = "authenticated" | "public";

export type FetchGitHubReposOptions = {
  token?: string;
  userAgent?: string;
  etag?: string;
  timeoutMs?: number;
  maxPages?: number;
  fetchImpl?: typeof fetch;
};

export type FetchGitHubReposResult =
  | {
      status: 200;
      repos: RawGitHubRepo[];
      etag: string | null;
      authMode: GitHubAuthMode;
    }
  | {
      status: 304;
      repos: null;
      etag: string | null;
      authMode: GitHubAuthMode;
    }
  | {
      status: number;
      repos: null;
      etag: null;
      authMode: GitHubAuthMode;
      error?: string;
    };

export declare const GITHUB_OWNER: string;
export declare const GITHUB_PUBLIC_REPOS_URL: string;
export declare const GITHUB_AUTH_REPOS_URL: string;

export declare function getGitHubReposUrl(token?: string): string;

export declare function getGitHubHeaders(
  token?: string,
  userAgent?: string,
): Record<string, string>;

export declare function getNextLinkUrl(
  linkHeader?: string | null,
): string | null;

export declare function fetchGitHubRepos(
  options?: FetchGitHubReposOptions,
): Promise<FetchGitHubReposResult>;

export declare function normalizeGitHubRepos(
  rawRepos: RawGitHubRepo[] | unknown,
  siteUrl?: string,
): ProjectItem[];

export declare function computeProjectsHash(
  projects: readonly ProjectItem[],
): Promise<string>;
