<script lang="ts" setup>
const currentYear = new Date().getFullYear();
</script>

<template>
  <footer
    class="w-full max-w-prefer mx-auto px-6 py-12 text-xs text-muted-foreground border-t border-line flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3"
  >
    <p>
      &copy; <time :datetime="String(currentYear)">{{ currentYear }}</time> Samith Seu
    </p>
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
</template>
