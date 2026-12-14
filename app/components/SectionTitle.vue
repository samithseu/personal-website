<script lang="ts" setup>
defineProps<{
  id: string;
}>();
</script>

<template>
  <h2 :id="id" class="ui-eyebrow">
    <slot />
  </h2>
</template>
