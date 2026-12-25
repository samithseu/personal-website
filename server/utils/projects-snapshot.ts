import type { ProjectItem } from "#shared/types/project";

let cachedSnapshot: ProjectItem[] | null = null;

function toUtf8String(data: unknown): string | null {
  if (!data) return null;
  if (typeof data === "string") return data;
  if (data instanceof Uint8Array || ArrayBuffer.isView(data)) {
    return new TextDecoder().decode(data);
  }
  return null;
}

/**
 * Read the build-time GitHub projects snapshot from Nitro server assets.
 * Memoizes non-empty snapshots in production; skips memoization in dev.
 */
export async function readProjectsSnapshot(): Promise<ProjectItem[]> {
  if (!import.meta.dev && cachedSnapshot) {
    return cachedSnapshot;
  }

  try {
    const raw = await useStorage("assets:server").getItem("projects.json");
    if (!raw) return [];

    let parsed: unknown = raw;
    if (typeof raw === "string" || raw instanceof Uint8Array || ArrayBuffer.isView(raw)) {
      const text = toUtf8String(raw);
      if (!text) return [];
      parsed = JSON.parse(text);
    }

    if (!Array.isArray(parsed)) {
      return [];
    }

    const items = parsed as ProjectItem[];
    if (!import.meta.dev && items.length > 0) {
      cachedSnapshot = items;
    }
    return items;
  } catch {
    return [];
  }
}
