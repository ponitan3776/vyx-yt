<template>
  <div class="subscriptions-container">
    <h1 style="margin-block-start: 5px; margin-block-end: 8px;">登録チャンネル</h1>

    <div class="subs-topbar">
      <div
        class="subs-item special"
        :class="{ active: active === 'new' }"
        role="button"
        tabindex="0"
        :aria-pressed="active === 'new'"
        @click="selectNewest"
        @keydown.enter.prevent="selectNewest"
        @keydown.space.prevent="selectNewest"
      >
        <div class="name special-label">新しい順</div>
      </div>

      <div v-for="s in subscriptions" :key="s.id" class="subs-cell">
        <div
          class="subs-item"
          :class="{ active: active === s.id }"
          role="button"
          tabindex="0"
          :aria-pressed="active === s.id"
          title="右クリックでも登録を解除できます"
          @click="selectChannel(s)"
          @keydown.enter.prevent="selectChannel(s)"
          @keydown.space.prevent="selectChannel(s)"
          @contextmenu.prevent="remove(s.id)"
        >
          <img v-if="s.icon" :src="iconSrc(s.icon, 72)" class="round-icon" alt="" />
          <div v-else class="round-icon fallback"></div>
          <div class="name">{{ s.name }}</div>
        </div>
        <button
          v-if="active === s.id"
          type="button"
          class="subs-remove"
          :aria-label="`${s.name}の登録を解除`"
          @click="remove(s.id)"
        >
          <AppIcon name="x" :size="14" :stroke-width="2.5" />
        </button>
      </div>
    </div>

    <div class="subs-content">
      <ChannelView v-if="selectedChannelId" :channel-id="selectedChannelId" />
      <Playlist v-else-if="selectedPlaylistId" :playlist-id="selectedPlaylistId" />
      <EmptyState
        v-else
        icon="user"
        title="登録チャンネルはまだありません"
        description="動画の視聴ページやチャンネルページで登録すると、ここに表示されます。"
      />
    </div>
  </div>
</template>

<script setup>
import { iconSrc } from "@/utils/imageQuality.js";
import { ref, onMounted, onUnmounted } from 'vue';
import Playlist from '@/components/playlist/Playlist.vue';
import ChannelView from '@/views/ChannelView.vue';
import subscriptionManager from '@/services/storage/subscriptionManager.js';
import AppIcon from "@/components/common/AppIcon.vue";
import EmptyState from "@/components/common/EmptyState.vue";
import { askConfirm } from "@/utils/confirm.js";
import { showToast } from "@/utils/toast.js";

const subscriptions = ref([]);
const selectedPlaylistId = ref('');
const selectedChannelId = ref('');
const active = ref('');

function load() {
  subscriptions.value = subscriptionManager.getSubscriptions();
}

function onSubscriptionsChanged() {
  load();
  // if the '新しい順' view is active, refresh it to reflect new order
  if (active.value === 'new') {
    selectNewest();
  }
}

function selectNewest() {
  selectedChannelId.value = '';
  const list = [...subscriptions.value].sort((a,b) => b.addedAt - a.addedAt).map(s => s.id);
  if (!list.length) {
    selectedPlaylistId.value = '';
    active.value = '';
    return;
  }
  selectedPlaylistId.value = list.join('====');
  active.value = 'new';
}

function selectChannel(s) {
  selectedChannelId.value = s.id;
  selectedPlaylistId.value = '';
  active.value = s.id;
}

async function remove(id) {
  const ok = await askConfirm({
    title: "チャンネル登録を解除",
    message: "このチャンネルの登録を解除しますか？",
    confirmLabel: "解除",
    danger: true,
  });
  if (!ok) return;
  subscriptionManager.removeSubscription(id);
  load();
  showToast("登録を解除しました");
  if (active.value === id) {
    selectedPlaylistId.value = '';
    selectedChannelId.value = '';
    active.value = '';
  }
}

onMounted(() => {
  load();
  // Automatically show 新しい順 when opening the page
  selectNewest();
  window.addEventListener('subscriptions-changed', onSubscriptionsChanged);
});

onUnmounted(() => {
  window.removeEventListener('subscriptions-changed', onSubscriptionsChanged);
});
</script>

<style scoped>
.subscriptions-container {
  padding: 24px;
}

.subs-topbar {
  padding-top: 3px;
  display: flex;
  gap: 12px;
  overflow-x: auto;
  padding-bottom: 3px;
  margin-bottom: 0px;
}

.subs-cell {
  position: relative;
  flex: 0 0 auto;
}

.subs-remove {
  position: absolute;
  top: 2px;
  right: 2px;
  z-index: 1;
  display: grid;
  place-items: center;
  width: 28px;
  height: 28px;
  border: 1px solid var(--border-color);
  border-radius: 50%;
  padding: 0;
  background: var(--bg-primary);
  color: var(--text-secondary);
  box-shadow: var(--vy-shadow-1);
  cursor: pointer;
  animation: subs-remove-in var(--vy-dur-2, 200ms) var(--vy-ease-out, ease-out) both;
}
/* 見た目は小さく、タップ領域は 44px 以上に広げる */
.subs-remove::after {
  content: "";
  position: absolute;
  inset: -8px;
}
@media (hover: hover) {
  .subs-remove:hover { background: var(--danger); border-color: var(--danger); color: var(--danger-text); }
}
@keyframes subs-remove-in { from { opacity: 0; scale: 0.6; } to { opacity: 1; scale: 1; } }

.subs-item {
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 92px;
  cursor: pointer;
}

.subs-item .round-icon {
  width: 72px;
  height: 72px;
  border-radius: 50%;
  object-fit: cover;
  background: var(--bg-secondary);
}

.subs-item .round-icon.fallback {
  display: inline-block;
}

.subs-item .name {
  margin-top: 8px;
  text-align: center;
  font-size: 0.9rem;
  color: var(--text-primary);
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  width: 100%;
}

.subs-item.active {
  outline: 2px solid var(--accent-color);
  border-radius: 8px;
  padding: 6px;
}

.subs-item.special .special-label {
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  font-weight: 600;
  padding: 10px 12px;
  background: var(--bg-secondary);
  border-radius: 6px;
}

.subs-content {
  margin-top: 8px;
}

.empty {
  color: var(--text-secondary);
}

@media (max-width: 768px) {
  .subscriptions-container {
    margin-left: 2px;
  }
}
</style>
