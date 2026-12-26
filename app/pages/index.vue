<script lang="ts" setup>
import projectsData from "#shared/data/projects.json";
import type { ProjectItem } from "#shared/types/project";
import { buildCopyScript } from "~/utils/copy-script";

const projects: readonly ProjectItem[] = projectsData;
const SKILLS: readonly [string, string][] = [
  ["Frontend", "Vue.js, Nuxt 4, React, TypeScript, Tailwind CSS, HTML5 / CSS3"],
  ["Backend & DB", "Node.js, Laravel (PHP), REST APIs, PostgreSQL, Supabase"],
  ["Platforms & Tools", "Cloudflare, Vercel, Figma, Git, GitHub, Docker"],
];

useSeo(projects);
useServerHead({
  script: [{ key: "copy-email", innerHTML: buildCopyScript(), tagPosition: "bodyClose" }],
});
</script>

<template>
  <div class="space-y-16 sm:space-y-20">
    <header id="intro" aria-labelledby="website-header" class="space-y-4 scroll-mt-20">
      <div class="space-y-1">
        <h1 id="website-header" class="text-2xl sm:text-3xl font-medium tracking-tight text-foreground font-mono">
          Samith Seu
        </h1>
        <p class="text-sm sm:text-base text-muted-foreground">Web Developer</p>
      </div>
      <p class="text-sm sm:text-base text-muted-foreground leading-relaxed pt-1">
        I build websites with modern technologies, specializing in crafting
        responsive, accessible, and user-friendly interfaces for web applications.
      </p>
    </header>

    <section id="about" aria-labelledby="about-heading" class="space-y-3 scroll-mt-20">
      <h2 id="about-heading" class="ui-eyebrow">About</h2>
      <div class="space-y-3 text-sm sm:text-base text-muted-foreground leading-relaxed">
        <p>
          My fascination with programming began in 2020 at
          <a
            href="https://maps.app.goo.gl/v2CP1f6JuUVK6pUm8"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Kampong Speu High School on Google Maps (opens in a new tab)"
            class="prose-link"
          >Kampong Speu High School</a>, where remote classes during the pandemic ignited a deep curiosity
          for how software works.
        </p>
        <p>
          During my second year of college at
          <a
            href="https://www.facebook.com/brachnasastraBTI/"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Brachñāsāstra Technology Institute (BTI) on Facebook (opens in a new tab)"
            class="prose-link"
          >Brachñāsāstra Technology Institute (BTI)</a>, a professor who was a software engineer in government demonstrated a
          production Laravel web application. Seeing code create real-world tools
          inspired me to pursue web development seriously.
        </p>
        <p>
          Today, I specialize in modern frontend engineering—from REST API
          integration to building performant, accessible UI components with Vue,
          Nuxt, React, TypeScript, and Tailwind CSS.
        </p>
      </div>
    </section>

    <ProjectsSection :projects="projects" />

    <section id="skills" aria-labelledby="skills-heading" class="space-y-4 scroll-mt-20">
      <h2 id="skills-heading" class="ui-eyebrow">Technologies</h2>
      <dl class="space-y-3 text-xs sm:text-sm m-0">
        <div v-for="[group, items] in SKILLS" :key="group" class="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-1 sm:gap-4">
          <dt class="font-mono text-muted-foreground">{{ group }}</dt>
          <dd class="text-foreground m-0">{{ items }}</dd>
        </div>
      </dl>
    </section>

    <CredentialsSection />
    <ContactSection />
  </div>
</template>
