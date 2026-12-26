<script lang="ts" setup>
import projectsData from "#shared/data/projects.json";
import type { ProjectItem } from "#shared/types/project";
import { buildCopyScript } from "~/utils/copy-script";

const projects: readonly ProjectItem[] = projectsData;

useSeo(projects);

useServerHead({
  script: [
    {
      key: "copy-email",
      innerHTML: buildCopyScript(),
      tagPosition: "bodyClose",
    },
  ],
});
</script>

<template>
  <div class="space-y-16 sm:space-y-20">
    <Header />
    <AboutSection />
    <ProjectsSection :projects="projects" />
    <SkillsSection />
    <CredentialsSection />
    <ContactSection />
  </div>
</template>
