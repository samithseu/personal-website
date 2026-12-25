<script lang="ts" setup>
import type { ProjectItem } from "#shared/types/project";
import { getProjectsSignature } from "#shared/utils/home-enhance";

const { data: projects } = await useFetch<ProjectItem[]>("/api/projects", {
  key: "github-projects-list",
  deep: false,
  default: (): ProjectItem[] => [],
});

const projectsSignature = computed(() => getProjectsSignature(projects.value));

if (import.meta.server && projects.value.length > 0) {
  useSchemaOrg([createProjectsSchemaNode(projects.value, getSiteUrl())]);
}
</script>

<template>
  <!-- Projects Section -->
  <section
    id="projects"
    :data-projects-sig="projectsSignature"
    aria-labelledby="projects-heading"
    class="space-y-6 scroll-mt-20"
  >
    <div class="flex items-baseline justify-between">
      <div class="flex-1">
        <SectionTitle id="projects-heading">Projects</SectionTitle>
      </div>
      <!-- Project count — hairline pill badge -->
      <span
        data-projects-count
        :data-empty="projects.length === 0 ? 'true' : undefined"
        class="ui-badge data-[empty=true]:hidden"
      >
        {{
          projects.length > 0
            ? `${projects.length} ${projects.length === 1 ? "project" : "projects"}`
            : ""
        }}
      </span>
    </div>

    <!-- Project list — crisp 1px hairline dividers -->
    <div data-projects-list class="divide-y divide-line">
      <template v-if="projects.length > 0">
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
            <a
              v-else-if="project.liveUrl"
              :href="project.liveUrl"
              class="prose-link inline-flex items-center gap-1"
            >
              <span>{{ project.title }}</span>
            </a>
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

        <div
          v-if="project.liveUrl || project.sourceUrl"
          class="flex items-center gap-3 text-xs pt-1"
        >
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
          <a
            v-else-if="project.liveUrl"
            :href="project.liveUrl"
            :aria-label="'Live demo for ' + project.title"
            class="prose-link"
          >
            Live Demo
          </a>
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
      </template>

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
    </div>
  </section>
</template>
