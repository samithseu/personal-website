<script lang="ts" setup>
import type { ProjectItem } from "#shared/types/project";
import { CERTIFICATES } from "#shared/data/certificates";

const { allContacts } = useContacts();
const config = useRuntimeConfig();

useSeo({
  title: "Website",
  description:
    "Web Developer specializing in crafting responsive, performant, and user-friendly web interfaces.",
  ogImageUrl: config.public.homeOgImage as string,
});

// Fetch repositories from /api/projects with SSR prerender payload and client SWR caching
const {
  data: projects,
  status,
  refresh: refreshProjects,
} = await useFetch("/api/projects", {
  key: "github-projects-list",
  dedupe: "defer",
  default: (): ProjectItem[] => [],
  transform: (rawProjects): ProjectItem[] => {
    if (!Array.isArray(rawProjects)) {
      return [];
    }
    return rawProjects.map((p) => {
      const filteredTopics = (p.topics || []).filter(
        (t) => t.toLowerCase() !== "project",
      );
      const isInternal =
        p.homepage === "https://samith.dev" ||
        p.homepage === "http://localhost:3000";
      return {
        title: p.name,
        description: p.description || "",
        tags: filteredTopics.length > 0 ? filteredTopics : ["Web"],
        liveUrl: isInternal ? "/" : p.homepage,
        sourceUrl: p.html_url,
        language: p.language ?? null,
      };
    });
  },
  getCachedData(key, nuxtApp) {
    return nuxtApp.payload.data[key] ?? nuxtApp.static.data[key];
  },
});

// SWR Client Revalidation: Silently fetch fresh GitHub repositories on mount and tab focus (throttled to 60s)
let lastProjectsFetch = 0;
function safeRefreshProjects() {
  const now = Date.now();
  if (now - lastProjectsFetch < 60000) return;
  lastProjectsFetch = now;
  refreshProjects();
}

const handleVisibilityChange = () => {
  if (document.visibilityState === "visible") {
    safeRefreshProjects();
  }
};

onMounted(() => {
  safeRefreshProjects();
  document.addEventListener("visibilitychange", handleVisibilityChange);
});

onUnmounted(() => {
  document.removeEventListener("visibilitychange", handleVisibilityChange);
});

const valuableCredentials = CERTIFICATES.filter((cert) => cert.featured);
const totalCredentials = CERTIFICATES.length;

const showAllCredentials = ref(false);
const displayedCredentials = computed(() =>
  showAllCredentials.value ? CERTIFICATES : valuableCredentials,
);

const copiedEmail = ref(false);
async function copyEmail() {
  try {
    await navigator.clipboard.writeText("contact@samith.dev");
    copiedEmail.value = true;
    setTimeout(() => {
      copiedEmail.value = false;
    }, 2000);
  } catch (err) {
    console.error("Failed to copy email", err);
  }
}
</script>

<template>
  <div class="space-y-16 sm:space-y-20">
    <!-- Header / Hero -->
    <Header />

    <!-- About Section -->
    <section
      id="about"
      aria-labelledby="about-heading"
      class="space-y-3 scroll-mt-20"
    >
      <SectionTitle id="about-heading">About</SectionTitle>
      <div
        class="space-y-3 text-sm sm:text-base text-muted-foreground leading-relaxed"
      >
        <p>
          My fascination with programming began in 2020 at
          <NuxtLink
            external
            href="https://maps.app.goo.gl/v2CP1f6JuUVK6pUm8"
            target="_blank"
            rel="noopener noreferrer"
            class="prose-link"
            >Kampong Speu High School</NuxtLink
          >, where remote classes during the pandemic ignited a deep curiosity
          for how software works.
        </p>
        <p>
          During my second year of college at
          <NuxtLink
            external
            href="https://www.facebook.com/brachnasastraBTI/"
            target="_blank"
            rel="noopener noreferrer"
            class="prose-link"
            >Brachñāsāstra Technology Institute (BTI)</NuxtLink
          >, a professor who was a software engineer in government demonstrated
          a production Laravel web application. Seeing code create real-world
          tools inspired me to pursue web development seriously.
        </p>
        <p>
          Today, I specialize in modern frontend engineering-from REST API
          integration to building performant, accessible UI components with Vue,
          Nuxt, React, TypeScript, and Tailwind CSS.
        </p>
      </div>
    </section>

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
        <span
          v-if="projects.length > 0"
          class="ui-badge"
        >
          {{ projects.length }} projects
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
            <div class="h-4 bg-fill rounded w-36"></div>
            <div class="h-3 bg-fill rounded w-16"></div>
          </div>
          <div class="h-4 bg-fill/60 rounded w-full max-w-md"></div>
          <div class="h-3 bg-fill/40 rounded w-28 pt-1"></div>
        </div>
      </div>

      <!-- Project list — crisp 1px hairline dividers -->
      <div v-else-if="projects.length > 0" class="divide-y divide-line">
        <article
          v-for="project in projects"
          :key="project.title"
          class="py-5 first:pt-0 last:pb-0 space-y-2 group"
        >
          <div class="flex items-baseline justify-between gap-4">
            <h3 class="text-sm sm:text-base font-medium text-foreground">
              <NuxtLink
                v-if="project.liveUrl"
                :href="project.liveUrl"
                :external="project.liveUrl.startsWith('http') ? true : false"
                :target="
                  project.liveUrl.startsWith('http') ? '_blank' : undefined
                "
                :rel="
                  project.liveUrl.startsWith('http')
                    ? 'noopener noreferrer'
                    : undefined
                "
                :aria-label="
                  project.liveUrl.startsWith('http')
                    ? project.title + ' (opens in a new tab)'
                    : project.title
                "
                class="prose-link inline-flex items-center gap-1"
              >
                <span>{{ project.title }}</span>
                <span
                  class="text-xs text-muted-foreground font-normal"
                  aria-hidden="true"
                  >↗</span
                >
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
            <NuxtLink
              v-if="project.liveUrl"
              :href="project.liveUrl"
              :external="project.liveUrl.startsWith('http') ? true : false"
              :target="
                project.liveUrl.startsWith('http') ? '_blank' : undefined
              "
              :rel="
                project.liveUrl.startsWith('http')
                  ? 'noopener noreferrer'
                  : undefined
              "
              :aria-label="
                'Live demo for ' +
                project.title +
                (project.liveUrl.startsWith('http')
                  ? ' (opens in a new tab)'
                  : '')
              "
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
            <NuxtLink
              external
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
            </NuxtLink>
          </div>
        </article>
      </div>

      <!-- Graceful empty state -->
      <div v-else class="py-6 text-xs text-muted-foreground">
        No projects available at the moment. Explore recent repositories
        directly on
        <NuxtLink
          external
          href="https://github.com/samithseu"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="GitHub profile for samithseu (opens in a new tab)"
          class="prose-link"
        >
          GitHub <span aria-hidden="true">↗</span>
        </NuxtLink>
      </div>
    </section>

    <!-- Skills & Stack Section -->
    <section
      id="skills"
      aria-labelledby="skills-heading"
      class="space-y-4 scroll-mt-20"
    >
      <SectionTitle id="skills-heading">Technologies</SectionTitle>

      <ul class="space-y-3 text-xs sm:text-sm list-none p-0 m-0">
        <li class="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-1 sm:gap-4">
          <span class="font-mono text-muted-foreground">Frontend</span>
          <span class="text-foreground">
            Vue.js, Nuxt 4, React, TypeScript, Tailwind CSS, HTML5 / CSS3
          </span>
        </li>
        <li class="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-1 sm:gap-4">
          <span class="font-mono text-muted-foreground">Backend &amp; DB</span>
          <span class="text-foreground">
            Node.js, Laravel (PHP), REST APIs, PostgreSQL, Supabase
          </span>
        </li>
        <li class="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-1 sm:gap-4">
          <span class="font-mono text-muted-foreground">Platforms</span>
          <span class="text-foreground">
            Git, GitHub, Docker, Vercel, Cloudflare, Figma
          </span>
        </li>
      </ul>
    </section>

    <!-- Education & Credentials Section (supports #credentials and #certificates) -->
    <section
      id="credentials"
      aria-labelledby="credentials-heading"
      class="space-y-4 scroll-mt-20"
    >
      <div id="certificates" class="scroll-mt-20" />
      <SectionTitle id="credentials-heading">
        Education &amp; Credentials
      </SectionTitle>

      <div class="space-y-3.5 text-xs sm:text-sm">
        <!-- Education -->
        <div class="space-y-3 pb-2 border-b border-line/60">
          <div class="flex items-start justify-between gap-4">
            <div>
              <h3 class="font-medium text-foreground">
                Bachelor of Information Technology
              </h3>
              <p class="text-muted-foreground">
                Brachñāsāstra Technology Institute (BTI)
              </p>
              <p
                v-if="showAllCredentials"
                class="text-xs text-muted-foreground mt-1"
              >
                Coursework in Software Engineering, Web Development, Algorithms,
                Database Systems &amp; Computer Networks.
              </p>
            </div>
            <span class="font-mono text-xs text-muted-foreground shrink-0">
              2021 - 2025
            </span>
          </div>

          <!-- High School Diploma (shown when expanded) -->
          <div
            v-if="showAllCredentials"
            id="credentials-expanded-list"
            class="flex items-start justify-between gap-4 pt-2 border-t border-line/40"
          >
            <div>
              <h3 class="font-medium text-foreground">
                Baccalaureate (High School Diploma)
              </h3>
              <p class="text-muted-foreground">Kampong Speu High School</p>
              <p class="text-xs text-muted-foreground mt-1">
                MoEYS High School Diploma in Mathematics, Sciences, and Social
                Studies.
              </p>
            </div>
            <span class="font-mono text-xs text-muted-foreground shrink-0">
              2017 - 2020
            </span>
          </div>
        </div>

        <!-- Verified Certificates List — hairline 1px row dividers -->
        <ul class="space-y-0 list-none p-0 m-0">
          <li
            v-for="cert in displayedCredentials"
            :key="cert.title"
            class="border-b border-line/40 last:border-b-0"
          >
            <NuxtLink
              external
              :href="cert.url"
              target="_blank"
              rel="noopener noreferrer"
              :aria-label="
                cert.title +
                ' issued by ' +
                cert.issuer +
                ' (opens in a new tab)'
              "
              class="flex items-baseline justify-between gap-4 py-1.5 group text-muted-foreground hover:text-foreground transition-colors"
            >
              <div class="flex items-baseline gap-2 min-w-0">
                <span
                  class="text-foreground prose-link truncate"
                >
                  {{ cert.title }}
                </span>
                <span class="text-xs text-muted-foreground shrink-0">
                  ({{ cert.issuer }})
                </span>
              </div>
              <span class="font-mono text-xs text-muted-foreground shrink-0">
                {{ cert.year }}
              </span>
            </NuxtLink>
          </li>
        </ul>

        <!-- Disclosure toggle — tactile secondary button + Credly link -->
        <div class="pt-2 flex flex-wrap items-center gap-x-3 gap-y-2 text-xs">
          <!-- Tactile secondary sm button with bevel physics -->
          <button
            type="button"
            :aria-expanded="showAllCredentials"
            aria-controls="credentials-expanded-list"
            @click="showAllCredentials = !showAllCredentials"
            class="ui-btn-secondary ui-btn-sm"
          >
            <template v-if="showAllCredentials">
              Show fewer credentials
            </template>
            <template v-else>
              Show full education &amp; credentials ({{ totalCredentials }})
            </template>
          </button>
          <NuxtLink
            external
            href="https://www.credly.com/users/samithseu/badges/credly"
            target="_blank"
            rel="noopener noreferrer"
            aria-label="View all verified skill badges on Credly (opens in a new tab)"
            class="prose-link"
          >
            View all on Credly
            <span aria-hidden="true">↗</span>
          </NuxtLink>
        </div>
      </div>
    </section>

    <!-- Connect / Contact Section -->
    <section
      id="contact"
      aria-labelledby="contact-heading"
      class="space-y-4 scroll-mt-20"
    >
      <SectionTitle id="contact-heading"> Contact </SectionTitle>

      <p class="text-sm text-muted-foreground leading-relaxed">
        My accounts on other platforms:
      </p>

      <ul class="space-y-0 text-xs sm:text-sm list-none p-0 m-0">
        <li
          v-for="contact in allContacts"
          :key="contact.name"
          class="flex items-center justify-between py-2 border-b border-line/50 last:border-b-0"
        >
          <span class="text-muted-foreground font-mono">{{
            contact.name
          }}</span>
          <div class="flex items-center gap-2">
            <div
              v-if="contact.name === 'Email'"
              class="inline-flex items-center"
            >
              <ClientOnly>
                <NuxtLink
                  :href="contact.link"
                  class="prose-link"
                  aria-label="Send email to contact@samith.dev"
                >
                  {{ contact.label }}
                </NuxtLink>
                <template #fallback>
                  <span class="prose-link select-all">
                    {{ contact.label.replace("@", " [at] ") }}
                  </span>
                </template>
              </ClientOnly>
            </div>
            <NuxtLink
              v-else
              :href="contact.link"
              :external="contact.external"
              :target="contact.external ? '_blank' : undefined"
              :rel="contact.external ? 'noopener noreferrer' : undefined"
              :aria-label="
                contact.name +
                ': ' +
                contact.label +
                (contact.external ? ' (opens in a new tab)' : '')
              "
              class="prose-link"
            >
              <span>{{ contact.label }}</span>
              <span v-if="contact.external" class="text-xs" aria-hidden="true"
                >↗</span
              >
            </NuxtLink>
            <!-- Tactile email copy button with bevel physics and success feedback -->
            <button
              v-if="contact.name === 'Email'"
              type="button"
              @click="copyEmail"
              aria-label="Copy contact@samith.dev email address to clipboard"
              class="ui-btn-secondary ui-btn-sm font-mono min-w-14 text-center"
              :class="copiedEmail ? 'text-success-ink border-success' : ''"
            >
              {{ copiedEmail ? "copied!" : "copy" }}
            </button>
            <span class="sr-only" role="status" aria-live="polite">
              {{ copiedEmail ? "Email address copied to clipboard" : "" }}
            </span>
          </div>
        </li>
      </ul>
    </section>
  </div>
</template>
