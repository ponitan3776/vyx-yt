<template>
  <Teleport to="body">
    <div class="vy-modal-root" :class="{ 'is-closing': closing }" @keydown="onRootKeydown">
      <div class="vy-modal-backdrop" aria-hidden="true" @click="onBackdropClick"></div>
      <div
        ref="dialogEl"
        class="vy-modal"
        :class="`size-${size}`"
        role="dialog"
        aria-modal="true"
        :aria-label="title ? undefined : label || undefined"
        :aria-labelledby="title ? titleId : undefined"
        tabindex="-1"
      >
        <div class="vy-modal-grabber" aria-hidden="true"></div>
        <header v-if="title" class="vy-modal-header">
          <h2 :id="titleId" class="vy-modal-title">{{ title }}</h2>
          <button type="button" class="vy-modal-close" aria-label="閉じる" @click="requestClose">
            <AppIcon name="x" :size="20" />
          </button>
        </header>
        <div class="vy-modal-body">
          <slot :close="requestClose" />
        </div>
        <footer v-if="$slots.footer" class="vy-modal-footer">
          <slot name="footer" :close="requestClose" />
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<script>
// 開いているモーダルの積み重ね（Esc は一番上だけが受け取る）と、背景スクロール固定の参照カウント
const stack = [];
let lockCount = 0;
let savedOverflow = "";
let savedGutter = "";

function lockScroll() {
  if (lockCount++ > 0) return;
  const root = document.documentElement;
  savedOverflow = root.style.overflow;
  savedGutter = root.style.scrollbarGutter;
  // scrollbar-gutter で、スクロールバーが消えてもレイアウトが横にずれないようにする
  root.style.scrollbarGutter = "stable";
  root.style.overflow = "hidden";
}
function unlockScroll() {
  if (lockCount === 0 || --lockCount > 0) return;
  const root = document.documentElement;
  root.style.overflow = savedOverflow;
  root.style.scrollbarGutter = savedGutter;
}
</script>

<script setup>
import { nextTick, onBeforeUnmount, onMounted, ref, useId } from "vue";
import AppIcon from "./AppIcon.vue";

const props = defineProps({
  /** 見出し。指定するとヘッダーと閉じるボタンを表示する */
  title: { type: String, default: "" },
  /** 見出しを出さない場合の読み上げ用ラベル */
  label: { type: String, default: "" },
  size: { type: String, default: "md" }, // sm | md | lg | xl
  closeOnBackdrop: { type: Boolean, default: true },
});
const emit = defineEmits(["close"]);

const titleId = `vy-modal-title-${useId()}`;
const dialogEl = ref(null);
const closing = ref(false);
const token = {};
let previouslyFocused = null;
let closeTimer = 0;

const CLOSE_MS = 170;
const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function motionIsOff() {
  try {
    return document.documentElement.dataset.vyMotion === "off";
  } catch {
    return false;
  }
}

function requestClose() {
  if (closing.value) return;
  closing.value = true;
  // 退場アニメーションを見せてから親へ通知する（アニメーション無効時は即時）
  closeTimer = window.setTimeout(() => emit("close"), motionIsOff() ? 0 : CLOSE_MS);
}

function onBackdropClick() {
  if (props.closeOnBackdrop) requestClose();
}

function focusables() {
  return Array.from(dialogEl.value?.querySelectorAll(FOCUSABLE) || []).filter(
    (el) => el.offsetParent !== null || el === document.activeElement,
  );
}

function onRootKeydown(event) {
  if (event.key !== "Tab") return;
  const items = focusables();
  if (!items.length) {
    event.preventDefault();
    dialogEl.value?.focus();
    return;
  }
  const first = items[0];
  const last = items[items.length - 1];
  const active = document.activeElement;
  if (event.shiftKey && (active === first || active === dialogEl.value)) {
    event.preventDefault();
    last.focus();
  } else if (!event.shiftKey && active === last) {
    event.preventDefault();
    first.focus();
  }
}

function onWindowKeydown(event) {
  if (event.key !== "Escape" || stack[stack.length - 1] !== token) return;
  // 背面のページ側の Esc 処理（ドロップダウンを閉じる等）へは渡さない
  event.stopPropagation();
  event.preventDefault();
  requestClose();
}

onMounted(() => {
  previouslyFocused = document.activeElement;
  stack.push(token);
  lockScroll();
  window.addEventListener("keydown", onWindowKeydown, true);
  nextTick(() => {
    const el = dialogEl.value;
    if (!el) return;
    let coarse = false;
    try {
      coarse = window.matchMedia("(pointer: coarse)").matches;
    } catch {}
    // タッチ端末では入力欄を自動フォーカスせず（キーボードが突然出ないよう）、枠だけにフォーカスする
    const target = coarse ? null : el.querySelector("[data-autofocus]") || el.querySelector(FOCUSABLE);
    (target || el).focus({ preventScroll: true });
  });
});

onBeforeUnmount(() => {
  clearTimeout(closeTimer);
  window.removeEventListener("keydown", onWindowKeydown, true);
  const index = stack.indexOf(token);
  if (index >= 0) stack.splice(index, 1);
  unlockScroll();
  try {
    if (previouslyFocused && document.contains(previouslyFocused)) {
      previouslyFocused.focus({ preventScroll: true });
    }
  } catch {}
});

defineExpose({ requestClose });
</script>

<style scoped>
.vy-modal-root {
  position: fixed;
  inset: 0;
  z-index: 1900;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: var(--vy-space-4);
  box-sizing: border-box;
}
.vy-modal-backdrop {
  position: absolute;
  inset: 0;
  background: rgb(0 0 0 / 48%);
  -webkit-backdrop-filter: blur(3px);
  backdrop-filter: blur(3px);
  animation: vy-modal-fade var(--vy-dur-2) ease both;
}
.vy-modal {
  position: relative;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  width: 100%;
  max-width: 440px;
  max-height: min(80vh, 680px);
  max-height: min(80dvh, 680px);
  border: 1px solid var(--border-color);
  border-radius: var(--vy-radius-lg);
  background: var(--bg-primary);
  box-shadow: var(--vy-shadow-3);
  color: var(--text-primary);
  outline: none;
  animation: vy-modal-in var(--vy-dur-3) var(--vy-ease-out) both;
}
.vy-modal.size-sm { max-width: 360px; }
.vy-modal.size-lg { max-width: 560px; }
.vy-modal.size-xl { max-width: 900px; }

.vy-modal-grabber { display: none; }
.vy-modal-header {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: var(--vy-space-3);
  padding: var(--vy-space-3) var(--vy-space-2) var(--vy-space-3) var(--vy-space-5);
}
.vy-modal-title { margin: 0; font-size: 1.1rem; font-weight: 700; line-height: 1.4; }
.vy-modal-close {
  display: grid;
  flex: none;
  place-items: center;
  width: var(--vy-tap);
  height: var(--vy-tap);
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--text-secondary);
  cursor: pointer;
}
@media (hover: hover) {
  .vy-modal-close:hover { background: var(--hover-bg); color: var(--text-primary); }
}
.vy-modal-body {
  flex: 1 1 auto;
  min-height: 0;
  padding: 0 var(--vy-space-5) var(--vy-space-5);
  overflow-y: auto;
  overscroll-behavior: contain;
}
.vy-modal-header + .vy-modal-body { padding-top: 0; }
.vy-modal-footer {
  display: flex;
  flex: none;
  justify-content: flex-end;
  gap: var(--vy-space-2);
  padding: var(--vy-space-3) var(--vy-space-5) var(--vy-space-5);
}

/* 退場 */
.is-closing .vy-modal-backdrop { animation: vy-modal-fade-out 150ms ease both; }
.is-closing .vy-modal { animation: vy-modal-out 150ms var(--vy-ease-in-out) both; }

/* スマホ: 下から出るシート（親指で届き、閉じるボタンも押しやすい） */
@media (max-width: 600px) {
  .vy-modal-root { align-items: flex-end; padding: 0; }
  .vy-modal {
    max-width: none;
    max-height: 88vh;
    max-height: 88dvh;
    border-right: 0;
    border-bottom: 0;
    border-left: 0;
    border-radius: var(--vy-radius-lg) var(--vy-radius-lg) 0 0;
    padding-bottom: var(--vy-safe-bottom);
    animation-name: vy-modal-sheet-in;
  }
  .vy-modal.size-sm, .vy-modal.size-lg, .vy-modal.size-xl { max-width: none; }
  .vy-modal-grabber {
    display: block;
    flex: none;
    width: 36px;
    height: 4px;
    margin: 8px auto 0;
    border-radius: 2px;
    background: var(--border-color);
  }
  .is-closing .vy-modal { animation-name: vy-modal-sheet-out; }
}

@keyframes vy-modal-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes vy-modal-fade-out { from { opacity: 1; } to { opacity: 0; } }
@keyframes vy-modal-in {
  from { opacity: 0; scale: 0.96; translate: 0 10px; }
  to { opacity: 1; scale: 1; translate: 0 0; }
}
@keyframes vy-modal-out {
  from { opacity: 1; scale: 1; translate: 0 0; }
  to { opacity: 0; scale: 0.98; translate: 0 6px; }
}
@keyframes vy-modal-sheet-in { from { translate: 0 100%; } to { translate: 0 0; } }
@keyframes vy-modal-sheet-out { from { translate: 0 0; } to { translate: 0 100%; } }
</style>
