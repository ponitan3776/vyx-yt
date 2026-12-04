<template>
  <div class="vy-state" :class="`tone-${tone}`" :role="role || undefined">
    <span class="vy-state-icon" aria-hidden="true"><AppIcon :name="icon" :size="28" /></span>
    <p class="vy-state-title">{{ title }}</p>
    <p v-if="description" class="vy-state-desc">{{ description }}</p>
    <div v-if="$slots.default" class="vy-state-actions"><slot /></div>
  </div>
</template>

<script setup>
import AppIcon from "./AppIcon.vue";

defineProps({
  icon: { type: String, default: "inbox" },
  title: { type: String, required: true },
  description: { type: String, default: "" },
  tone: { type: String, default: "neutral" }, // neutral | error
  role: { type: String, default: "" },
});
</script>

<style scoped>
.vy-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--vy-space-2);
  padding: var(--vy-space-8) var(--vy-space-4);
  text-align: center;
  animation: vy-state-in var(--vy-dur-3) var(--vy-ease-out) both;
}
.vy-state-icon {
  display: grid;
  place-items: center;
  width: 64px;
  height: 64px;
  margin-bottom: var(--vy-space-2);
  border-radius: 50%;
  background: var(--bg-secondary);
  color: var(--text-secondary);
}
.tone-error .vy-state-icon {
  background: color-mix(in srgb, var(--danger) 12%, transparent);
  color: var(--danger-weak);
}
.vy-state-title { margin: 0; font-size: 1.05rem; font-weight: 700; color: var(--text-primary); }
.vy-state-desc { margin: 0; max-width: 34em; font-size: 0.92rem; line-height: 1.7; color: var(--text-secondary); }
.vy-state-actions { display: flex; flex-wrap: wrap; justify-content: center; gap: var(--vy-space-2); margin-top: var(--vy-space-3); }
@keyframes vy-state-in { from { opacity: 0; translate: 0 8px; } to { opacity: 1; translate: 0 0; } }
</style>
