/** 小さな通知（トースト）。設定でオフにできる。 */
import { getPref } from "../services/storage/uiPrefs.js";

const listeners = new Set();
let toasts = [];
let seq = 0;
const MAX_VISIBLE = 3;

function emit() {
  listeners.forEach((fn) => fn(toasts));
}

export function showToast(message, { duration = 2200, kind = "info" } = {}) {
  if (!message || getPref("toasts") === false) return null;
  const toast = { id: ++seq, message: String(message), kind };
  toasts = [...toasts, toast].slice(-MAX_VISIBLE);
  emit();
  setTimeout(() => dismissToast(toast.id), duration);
  return toast.id;
}

export function dismissToast(id) {
  const next = toasts.filter((t) => t.id !== id);
  if (next.length === toasts.length) return;
  toasts = next;
  emit();
}

export function subscribeToasts(fn) {
  listeners.add(fn);
  fn(toasts);
  return () => listeners.delete(fn);
}
