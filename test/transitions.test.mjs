import assert from "node:assert/strict";
import { test } from "node:test";
import { transitionNameFor } from "../src/utils/pageTransition.js";
import { enterWatch, showWatch, leaveWatch, closeSession, resetForNewVideo, getState, subscribe } from "../src/services/playerSession.js";

test("タブ順に応じてスライド方向が決まる", () => {
  assert.equal(transitionNameFor("/", "/subscriptions"), "vy-slide-forward");
  assert.equal(transitionNameFor("/subscriptions", "/"), "vy-slide-back");
  assert.equal(transitionNameFor("/history", "/likes"), "vy-slide-forward");
  assert.equal(transitionNameFor("/likes", "/"), "vy-slide-back");
});

test("動画ページへの出入りと、その他の遷移", () => {
  assert.equal(transitionNameFor("/", "/watch"), "vy-watch");
  assert.equal(transitionNameFor("/watch", "/"), "vy-fade");
  assert.equal(transitionNameFor("/", "/search"), "vy-page");
  assert.equal(transitionNameFor("/", "/"), "vy-page");
});

test("プレイヤーの居場所: 動画ページ → ミニ → 同じ動画へ戻る（作り直さない）", () => {
  const modes = [];
  const off = subscribe((s) => modes.push(s.mode));
  const slot = {};
  enterWatch("v1", slot, { onEnded() {} });
  assert.equal(getState().mode, "hidden", "最初は動画情報待ち");
  showWatch({ videoId: "v1", title: "t" });
  assert.equal(getState().mode, "watch");
  const session = getState().session;
  leaveWatch({ toMini: true });
  assert.equal(getState().mode, "mini");
  assert.equal(getState().slot, null);
  enterWatch("v1", {}, null);
  assert.equal(getState().mode, "watch", "同じ動画なら、枠へ戻るだけ");
  assert.equal(getState().session.videoId, session.videoId);
  off();
  assert.deepEqual(modes, ["hidden", "watch", "mini", "watch"]);
  closeSession();
});

test("別の動画を開く / ミニにしない場合は、再生を終了する", () => {
  showWatch({ videoId: "a" });
  leaveWatch({ toMini: true });
  enterWatch("b", {}, null);
  assert.equal(getState().session, null);
  assert.equal(getState().mode, "hidden");
  showWatch({ videoId: "b" });
  leaveWatch({ toMini: false });
  assert.equal(getState().session, null);
  showWatch({ videoId: "c" });
  resetForNewVideo();
  assert.equal(getState().session, null);
  closeSession();
});
