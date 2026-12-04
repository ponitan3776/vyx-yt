<template>
  <ModalShell v-if="dialog" :key="dialog.id" :title="dialog.title" size="sm" @close="onClosed">
    <template #default>
      <p class="vy-confirm-message">{{ dialog.message }}</p>
    </template>
    <template #footer="{ close }">
      <button type="button" class="vy-confirm-btn is-cancel" data-autofocus @click="answer(false, close)">
        {{ dialog.cancelLabel }}
      </button>
      <button
        type="button"
        class="vy-confirm-btn is-ok"
        :class="{ 'is-danger': dialog.danger }"
        @click="answer(true, close)"
      >
        {{ dialog.confirmLabel }}
      </button>
    </template>
  </ModalShell>
</template>

<script setup>
import { onBeforeUnmount, ref } from "vue";
import ModalShell from "./ModalShell.vue";
import { settle, subscribeConfirm } from "@/utils/confirm.js";

const dialog = ref(null);
// 「いいえ」を既定のフォーカスにして、Enter 連打での誤削除を防ぐ
let pendingResult = false;
const off = subscribeConfirm((value) => {
  dialog.value = value;
});
onBeforeUnmount(off);

function answer(result, close) {
  pendingResult = result;
  close();
}
// ModalShell は退場アニメーション後に close を通知する。結果はここで確定する
function onClosed() {
  const result = pendingResult;
  pendingResult = false;
  settle(result);
}
</script>

<style scoped>
.vy-confirm-message {
  margin: 0;
  color: var(--text-secondary);
  font-size: 0.95rem;
  line-height: 1.7;
  white-space: pre-line;
}
.vy-confirm-btn {
  min-width: 96px;
  min-height: 44px;
  padding: 0 var(--vy-space-5);
  border: 0;
  border-radius: var(--vy-radius-pill);
  font: inherit;
  font-weight: 600;
  cursor: pointer;
}
.vy-confirm-btn.is-cancel {
  background: var(--hover-bg);
  color: var(--text-primary);
}
.vy-confirm-btn.is-ok {
  background: var(--accent-color);
  color: var(--on-accent);
}
.vy-confirm-btn.is-ok.is-danger {
  background: var(--danger);
  color: var(--danger-text);
}
@media (max-width: 600px) {
  .vy-confirm-btn { flex: 1; }
}
</style>
