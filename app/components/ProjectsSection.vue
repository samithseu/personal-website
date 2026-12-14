<script lang="ts" setup>
import type { ProjectItem } from "#shared/types/project";

const {
  data: projects,
  status,
  error,
  refresh: refreshProjects,
} = await useFetch<ProjectItem[]>("/api/projects", {
  key: "github-projects-list",
  dedupe: "defer",
  deep: false,
  default: (): ProjectItem[] => [],
  getCachedData(key, nuxtApp, ctx) {
    // Bypass prerendered cache on explicit refresh while preserving payload during delayed hydration
    if (ctx.cause === "refresh:manual" || ctx.cause === "refresh:hook") {
      return undefined;
    }
    return nuxtApp.payload.data[key] ?? nuxtApp.static.data[key];
  },
});

if (import.meta.server && projects.value.length > 0) {
  useSchemaOrg([createProjectsSchemaNode(projects.value, getSiteUrl())]);
}

// SWR client revalidation: fetch fresh GitHub repositories on idle mount and tab return (60s throttle)
let lastProjectsFetch = 0;
async function safeRefreshProjects() {
  if (typeof navigator !== "undefined" && !navigator.onLine) {
    return;
  }
  const now = Date.now();
  if (now - lastProjectsFetch < 60_000) {
    return;
  }
  await refreshProjects();
  if (!error.value) {
    lastProjectsFetch = Date.now();
  }
}

const handleVisibilityChange = () => {
  if (document.visibilityState === "visible") {
    void safeRefreshProjects();
  }
};

onMounted(() => {
  void safeRefreshProjects();
  document.addEventListener("visibilitychange", handleVisibilityChange);
});

onUnmounted(() => {
  document.removeEventListener("visibilitychange", handleVisibilityChange);
});
</script>

<template>
  <!-- Projects Section -->
  <section
    id="projects"
    aria-labelledby="projects-heading"
    class="space-y-6 scroll-mt-20"
  >
    <div class="flex items-baseline justify-between">
      <div class="flex-1">
        <SectionTitle id="projects-heading">Projects</SectionTitle>
      </div>
      <!-- Project count — hairline pill badge -->
      <span v-if="projects.length > 0" class="ui-badge">
        {{ projects.length }}
        {{ projects.length === 1 ? "project" : "projects" }}
      </span>
    </div>

    <!-- Loading skeleton when projects are pending and empty -->
    <div
      v-if="projects.length === 0 && status === 'pending'"
      class="divide-y divide-line"
      aria-busy="true"
      aria-label="Loading projects"
    >
      <span class="sr-only" role="status">Loading projects...</span>
      <div
        v-for="i in 4"
        :key="i"
        class="py-5 first:pt-0 last:pb-0 space-y-2 animate-pulse"
        aria-hidden="true"
      >
        <div class="flex items-baseline justify-between gap-4">
          <div class="h-4 bg-fill rounded w-36" />
          <div class="h-3 bg-fill rounded w-16" />
        </div>
        <div class="h-4 bg-fill/60 rounded w-full max-w-md" />
        <div class="h-3 bg-fill/40 rounded w-28 pt-1" />
      </div>
    </div>

    <!-- Project list — crisp 1px hairline dividers -->
    <div v-else-if="projects.length > 0" class="divide-y divide-line">
      <article
        v-for="project in projects"
        :key="project.id"
        class="py-5 first:pt-0 last:pb-0 space-y-2"
      >
        <div class="flex items-baseline justify-between gap-4">
          <h3 class="text-sm sm:text-base font-medium text-foreground">
            <a
              v-if="project.liveUrl && project.isExternal"
              :href="project.liveUrl"
              target="_blank"
              rel="noopener noreferrer"
              :aria-label="project.title + ' (opens in a new tab)'"
              class="prose-link inline-flex items-center gap-1"
            >
              <span>{{ project.title }}</span>
              <span
                class="text-xs text-muted-foreground font-normal"
                aria-hidden="true"
                >↗</span
              >
            </a>
            <NuxtLink
              v-else-if="project.liveUrl"
              :to="project.liveUrl"
              class="prose-link inline-flex items-center gap-1"
            >
              <span>{{ project.title }}</span>
            </NuxtLink>
            <span v-else>{{ project.title }}</span>
          </h3>

          <!-- Language / tag — hairline pill badge -->
          <span
            v-if="project.language || project.tags[0]"
            class="ui-badge shrink-0"
          >
            {{ project.language || project.tags[0] }}
          </span>
        </div>

        <p class="text-xs sm:text-sm text-muted-foreground leading-relaxed">
          {{ project.description }}
        </p>

        <div class="flex items-center gap-3 text-xs pt-1">
          <a
            v-if="project.liveUrl && project.isExternal"
            :href="project.liveUrl"
            target="_blank"
            rel="noopener noreferrer"
            :aria-label="
              'Live demo for ' + project.title + ' (opens in a new tab)'
            "
            class="prose-link"
          >
            Live Demo
          </a>
          <NuxtLink
            v-else-if="project.liveUrl"
            :to="project.liveUrl"
            :aria-label="'Live demo for ' + project.title"
            class="prose-link"
          >
            Live Demo
          </NuxtLink>
          <span
            v-if="project.liveUrl && project.sourceUrl"
            class="text-muted-foreground"
            aria-hidden="true"
            >&middot;</span
          >
          <a
            v-if="project.sourceUrl"
            :href="project.sourceUrl"
            target="_blank"
            rel="noopener noreferrer"
            :aria-label="
              'Source code for ' + project.title + ' (opens in a new tab)'
            "
            class="prose-link"
          >
            Source
          </a>
        </div>
      </article>
    </div>

    <!-- Graceful empty state -->
    <div v-else class="py-6 text-xs text-muted-foreground">
      No projects available at the moment. Explore recent repositories directly
      on
      <a
        href="https://github.com/samithseu"
        target="_blank"
        rel="me noopener noreferrer"
        aria-label="GitHub profile for samithseu (opens in a new tab)"
        class="prose-link"
      >
        GitHub <span aria-hidden="true">↗</span>
      </a>
    </div>
  </section>
</template>
