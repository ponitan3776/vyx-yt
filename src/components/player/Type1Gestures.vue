<template>
  <div ref="root" class="t1g">
    <template v-if="active">
      <div class="t1g-zone t1g-left" @pointerup="onTap(-1, $event)"></div>
      <div class="t1g-zone t1g-right" @pointerup="onTap(1, $event)"></div>

      <Transition name="t1g-fade">
        <button
          v-if="buttonsVisible"
          type="button"
          class="t1g-btn t1g-btn-left"
          
          :aria-label="`${skipSec}秒戻る`"
          @pointerup.stop="skip(-1)"
        >
          <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M12 5V1L7 6l5 5V7a6 6 0 1 1-6 6H4a8 8 0 1 0 8-8z" fill="currentColor" /></svg>
          <span>{{ skipSec }}</span>
        </button>
      </Transition>
      <Transition name="t1g-fade">
        <button
          v-if="buttonsVisible"
          type="button"
          class="t1g-btn t1g-btn-right"
          
          :aria-label="`${skipSec}秒進む`"
          @pointerup.stop="skip(1)"
        >
          <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M12 5V1l5 5-5 5V7a6 6 0 1 0 6 6h2a8 8 0 1 1-8-8z" fill="currentColor" /></svg>
          <span>{{ skipSec }}</span>
        </button>
      </Transition>

      <Transition name="t1g-fade">
        <button
          v-if="buttonsVisible"
          type="button"
          class="t1g-btn t1g-btn-center"
          aria-label="再生・一時停止"
          @pointerup.stop="togglePlay"
        >
          <svg viewBox="0 0 24 24" width="28" height="28" aria-hidden="true"><path d="M8 5v14l11-7z" fill="currentColor" /></svg>
        </button>
      </Transition>
      <Transition name="t1g-fade">
        <button
          v-if="buttonsVisible"
          type="button"
          class="t1g-fs"
          aria-label="全画面"
          @pointerup.stop="toggleFullscreen"
        >
          <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path d="M7 14H5v5h5v-2H7v-3zm-2-4h2V7h3V5H5v5zm12 7h-3v2h5v-5h-2v3zM14 5v2h3v3h2V5h-5z" fill="currentColor" /></svg>
        </button>
      </Transition>

      <Transition name="t1g-fade">
        <div v-if="hint" :key="hint.key" class="t1g-hint" :class="hint.side < 0 ? 't1g-hint-left' : 't1g-hint-right'" aria-hidden="true">
          {{ hint.side < 0 ? "⏪" : "⏩" }} {{ hint.seconds }}秒
        </div>
      </Transition>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from "vue";
import { acquireController, releaseController } from "@/utils/ytIframeControl.js";
import { getPref, onPrefsChanged } from "@/services/storage/uiPrefs.js";

const root = ref(null);
const active = ref(false);
const buttonsVisible = ref(false);
const hint = ref(null);
const skipSec = ref(getPref("skipSeconds") || 10);
const offPrefs = onPrefsChanged(() => {
  skipSec.value = getPref("skipSeconds") || 10;
});

let iframe = null;
let controller = null;
let pollTimer = null;
let buttonsTimer = null;
let hintTimer = null;
let lastTap = null;
let chain = null;
let hintKey = 0;
let total = 0;
const coarse = typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)").matches;

// iframe は再読み込みで入れ替わるため、定期的に探して付け替える
function poll() {
  const found = root.value?.parentElement?.querySelector("iframe") || null;
  if (found !== iframe) {
    if (iframe) releaseController(iframe);
    iframe = found;
    controller = iframe ? acquireController(iframe) : null;
  }
  // 再生位置を受け取れている時だけ、タップを受ける層を有効にする（効かないタップを奪わない）
  active.value = !!(coarse && controller && controller.state.ready);
}

function togglePlay() {
  if (!controller) return;
  if (controller.isPlaying) controller.pause();
  else controller.play();
  showButtons();
}

// YouTube側の操作バーはタップで呼び出せない場所があるため、全画面は私たちのボタンからも行えるようにする
function toggleFullscreen() {
  const target = root.value?.parentElement;
  if (!target) return;
  try {
    const current = document.fullscreenElement || document.webkitFullscreenElement;
    if (current) (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
    else (target.requestFullscreen || target.webkitRequestFullscreen)?.call(target);
  } catch {}
  showButtons();
}

function showButtons() {
  buttonsVisible.value = true;
  clearTimeout(buttonsTimer);
  buttonsTimer = setTimeout(() => (buttonsVisible.value = false), 3000);
}

function showHint(side) {
  clearTimeout(hintTimer);
  total = chain && chain.side === side ? total + skipSec.value : skipSec.value;
  hint.value = { side, seconds: total, key: ++hintKey };
  hintTimer = setTimeout(() => {
    hint.value = null;
    total = 0;
  }, 700);
}

function skip(side) {
  if (!controller) return;
  controller.seekBy(side * skipSec.value);
  showHint(side);
  chain = { side, time: Date.now() };
  showButtons();
}

function onTap(side, event) {
  if (event.pointerType === "mouse" && event.button !== 0) return;
  const now = Date.now();
  // 連続スキップ: ダブルタップの後は同じ側の1回タップでも続ける
  if (chain && chain.side === side && now - chain.time < 600) {
    lastTap = null;
    skip(side);
    return;
  }
  if (lastTap && lastTap.side === side && now - lastTap.time < 300) {
    lastTap = null;
    skip(side);
    return;
  }
  chain = null;
  lastTap = { side, time: now };
  showButtons();
}

onMounted(() => {
  poll();
  pollTimer = setInterval(poll, 500);
});

onBeforeUnmount(() => {
  offPrefs();
  clearInterval(pollTimer);
  clearTimeout(buttonsTimer);
  clearTimeout(hintTimer);
  if (iframe) releaseController(iframe);
  iframe = null;
  controller = null;
});
</script>

<style scoped>
.t1g {
  position: absolute;
  inset: 0;
  pointer-events: none;
}
/* 上部（タイトル）と下部（YouTubeの操作バー）、中央は埋め込み側にそのまま通す */
.t1g-zone {
  position: absolute;
  top: 14%;
  bottom: 24%;
  width: 30%;
  pointer-events: auto;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  user-select: none;
}
.t1g-left { left: 0; }
.t1g-right { right: 0; }
.t1g-btn {
  position: absolute;
  top: 50%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  margin-top: -32px;
  border: 0;
  border-radius: 50%;
  background: rgb(0 0 0 / 52%);
  color: #fff;
  font-size: 11px;
  font-weight: 700;
  pointer-events: auto;
  touch-action: manipulation;
}
.t1g-btn-center { left: 50%; margin-left: -32px; }
.t1g-fs {
  position: absolute;
  right: 10px;
  bottom: 28%;
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 50%;
  background: rgb(0 0 0 / 52%);
  color: #fff;
  pointer-events: auto;
  touch-action: manipulation;
}
.t1g-fs:active { scale: 0.92; }
.t1g-btn-left { left: 12%; }
.t1g-btn-right { right: 12%; }
.t1g-btn:active { scale: 0.92; }
.t1g-hint {
  position: absolute;
  top: 50%;
  padding: 10px 16px;
  border-radius: 999px;
  background: rgb(0 0 0 / 60%);
  color: #fff;
  font-size: 15px;
  font-weight: 700;
  transform: translateY(-50%);
  pointer-events: none;
}
.t1g-hint-left { left: 8%; }
.t1g-hint-right { right: 8%; }
.t1g-fade-enter-active { transition: opacity 120ms ease-out; }
.t1g-fade-leave-active { transition: opacity 250ms ease-in; }
.t1g-fade-enter-from,
.t1g-fade-leave-to { opacity: 0; }
</style>
