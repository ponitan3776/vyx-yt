<template>
  <svg
    class="vy-icon"
    :class="{ 'is-filled': filled }"
    viewBox="0 0 24 24"
    :style="boxStyle"
    :stroke-width="strokeWidth"
    aria-hidden="true"
    focusable="false"
  >
    <template v-for="(shape, index) in shapes" :key="index">
      <path v-if="shape[0] === 'p'" :d="shape[1]" />
      <circle v-else-if="shape[0] === 'c'" :cx="shape[1]" :cy="shape[2]" :r="shape[3]" />
      <rect
        v-else-if="shape[0] === 'r'"
        :x="shape[1]"
        :y="shape[2]"
        :width="shape[3]"
        :height="shape[4]"
        :rx="shape[5]"
      />
    </template>
  </svg>
</template>

<script setup>
/**
 * VYTUBE 共通アイコン。
 * 24x24 / 線幅 2 / 丸端 の線画で統一する（形状は Lucide 互換・ISC ライセンス相当の汎用図形）。
 * 色は currentColor。サイズは size（px）か、親の font-size に合わせて 1.25em。
 *   p = path(d) / c = circle(cx, cy, r) / r = rect(x, y, w, h, rx)
 */
import { computed } from "vue";

const ICONS = {
  x: [["p", "M18 6 6 18"], ["p", "m6 6 12 12"]],
  check: [["p", "M20 6 9 17l-5-5"]],
  plus: [["p", "M5 12h14"], ["p", "M12 5v14"]],
  "arrow-right": [["p", "M5 12h14"], ["p", "m12 5 7 7-7 7"]],
  "external-link": [
    ["p", "M15 3h6v6"],
    ["p", "M10 14 21 3"],
    ["p", "M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"],
  ],
  alert: [
    ["p", "m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"],
    ["p", "M12 9v4"],
    ["p", "M12 17h.01"],
  ],
  "alert-circle": [["c", 12, 12, 10], ["p", "M12 8v4"], ["p", "M12 16h.01"]],
  info: [["c", 12, 12, 10], ["p", "M12 16v-4"], ["p", "M12 8h.01"]],
  play: [["p", "M6 3 20 12 6 21 6 3z"]],
  heart: [
    ["p", "M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"],
  ],
  "message-circle": [["p", "M7.9 20A9 9 0 1 0 4 16.1L2 22Z"]],
  "message-square": [["p", "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"]],
  "thumbs-up": [
    ["p", "M7 10v12"],
    ["p", "M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z"],
  ],
  "list-video": [
    ["p", "M12 12H3"],
    ["p", "M16 6H3"],
    ["p", "M12 18H3"],
    ["p", "m16 12 5 3-5 3v-6Z"],
  ],
  video: [
    ["p", "m16 13 5.223 3.482a.5.5 0 0 0 .777-.416V7.87a.5.5 0 0 0-.752-.432L16 10.5"],
    ["r", 2, 6, 14, 12, 2],
  ],
  smartphone: [["r", 5, 2, 14, 20, 2], ["p", "M12 18h.01"]],
  radio: [
    ["p", "M4.9 19.1C1 15.2 1 8.8 4.9 4.9"],
    ["p", "M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"],
    ["c", 12, 12, 2],
    ["p", "M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"],
    ["p", "M19.1 4.9C23 8.8 23 15.1 19.1 19"],
  ],
  gem: [["p", "M6 3h12l4 6-10 13L2 9Z"], ["p", "M11 3 8 9l4 13 4-13-3-6"], ["p", "M2 9h20"]],
  layers: [
    ["p", "m12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83Z"],
    ["p", "m22 17.65-9.17 4.16a2 2 0 0 1-1.66 0L2 17.65"],
    ["p", "m22 12.65-9.17 4.16a2 2 0 0 1-1.66 0L2 12.65"],
  ],
  music: [["p", "M9 18V5l12-2v13"], ["c", 6, 18, 3], ["c", 18, 16, 3]],
  "chevron-down": [["p", "m6 9 6 6 6-6"]],
  "chevrons-left": [["p", "m11 17-5-5 5-5"], ["p", "m18 17-5-5 5-5"]],
  "chevrons-right": [["p", "m6 17 5-5-5-5"], ["p", "m13 17 5-5-5-5"]],
  refresh: [["p", "M21 12a9 9 0 1 1-9-9c2.52 0 4.93 1 6.74 2.74L21 8"], ["p", "M21 3v5h-5"]],
  inbox: [
    ["p", "M22 12h-6l-2 3h-4l-2-3H2"],
    ["p", "M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"],
  ],
  clock: [["c", 12, 12, 10], ["p", "M12 6v6l4 2"]],
  user: [["p", "M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"], ["c", 12, 7, 4]],
  exclamation: [["p", "M12 6v8"], ["p", "M12 18h.01"]],
  dot: [["c", 12, 12, 4]],
};

const props = defineProps({
  name: { type: String, required: true },
  size: { type: [Number, String], default: null },
  strokeWidth: { type: [Number, String], default: 2 },
  /** 塗りつぶし（再生・ライブの点など） */
  filled: { type: Boolean, default: false },
});

const shapes = computed(() => ICONS[props.name] || []);
// CSS の width/height が属性より強いため、サイズ指定はスタイルで渡す
const boxStyle = computed(() => {
  if (props.size === null || props.size === "") return null;
  const px = typeof props.size === "number" || /^\d+$/.test(String(props.size)) ? `${props.size}px` : String(props.size);
  return { width: px, height: px };
});
</script>

<style scoped>
.vy-icon {
  display: inline-block;
  flex: none;
  width: 1.25em;
  height: 1.25em;
  vertical-align: -0.22em;
  fill: none;
  stroke: currentColor;
  stroke-linecap: round;
  stroke-linejoin: round;
  pointer-events: none;
}
.vy-icon.is-filled {
  fill: currentColor;
}
</style>
