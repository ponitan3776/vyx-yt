<template>
  <div class="autoplay-notification" role="status" aria-live="polite">
    <span class="notification-text">{{ message }}</span>
    <button type="button" class="notification-close" aria-label="通知を閉じる" @click="$emit('close')">
      <AppIcon name="x" :size="18" />
    </button>
  </div>
</template>

<script>
import AppIcon from "@/components/common/AppIcon.vue";

export default {
  name: "AutoplayNotification",
  components: { AppIcon },
  props: { message: { type: String, default: "" } },
};
</script>

<style scoped>
.autoplay-notification {
  position: fixed;
  bottom: 20px;
  right: 20px;
  background: var(--bg-secondary);
  color: var(--text-primary);
  padding: 16px 20px;
  border-radius: 8px;
  border: 1px solid var(--border-color);
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
  display: flex;
  align-items: center;
  gap: 16px;
  z-index: 1000;
  animation: slideIn 0.3s ease-out;
  max-width: 400px;
}

@keyframes slideIn {
  from { opacity: 0; transform: translateX(100px); }
  to { opacity: 1; transform: translateX(0); }
}

.notification-text {
  font-size: 0.95rem;
  line-height: 1.4;
  color: var(--text-primary);
}

.notification-close {
  display: grid;
  place-items: center;
  width: 36px;
  height: 36px;
  margin: -8px -8px -8px 0;
  background: none;
  border: none;
  border-radius: 50%;
  color: var(--text-secondary);
  cursor: pointer;
  padding: 0;
  flex-shrink: 0;
}
.notification-close:hover { color: var(--text-primary); }

@media (max-width: 789px) {
  .autoplay-notification {
    bottom: calc(76px + env(safe-area-inset-bottom, 0px));
    left: 12px;
    right: 12px;
    max-width: none;
    padding: 12px;
  }
  .notification-close { min-width: 44px; min-height: 44px; }
}
</style>
