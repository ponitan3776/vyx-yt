import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import vm from "node:vm";

// Vue本体なしで、タップ判定ロジックだけを取り出して検証する
const source = readFileSync(new URL("../src/components/player/Type2PlayerControls.vue", import.meta.url), "utf8");
const script = source.split("<script setup>")[1].split("</script>")[0].replace(/^import .*$/gm, "");

function setup() {
  const media = Object.assign(new EventTarget(), {
    paused: false, ended: false, duration: 120, currentTime: 30, volume: 1, muted: false, buffered: { length: 0 },
  });
  const events = [];
  const clock = { now: 100000 };
  const context = vm.createContext({
    getPref: () => 10,
    onPrefsChanged: () => () => {},
    ref: (value) => ({ value }),
    computed: (fn) => ({ get value() { return fn(); } }),
    watch() {}, onMounted() {}, onBeforeUnmount() {},
    nextTick: () => Promise.resolve(), useId: () => "x",
    defineProps: () => ({ media, playbackIntent: null, buffering: false }),
    defineEmits: () => (name) => events.push(name),
    setTimeout, clearTimeout,
    document: { activeElement: null, addEventListener() {}, removeEventListener() {} },
    window: { matchMedia: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }) },
    Date: { now: () => clock.now },
  });
  vm.runInContext(script + `
    globalThis.S = { syncMedia, onSurfaceTouch, root, get hint() { return skipHint.value; } };
  `, context);
  context.S.root.value = { getBoundingClientRect: () => ({ left: 0, width: 600 }), contains: () => false, parentElement: {} };
  context.S.syncMedia();
  const tap = (x, dt) => { clock.now += dt; context.S.onSurfaceTouch({ pointerType: "touch", clientX: x }); };
  return { media, events, tap, S: context.S };
}

test("右側ダブルタップで10秒進み、続けてタップすると連続スキップする", () => {
  const { media, tap, S } = setup();
  tap(500, 1000);
  assert.equal(media.currentTime, 30, "最初のタップは操作パネル表示だけ");
  tap(500, 100);
  assert.equal(media.currentTime, 40);
  tap(500, 150);
  tap(500, 150);
  assert.equal(media.currentTime, 60);
  assert.equal(S.hint.seconds, 30);
  assert.equal(S.hint.side, 1);
});

test("左側ダブルタップで10秒戻り、反対側に切り替えると秒数表示がリセットされる", () => {
  const { media, tap, S } = setup();
  tap(500, 1000);
  tap(500, 100);
  tap(500, 150);
  tap(50, 100);
  tap(50, 100);
  assert.equal(media.currentTime, 40); // 30 → 40 → 50 → 左で -10
  assert.equal(S.hint.side, -1);
  assert.equal(S.hint.seconds, 10);
});

test("中央ダブルタップは再生・一時停止で、シークしない", () => {
  const { media, events, tap } = setup();
  tap(300, 1000);
  tap(300, 100);
  assert.deepEqual(events, ["pause"]);
  assert.equal(media.currentTime, 30);
});
