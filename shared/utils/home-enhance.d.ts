import type { ProjectItem } from "../types/project";

export declare function getProjectsSignature(
  projects: readonly ProjectItem[] | unknown,
): string;

export declare function isSafeProjectUrl(
  url: unknown,
  options?: { allowRoot?: boolean },
): boolean;

export declare function buildHomeEnhanceScript(): string;
