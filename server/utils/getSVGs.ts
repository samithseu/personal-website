const toUtf8String = (data: unknown): string | null => {
  if (!data) return null;
  if (typeof data === "string") return data;
  if (data instanceof Uint8Array || ArrayBuffer.isView(data)) {
    return new TextDecoder().decode(data);
  }
  return null;
};

const svgCache = new Map<string, string>();

export const getStoredSVG = async (
  filename: string,
): Promise<string | null> => {
  const cached = svgCache.get(filename);
  if (cached) return cached;

  try {
    const raw = await useStorage("assets:svg").getItem(filename);
    const text = toUtf8String(raw);
    if (text) {
      svgCache.set(filename, text);
      return text;
    }
  } catch {
    // Ignore storage lookup error
  }

  return null;
};
