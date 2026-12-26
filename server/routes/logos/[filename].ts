const FILENAME_REGEX = /^[a-zA-Z0-9_.-]+\.svg$/;
const svgCache = new Map<string, string>();

const normalizeHex = (color: unknown): string | null => {
  const raw = Array.isArray(color) ? color[0] : color;
  if (typeof raw !== "string") return null;
  const h = raw.replace(/^#/, "").trim().toLowerCase();
  if (/^[0-9a-f]{3}$/.test(h)) return `${h[0]}${h[0]}${h[1]}${h[1]}${h[2]}${h[2]}`;
  return /^[0-9a-f]{6}$/.test(h) ? h : null;
};

async function getStoredSVG(filename: string): Promise<string | null> {
  const hit = svgCache.get(filename);
  if (hit) return hit;
  try {
    const raw = await useStorage("assets:svg").getItem(filename);
    const text =
      typeof raw === "string"
        ? raw
        : raw instanceof Uint8Array || ArrayBuffer.isView(raw)
          ? new TextDecoder().decode(raw)
          : null;
    if (text) {
      svgCache.set(filename, text);
      return text;
    }
  } catch {}
  return null;
}

export default defineEventHandler(async (event) => {
  const filename = getRouterParam(event, "filename");
  if (!filename || !FILENAME_REGEX.test(filename) || filename.includes("..")) {
    throw createError({ statusCode: 400, statusMessage: "Invalid or missing SVG filename." });
  }
  const svg = await getStoredSVG(filename);
  if (!svg) {
    throw createError({ statusCode: 404, statusMessage: `SVG logo "${filename}" not found.` });
  }
  const hex = normalizeHex(getQuery(event).color);
  setHeaders(event, {
    "Content-Type": "image/svg+xml; charset=utf-8",
    "Cache-Control": "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
  });
  return hex ? svg.replace(/#[0-9a-fA-F]{6}\b/g, `#${hex}`) : svg;
});
