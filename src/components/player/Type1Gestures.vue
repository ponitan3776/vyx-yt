<template>
  <div ref="root" class="t1g">
    <template v-if="active">
      <div class="t1g-zone t1g-left" @pointerup="onTap(-1, $event)"></div>
      <div class="t1g-zone t1g-right" @pointerup="onTap(1, $event)"></div>

      <Transition name="t1g-fade">
        <div v-if="hint" :key="hint.key" class="t1g-hint" :class="hint.side < 0 ? 't1g-hint-left' : 't1g-hint-right'" aria-hidden="true">
          <AppIcon :name="hint.side < 0 ? 'chevrons-left' : 'chevrons-right'" :size="20" />{{ hint.seconds }}秒
        </div>
      </Transition>
    </template>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from "vue";
import AppIcon from "@/components/common/AppIcon.vue";
import { acquireController, releaseController } from "@/utils/ytIframeControl.js";
import { getPref, onPrefsChanged } from "@/services/storage/uiPrefs.js";

const root = ref(null);
const active = ref(false);
const hint = ref(null);
const skipSec = ref(getPref("skipSeconds") || 10);
const offPrefs = onPrefsChanged(() => {
  skipSec.value = getPref("skipSeconds") || 10;
});

let iframe = null;
let controller = null;
let pollTimer = null;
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
}

onMounted(() => {
  poll();
  pollTimer = setInterval(poll, 500);
});

onBeforeUnmount(() => {
  offPrefs();
  clearInterval(pollTimer);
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
.t1g-hint {
  position: absolute;
  display: flex;
  align-items: center;
  gap: 6px;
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
