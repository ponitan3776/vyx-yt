<template>
  <section class="settings-section vy-prefs">
    <h3>VYTUBE 表示設定</h3>

    <div v-for="row in rows" :key="row.key" class="vy-pref-row" :class="{ 'is-toggle': row.type === 'toggle' }">
      <div class="vy-pref-text">
        <span class="vy-pref-label" :id="`vy-pref-${row.key}`">{{ row.label }}</span>
        <small v-if="row.hint">{{ row.hint }}</small>
      </div>

      <button
        v-if="row.type === 'toggle'"
        type="button"
        class="vy-switch"
        role="switch"
        :aria-checked="prefs[row.key] ? 'true' : 'false'"
        :aria-labelledby="`vy-pref-${row.key}`"
        @click="update(row.key, !prefs[row.key])"
      >
        <span class="vy-switch-knob"></span>
      </button>

      <div v-else class="vy-seg" role="radiogroup" :aria-labelledby="`vy-pref-${row.key}`">
        <button
          v-for="[value, text] in row.options"
          :key="value"
          type="button"
          class="vy-seg-btn"
          :class="{ 'is-on': prefs[row.key] === value }"
          role="radio"
          :aria-checked="prefs[row.key] === value ? 'true' : 'false'"
          @click="update(row.key, value)"
        >
          <span v-if="row.key === 'accent'" class="vy-swatch" :style="{ background: swatches[value] }"></span>
          {{ text }}
        </button>
      </div>
    </div>

    <div class="vy-pref-footer">
      <button type="button" class="vy-reset" @click="reset">表示設定を初期化</button>
      <small>ここでの設定は、この端末のVYTUBE表示だけに影響します。</small>
    </div>
  </section>
</template>

<script setup>
import { reactive, onBeforeUnmount } from "vue";
import { getPrefs, setPref, resetPrefs, onPrefsChanged } from "@/services/storage/uiPrefs.js";
import { showToast } from "@/utils/toast.js";

const prefs = reactive({ ...getPrefs() });
const sync = () => Object.assign(prefs, getPrefs());
const off = onPrefsChanged(sync);
onBeforeUnmount(off);

const swatches = { rose: "#f43f5e", blue: "#3b82f6", green: "#10b981", violet: "#8b5cf6", amber: "#f59e0b" };

const rows = [
  { key: "nav", label: "ナビゲーション", hint: "幅790px以上の配置。ドックは画面下に浮かぶメニューです。", options: [["dock", "ドック"], ["sidebar", "サイドバー"]] },
  { key: "dockAutoHide", type: "toggle", label: "ドックを自動で隠す", hint: "下へスクロールすると隠れ、上へ戻すと現れます。" },
  { key: "motion", label: "アニメーション", hint: "「なし」は全ての動きを止めます。", options: [["full", "標準"], ["calm", "控えめ"], ["off", "なし"]] },
  { key: "followSystemMotion", type: "toggle", label: "端末の「視差効果を減らす」に従う", hint: "オンにすると、端末側で動きを減らす設定がある時は、スライドや拡大を止めます。" },
  { key: "heroCard", type: "toggle", label: "ホームの特集カード" },
  { key: "density", label: "動画カードの大きさ", options: [["comfortable", "ゆったり"], ["standard", "標準"], ["compact", "コンパクト"]] },
  { key: "accent", label: "アクセントカラー", options: [["rose", "ローズ"], ["blue", "ブルー"], ["green", "グリーン"], ["violet", "バイオレット"], ["amber", "アンバー"]] },
  { key: "textSize", label: "文字サイズ", options: [["small", "小"], ["standard", "標準"], ["large", "大"]] },
  { key: "imageQuality", label: "サムネイル・アイコンの画質", hint: "自動は画面の細かさに合わせます。高画質は通信量が増えます。", options: [["auto", "自動"], ["standard", "標準"], ["high", "高画質"], ["saver", "節約"]] },
  { key: "skipSeconds", label: "スキップ秒数", hint: "10秒ボタンとダブルタップの秒数です。", options: [[5, "5秒"], [10, "10秒"], [15, "15秒"], [30, "30秒"]] },
  { key: "miniPlayer", type: "toggle", label: "ミニプレイヤー", hint: "再生中に別のページへ移動しても小さく再生を続けます。" },
  { key: "toasts", type: "toggle", label: "操作の通知（トースト）" },
];

function update(key, value) {
  setPref(key, value);
  sync();
}

function reset() {
  resetPrefs();
  sync();
  showToast("表示設定を初期化しました");
}
</script>

<style scoped>
.vy-pref-row {
  display: grid;
  gap: 10px;
  padding: 14px 0;
  border-top: 1px solid var(--border-color);
}
.vy-pref-row:first-of-type {
  border-top: 0;
  padding-top: 0;
}
/* スイッチは、説明と横並び。選択肢は、説明の下に幅いっぱいで折り返す */
.vy-pref-row.is-toggle {
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: center;
  gap: 16px;
}
.vy-pref-text {
  display: grid;
  gap: 3px;
  min-width: 0;
}
.vy-pref-label {
  color: var(--text-primary);
  font-size: 0.92rem;
  font-weight: 600;
  line-height: 1.4;
  overflow-wrap: anywhere;
}
.vy-pref-text small {
  color: var(--text-secondary);
  line-height: 1.45;
}
.vy-seg {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  min-width: 0;
  max-width: 100%;
  padding: 3px;
  border-radius: 12px;
  background: var(--hover-bg);
}
.vy-seg-btn {
  display: inline-flex;
  flex: 1 1 auto;
  align-items: center;
  justify-content: center;
  gap: 6px;
  min-width: 0;
  min-height: 38px;
  padding: 0 12px;
  border: 0;
  border-radius: 9px;
  background: transparent;
  color: var(--text-secondary);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color 200ms var(--vy-ease-in-out), color 200ms var(--vy-ease-in-out),
    box-shadow 200ms var(--vy-ease-in-out);
}
.vy-seg-btn.is-on {
  background: var(--bg-primary);
  color: var(--text-primary);
  box-shadow: var(--vy-shadow-1);
}
.vy-swatch {
  flex: 0 0 auto;
  width: 12px;
  height: 12px;
  border-radius: 50%;
}
.vy-switch {
  position: relative;
  flex-shrink: 0;
  width: 52px;
  height: 32px;
  border: 0;
  border-radius: 999px;
  background: var(--download-button);
  cursor: pointer;
  transition: background-color 240ms var(--vy-ease-in-out);
}
.vy-switch[aria-checked="true"] {
  background: var(--accent-color);
}
.vy-switch-knob {
  position: absolute;
  top: 3px;
  left: 3px;
  width: 26px;
  height: 26px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 3px rgb(0 0 0 / 30%);
  transition: transform 280ms var(--vy-ease-out);
}
.vy-switch[aria-checked="true"] .vy-switch-knob {
  transform: translateX(20px);
}
.vy-switch:active .vy-switch-knob {
  width: 30px;
}
.vy-switch[aria-checked="true"]:active .vy-switch-knob {
  transform: translateX(16px);
}
.vy-pref-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 16px;
  margin-top: 8px;
  padding-top: 14px;
  border-top: 1px solid var(--border-color);
}
.vy-pref-footer small {
  color: var(--text-secondary);
}
.vy-reset {
  min-height: 36px;
  padding: 0 16px;
  border: 0;
  border-radius: 999px;
  background: var(--hover-bg);
  color: var(--text-primary);
  font: inherit;
  font-size: 0.85rem;
  font-weight: 600;
  cursor: pointer;
}
</style>
