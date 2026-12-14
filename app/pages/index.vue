<script lang="ts" setup>
useSeo({
  title: "Samith Seu — Web Developer",
  ogTitle: "Samith Seu - Website",
  description:
    "Web Developer specializing in crafting responsive, performant, and user-friendly web interfaces.",
  noPrefix: true,
});
</script>

<template>
  <div class="space-y-16 sm:space-y-20">
    <LazyHeader hydrate-never />
    <LazyAboutSection hydrate-never />
    <LazyProjectsSection hydrate-on-idle />
    <LazySkillsSection hydrate-never />
    <LazyCredentialsSection hydrate-never />
    <LazyContactSection hydrate-on-visible />
  </div>
</template>
