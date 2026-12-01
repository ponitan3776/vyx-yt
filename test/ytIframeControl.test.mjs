import assert from "node:assert/strict";
import { test } from "node:test";
import { createIframeController } from "../src/utils/ytIframeControl.js";

function setup() {
  const sent = [];
  const contentWindow = { postMessage: (m) => sent.push(JSON.parse(m)) };
  const iframe = { contentWindow };
  const handlers = new Set();
  const win = {
    addEventListener: (type, fn) => type === "message" && handlers.add(fn),
    removeEventListener: (type, fn) => type === "message" && handlers.delete(fn),
  };
  const deliver = (data, source = contentWindow) => handlers.forEach((fn) => fn({ source, data }));
  const controller = createIframeController(iframe, win);
  return { controller, sent, deliver, handlers, contentWindow };
}

test("infoDelivery から再生位置・長さ・状態を取得する", () => {
  const { controller, deliver } = setup();
  deliver(JSON.stringify({ event: "infoDelivery", info: { currentTime: 12.5, duration: 200, playerState: 1 } }));
  assert.equal(controller.state.currentTime, 12.5);
  assert.equal(controller.state.duration, 200);
  assert.equal(controller.isPlaying, true);
  assert.equal(controller.state.ready, true);
  controller.destroy();
});

test("別の iframe からのメッセージは無視する", () => {
  const { controller, deliver } = setup();
  deliver(JSON.stringify({ event: "infoDelivery", info: { currentTime: 99 } }), {});
  assert.equal(controller.state.ready, false);
  controller.destroy();
});

test("seekBy は現在位置から10秒ずらし、範囲内に収める", () => {
  const { controller, deliver, sent } = setup();
  deliver({ event: "infoDelivery", info: { currentTime: 5, duration: 100 } });
  controller.seekBy(-10);
  assert.deepEqual(sent.at(-1), { event: "command", func: "seekTo", args: [0, true] });
  deliver({ event: "infoDelivery", info: { currentTime: 95 } });
  controller.seekBy(10);
  assert.deepEqual(sent.at(-1).args, [99.5, true]);
  controller.destroy();
});

test("再生・一時停止のコマンドを送る / destroy で購読解除", () => {
  const { controller, sent, handlers } = setup();
  controller.play();
  controller.pause();
  assert.equal(sent.at(-2).func, "playVideo");
  assert.equal(sent.at(-1).func, "pauseVideo");
  controller.destroy();
  assert.equal(handlers.size, 0);
});
