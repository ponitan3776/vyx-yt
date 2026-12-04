<template>
  <Teleport to="body">
    <div
      v-if="session"
      ref="hostEl"
      class="vy-host"
      :class="`is-${mode}`"
      :role="mode === 'mini' ? 'region' : undefined"
      :aria-label="mode === 'mini' ? 'ミニプレイヤー' : undefined"
    >
      <div ref="stage" class="vy-host-stage">
        <StreamPlayer
          :key="session.videoId"
          :videoId="session.videoId"
          :videoTitle="session.title"
          :videoArtist="session.artist"
          :videoThumbnail="session.thumbnail"
          :streamType="session.streamType"
          @ended="onEnded"
          @play-autoplay-candidate="onCandidate"
          @autoplay-no-suitable-video="onNoSuitable"
        />
        <template v-if="mode === 'mini'">
          <button type="button" class="vy-mini-hit" aria-label="元の動画ページに戻る" @click="expand"></button>
          <div class="vy-mini-progress" aria-hidden="true"><span :style="{ width: progress + '%' }"></span></div>
        </template>
      </div>
      <div v-if="mode === 'mini'" class="vy-mini-bar">
        <button type="button" class="vy-mini-btn" :aria-label="paused ? '再生' : '一時停止'" @click="togglePlay">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path :d="paused ? 'M8 5v14l11-7z' : 'M6 5h4v14H6zm8 0h4v14h-4z'" fill="currentColor" />
          </svg>
        </button>
        <span class="vy-mini-title">{{ session.title }}</span>
        <button type="button" class="vy-mini-btn" aria-label="元のサイズに戻す" @click="expand">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M14 4h6v6M20 4l-7 7M10 20H4v-6M4 20l7-7" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
          </svg>
        </button>
        <button type="button" class="vy-mini-btn" aria-label="ミニプレイヤーを閉じる" @click="close">
          <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true">
            <path d="M6 6l12 12M18 6L6 18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
          </svg>
        </button>
      </div>
    </div>
  </Teleport>
</template>

<script setup>
import { ref, shallowRef, computed, watch, nextTick, onMounted, onBeforeUnmount } from "vue";
import { useRouter } from "vue-router";
import StreamPlayer from "@/components/player/StreamPlayer.vue";
import { getState, subscribe, closeSession } from "@/services/playerSession.js";
import { acquireController, releaseController } from "@/utils/ytIframeControl.js";

const router = useRouter();
const snap = shallowRef({ session: getState().session, mode: getState().mode, slot: getState().slot });
const unsubscribe = subscribe((s) => {
  snap.value = { session: s.session, mode: s.mode, slot: s.slot };
});
const session = computed(() => snap.value.session);
const mode = computed(() => snap.value.mode);

const hostEl = ref(null);
const stage = ref(null);
const paused = ref(false);
const progress = ref(0);

let animating = false;
let firstRect = null;
let boundIframe = null;
let controller = null;
let pollTimer = null;
let slotObserver = null;

function reducedMotion() {
  try {
    const root = document.documentElement.dataset;
    return root.vyMotion === "off" || root.vyReduce === "1";
  } catch {
    return false;
  }
}

/* ---------- 位置合わせ: 動画ページの枠に重ねる / ミニは CSS で右下 ---------- */
function layout() {
  const el = hostEl.value;
  if (!el || animating) return;
  if (mode.value !== "watch") {
    el.style.left = el.style.top = el.style.width = "";
    return;
  }
  const slot = snap.value.slot;
  if (!slot || !slot.isConnected) return;
  const r = slot.getBoundingClientRect();
  if (r.width < 10) return;
  const left = r.left + window.scrollX;
  const top = r.top + window.scrollY;
  el.style.left = `${left}px`;
  el.style.top = `${top}px`;
  el.style.width = `${r.width}px`;
  // 基準となる要素がずれていても合うように、実測して補正する
  const h = el.getBoundingClientRect();
  const dx = r.left - h.left;
  const dy = r.top - h.top;
  if (Math.abs(dx) > 0.5) el.style.left = `${left + dx}px`;
  if (Math.abs(dy) > 0.5) el.style.top = `${top + dy}px`;
  // 枠の高さをプレイヤーに合わせ、下の内容が重ならないようにする
  const height = el.offsetHeight;
  if (height && Math.abs(height - r.height) > 2) slot.style.height = `${height}px`;
}

function observeSlot() {
  if (slotObserver) slotObserver.disconnect();
  const slot = snap.value.slot;
  if (slot && typeof ResizeObserver === "function") {
    slotObserver = new ResizeObserver(layout);
    slotObserver.observe(slot);
  }
}

/* ---------- 場所が変わる時の滑らかな移動（FLIP） ---------- */
watch(
  () => snap.value.mode,
  (next, prev) => {
    const el = hostEl.value;
    firstRect = el && prev !== "hidden" ? el.getBoundingClientRect() : null;
  },
  { flush: "pre" },
);

watch(
  () => [snap.value.mode, snap.value.slot],
  async () => {
    await nextTick();
    observeSlot();
    const el = hostEl.value;
    if (!el) return;
    const first = firstRect;
    firstRect = null;
    layout();
    if (!first || !el.animate || reducedMotion()) return;
    const last = el.getBoundingClientRect();
    if (!last.width || !first.width) return;
    const scale = first.width / last.width;
    animating = true;
    const done = () => {
      animating = false;
      el.style.transformOrigin = "";
      layout();
    };
    el.style.transformOrigin = "0 0";
    el.animate(
      [
        { transform: `translate(${first.left - last.left}px, ${first.top - last.top}px) scale(${scale})` },
        { transform: "none" },
      ],
      { duration: 480, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
    ).finished.then(done, done);
  },
  { flush: "post" },
);

watch(hostEl, (el) => {
  if (el) nextTick(() => {
    layout();
    observeSlot();
  });
});

/* ---------- 再生方式（動画要素 / YouTube埋め込み）を問わない操作 ---------- */
function releaseIframe() {
  if (boundIframe) releaseController(boundIframe);
  boundIframe = null;
  controller = null;
}

function adapter() {
  const el = stage.value;
  if (!el) return null;
  const video = el.querySelector("video");
  if (video && el.querySelector(".type2-controls")) {
    return {
      ready: video.readyState >= 1 && Number.isFinite(video.duration) && video.duration > 0,
      paused: video.paused,
      time: video.currentTime,
      duration: video.duration,
      play: () => video.play().catch(() => {}),
      pause: () => video.pause(),
    };
  }
  const iframe = el.querySelector("iframe");
  if (!iframe) return null;
  if (iframe !== boundIframe) {
    releaseIframe();
    boundIframe = iframe;
    controller = acquireController(iframe);
  }
  const c = controller;
  return {
    ready: c.state.ready && c.state.duration > 0,
    paused: !c.isPlaying,
    time: c.state.currentTime,
    duration: c.state.duration,
    play: () => c.play(),
    pause: () => c.pause(),
  };
}

function tick() {
  if (mode.value !== "mini") return;
  const a = adapter();
  if (!a) return;
  paused.value = a.paused;
  progress.value = a.ready ? Math.min(100, (a.time / a.duration) * 100) : 0;
}

function startPolling() {
  stopPolling();
  pollTimer = setInterval(() => {
    tick();
    if (mode.value === "watch") layout();
  }, 250);
}
function stopPolling() {
  clearInterval(pollTimer);
  pollTimer = null;
}

watch(
  session,
  (value) => {
    if (value) startPolling();
    else {
      stopPolling();
      releaseIframe();
      progress.value = 0;
      paused.value = false;
    }
  },
  { immediate: true },
);

function togglePlay() {
  const a = adapter();
  if (!a) return;
  if (a.paused) a.play();
  else a.pause();
  paused.value = !a.paused;
}

function expand() {
  const s = session.value;
  if (s) router.push(s.watchPath || { path: "/watch", query: { v: s.videoId } });
}

function close() {
  closeSession();
}

/* ---------- 動画ページ側のハンドラへ中継（ミニ中は終了時に閉じる） ---------- */
function onEnded(payload) {
  const state = getState();
  if (state.mode === "watch") state.handlers?.onEnded?.(payload);
  else closeSession();
}
function onCandidate(payload) {
  getState().handlers?.onPlayAutoplayCandidate?.(payload);
}
function onNoSuitable() {
  getState().handlers?.onAutoplayNoSuitableVideo?.();
}

function onResize() {
  layout();
}

onMounted(() => window.addEventListener("resize", onResize));
onBeforeUnmount(() => {
  window.removeEventListener("resize", onResize);
  stopPolling();
  releaseIframe();
  if (slotObserver) slotObserver.disconnect();
  unsubscribe();
});
</script>

<style scoped>
.vy-host {
  z-index: 1; /* 動画ページの文字・関連動画より下（アンビエントライトの光の上に文字を描くため） */
  animation: vy-host-in 260ms ease-out backwards;
}
.vy-host.is-watch {
  position: absolute;
}
.vy-host.is-mini {
  position: fixed;
  right: 16px;
  bottom: calc(16px + env(safe-area-inset-bottom, 0px));
  z-index: 900;
  width: min(340px, calc(100vw - 32px));
  overflow: hidden;
  border: 1px solid var(--border-color);
  border-radius: 16px;
  background: var(--bg-primary);
  box-shadow: var(--vy-shadow-3);
}
@media (max-width: 789px) {
  .vy-host.is-mini {
    right: 12px;
    bottom: calc(76px + env(safe-area-inset-bottom, 0px));
    width: min(300px, calc(100vw - 24px));
  }
}
@media (min-width: 790px) and (max-width: 1366px) {
  .vy-host.is-mini {
    right: 24px;
    width: min(380px, 40vw);
  }
}
.vy-host-stage {
  position: relative;
}
.vy-host.is-mini .vy-host-stage {
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: #000;
}
.vy-mini-hit {
  position: absolute;
  inset: 0;
  z-index: 5;
  border: 0;
  background: transparent;
  cursor: pointer;
}
.vy-mini-progress {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 6;
  height: 3px;
  background: rgba(255, 255, 255, 0.25);
  pointer-events: none;
}
.vy-mini-progress span {
  display: block;
  height: 100%;
  background: var(--vy-brand, #f43f5e);
  transition: width 250ms linear;
}
.vy-mini-bar {
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 4px 6px;
  animation: vy-fade-in 300ms ease-out var(--vy-dur-1, 120ms) backwards;
}
.vy-mini-title {
  flex: 1;
  min-width: 0;
  padding: 0 6px;
  overflow: hidden;
  color: var(--text-primary);
  font-size: 0.85rem;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.vy-mini-btn {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  width: 44px;
  height: 44px;
  border: 0;
  border-radius: 50%;
  background: transparent;
  color: var(--text-primary);
  cursor: pointer;
}
@media (hover: hover) {
  .vy-mini-btn:hover {
    background: var(--hover-bg);
  }
}
@keyframes vy-host-in {
  from { opacity: 0; }
  to { opacity: 1; }
}
</style>

<style>
/* ミニ表示では、専用ボタンだけを残す。
   再生設定（自動再生・繰り返し・アンビエントライト）、通常の操作パネル、光彩、ジェスチャー層は出さない */
.vy-host.is-mini .type2-controls,
.vy-host.is-mini .ambient-light,
.vy-host.is-mini .settings-box,
.vy-host.is-mini .player-settings-toggle,
.vy-host.is-mini .player-settings-dialog,
.vy-host.is-mini .t1g {
  display: none !important;
}
.vy-host.is-mini .video-wrapper,
.vy-host.is-mini .player-surface,
.vy-host.is-mini .video-container {
  width: 100%;
  border-radius: 0;
  box-shadow: none;
}
</style>
