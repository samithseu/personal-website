<template>
  <section
    id="skills"
    aria-labelledby="skills-heading"
    class="space-y-4 scroll-mt-20"
  >
    <SectionTitle id="skills-heading">Technologies</SectionTitle>

    <dl class="space-y-3 text-xs sm:text-sm m-0">
      <div class="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-1 sm:gap-4">
        <dt class="font-mono text-muted-foreground">Frontend</dt>
        <dd class="text-foreground m-0">
          Vue.js, Nuxt 4, React, TypeScript, Tailwind CSS, HTML5 / CSS3
        </dd>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-1 sm:gap-4">
        <dt class="font-mono text-muted-foreground">Backend &amp; DB</dt>
        <dd class="text-foreground m-0">
          Node.js, Laravel (PHP), REST APIs, PostgreSQL, Supabase
        </dd>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-[120px_1fr] gap-1 sm:gap-4">
        <dt class="font-mono text-muted-foreground">Platforms</dt>
        <dd class="text-foreground m-0">
          Git, GitHub, Docker, Vercel, Cloudflare, Figma
        </dd>
      </div>
    </dl>
  </section>
</template>
