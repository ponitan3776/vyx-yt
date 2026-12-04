<template>
  <div class="vy-toasts" aria-live="polite" role="status">
    <TransitionGroup name="vy-toast">
      <div v-for="t in items" :key="t.id" class="vy-toast" :class="`is-${t.kind}`" :role="t.kind === 'error' ? 'alert' : undefined" @click="dismiss(t.id)">
        <AppIcon v-if="iconFor(t.kind)" :name="iconFor(t.kind)" :size="18" />
        <span>{{ t.message }}</span>
      </div>
    </TransitionGroup>
  </div>
</template>

<script setup>
import { ref, onBeforeUnmount } from "vue";
import { subscribeToasts, dismissToast } from "@/utils/toast.js";
import AppIcon from "@/components/common/AppIcon.vue";

// 種類ごとのアイコン（色だけに頼らず、形でも伝える）
const iconFor = (kind) => ({ success: "check", error: "alert-circle" })[kind] || "";

const items = ref([]);
const off = subscribeToasts((list) => {
  items.value = list;
});
const dismiss = (id) => dismissToast(id);
onBeforeUnmount(off);
</script>

<style scoped>
.vy-toasts {
  position: fixed;
  right: 0;
  bottom: calc(96px + env(safe-area-inset-bottom, 0px));
  left: 0;
  z-index: 2000;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  pointer-events: none;
}
.vy-toast {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  max-width: min(420px, calc(100vw - 32px));
  padding: 12px 20px;
  border-radius: 999px;
  background: color-mix(in srgb, var(--text-primary) 92%, transparent);
  -webkit-backdrop-filter: blur(12px);
  backdrop-filter: blur(12px);
  box-shadow: var(--vy-shadow-3);
  color: var(--bg-primary);
  font-size: 0.9rem;
  font-weight: 600;
  pointer-events: auto;
}
.vy-toast.is-error { background: color-mix(in srgb, var(--danger) 92%, #000); color: var(--danger-text); }
.vy-toast-enter-active {
  transition: opacity var(--vy-dur-2) var(--vy-ease-out), transform var(--vy-dur-3) var(--vy-ease-out);
}
.vy-toast-leave-active {
  position: absolute;
  transition: opacity var(--vy-dur-2) ease-in, transform var(--vy-dur-2) ease-in;
}
.vy-toast-enter-from {
  opacity: 0;
  transform: translateY(14px) scale(0.96);
}
.vy-toast-leave-to {
  opacity: 0;
  transform: translateY(8px) scale(0.98);
}
.vy-toast-move {
  transition: transform var(--vy-dur-2) var(--vy-ease-out);
}
</style>
