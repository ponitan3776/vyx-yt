/**
 * サムネイル・アイコンの画質を、表示サイズ×画面密度に合わせて選ぶ。
 * YouTube系ホスト（img.youtube.com / i.ytimg.com）の画像だけを対象にし、
 * それ以外（プロキシ・base64・不明なホスト）は元のURLをそのまま返す。
 */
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
    u.pathname = `${match[1]}${name}${match[3]}`;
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
