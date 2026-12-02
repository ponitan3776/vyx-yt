<template>
  <Transition :css="false" @enter="onEnter" @leave="onLeave">
    <div v-if="mini" :key="mini.videoId" class="vy-mini" role="region" aria-label="ミニプレイヤー">
      <div ref="stage" class="vy-mini-stage" :style="stageStyle">
        <StreamPlayer
          :videoId="mini.videoId"
          :videoTitle="mini.title"
          :videoArtist="mini.artist"
          :videoThumbnail="mini.thumbnail"
          :streamType="mini.kind === '1' ? '1' : '2'"
          @ended="close"
        />
        <button type="button" class="vy-mini-hit" aria-label="元の動画ページに戻る" @click="expand"></button>
        <div class="vy-mini-progress" aria-hidden="true"><span :style="{ width: progress + '%' }"></span></div>
      </div>
      <div class="vy-mini-bar">
        <button type="button" class="vy-mini-btn" :aria-label="paused ? '再生' : '一時停止'" @click="togglePlay">
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path :d="paused ? 'M8 5v14l11-7z' : 'M6 5h4v14H6zm8 0h4v14h-4z'" fill="currentColor" />
          </svg>
        </button>
        <span class="vy-mini-title">{{ mini.title }}</span>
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
  </Transition>
</template>

<script setup>
import { ref, shallowRef, computed, watch, onBeforeUnmount } from "vue";
import { useRoute, useRouter } from "vue-router";
import StreamPlayer from "@/components/player/StreamPlayer.vue";
import { getState, subscribe, closeMini, setResume } from "@/services/playerSession.js";
import { acquireController, releaseController } from "@/utils/ytIframeControl.js";
import { setHero } from "@/utils/heroTransition.js";

const route = useRoute();
const router = useRouter();
const mini = shallowRef(getState().mini);
const stage = ref(null);
const paused = ref(false);
const progress = ref(0);
let timer = null;
let seeked = false;
let boundIframe = null;
let controller = null;

const unsubscribe = subscribe((state) => {
  mini.value = state.mini;
});

const stageStyle = computed(() =>
  mini.value?.thumbnail
    ? { backgroundImage: `url(${JSON.stringify(mini.value.thumbnail)})`, backgroundSize: "cover", backgroundPosition: "center" }
    : {},
);

function reducedMotion() {
  try {
    if (document.documentElement.dataset.vyMotion === "off") return true;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

function releaseIframe() {
  if (boundIframe) releaseController(boundIframe);
  boundIframe = null;
  controller = null;
}

// 再生方式（動画要素 / YouTube埋め込み）の違いを吸収する
function adapter() {
  const el = stage.value;
  if (!el) return null;
  if (mini.value?.kind === "1") {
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
      seekTo: (t) => c.seekTo(t),
    };
  }
  const v = el.querySelector("video");
  if (!v) return null;
  return {
    ready: v.readyState >= 1 && Number.isFinite(v.duration) && v.duration > 0,
    paused: v.paused,
    time: v.currentTime,
    duration: v.duration,
    play: () => v.play().catch(() => {}),
    pause: () => v.pause(),
    seekTo: (t) => {
      try {
        v.currentTime = t;
      } catch {}
    },
  };
}

// 新しく作った再生に、元ページの再生位置を1回だけ適用し、進捗とボタン表示を同期する
function tick() {
  const a = adapter();
  if (!a) return;
  paused.value = a.paused;
  if (!seeked && a.ready && mini.value) {
    seeked = true;
    const t = mini.value.time;
    if (t > 1 && t < a.duration - 2) {
      a.seekTo(t);
      a.play();
    }
  }
  progress.value = a.ready ? Math.min(100, (a.time / a.duration) * 100) : 0;
}

watch(
  mini,
  (value) => {
    clearInterval(timer);
    timer = null;
    seeked = false;
    progress.value = 0;
    paused.value = false;
    releaseIframe();
    if (value) timer = setInterval(tick, 250);
  },
  { immediate: true },
);

function saveResume() {
  const a = adapter();
  if (a && mini.value) setResume(mini.value.videoId, a.time);
}

function togglePlay() {
  const a = adapter();
  if (!a) return;
  if (a.paused) a.play();
  else a.pause();
  paused.value = !a.paused;
}

function expand() {
  if (!mini.value) return;
  const path = mini.value.watchPath;
  const rect = stage.value?.getBoundingClientRect();
  if (rect && mini.value.thumbnail) setHero({ src: mini.value.thumbnail, rect, radius: "14px" });
  saveResume();
  closeMini();
  router.push(path);
}

// 動画ページから縮む / ミニから消える動き
function onEnter(el, done) {
  const finish = () => done();
  if (!el.animate || reducedMotion()) return finish();
  const from = mini.value?.fromRect;
  const to = el.getBoundingClientRect();
  if (from && to.width > 0) {
    const scale = from.width / to.width;
    el.style.transformOrigin = "top left";
    el.animate(
      [
        { transform: `translate(${from.left - to.left}px, ${from.top - to.top}px) scale(${scale})`, opacity: 0.9 },
        { transform: "none", opacity: 1 },
      ],
      { duration: 420, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
    ).finished.then(() => {
      el.style.transformOrigin = "";
      finish();
    }, finish);
    return;
  }
  el.animate(
    [
      { opacity: 0, transform: "translateY(24px) scale(0.96)" },
      { opacity: 1, transform: "none" },
    ],
    { duration: 300, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)" },
  ).finished.then(finish, finish);
}

function onLeave(el, done) {
  if (!el.animate || reducedMotion()) return done();
  el.animate(
    [
      { opacity: 1, transform: "none" },
      { opacity: 0, transform: "translateY(20px) scale(0.96)" },
    ],
    { duration: 220, easing: "ease-in", fill: "forwards" },
  ).finished.then(() => done(), () => done());
}

function close() {
  closeMini();
}

// どこからでも動画ページへ移動したら、ミニプレイヤーを畳んで再生位置を引き継ぐ（二重再生を防ぐ）
watch(
  () => route.path,
  (path) => {
    if (path === "/watch" && mini.value) {
      saveResume();
      closeMini();
    }
  },
  { flush: "sync" },
);

onBeforeUnmount(() => {
  clearInterval(timer);
  releaseIframe();
  unsubscribe();
});
</script>

<style scoped>
.vy-mini {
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
.vy-mini-stage {
  position: relative;
  aspect-ratio: 16 / 9;
  overflow: hidden;
  background: #000;
}
.vy-mini-stage :deep(.video-wrapper),
.vy-mini-stage :deep(.player-surface),
.vy-mini-stage :deep(.video-container) {
  width: 100%;
  height: 100%;
  border-radius: 0;
  box-shadow: none;
}
/* ミニ表示では専用ボタンを使うので、通常のコントロールと光彩は隠す */
.vy-mini-stage :deep(.type2-controls),
.vy-mini-stage :deep(.ambient-light) {
  display: none !important;
}
.vy-mini-hit {
  position: absolute;
  inset: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}
.vy-mini-progress {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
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
@media (max-width: 789px) {
  .vy-mini {
    right: 12px;
    bottom: calc(76px + env(safe-area-inset-bottom, 0px));
    width: min(300px, calc(100vw - 24px));
  }
}
</style>
