/**
 * サムネイル・アイコンの画質を、表示サイズ×画面密度に合わせて選ぶ。
 * YouTube系ホスト（img.youtube.com / i.ytimg.com）の画像だけを対象にし、
 * それ以外（プロキシ・base64・不明なホスト）は元のURLをそのまま返す。
 */
import { getPref } from "../services/storage/uiPrefs.js";

const YT_HOST = /^(?:img\.youtube\.com|i\d?\.ytimg\.com)$/;
const THUMB_NAMES = ["mqdefault", "hqdefault", "sddefault", "maxresdefault"];
const THUMB_WIDTH = { mqdefault: 320, hqdefault: 480, sddefault: 640, maxresdefault: 1280 };

function pickName(targetPx, quality) {
  if (quality === "saver") return "mqdefault";
  if (quality === "standard") return "hqdefault";
  if (quality === "high") return "maxresdefault";
  // auto: 必要な幅に足りる最小のもの
  for (const name of THUMB_NAMES) if (THUMB_WIDTH[name] >= targetPx) return name;
  return "maxresdefault";
}

export function hqThumb(url, cssWidth = 320, { quality = "auto", dpr = 1 } = {}) {
  if (typeof url !== "string" || !url) return url;
  try {
    const u = new URL(url);
    if (!YT_HOST.test(u.hostname)) return url;
    const match = u.pathname.match(/^(\/vi(?:_webp)?\/[^/]+\/)(default|mqdefault|hqdefault|sddefault|maxresdefault)(\.\w+)$/);
    if (!match) return url;
    const name = pickName(Math.ceil(cssWidth * Math.min(dpr, 3)), quality);
    const changed = match[2] !== name;
    u.pathname = `${match[1]}${name}${match[3]}`;
    // sqp / rs は元の画像サイズに紐づく署名なので、サイズを変える時は外す（公式の固定URLで取得できる）
    if (changed) {
      u.searchParams.delete("sqp");
      u.searchParams.delete("rs");
    }
    return u.toString();
  } catch {
    return url;
  }
}

/** 取得できなかった時に使う、一段下の画質（maxres → sd → hq）。無ければ null */
export function fallbackThumb(url) {
  try {
    const u = new URL(url);
    if (!YT_HOST.test(u.hostname)) return null;
    const next = { maxresdefault: "sddefault", sddefault: "hqdefault", hqdefault: "mqdefault" };
    const m = u.pathname.match(/\/(maxresdefault|sddefault|hqdefault)\.(\w+)$/);
    if (!m) return null;
    u.pathname = u.pathname.replace(/\/(maxresdefault|sddefault|hqdefault)\.(\w+)$/, `/${next[m[1]]}.$2`);
    return u.toString();
  } catch {
    return null;
  }
}

/** チャンネルアイコン（yt3.ggpht.com 等の =s88-... 形式）を表示サイズに合わせて大きくする */
export function hqIcon(url, cssSize = 40, { dpr = 1, quality = "auto" } = {}) {
  if (typeof url !== "string" || !url || quality === "saver") return url;
  if (!/(?:yt3\.ggpht\.com|yt3\.googleusercontent\.com|lh\d\.googleusercontent\.com)/.test(url)) return url;
  const want = Math.min(512, Math.max(48, Math.ceil((cssSize * Math.min(dpr, 3)) / 8) * 8));
  if (/=s\d+(?=[-=]|$)/.test(url)) {
    const current = Number(url.match(/=s(\d+)/)[1]);
    return current >= want ? url : url.replace(/=s\d+/, `=s${want}`);
  }
  return url;
}

export function currentDpr() {
  return typeof window !== "undefined" && window.devicePixelRatio ? window.devicePixelRatio : 1;
}

const GOOGLE_IMG = /(?:yt3\.ggpht\.com|yt3\.googleusercontent\.com|lh\d\.googleusercontent\.com)/;

/** チャンネルバナー（=w1060-... 形式）を、表示幅×画面密度に合わせて大きくする。最大2560px */
export function hqBanner(url, cssWidth = 1100, { dpr = 1, quality = "auto" } = {}) {
  if (typeof url !== "string" || !url || quality === "saver" || !GOOGLE_IMG.test(url)) return url;
  const m = url.match(/=w(\d+)/);
  if (!m) return url;
  const want = quality === "high" ? 2560 : Math.min(2560, Math.max(1060, Math.ceil((cssWidth * Math.min(dpr, 3)) / 8) * 8));
  return Number(m[1]) >= want ? url : url.replace(/=w\d+/, `=w${want}`);
}

/** 大きく取得した画像が読めなかった時の、控えめなサイズ（Google系のアイコン・バナー用）。無ければ null */
export function fallbackImage(url) {
  if (typeof url !== "string" || !GOOGLE_IMG.test(url)) return null;
  const sm = url.match(/=s(\d+)/);
  if (sm && Number(sm[1]) > 88) return url.replace(/=s\d+/, "=s88");
  const wm = url.match(/=w(\d+)/);
  if (wm && Number(wm[1]) > 1060) return url.replace(/=w\d+/, "=w1060");
  return null;
}

const options = () => ({ quality: getPref("imageQuality"), dpr: currentDpr() });
/** テンプレートから使う短縮形。画質の設定と画面密度を自動で反映する */
export const thumbSrc = (url, cssWidth = 330) => hqThumb(url, cssWidth, options());
export const iconSrc = (url, cssSize = 40) => hqIcon(url, cssSize, options());
export const bannerSrc = (url, cssWidth = 1100) => hqBanner(url, cssWidth, options());
