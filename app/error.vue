<script lang="ts" setup>
import type { NuxtError } from "#app";

const props = defineProps<{
  error?: NuxtError;
}>();

const statusCode = computed(() => props.error?.statusCode ?? 500);
const statusMessage = computed(
  () =>
    props.error?.statusMessage ||
    props.error?.message ||
    "An unexpected error occurred",
);

useSeo({
  title: `Error ${statusCode.value}`,
  description: statusMessage.value,
  noPrefix: true,
});

const handleClearError = () => clearError({ redirect: "/" });
</script>

<template>
  <main
    class="w-full min-h-screen bg-paper text-foreground flex flex-col items-center justify-center px-6 text-center"
  >
    <div class="max-w-100 w-full space-y-4">
      <!-- Error code — mono eyebrow style -->
      <div class="ui-eyebrow">
        Error {{ statusCode }}
      </div>
      <h1 class="text-xl sm:text-2xl font-medium tracking-tight text-foreground">
        {{ statusMessage }}
      </h1>
      <div class="pt-4 flex justify-center">
        <!-- Tactile secondary button — same bevel physics as other triggers -->
        <button
          type="button"
          class="ui-btn-secondary"
          @click="handleClearError"
        >
          <span aria-hidden="true">←</span> Return to home
        </button>
      </div>
    </div>
  </main>
</template>
