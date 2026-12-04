<template>
  <EmptyState icon="alert-circle" tone="error" role="alert" :title="title" :description="message">
    <button v-if="retryable" type="button" class="vy-state-retry" :disabled="busy" @click="$emit('retry')">
      <AppIcon name="refresh" :size="18" :class="{ 'is-spinning': busy }" />
      <span>{{ busy ? "再試行中…" : retryLabel }}</span>
    </button>
    <slot />
  </EmptyState>
</template>

<script setup>
import AppIcon from "./AppIcon.vue";
import EmptyState from "./EmptyState.vue";

defineProps({
  title: { type: String, default: "読み込めませんでした" },
  message: { type: String, default: "" },
  retryable: { type: Boolean, default: true },
  retryLabel: { type: String, default: "もう一度試す" },
  busy: { type: Boolean, default: false },
});
defineEmits(["retry"]);
</script>

<style scoped>
.vy-state-retry {
  display: inline-flex;
  align-items: center;
  gap: var(--vy-space-2);
  min-height: 44px;
  padding: 0 var(--vy-space-5);
  border: 0;
  border-radius: var(--vy-radius-pill);
  background: var(--accent-color);
  color: var(--on-accent);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}
.is-spinning { animation: vy-state-spin 800ms linear infinite; }
@keyframes vy-state-spin { to { rotate: 360deg; } }
</style>
