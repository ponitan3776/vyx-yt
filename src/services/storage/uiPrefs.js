/**
 * VYTUBE 表示設定（localStorage の新規キー vytube.uiPrefs.v1 のみ使用）。
 * 既存の設定キーには触れない。値は検証し、不正な値は既定値に戻す。
 */
const STORAGE_KEY = "vytube.uiPrefs.v1";
const CHANGE_EVENT = "vytube-prefs-changed";

export const PREF_OPTIONS = {
  nav: ["dock", "sidebar"],
  motion: ["full", "calm", "off"],
  density: ["comfortable", "standard", "compact"],
  accent: ["rose", "blue", "green", "violet", "amber"],
  textSize: ["small", "standard", "large"],
  imageQuality: ["auto", "standard", "high", "saver"],
  skipSeconds: [5, 10, 15, 30],
};

export const PREF_DEFAULTS = {
  nav: "dock",
  dockAutoHide: true,
  motion: "full",
  followSystemMotion: false,
  heroCard: true,
  density: "standard",
  accent: "rose",
  textSize: "standard",
  imageQuality: "auto",
  skipSeconds: 10,
  miniPlayer: true,
  toasts: true,
};

export function sanitizePrefs(input) {
  const out = { ...PREF_DEFAULTS };
  if (!input || typeof input !== "object") return out;
  for (const key of Object.keys(PREF_DEFAULTS)) {
    if (!(key in input)) continue;
    const value = input[key];
    if (typeof PREF_DEFAULTS[key] === "boolean") {
      if (typeof value === "boolean") out[key] = value;
    } else if (PREF_OPTIONS[key]?.includes(value)) {
      out[key] = value;
    }
  }
  return out;
}

let cache = null;

export function getPrefs(storage = globalThis.localStorage) {
  if (cache) return cache;
  let parsed = null;
  try {
    parsed = JSON.parse(storage?.getItem(STORAGE_KEY) || "null");
  } catch {}
  cache = sanitizePrefs(parsed);
  return cache;
}

export function getPref(key) {
  return getPrefs()[key];
}

export function setPref(key, value, storage = globalThis.localStorage) {
  const next = sanitizePrefs({ ...getPrefs(storage), [key]: value });
  cache = next;
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {}
  applyPrefs(next);
  try {
    globalThis.dispatchEvent?.(new CustomEvent(CHANGE_EVENT, { detail: { key, value: next[key] } }));
  } catch {}
  return next;
}

export function resetPrefs(storage = globalThis.localStorage) {
  cache = { ...PREF_DEFAULTS };
  try {
    storage?.removeItem(STORAGE_KEY);
  } catch {}
  applyPrefs(cache);
  try {
    globalThis.dispatchEvent?.(new CustomEvent(CHANGE_EVENT, { detail: { key: "*" } }));
  } catch {}
  return cache;
}

/** 設定を <html> の data 属性へ反映する（CSS がこれを参照する） */
export function applyPrefs(prefs = getPrefs(), root = globalThis.document?.documentElement) {
  if (!root) return;
  const d = root.dataset;
  d.vyNav = prefs.nav;
  d.vyDockHide = prefs.dockAutoHide ? "on" : "off";
  d.vyMotion = prefs.motion;
  // 端末の「視差効果を減らす」に従うのは、設定でオンにした時だけ
  let systemReduce = false;
  try {
    systemReduce = !!globalThis.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  } catch {}
  d.vyReduce = prefs.followSystemMotion && systemReduce ? "1" : "0";
  d.vyHero = prefs.heroCard ? "on" : "off";
  d.vyDensity = prefs.density;
  d.vyAccent = prefs.accent;
  d.vyText = prefs.textSize;
  if (!prefs.dockAutoHide) delete d.vyDock;
}

export function onPrefsChanged(handler) {
  globalThis.addEventListener?.(CHANGE_EVENT, handler);
  return () => globalThis.removeEventListener?.(CHANGE_EVENT, handler);
}

/** テスト用: キャッシュを破棄 */
export function _resetCacheForTest() {
  cache = null;
}
