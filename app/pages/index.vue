<script lang="ts" setup>
import { buildHomeEnhanceScript } from "#shared/utils/home-enhance";

useSeo({
  title: "Samith Seu — Web Developer",
  ogImageUrl: "/og-image.png",
  description:
    "Web Developer specializing in crafting responsive, performant, and user-friendly web interfaces.",
  noPrefix: true,
});

useServerHead({
  script: [
    {
      key: "home-enhance",
      innerHTML: buildHomeEnhanceScript(),
      tagPosition: "bodyClose",
    },
  ],
});
</script>

<template>
  <div class="space-y-16 sm:space-y-20">
    <Header />
    <AboutSection />
    <ProjectsSection />
    <SkillsSection />
    <CredentialsSection />
    <ContactSection />
  </div>
</template>
