/**
 * ミニプレイヤーの状態（メモリ上のみ。保存データには一切触れない）。
 * mini  : 表示中のミニプレイヤー情報（なければ null）
 * resume: 元ページへ戻った時に再開する位置
 */
const state = { mini: null, resume: null };
const listeners = new Set();

function emit() {
  listeners.forEach((fn) => {
    try {
      fn(state);
    } catch {}
  });
}

export function getState() {
  return state;
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function openMini(info) {
  if (!info || !info.videoId) return;
  state.mini = { ...info };
  emit();
}

export function closeMini() {
  if (!state.mini) return;
  state.mini = null;
  emit();
}

export function setResume(videoId, time, now = Date.now()) {
  if (!videoId || !Number.isFinite(time)) return;
  state.resume = { videoId, time, at: now };
}

/** 同じ動画で60秒以内なら再開位置を1回だけ返す */
export function takeResume(videoId, now = Date.now()) {
  const r = state.resume;
  state.resume = null;
  if (!r || r.videoId !== videoId || now - r.at > 60000) return null;
  return r.time;
}
