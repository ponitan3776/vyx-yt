import assert from "node:assert/strict";
import { test, beforeEach } from "node:test";
import { sanitizePrefs, PREF_DEFAULTS, getPrefs, setPref, applyPrefs, _resetCacheForTest } from "../src/services/storage/uiPrefs.js";
import { hqThumb, fallbackThumb, hqIcon, hqBanner, fallbackImage } from "../src/utils/imageQuality.js";

function fakeStorage() {
  const m = new Map();
  return { getItem: (k) => m.get(k) ?? null, setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k), m };
}
beforeEach(() => _resetCacheForTest());

test("不正な設定値は既定値に戻る", () => {
  const p = sanitizePrefs({ nav: "x", motion: "off", skipSeconds: 7, miniPlayer: "yes", density: "compact" });
  assert.equal(p.nav, PREF_DEFAULTS.nav);
  assert.equal(p.motion, "off");
  assert.equal(p.skipSeconds, PREF_DEFAULTS.skipSeconds);
  assert.equal(p.miniPlayer, true);
  assert.equal(p.density, "compact");
});

test("設定は新しいキーにだけ保存され、data属性へ反映される", () => {
  const storage = fakeStorage();
  setPref("accent", "blue", storage);
  setPref("skipSeconds", 15, storage);
  assert.deepEqual([...storage.m.keys()], ["vytube.uiPrefs.v1"]);
  assert.equal(JSON.parse(storage.m.get("vytube.uiPrefs.v1")).skipSeconds, 15);
  const root = { dataset: {} };
  applyPrefs(getPrefs(storage), root);
  assert.equal(root.dataset.vyAccent, "blue");
  assert.equal(root.dataset.vyNav, "dock");
  assert.equal(root.dataset.vyDockHide, "on");
  assert.equal(root.dataset.vyReduce, "0", "端末設定に従うのは、設定をオンにした時だけ");
});

test("サムネイルは必要な幅に合わせて画質を選ぶ", () => {
  const base = "https://img.youtube.com/vi/abcdefghijk/mqdefault.jpg";
  assert.match(hqThumb(base, 300, { dpr: 1 }), /mqdefault/);
  assert.match(hqThumb(base, 300, { dpr: 2 }), /sddefault/); // 600px必要 → 640pxの画像
  assert.match(hqThumb(base, 230, { dpr: 2 }), /hqdefault/); // 460px必要 → 480pxの画像
  assert.match(hqThumb(base, 380, { dpr: 2 }), /maxresdefault|sddefault/);
  assert.match(hqThumb(base, 600, { dpr: 2 }), /maxresdefault/);
  assert.match(hqThumb(base, 300, { quality: "saver", dpr: 3 }), /mqdefault/);
  assert.match(hqThumb(base, 300, { quality: "high" }), /maxresdefault/);
});

test("対象外のURL・base64は変更しない", () => {
  const proxy = "https://siatube-web.online/?token=abc";
  assert.equal(hqThumb(proxy, 400, { dpr: 2 }), proxy);
  assert.equal(hqThumb("data:image/png;base64,AAAA", 400), "data:image/png;base64,AAAA");
  assert.equal(hqThumb("https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg?x=1", 600, { dpr: 2 }).includes("maxresdefault.jpg?x=1"), true);
});

test("画質のフォールバックは maxres → sd → hq → mq の順", () => {
  const u = "https://img.youtube.com/vi/abcdefghijk/maxresdefault.jpg";
  assert.match(fallbackThumb(u), /sddefault/);
  assert.match(fallbackThumb(fallbackThumb(u)), /hqdefault/);
  assert.equal(fallbackThumb("https://example.com/a.jpg"), null);
});

test("チャンネルアイコンは小さい時だけ拡大する", () => {
  const icon = "https://yt3.ggpht.com/abc=s48-c-k-c0x00ffffff-no-rj";
  assert.match(hqIcon(icon, 44, { dpr: 2 }), /=s88/);
  assert.match(hqIcon("https://yt3.ggpht.com/abc=s176-c-k", 44, { dpr: 2 }), /=s176/);
  assert.equal(hqIcon("https://example.com/x=s48", 44, { dpr: 2 }), "https://example.com/x=s48");
});

test("画像サイズを変える時は、署名付きの sqp / rs を外す（同じサイズなら残す）", () => {
  const signed = "https://i.ytimg.com/vi/abcdefghijk/hqdefault.jpg?sqp=-oaymwEc&rs=AOn4CL&x=1";
  const bigger = hqThumb(signed, 600, { dpr: 2 });
  assert.match(bigger, /maxresdefault\.jpg/);
  assert.ok(!bigger.includes("sqp") && !bigger.includes("rs="));
  assert.ok(bigger.includes("x=1"));
  const same = hqThumb(signed, 230, { dpr: 2 }); // hq のまま
  assert.ok(same.includes("sqp=-oaymwEc"));
});

test("バナーは表示幅に合わせて拡大し、節約設定・対象外は変更しない", () => {
  const banner = "https://yt3.googleusercontent.com/abc=w1060-fcrop64=1,00005a57ffffa5a8-k-c0xffffffff-no-nd-rj";
  assert.match(hqBanner(banner, 1100, { dpr: 2 }), /=w2200-fcrop64/);
  assert.match(hqBanner(banner, 1100, { dpr: 1, quality: "high" }), /=w2560/);
  assert.equal(hqBanner(banner, 1100, { dpr: 2, quality: "saver" }), banner);
  assert.equal(hqBanner("https://example.com/b=w1060", 1100, { dpr: 2 }), "https://example.com/b=w1060");
});

test("大きく取れなかった時の控えめなサイズ（アイコン・バナー）", () => {
  assert.match(fallbackImage("https://yt3.ggpht.com/abc=s176-c-k"), /=s88/);
  assert.match(fallbackImage("https://yt3.googleusercontent.com/abc=w2560-fcrop64"), /=w1060/);
  assert.equal(fallbackImage("https://yt3.ggpht.com/abc=s88-c-k"), null);
  assert.equal(fallbackImage("https://example.com/a=s176"), null);
});
