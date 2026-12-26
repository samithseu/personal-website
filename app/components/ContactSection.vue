<script lang="ts" setup>
const ALL_CONTACTS: readonly { name: string; label?: string; link?: string }[] = [
  { name: "GitHub", label: "samithseu", link: "https://github.com/samithseu" },
  { name: "LinkedIn", label: "samithseu", link: "https://linkedin.com/in/samithseu/" },
  { name: "X (Twitter)", label: "seumith", link: "https://x.com/seumith" },
  { name: "Telegram", label: "samithseu", link: "https://t.me/samithseu" },
  { name: "Email" },
  { name: "Resume", label: "resume.samith.dev", link: "https://resume.samith.dev" },
];
</script>

<template>
  <section id="contact" aria-labelledby="contact-heading" class="space-y-4 scroll-mt-20">
    <h2 id="contact-heading" class="ui-eyebrow">Contact</h2>
    <p class="text-sm text-muted-foreground leading-relaxed">My accounts on other platforms:</p>

    <ul class="space-y-0 text-xs sm:text-sm list-none p-0 m-0">
      <li
        v-for="contact in ALL_CONTACTS"
        :key="contact.name"
        class="flex items-center justify-between py-2 border-b border-line/50 last:border-b-0"
      >
        <span class="text-muted-foreground font-mono">{{ contact.name }}</span>
        <div class="flex items-center gap-2">
          <template v-if="contact.name === 'Email'">
            <a id="contact-email" href="mailto:contact@samith.dev" class="prose-link select-all">
              contact@samith.dev
            </a>
            <button
              type="button"
              command="--copy"
              commandfor="contact-email"
              data-copy-user="contact"
              data-copy-host="samith.dev"
              aria-label="Copy email address to clipboard"
              class="ui-btn-secondary ui-btn-sm font-mono min-w-14 text-center data-[copied=true]:text-success-ink data-[copied=true]:border-success data-[failed=true]:text-muted-foreground"
            >
              copy
            </button>
            <span class="sr-only" role="status" aria-live="polite"></span>
          </template>
          <a
            v-else
            :href="contact.link"
            target="_blank"
            rel="me noopener noreferrer"
            :aria-label="`${contact.name}: ${contact.label} (opens in a new tab)`"
            class="prose-link"
          >
            <span>{{ contact.label }}</span>
            <span class="text-xs" aria-hidden="true">↗</span>
          </a>
        </div>
      </li>
    </ul>
  </section>
</template>
