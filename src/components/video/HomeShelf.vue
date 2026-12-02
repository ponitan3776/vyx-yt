<template>
  <section class="shelf" :aria-label="title">
    <h2 class="shelf-title">{{ title }}</h2>
    <ul class="shelf-row">
      <li v-for="v in videos" :key="v.id" class="shelf-card">
        <router-link :to="{ path: '/watch', query: { v: v.id } }" class="shelf-thumb-link">
          <div class="shelf-thumb">
            <img
              :src="thumbSrc(v)"
              :alt="v.title"
              loading="lazy"
              decoding="async"
              fetchpriority="low"
              @error="onImgError($event, v.id)"
            />
          </div>
        </router-link>
        <router-link :to="{ path: '/watch', query: { v: v.id } }" class="shelf-video-title">
          {{ v.title }}
        </router-link>
        <router-link
          v-if="v.channelId"
          :to="`/channel/${v.channelId}`"
          class="shelf-channel"
        >
          {{ v.channel }}
        </router-link>
        <span v-else class="shelf-channel">{{ v.channel }}</span>
      </li>
    </ul>
  </section>
</template>

<script setup>
import { getPrimaryThumbnail } from "@/utils/formatters.js";
import { hqThumb, currentDpr } from "@/utils/imageQuality.js";
import { getPref } from "@/services/storage/uiPrefs.js";

function thumbSrc(v) {
  const width = window.innerWidth < 540 ? window.innerWidth * 0.72 : 300;
  return hqThumb(v.thumb || getPrimaryThumbnail(v.id), width, { quality: getPref("imageQuality"), dpr: currentDpr() });
}

defineProps({
  title: { type: String, required: true },
  videos: { type: Array, required: true },
});

function onImgError(event, id) {
  if (event.target.dataset.fallback) return;
  event.target.dataset.fallback = "1";
  event.target.src = getPrimaryThumbnail(id);
}
</script>

<style scoped>
.shelf {
  margin: 0 0 var(--vy-space-5);
}
.shelf-title {
  margin: 0 0 var(--vy-space-3) var(--vy-space-3);
  font-size: 1.15rem;
  color: var(--text-primary);
}
.shelf-row {
  display: flex;
  gap: var(--vy-space-4);
  margin: 0;
  padding: 0 var(--vy-space-3) var(--vy-space-2);
  list-style: none;
  overflow-x: auto;
  scroll-snap-type: x proximity;
  overscroll-behavior-x: contain;
  scrollbar-width: none;
  -webkit-overflow-scrolling: touch;
}
.shelf-row::-webkit-scrollbar {
  display: none;
}
.shelf-card {
  flex: 0 0 clamp(220px, 28vw, 300px);
  min-width: 0;
  scroll-snap-align: start;
}
.shelf-thumb {
  aspect-ratio: 16 / 9;
  overflow: hidden;
  border-radius: var(--vy-radius-md);
  background: var(--bg-secondary);
  box-shadow: var(--vy-shadow-1);
  transition: transform var(--vy-dur-2) var(--vy-ease-out),
    box-shadow var(--vy-dur-2) var(--vy-ease-out);
}
.shelf-thumb img {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}
@media (hover: hover) {
  .shelf-card:hover .shelf-thumb {
    transform: translateY(-2px);
    box-shadow: var(--vy-shadow-2);
  }
}
.shelf-card:active .shelf-thumb {
  transform: scale(0.985);
}
.shelf-video-title {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  margin-top: var(--vy-space-2);
  color: var(--text-primary);
  font-weight: 600;
  line-height: 1.4;
  text-decoration: none;
}
.shelf-channel {
  display: block;
  margin-top: 2px;
  overflow: hidden;
  color: var(--text-secondary);
  font-size: 0.82rem;
  text-overflow: ellipsis;
  white-space: nowrap;
  text-decoration: none;
}
@media (max-width: 600px) {
  .shelf-card {
    flex-basis: 72vw;
  }
}
@media (min-width: 768px) and (max-width: 1180px) {
  .shelf-card {
    flex-basis: clamp(240px, 30vw, 320px);
  }
}
</style>
