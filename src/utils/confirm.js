/**
 * アプリ内の確認ダイアログ（ブラウザ標準の confirm() の置き換え）。
 *   const ok = await askConfirm({ title, message, confirmLabel, danger: true });
 * 表示側（ConfirmHost）が未マウントの場合は、標準の confirm() にフォールバックして処理を止めない。
 */
const listeners = new Set();
let current = null; // { id, options, resolve }
let seq = 0;

function emit() {
  listeners.forEach((fn) => fn(current ? { id: current.id, ...current.options } : null));
}

export function askConfirm(options = {}) {
  if (listeners.size === 0) {
    const text = [options.title, options.message].filter(Boolean).join("\n");
    try {
      return Promise.resolve(globalThis.confirm ? globalThis.confirm(text) : false);
    } catch {
      return Promise.resolve(false);
    }
  }
  // すでに開いているものがあれば、キャンセル扱いで閉じる
  if (current) settle(false);
  return new Promise((resolve) => {
    current = {
      id: ++seq,
      resolve,
      options: {
        title: "確認",
        message: "",
        confirmLabel: "OK",
        cancelLabel: "キャンセル",
        danger: false,
        ...options,
      },
    };
    emit();
  });
}

export function settle(result) {
  if (!current) return;
  const { resolve } = current;
  current = null;
  emit();
  resolve(!!result);
}

export function subscribeConfirm(fn) {
  listeners.add(fn);
  fn(current ? { id: current.id, ...current.options } : null);
  return () => {
    listeners.delete(fn);
    if (listeners.size === 0 && current) settle(false);
  };
}
