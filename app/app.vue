<script lang="ts" setup>
const year = new Date().getFullYear();
</script>

<template>
  <div class="min-h-screen flex flex-col justify-between ui-sheet-dots">
    <a
      href="#main-content"
      class="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 ui-btn-secondary ui-btn-sm"
    >
      Skip to main content
    </a>
    <main id="main-content" class="flex-1 w-full max-w-prefer mx-auto px-6 py-12 sm:py-20">
      <NuxtPage />
    </main>
    <footer
      class="w-full max-w-prefer mx-auto px-6 py-12 text-xs text-muted-foreground border-t border-line flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
    >
      <p>&copy; <time :datetime="String(year)">{{ year }}</time> Samith Seu</p>
      <a
        href="https://github.com/samithseu/personal-website"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="View website source code on GitHub (opens in a new tab)"
        class="prose-link"
      >
        Source
      </a>
    </footer>
  </div>
</template>
