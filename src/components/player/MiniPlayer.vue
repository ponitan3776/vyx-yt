<template>
  <Transition name="vy-mini">
    <div v-if="mini" :key="mini.videoId" class="vy-mini" role="region" aria-label="ミニプレイヤー">
      <div ref="stage" class="vy-mini-stage">
        <StreamPlayer
          :videoId="mini.videoId"
          :videoTitle="mini.title"
          :videoArtist="mini.artist"
          :videoThumbnail="mini.thumbnail"
          streamType="2"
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
import { ref, shallowRef, watch, onBeforeUnmount } from "vue";
import { useRoute, useRouter } from "vue-router";
import StreamPlayer from "@/components/player/StreamPlayer.vue";
import { getState, subscribe, closeMini, setResume } from "@/services/playerSession.js";

const route = useRoute();
const router = useRouter();
const mini = shallowRef(getState().mini);
const stage = ref(null);
const paused = ref(false);
const progress = ref(0);
let timer = null;
let seeked = false;

const unsubscribe = subscribe((state) => {
  mini.value = state.mini;
});

function findVideo() {
  return stage.value?.querySelector("video") || null;
}

// 新しく作った再生に、元ページの再生位置を1回だけ適用し、進捗とボタン表示を同期する
function tick() {
  const video = findVideo();
  if (!video) return;
  paused.value = video.paused;
  const ready = video.readyState >= 1 && Number.isFinite(video.duration) && video.duration > 0;
  if (!seeked && ready && mini.value) {
    seeked = true;
    const t = mini.value.time;
    if (t > 1 && t < video.duration - 2) {
      try {
        video.currentTime = t;
      } catch {}
    }
  }
  progress.value = ready ? Math.min(100, (video.currentTime / video.duration) * 100) : 0;
}

watch(
  mini,
  (value) => {
    clearInterval(timer);
    timer = null;
    seeked = false;
    progress.value = 0;
    paused.value = false;
    if (value) timer = setInterval(tick, 250);
  },
  { immediate: true },
);

function saveResume() {
  const video = findVideo();
  if (video && mini.value) setResume(mini.value.videoId, video.currentTime);
}

function togglePlay() {
  const video = findVideo();
  if (!video) return;
  if (video.paused) video.play().catch(() => {});
  else video.pause();
  tick();
}

function expand() {
  if (!mini.value) return;
  const path = mini.value.watchPath;
  saveResume();
  closeMini();
  router.push(path);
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
.vy-mini-enter-active,
.vy-mini-leave-active {
  transition: opacity var(--vy-dur-3) var(--vy-ease-out), transform var(--vy-dur-3) var(--vy-ease-out);
}
.vy-mini-enter-from,
.vy-mini-leave-to {
  opacity: 0;
  transform: translateY(24px) scale(0.96);
}
@media (max-width: 789px) {
  .vy-mini {
    right: 12px;
    bottom: calc(76px + env(safe-area-inset-bottom, 0px));
    width: min(300px, calc(100vw - 24px));
  }
}
</style>
