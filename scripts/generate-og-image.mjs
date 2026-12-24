import path from "node:path";
import sharp from "sharp";

const publicDir = path.resolve(process.cwd(), "public");
const outputPath = path.join(publicDir, "og-image.png");

const svg = `<?xml version="1.0" encoding="UTF-8"?>
<svg width="1200" height="630" viewBox="0 0 1200 630" xmlns="http://www.w3.org/2000/svg">
  <rect width="1200" height="630" fill="#0a0a0a" />
  <text
    x="80"
    y="112"
    fill="#a1a1aa"
    font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, monospace"
    font-size="24"
    font-weight="400"
  >samith.dev</text>
  <text
    x="1120"
    y="112"
    text-anchor="end"
    fill="#a1a1aa"
    font-family="ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, Liberation Mono, monospace"
    font-size="24"
    font-weight="400"
  >Web Developer</text>
  <text
    x="80"
    y="542"
    fill="#ffffff"
    font-family="Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, Segoe UI, Roboto, Helvetica Neue, Arial, sans-serif"
    font-size="72"
    font-weight="600"
    letter-spacing="-0.025em"
  >Samith Seu - Website</text>
</svg>
`;

async function generate() {
  await sharp(Buffer.from(svg))
    .resize(1200, 630)
    .png()
    .toFile(outputPath);
  console.log("Generated public/og-image.png (1200x630)");
}

generate().catch((err) => {
  console.error("Error generating OG image:", err);
  process.exit(1);
});
