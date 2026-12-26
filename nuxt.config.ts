import tailwindcss from "@tailwindcss/vite";

const staticAssetRule = {
  headers: {
    "cache-control": "public, max-age=86400, stale-while-revalidate=604800",
  },
};

export default defineNuxtConfig({
  compatibilityDate: "2026-01-01",
  devtools: { enabled: true },
  css: ["~/assets/css/main.css"],
  features: {
    inlineStyles: true,
    noScripts: "production",
  },
  nitro: {
    preset: process.env.NITRO_PRESET || "vercel",
    esbuild: { options: { target: "es2022" } },
    prerender: { crawlLinks: false, routes: ["/", "/robots.txt"] },
    serverAssets: [{ baseName: "svg", dir: "./server/assets/svg" }],
  },
  skewProtection: { enabled: false },
  vite: { plugins: [tailwindcss()] },
  modules: ["@nuxt/fonts", "@nuxtjs/seo"],
  routeRules: {
    "/**": {
      headers: {
        "x-content-type-options": "nosniff",
        "referrer-policy": "strict-origin-when-cross-origin",
        "x-frame-options": "DENY",
      },
    },
    "/": {
      prerender: true,
      headers: { "cache-control": "public, max-age=60, stale-while-revalidate=300" },
    },
    "/robots.txt": { prerender: true },
    "/projects-hash.txt": {
      headers: {
        "cache-control": "no-cache, must-revalidate",
        "x-robots-tag": "noindex, nofollow",
      },
    },
    "/about": { redirect: { to: "/#about", statusCode: 301 } },
    "/projects": { redirect: { to: "/#projects", statusCode: 301 } },
    "/certificates": { redirect: { to: "/#credentials", statusCode: 301 } },
    "/blogs": { redirect: { to: "/", statusCode: 301 } },
    "/api/certificates": { redirect: { to: "/", statusCode: 301 } },
    "/svg/**": { redirect: { to: "/logos/**", statusCode: 301 } },
    "/certs/**": staticAssetRule,
    "/about-picture.jpg": staticAssetRule,
    "/favicon.svg": staticAssetRule,
    "/favicon.ico": staticAssetRule,
    "/apple-touch-icon.png": staticAssetRule,
    "/og-image.png": staticAssetRule,
    "/sw.js": { headers: { "cache-control": "no-cache, must-revalidate" } },
    "/llm.txt": { redirect: { to: "/llms.txt", statusCode: 301 } },
    "/github": { redirect: "https://github.com/samithseu" },
    "/linkedin": { redirect: "https://linkedin.com/in/samithseu/" },
    "/x": { redirect: "https://x.com/seumith" },
    "/telegram": { redirect: "https://t.me/samithseu" },
  },
  experimental: {
    viewTransition: true,
    early404: true,
    prerenderErrorPages: true,
    payloadExtraction: false,
  },
  app: {
    head: {
      titleTemplate: "%s",
      htmlAttrs: { lang: "en" },
      meta: [
        { name: "viewport", content: "width=device-width, initial-scale=1.0" },
        { name: "color-scheme", content: "light dark" },
      ],
      link: [
        { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
        { rel: "icon", type: "image/x-icon", href: "/favicon.ico" },
        { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
      ],
    },
  },
  site: {
    url: process.env.NUXT_PUBLIC_SITE_URL || "https://samith.dev",
    name: "Samith Seu",
  },
  sitemap: { zeroRuntime: true, sources: [] },
  fonts: {
    defaults: { preload: false },
    families: [
      {
        name: "Geist Mono",
        styles: ["normal"],
        weights: ["400 600"],
        subsets: ["latin"],
        preload: true,
        global: true,
        display: "swap",
      },
    ],
  },
  ogImage: { enabled: false },
});
