<script lang="ts" setup>
withDefaults(
  defineProps<{
    headline?: string;
    title?: string;
  }>(),
  {
    headline: "Web Developer",
    title: "Samith Seu",
  },
);
</script>

<template>
  <div
    class="w-full h-full bg-[#0a0a0a] text-[#ededed] flex flex-col justify-between p-20"
    style="font-family: &quot;Inter&quot;, sans-serif"
  >
    <div
      class="w-full flex items-center justify-between text-zinc-400 text-2xl"
      style="font-family: &quot;Geist Mono&quot;, monospace"
    >
      <span class="w-auto">samith.dev</span>
      <span class="w-auto">{{ headline }}</span>
    </div>

    <div class="w-full pb-2">
      <h1
        class="text-7xl font-semibold tracking-tight text-white leading-none m-0"
      >
        {{ title }}
      </h1>
    </div>
  </div>
</template>
