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
  },
  nitro: {
    preset: process.env.NITRO_PRESET || "vercel",
    esbuild: {
      options: {
        target: "es2022",
      },
    },
    prerender: {
      crawlLinks: false,
      routes: ["/", "/robots.txt", "/projects-hash.json"],
    },
    serverAssets: [
      {
        baseName: "svg",
        dir: "./server/assets/svg",
      },
    ],
  },
  skewProtection: { enabled: false },
  vite: {
    plugins: [tailwindcss()],
  },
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
      headers: {
        "cache-control": "public, max-age=0, must-revalidate",
      },
    },
    "/robots.txt": {
      prerender: true,
    },
    "/projects-hash.json": {
      prerender: true,
      robots: false,
      headers: {
        "content-type": "application/json; charset=utf-8",
        "cache-control": "public, max-age=0, must-revalidate",
        "x-robots-tag": "noindex, nofollow",
      },
    },
    "/about": { redirect: { to: "/#about", statusCode: 301 } },
    "/projects": { redirect: { to: "/#projects", statusCode: 301 } },
    "/certificates": { redirect: { to: "/#credentials", statusCode: 301 } },
    "/blogs": { redirect: { to: "/", statusCode: 301 } },
    "/api/certificates": { redirect: { to: "/", statusCode: 301 } },
    "/api/**": {
      headers: {
        "x-robots-tag": "noindex, nofollow",
      },
    },
    "/logos/**": {
      headers: {
        "content-type": "image/svg+xml; charset=utf-8",
        "x-content-type-options": "nosniff",
        "cache-control":
          "public, max-age=86400, s-maxage=604800, stale-while-revalidate=86400",
      },
    },
    "/svg/**": {
      redirect: { to: "/logos/**", statusCode: 301 },
    },
    "/certs/**": staticAssetRule,
    "/about-picture.jpg": staticAssetRule,
    "/favicon.svg": staticAssetRule,
    "/favicon.ico": staticAssetRule,
    "/apple-touch-icon.png": staticAssetRule,
    "/og-image.png": staticAssetRule,
    "/sw.js": {
      headers: { "cache-control": "no-cache, must-revalidate" },
    },
    "/_nuxt/builds/latest.json": {
      headers: { "cache-control": "no-cache, must-revalidate" },
    },

    "/llm.txt": { redirect: { to: "/llms.txt", statusCode: 301 } },

    // social media
    "/github": { redirect: "https://github.com/samithseu" },
    "/linkedin": { redirect: "https://linkedin.com/in/samithseu/" },
    "/x": { redirect: "https://x.com/seumith" },
    "/telegram": { redirect: "https://t.me/samithseu" },
  },
  experimental: {
    emitRouteChunkError: "automatic-immediate",
    viewTransition: true,
    routeTypedFetch: true,
    early404: true,
    prerenderErrorPages: true,
    stripNeverHydratedData: true,
    extractAsyncDataHandlers: true,
    checkOutdatedBuildInterval: 5 * 60 * 1000,
  },
  app: { head: { titleTemplate: "%s" } },
  site: {
    url: process.env.NUXT_PUBLIC_SITE_URL || "https://samith.dev",
    name: "Samith Seu",
  },
  runtimeConfig: {
    githubToken:
      process.env.NUXT_GITHUB_TOKEN || process.env.GITHUB_TOKEN || "",
  },
  sitemap: {
    zeroRuntime: true,
    sources: [],
  },
  fonts: {
    defaults: {
      preload: false,
    },
    families: [
      {
        name: "Geist Mono",
        styles: ["normal"],
        weights: ["400 600"],
        subsets: ["latin"],
        preload: false,
        global: true,
        display: "swap",
      },
    ],
  },
  ogImage: {
    enabled: false,
  },
});
