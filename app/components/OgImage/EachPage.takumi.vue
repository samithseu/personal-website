<script lang="ts" setup>
withDefaults(
  defineProps<{
    headline?: string;
    title?: string;
    desc?: string;
  }>(),
  {
    headline: "Web Developer",
    title: "Samith Seu",
    desc: "",
  },
);
</script>

<template>
  <div
    class="w-full h-full bg-[#0a0a0a] text-[#ededed] flex flex-col justify-between p-20"
    style="font-family: &quot;Inter&quot;, sans-serif"
  >
    <div
      class="flex items-center justify-between text-zinc-400 text-2xl"
      style="font-family: &quot;Geist Mono&quot;, monospace"
    >
      <span class="w-auto">samith.dev</span>
      <span class="w-auto">{{ headline }}</span>
    </div>

    <div class="w-full flex flex-col gap-5 py-4">
      <h1
        class="text-6xl font-semibold tracking-tight text-white leading-tight m-0"
      >
        {{ title }}
      </h1>
      <p
        v-if="desc"
        class="text-2xl text-zinc-400 leading-snug max-w-4xl m-0"
      >
        {{ desc }}
      </p>
    </div>

    <div
      class="w-full flex items-center justify-between text-zinc-500 text-lg border-t border-zinc-800 pt-6"
      style="font-family: &quot;Geist Mono&quot;, monospace"
    >
      <span class="w-auto">Vue · Nuxt · React · TypeScript</span>
      <span class="w-auto">Chbar Mon, KH</span>
    </div>
  </div>
</template>
