<template>
  <ModalShell ref="shell" title="コラボレーター" size="sm" @close="$emit('close')">
    <ul class="collab-list">
      <li v-for="(c, idx) in collaborators" :key="c.id || idx" class="collab-item">
        <component
          :is="c.channelId ? RouterLink : 'div'"
          v-bind="c.channelId ? { to: `/channel/${c.channelId}`, 'aria-label': c.name ? `チャンネル ${c.name} を開く` : 'チャンネルを開く' } : { role: 'group', tabindex: 0, 'aria-label': c.name || '情報なし' }"
          class="collab-link"
          @click="c.channelId && $emit('close')"
        >
          <img
            v-if="iconSrc(c.thumbnail, 48) && !failed[idx]"
            :src="iconSrc(c.thumbnail, 48)"
            class="collab-thumb"
            alt=""
            @error="failed[idx] = true"
          />
          <span v-else class="collab-thumb collab-thumb-fallback" aria-hidden="true"><AppIcon name="user" :size="22" /></span>
          <span class="collab-meta">
            <span class="collab-name">{{ c.name || "情報なし" }}</span>
            <span v-if="c.subtitle || c.subscribers" class="collab-sub">{{ c.subtitle || c.subscribers }}</span>
          </span>
        </component>
      </li>
    </ul>
  </ModalShell>
</template>

<script setup>
import { reactive } from "vue";
import { RouterLink } from "vue-router";
import { iconSrc } from "@/utils/imageQuality.js";
import ModalShell from "@/components/common/ModalShell.vue";
import AppIcon from "@/components/common/AppIcon.vue";

defineProps({ collaborators: { type: Array, default: () => [] } });
defineEmits(["close"]);

// 画像の取得に失敗したチャンネルは、外部の代替画像ではなくアイコン表示にする
const failed = reactive({});
</script>

<style scoped>
.collab-list { list-style: none; margin: 0 calc(var(--vy-space-2) * -1); padding: 0; }
.collab-link {
  display: flex;
  align-items: center;
  gap: var(--vy-space-3);
  min-height: 56px;
  padding: var(--vy-space-2);
  border-radius: var(--vy-radius-md);
  color: inherit;
  text-decoration: none;
}
@media (hover: hover) {
  a.collab-link:hover { background: var(--bg-secondary); }
}
a.collab-link:active { background: var(--hover-bg); }
.collab-thumb { flex: none; width: 48px; height: 48px; border-radius: 50%; object-fit: cover; }
.collab-thumb-fallback { display: grid; place-items: center; background: var(--bg-secondary); color: var(--text-secondary); }
.collab-meta { display: flex; flex-direction: column; min-width: 0; }
.collab-name { overflow: hidden; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
.collab-sub { color: var(--text-secondary); font-size: 0.8rem; }
</style>
