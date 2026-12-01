import assert from "node:assert/strict";
import { test } from "node:test";
import { transitionNameFor } from "../src/utils/pageTransition.js";
import { openMini, closeMini, getState, setResume, takeResume, subscribe } from "../src/services/playerSession.js";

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

test("ミニプレイヤーの状態: 開く・閉じる・購読", () => {
  const seen = [];
  const off = subscribe((s) => seen.push(s.mini && s.mini.videoId));
  openMini({ videoId: "abc", time: 12 });
  assert.equal(getState().mini.videoId, "abc");
  closeMini();
  assert.equal(getState().mini, null);
  assert.deepEqual(seen, ["abc", null]);
  off();
  openMini({});
  assert.equal(getState().mini, null, "videoId が無い場合は開かない");
});

test("再開位置は同じ動画・60秒以内に1回だけ返る", () => {
  setResume("v1", 42.5, 1000);
  assert.equal(takeResume("v1", 2000), 42.5);
  assert.equal(takeResume("v1", 2000), null);
  setResume("v1", 10, 1000);
  assert.equal(takeResume("v2", 2000), null);
  setResume("v1", 10, 1000);
  assert.equal(takeResume("v1", 62000), null);
});
