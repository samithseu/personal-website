<script lang="ts" setup>
import type { ProjectItem } from "#shared/types/project";

defineProps<{ projects: readonly ProjectItem[] }>();
</script>

<template>
  <section id="projects" aria-labelledby="projects-heading" class="space-y-6 scroll-mt-20">
    <div class="flex items-baseline justify-between">
      <div class="flex-1">
        <h2 id="projects-heading" class="ui-eyebrow">Projects</h2>
      </div>
      <span v-if="projects.length > 0" class="ui-badge">
        {{ projects.length }} {{ projects.length === 1 ? "project" : "projects" }}
      </span>
    </div>

    <div class="divide-y divide-line">
      <template v-if="projects.length > 0">
        <article
          v-for="project in projects"
          :key="project.id"
          class="py-5 first:pt-0 last:pb-0 space-y-2"
        >
          <div class="flex items-baseline justify-between gap-4">
            <h3 class="text-sm sm:text-base font-medium text-foreground">
              <a
                v-if="project.liveUrl"
                :href="project.liveUrl"
                :target="project.isExternal ? '_blank' : undefined"
                :rel="project.isExternal ? 'noopener noreferrer' : undefined"
                :aria-label="project.isExternal ? `${project.title} (opens in a new tab)` : undefined"
                class="prose-link inline-flex items-center gap-1"
              >
                <span>{{ project.title }}</span>
                <span v-if="project.isExternal" class="text-xs text-muted-foreground font-normal" aria-hidden="true">↗</span>
              </a>
              <span v-else>{{ project.title }}</span>
            </h3>
            <span v-if="project.language || project.tags[0]" class="ui-badge shrink-0">
              {{ project.language || project.tags[0] }}
            </span>
          </div>

          <p class="text-xs sm:text-sm text-muted-foreground leading-relaxed">
            {{ project.description }}
          </p>

          <div v-if="project.liveUrl || project.sourceUrl" class="flex items-center gap-3 text-xs pt-1">
            <a
              v-if="project.liveUrl"
              :href="project.liveUrl"
              :target="project.isExternal ? '_blank' : undefined"
              :rel="project.isExternal ? 'noopener noreferrer' : undefined"
              :aria-label="`Live demo for ${project.title}${project.isExternal ? ' (opens in a new tab)' : ''}`"
              class="prose-link"
            >
              Live Demo
            </a>
            <span v-if="project.liveUrl && project.sourceUrl" class="text-muted-foreground" aria-hidden="true">&middot;</span>
            <a
              v-if="project.sourceUrl"
              :href="project.sourceUrl"
              target="_blank"
              rel="noopener noreferrer"
              :aria-label="`Source code for ${project.title} (opens in a new tab)`"
              class="prose-link"
            >
              Source
            </a>
          </div>
        </article>
      </template>

      <div v-else class="py-6 text-xs text-muted-foreground">
        No projects available at the moment. Explore recent repositories directly on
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
