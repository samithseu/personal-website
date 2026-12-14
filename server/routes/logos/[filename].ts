const FILENAME_REGEX = /^[a-zA-Z0-9_.-]+\.svg$/;

const normalizeHexColor = (color: unknown): string | null => {
  if (!color) return null;
  const raw = Array.isArray(color) ? color[0] : color;
  if (typeof raw !== "string") return null;

  let hex = raw.replace(/^#/, "").trim().toLowerCase();
  if (/^[0-9a-f]{3}$/.test(hex) && hex[0] && hex[1] && hex[2]) {
    hex = hex[0] + hex[0] + hex[1] + hex[1] + hex[2] + hex[2];
  }
  return /^[0-9a-f]{6}$/.test(hex) ? hex : null;
};

export default defineEventHandler(async (event) => {
  const filename = getRouterParam(event, "filename");
  if (!filename || !FILENAME_REGEX.test(filename) || filename.includes("..")) {
    throw createError({
      statusCode: 400,
      statusMessage: "Invalid or missing SVG filename.",
    });
  }

  const svgContent = await getStoredSVG(filename);
  if (!svgContent) {
    throw createError({
      statusCode: 404,
      statusMessage: `SVG logo "${filename}" not found.`,
    });
  }

  const hex = normalizeHexColor(getQuery(event).color);
  const result = hex
    ? svgContent.replace(/#[0-9a-fA-F]{6}\b/g, `#${hex}`)
    : svgContent;

  setHeaders(event, {
    "Content-Type": "image/svg+xml; charset=utf-8",
    "Cache-Control":
      "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
  });

  return result;
});
