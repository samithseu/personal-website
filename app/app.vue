<script lang="ts" setup>
useHead({
  htmlAttrs: { lang: "en" },
  meta: [
    { name: "viewport", content: "width=device-width, initial-scale=1.0" },
    { name: "color-scheme", content: "dark light" },
  ],
  link: [
    { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
    { rel: "icon", type: "image/x-icon", href: "/favicon.ico" },
    { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
  ],
});

useSeoMeta({
  charset: "utf-8",
  title: "Samith Seu — Web Developer",
  description:
    "Web Developer specializing in crafting responsive, performant, and user-friendly web interfaces.",
});
</script>

<template>
  <div class="min-h-screen flex flex-col justify-between ui-sheet-dots">
    <NuxtRouteAnnouncer />
    <a
      href="#main-content"
      class="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 ui-btn-secondary ui-btn-sm"
    >
      Skip to main content
    </a>
    <main
      id="main-content"
      class="flex-1 w-full max-w-prefer mx-auto px-6 py-12 sm:py-20"
    >
      <NuxtPage />
    </main>
    <LazyFooter hydrate-never />
  </div>
</template>
