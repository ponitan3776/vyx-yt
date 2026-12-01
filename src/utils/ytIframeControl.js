/**
 * YouTube埋め込み（Type1 / enablejsapi 有効）を、外側から操作・状態取得する小さな部品。
 * 既存の YT.Player には触れず、postMessage の受信と送信だけを使う。
 * 状態: currentTime / duration / playerState(1=再生中, 2=一時停止 ...) / ready
 */
const registry = new WeakMap();

export function createIframeController(iframe, win = window) {
  const state = { currentTime: 0, duration: 0, playerState: -1, ready: false };

  const post = (payload) => {
    try {
      iframe.contentWindow?.postMessage(JSON.stringify(payload), "*");
    } catch {}
  };
  const listen = () => post({ event: "listening", id: 1, channel: "widget" });

  const onMessage = (event) => {
    if (!iframe.contentWindow || event.source !== iframe.contentWindow) return;
    let data = event.data;
    if (typeof data === "string") {
      try {
        data = JSON.parse(data);
      } catch {
        return;
      }
    }
    if (!data || typeof data !== "object") return;
    if (data.event === "infoDelivery" && data.info) {
      const { currentTime, duration, playerState } = data.info;
      if (Number.isFinite(currentTime)) {
        state.currentTime = currentTime;
        state.ready = true;
      }
      if (Number.isFinite(duration) && duration > 0) state.duration = duration;
      if (Number.isFinite(playerState)) state.playerState = playerState;
    } else if (data.event === "onStateChange" && Number.isFinite(data.info)) {
      state.playerState = data.info;
    }
  };

  win.addEventListener("message", onMessage);
  listen();
  const retry = setInterval(() => {
    if (!state.ready) listen();
  }, 1000);

  const command = (func, args = []) => post({ event: "command", func, args });
  const controller = {
    state,
    command,
    get isPlaying() {
      return state.playerState === 1;
    },
    play: () => command("playVideo"),
    pause: () => command("pauseVideo"),
    seekTo(time) {
      const max = state.duration > 1 ? state.duration - 0.5 : Infinity;
      const target = Math.min(Math.max(0, time), max);
      command("seekTo", [target, true]);
      state.currentTime = target;
    },
    seekBy(delta) {
      controller.seekTo(state.currentTime + delta);
    },
    destroy() {
      clearInterval(retry);
      win.removeEventListener("message", onMessage);
    },
  };
  return controller;
}

/** 同じ iframe には同じコントローラを共有する（参照カウント付き） */
export function acquireController(iframe) {
  let entry = registry.get(iframe);
  if (!entry) {
    entry = { controller: createIframeController(iframe), refs: 0 };
    registry.set(iframe, entry);
  }
  entry.refs += 1;
  return entry.controller;
}

export function releaseController(iframe) {
  const entry = registry.get(iframe);
  if (!entry) return;
  entry.refs -= 1;
  if (entry.refs <= 0) {
    entry.controller.destroy();
    registry.delete(iframe);
  }
}

/** 参照カウントを増やさずに、既存のコントローラだけを取得する */
export function peekController(iframe) {
  return registry.get(iframe)?.controller || null;
}
