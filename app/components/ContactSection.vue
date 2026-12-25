<script lang="ts" setup>
type ContactEntry = {
  name: string;
  label: string;
  link: string;
  external: boolean;
};

const ALL_CONTACTS: readonly ContactEntry[] = [
  {
    name: "GitHub",
    label: "samithseu",
    link: "https://github.com/samithseu",
    external: true,
  },
  {
    name: "LinkedIn",
    label: "samithseu",
    link: "https://linkedin.com/in/samithseu/",
    external: true,
  },
  {
    name: "X (Twitter)",
    label: "seumith",
    link: "https://x.com/seumith",
    external: true,
  },
  {
    name: "Telegram",
    label: "samithseu",
    link: "https://t.me/samithseu",
    external: true,
  },
  {
    name: "Email",
    label: "contact@samith.dev",
    link: "mailto:contact@samith.dev",
    external: false,
  },
  {
    name: "Resume",
    label: "resume.samith.dev",
    link: "https://resume.samith.dev",
    external: true,
  },
];
</script>

<template>
  <!-- Connect / Contact Section -->
  <section
    id="contact"
    aria-labelledby="contact-heading"
    class="space-y-4 scroll-mt-20"
  >
    <SectionTitle id="contact-heading">Contact</SectionTitle>

    <p class="text-sm text-muted-foreground leading-relaxed">
      My accounts on other platforms:
    </p>

    <ul class="space-y-0 text-xs sm:text-sm list-none p-0 m-0">
      <li
        v-for="contact in ALL_CONTACTS"
        :key="contact.name"
        class="flex items-center justify-between py-2 border-b border-line/50 last:border-b-0"
      >
        <span class="text-muted-foreground font-mono">{{ contact.name }}</span>
        <div class="flex items-center gap-2">
          <div
            v-if="contact.name === 'Email'"
            class="inline-flex items-center justify-end min-w-44"
          >
            <a
              data-email-link
              data-email-user="contact"
              data-email-host="samith.dev"
              class="prose-link select-all"
            >
              contact [at] samith.dev
            </a>
          </div>
          <a
            v-else
            :href="contact.link"
            :target="contact.external ? '_blank' : undefined"
            :rel="contact.external ? 'me noopener noreferrer' : undefined"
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
          </a>
          <!-- Tactile email copy button with bevel physics and success feedback -->
          <button
            v-if="contact.name === 'Email'"
            type="button"
            data-copy-email
            aria-label="Copy email address to clipboard"
            class="ui-btn-secondary ui-btn-sm font-mono min-w-14 text-center data-[copied=true]:text-success-ink data-[copied=true]:border-success"
          >
            copy
          </button>
          <span
            v-if="contact.name === 'Email'"
            data-copy-status
            class="sr-only"
            role="status"
            aria-live="polite"
          ></span>
        </div>
      </li>
    </ul>
  </section>
</template>
