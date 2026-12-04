<template>
  <div class="vy-lsk" :class="`is-${variant}`" role="status" aria-busy="true" aria-label="読み込み中">
    <div v-for="n in count" :key="n" class="vy-lsk-item" aria-hidden="true">
      <div class="vy-skeleton vy-lsk-thumb"></div>
      <div class="vy-lsk-text">
        <div class="vy-skeleton vy-lsk-line"></div>
        <div class="vy-skeleton vy-lsk-line is-short"></div>
      </div>
    </div>
  </div>
</template>

<script setup>
defineProps({
  variant: { type: String, default: "row" }, // row | grid
  count: { type: Number, default: 6 },
});
</script>

<style scoped>
.vy-lsk.is-row { display: flex; flex-direction: column; gap: var(--vy-space-4); }
.vy-lsk.is-row .vy-lsk-item { display: flex; gap: var(--vy-space-3); align-items: flex-start; }
.vy-lsk.is-row .vy-lsk-thumb { flex: none; width: min(168px, 40%); aspect-ratio: 16 / 9; }
.vy-lsk.is-row .vy-lsk-text { flex: 1; min-width: 0; }
.vy-lsk.is-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(260px, 1fr)); gap: var(--vy-space-5) var(--vy-space-4); }
.vy-lsk.is-grid .vy-lsk-thumb { width: 100%; aspect-ratio: 16 / 9; margin-bottom: var(--vy-space-3); }
.vy-lsk-line { height: 14px; margin-bottom: var(--vy-space-2); border-radius: 7px; }
.vy-lsk-line.is-short { width: 60%; }
</style>
