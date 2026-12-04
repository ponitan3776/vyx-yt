<template>
  <ModalShell ref="shell" title="プレイリストに追加" @close="$emit('close')">
    <div class="existing-list">
      <ListSkeleton v-if="loading" variant="row" :count="3" />
      <p v-else-if="playlists.length === 0" class="pl-empty">
        まだプレイリストがありません。下で新しく作成できます。
      </p>
      <ul v-else>
        <li v-for="pl in playlists" :key="pl.id">
          <button type="button" class="pl-item" :disabled="busy" @click="addToPlaylist(pl.id)">
            <img v-if="pl.thumbnail" :src="thumbSrc(pl.thumbnail, 120)" class="pl-thumb" alt="" loading="lazy" />
            <span v-else class="pl-thumb pl-thumb-empty" aria-hidden="true"><AppIcon name="list-video" :size="22" /></span>
            <span class="pl-name">{{ pl.name }}</span>
            <span class="pl-count">{{ pl.items?.length || 0 }}本</span>
          </button>
        </li>
      </ul>
    </div>

    <form class="create-new" @submit.prevent="createAndAdd">
      <label class="create-label" for="vy-pl-new-name">新しいプレイリスト</label>
      <div class="create-row">
        <input
          id="vy-pl-new-name"
          v-model="newName"
          type="text"
          placeholder="プレイリスト名"
          autocomplete="off"
          enterkeyhint="done"
        />
        <button type="submit" class="create-btn" :disabled="!trimmedName || busy">
          <AppIcon name="plus" :size="18" />作成して追加
        </button>
      </div>
    </form>

    <p v-if="error" class="pl-error" role="alert">
      <AppIcon name="alert-circle" :size="16" />{{ error }}
    </p>
  </ModalShell>
</template>

<script setup>
import { thumbSrc } from "@/utils/imageQuality.js";
import { computed, ref, onMounted } from "vue";
import ModalShell from "@/components/common/ModalShell.vue";
import AppIcon from "@/components/common/AppIcon.vue";
import ListSkeleton from "@/components/common/ListSkeleton.vue";
import { getPlaylists, createPlaylist, addVideoToPlaylist } from "@/services/storage/playlistManager.js";

const props = defineProps({ video: { type: Object, required: true } });
const emit = defineEmits(["close", "added"]);

const shell = ref(null);
const playlists = ref([]);
const newName = ref("");
const loading = ref(true);
const busy = ref(false);
const error = ref("");
const trimmedName = computed(() => newName.value.trim());

async function load() {
  try {
    playlists.value = await getPlaylists();
  } catch (e) {
    console.error(e);
    error.value = "プレイリストを読み込めませんでした。";
  } finally {
    loading.value = false;
  }
}

onMounted(load);

async function addToPlaylist(id) {
  if (busy.value) return;
  busy.value = true;
  error.value = "";
  try {
    await addVideoToPlaylist(id, props.video);
    emit("added", { playlistId: id });
    close();
  } catch (e) {
    console.error(e);
    error.value = "追加できませんでした。もう一度お試しください。";
  } finally {
    busy.value = false;
  }
}

async function createAndAdd() {
  if (busy.value || !trimmedName.value) return;
  busy.value = true;
  error.value = "";
  try {
    const pl = await createPlaylist(trimmedName.value, props.video.thumbnail);
    await addVideoToPlaylist(pl.id, props.video);
    emit("added", { playlistId: pl.id });
    close();
  } catch (e) {
    console.error(e);
    error.value = "作成できませんでした。もう一度お試しください。";
  } finally {
    busy.value = false;
  }
}

// 退場アニメーションを経て閉じる（シェルが無ければ即時）
function close() {
  if (shell.value?.requestClose) shell.value.requestClose();
  else emit("close");
}
</script>

<style scoped>
.existing-list ul { list-style: none; margin: 0; padding: 0; }
.existing-list { max-height: 260px; margin: 0 calc(var(--vy-space-2) * -1); overflow-y: auto; overscroll-behavior: contain; }
.pl-empty { margin: 0; padding: var(--vy-space-4) var(--vy-space-2); color: var(--text-secondary); font-size: 0.92rem; line-height: 1.7; }
.pl-item {
  display: flex;
  align-items: center;
  gap: var(--vy-space-3);
  width: 100%;
  min-height: 56px;
  padding: var(--vy-space-2);
  border: 0;
  border-radius: var(--vy-radius-md);
  background: transparent;
  color: var(--text-primary);
  font: inherit;
  text-align: left;
  cursor: pointer;
}
@media (hover: hover) {
  .pl-item:hover { background: var(--bg-secondary); }
}
.pl-item:active { background: var(--hover-bg); }
.pl-thumb { flex: none; width: 72px; height: 44px; border-radius: var(--vy-radius-sm); object-fit: cover; }
.pl-thumb-empty { display: grid; place-items: center; background: var(--bg-secondary); color: var(--text-secondary); }
.pl-name { min-width: 0; overflow: hidden; font-weight: 600; text-overflow: ellipsis; white-space: nowrap; }
.pl-count { margin-left: auto; flex: none; color: var(--text-secondary); font-size: 0.85rem; font-variant-numeric: tabular-nums; }
.create-new { margin-top: var(--vy-space-4); padding-top: var(--vy-space-4); border-top: 1px solid var(--border-color); }
.create-label { display: block; margin-bottom: var(--vy-space-2); color: var(--text-secondary); font-size: 0.85rem; font-weight: 600; }
.create-row { display: flex; gap: var(--vy-space-2); }
.create-row input {
  flex: 1;
  min-width: 0;
  min-height: 44px;
  padding: 0 var(--vy-space-4);
  border: 1px solid var(--border-color);
  border-radius: var(--vy-radius-pill);
  background: var(--bg-secondary);
  color: var(--text-primary);
  font: inherit;
  font-size: 16px; /* iOS の入力ズームを防ぐ */
}
.create-row input:focus-visible { outline: 2px solid var(--accent-color); outline-offset: 1px; }
.create-btn {
  display: inline-flex;
  flex: none;
  align-items: center;
  gap: 6px;
  min-height: 44px;
  padding: 0 var(--vy-space-4);
  border: 0;
  border-radius: var(--vy-radius-pill);
  background: var(--accent-color);
  color: var(--on-accent);
  font: inherit;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
}
.pl-error { display: flex; align-items: center; gap: 6px; margin: var(--vy-space-3) 0 0; color: var(--danger-weak); font-size: 0.88rem; }
@media (max-width: 420px) {
  .create-row { flex-direction: column; }
  .create-btn { justify-content: center; }
}
</style>
