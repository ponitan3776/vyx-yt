<template>
  <div class="likes-container">
    <div class="likes-header">
      <h1>高く評価した動画</h1>
      <button
        v-if="videos.length > 0"
        type="button"
        class="vy-btn vy-btn-ghost"
        @click="onClear"
      >
        すべて解除
      </button>
    </div>

    <EmptyState
      v-if="videos.length === 0"
      icon="heart"
      title="まだいいねした動画はありません"
      description="動画ページの「いいね」を押すと、ここに保存されます。"
    />

    <TransitionGroup v-else name="vy-list" tag="ul" class="likes-grid">
      <li v-for="v in videos" :key="v.id" class="likes-card">
        <router-link :to="{ path: '/watch', query: { v: v.id } }" class="likes-thumb-link">
          <div class="likes-thumb">
            <img
              :src="thumbOf(v)"
              :alt="v.title"
              loading="lazy"
              decoding="async"
              @error="onImgError($event, v.id)"
            />
          </div>
        </router-link>
        <div class="likes-info">
          <router-link
            :to="{ path: '/watch', query: { v: v.id } }"
            class="likes-title"
          >
            {{ v.title }}
          </router-link>
          <div class="likes-meta">
            <span>{{ v.authorName }}</span>
            <span aria-hidden="true">・</span>
            <span>{{ formatDate(v.likedAt) }}にいいね</span>
          </div>
        </div>
        <button
          type="button"
          class="likes-remove vy-icon-btn"
          title="いいねを解除"
          aria-label="いいねを解除"
          @click="onRemove(v.id)"
        >
          <AppIcon name="x" :size="18" />
        </button>
      </li>
    </TransitionGroup>
  </div>
</template>

<script setup>
import { askConfirm } from "@/utils/confirm.js";
import { showToast } from "@/utils/toast.js";
import AppIcon from "@/components/common/AppIcon.vue";
import EmptyState from "@/components/common/EmptyState.vue";
import { thumbSrc } from "@/utils/imageQuality.js";
import { ref, onMounted, onBeforeUnmount } from "vue";
import {
  getLikedVideos,
  removeLike,
  clearLikes,
  onLikesChanged,
} from "@/services/storage/likesManager.js";
import { getPrimaryThumbnail } from "@/utils/formatters.js";

const videos = ref([]);
let off = null;

function reload() {
  videos.value = getLikedVideos();
}

function thumbOf(v) {
  return thumbSrc(v.thumbnail || getPrimaryThumbnail(v.id), 330);
}

function onImgError(event, id) {
  if (event.target.dataset.fallback) return;
  event.target.dataset.fallback = "1";
  event.target.src = getPrimaryThumbnail(id);
}

function formatDate(ts) {
  if (!ts) return "";
  const d = new Date(ts);
  return `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()}`;
}

function onRemove(id) {
  removeLike(id);
  reload();
}

async function onClear() {
  const ok = await askConfirm({
    title: "いいねをすべて解除",
    message: "いいねした動画をすべて解除しますか？\nこの操作は元に戻せません。",
    confirmLabel: "すべて解除",
    danger: true,
  });
  if (!ok) return;
  clearLikes();
  reload();
  showToast("いいねをすべて解除しました");
}

onMounted(() => {
  document.title = "高く評価した動画 - VYTUBE";
  reload();
  off = onLikesChanged(reload);
});

onBeforeUnmount(() => {
  if (off) off();
});
</script>

<style scoped>
.likes-container {
  max-width: 1280px;
  margin: 0 auto;
  padding: var(--vy-space-4) var(--vy-space-4) var(--vy-space-8);
}
.likes-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--vy-space-3);
  margin-bottom: var(--vy-space-4);
}
.likes-header h1 {
  margin: 0;
  font-size: 1.4rem;
  color: var(--text-primary);
}
.likes-empty {
  padding: var(--vy-space-8) 0;
  text-align: center;
  color: var(--text-secondary);
  line-height: 1.8;
}
.likes-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: var(--vy-space-5) var(--vy-space-4);
  margin: 0;
  padding: 0;
  list-style: none;
}
.likes-card {
  position: relative;
  min-width: 0;
}
.likes-thumb {
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: var(--vy-radius-md);
  background: var(--bg-secondary);
  box-shadow: var(--vy-shadow-1);
  transition: transform var(--vy-dur-2) var(--vy-ease-out),
    box-shadow var(--vy-dur-2) var(--vy-ease-out);
}
.likes-thumb img {
  width: 100%;
  height: 100%;
  object-fit: cover;
  display: block;
}
@media (hover: hover) {
  .likes-card:hover .likes-thumb {
    transform: translateY(-2px);
    box-shadow: var(--vy-shadow-2);
  }
}
.likes-card:active .likes-thumb {
  transform: scale(0.985);
}
.likes-info {
  padding: var(--vy-space-2) 36px 0 2px;
}
.likes-title {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  color: var(--text-primary);
  font-weight: 600;
  line-height: 1.4;
  text-decoration: none;
}
.likes-meta {
  margin-top: 2px;
  color: var(--text-secondary);
  font-size: 0.82rem;
}
.likes-remove {
  position: absolute;
  right: 0;
  bottom: 0;
}
@media (max-width: 600px) {
  .likes-container {
    padding: var(--vy-space-3) 0 var(--vy-space-8);
  }
  .likes-header,
  .likes-info {
    padding-left: var(--vy-space-3);
  }
  .likes-grid {
    grid-template-columns: 1fr;
    gap: var(--vy-space-5);
  }
  .likes-thumb {
    border-radius: 0;
  }
  .likes-info {
    padding-right: 48px;
  }
}
</style>
