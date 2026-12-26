<script lang="ts" setup>
import { CERTIFICATES } from "#shared/data/certificates";

const featured = CERTIFICATES.filter((c) => c.featured);
const additional = CERTIFICATES.filter((c) => !c.featured);
</script>

<template>
  <section id="credentials" aria-labelledby="credentials-heading" class="space-y-4 scroll-mt-20">
    <h2 id="credentials-heading" class="ui-eyebrow">Education &amp; Credentials</h2>

    <div class="space-y-3.5 text-xs sm:text-sm">
      <div class="pb-2 border-b border-line/60 flex items-start justify-between gap-4">
        <div>
          <h3 class="font-medium text-foreground">Bachelor of Information Technology</h3>
          <p class="text-muted-foreground">Brachñāsāstra Technology Institute (BTI)</p>
        </div>
        <span class="font-mono text-xs text-muted-foreground shrink-0">
          <time datetime="2021">2021</time> &ndash; <time datetime="2025">2025</time>
        </span>
      </div>

      <ul id="certificates" class="space-y-0 list-none p-0 m-0 scroll-mt-20">
        <li v-for="cert in featured" :key="cert.id" class="border-b border-line/40 last:border-b-0">
          <a
            :href="cert.url"
            target="_blank"
            rel="noopener noreferrer"
            :aria-label="`${cert.title} issued by ${cert.issuer} in ${cert.year} (opens in a new tab)`"
            class="flex items-baseline justify-between gap-4 py-1.5 text-muted-foreground hover:text-foreground transition-colors"
          >
            <span class="flex items-baseline gap-2 min-w-0">
              <span class="text-foreground prose-link truncate">{{ cert.title }}</span>
              <span class="text-xs text-muted-foreground shrink-0">({{ cert.issuer }})</span>
            </span>
            <time :datetime="cert.issue_date" class="font-mono text-xs text-muted-foreground shrink-0">{{ cert.year }}</time>
          </a>
        </li>
      </ul>

      <details class="group/creds space-y-3.5 pt-1">
        <summary class="ui-btn-secondary ui-btn-sm inline-flex select-none">
          <span class="group-open/creds:hidden">Show full education &amp; credentials (+{{ additional.length }} more)</span>
          <span class="hidden group-open/creds:inline">Show fewer credentials</span>
        </summary>

        <div class="space-y-3.5 pt-2 border-t border-line/60">
          <p class="text-xs text-muted-foreground">
            BTI Coursework: Software Engineering, Web Development, Algorithms,
            Database Systems &amp; Computer Networks.
          </p>
          <div class="flex items-start justify-between gap-4 pb-2 border-b border-line/40">
            <div>
              <h3 class="font-medium text-foreground">Baccalaureate (High School Diploma)</h3>
              <p class="text-muted-foreground">Kampong Speu High School</p>
              <p class="text-xs text-muted-foreground mt-1">
                MoEYS High School Diploma in Mathematics, Sciences, and Social Studies.
              </p>
            </div>
            <span class="font-mono text-xs text-muted-foreground shrink-0">
              <time datetime="2017">2017</time> &ndash; <time datetime="2020">2020</time>
            </span>
          </div>
          <ul class="space-y-0 list-none p-0 m-0">
            <li v-for="cert in additional" :key="cert.id" class="border-b border-line/40 last:border-b-0">
              <a
                :href="cert.url"
                target="_blank"
                rel="noopener noreferrer"
                :aria-label="`${cert.title} issued by ${cert.issuer} in ${cert.year} (opens in a new tab)`"
                class="flex items-baseline justify-between gap-4 py-1.5 text-muted-foreground hover:text-foreground transition-colors"
              >
                <span class="flex items-baseline gap-2 min-w-0">
                  <span class="text-foreground prose-link truncate">{{ cert.title }}</span>
                  <span class="text-xs text-muted-foreground shrink-0">({{ cert.issuer }})</span>
                </span>
                <time :datetime="cert.issue_date" class="font-mono text-xs text-muted-foreground shrink-0">{{ cert.year }}</time>
              </a>
            </li>
          </ul>
        </div>
      </details>

      <div class="pt-1 text-xs">
        <a
          href="https://www.credly.com/users/samithseu/badges/credly"
          target="_blank"
          rel="me noopener noreferrer"
          aria-label="View all verified skill badges on Credly (opens in a new tab)"
          class="prose-link"
        >
          View all on Credly <span aria-hidden="true">↗</span>
        </a>
      </div>
    </div>
  </section>
</template>
