<script lang="ts" setup>
withDefaults(
  defineProps<{
    id: string;
    classNames?: string;
  }>(),
  {
    classNames: "ui-eyebrow",
  },
);
</script>

<template>
  <h2 :id="id" :class="classNames">
    <slot />
  </h2>
</template>
