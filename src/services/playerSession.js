/**
 * プレイヤーの「居場所」を管理する（メモリ上のみ。保存データには一切触れない）。
 *
 * 再生中のプレイヤーは App 直下の PlayerHost に 1 つだけ存在し、作り直されない。
 *   mode 'watch'  : 動画ページの枠(slot)に重ねて表示
 *   mode 'mini'   : 画面右下に小さく表示（再生は継続）
 *   mode 'hidden' : プレイヤー無し
 * 動画ページ(VideoPlayer)は、枠と各種ハンドラを登録/解除するだけ。
 */
const state = {
  session: null, // { videoId, title, artist, thumbnail, streamType, watchPath }
  mode: "hidden",
  slot: null, // 動画ページ上の枠(HTMLElement)
  handlers: null, // { onEnded, onPlayAutoplayCandidate, onAutoplayNoSuitableVideo }
};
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

/** 動画ページが開かれた直後（動画情報の取得前）。同じ動画の再生中なら、そのまま枠へ戻す */
export function enterWatch(videoId, slot, handlers) {
  state.slot = slot || null;
  state.handlers = handlers || null;
  if (state.session && state.session.videoId === videoId) {
    state.mode = "watch";
  } else {
    // 別の動画: これまでの再生は終了（従来どおり、動画ページに入ると新しく読み込む）
    state.session = null;
    state.mode = "hidden";
  }
  emit();
}

/** 動画情報が揃い、プレイヤーを表示できる */
export function showWatch(session) {
  if (!session || !session.videoId) return;
  const same = state.session && state.session.videoId === session.videoId;
  state.session = same ? { ...state.session, ...session } : { ...session };
  state.mode = "watch";
  emit();
}

/** 動画ページ内で別の動画へ切り替わる直前（古い再生を止める） */
export function resetForNewVideo() {
  if (!state.session) return;
  state.session = null;
  state.mode = state.slot ? "hidden" : "hidden";
  emit();
}

export function setSlot(slot) {
  if (state.slot === slot) return;
  state.slot = slot || null;
  emit();
}

/** 動画ページを離れる。toMini=true なら小さく再生を続け、そうでなければ終了 */
export function leaveWatch({ toMini }) {
  state.slot = null;
  state.handlers = null;
  if (toMini && state.session) {
    state.mode = "mini";
  } else {
    state.session = null;
    state.mode = "hidden";
  }
  emit();
}

export function closeSession() {
  if (!state.session && state.mode === "hidden") return;
  state.session = null;
  state.mode = "hidden";
  emit();
}
