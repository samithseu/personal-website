import type { ProjectItem, ProjectsHashPayload } from "#shared/types/project";
import { computeProjectsHash } from "#shared/utils/github-projects.mjs";

export default defineEventHandler(async (event): Promise<ProjectsHashPayload> => {
  const projects = await event.$fetch<ProjectItem[]>("/api/projects");
  const hash = await computeProjectsHash(projects);

  setHeaders(event, {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "public, max-age=0, must-revalidate",
    "X-Robots-Tag": "noindex, nofollow",
  });

  return {
    hash,
    count: projects.length,
  } satisfies ProjectsHashPayload;
});
