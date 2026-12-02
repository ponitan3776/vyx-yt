/**
 * 見た目の演出に使う、軽量なグローバル処理。
 *  - スクロール方向に応じたドックの自動非表示 / ヘッダーの境界線
 *  - 画像の読み込み完了フェード
 *  - 高画質サムネイルが無かった場合の、一段下の画質への切り替え
 */
import { getPref } from "../services/storage/uiPrefs.js";
import { fallbackThumb, fallbackImage } from "./imageQuality.js";

const THUMB_SELECTOR =
  ".thumbnail-wrapper img, .thumb-img, .shelf-thumb img, .likes-thumb img, .home-hero-bg, .pl-thumb img, .item-thumb, .banner-image, .round-icon, .channel-avatar";

export function installUiEffects() {
  const root = document.documentElement;
  let lastY = window.scrollY;
  let ticking = false;

  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const y = window.scrollY;
      root.dataset.vyScrolled = y > 8 ? "1" : "0";
      if (getPref("dockAutoHide")) {
        const delta = y - lastY;
        if (y < 80 || delta < -8) delete root.dataset.vyDock;
        else if (delta > 8) root.dataset.vyDock = "hidden";
      }
      lastY = y;
    });
  };
  window.addEventListener("scroll", onScroll, { passive: true });

  const settle = (img) => img.classList.remove("vy-img-pending");

  const onLoad = (event) => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement)) return;
    settle(img);
    // 最大画質が存在しない動画では小さな代替画像が返る → 一段下の画質に切り替える
    if (/maxresdefault/.test(img.src) && img.naturalWidth > 0 && img.naturalWidth <= 160 && !img.dataset.vyFb) {
      img.dataset.vyFb = "1";
      const next = fallbackThumb(img.src);
      if (next) img.src = next;
    }
  };
  const onError = (event) => {
    const img = event.target;
    if (!(img instanceof HTMLImageElement)) return;
    settle(img);
    const tries = Number(img.dataset.vyErr || 0);
    if (tries >= 3) return;
    const next = fallbackThumb(img.src) || fallbackImage(img.src);
    if (next) {
      img.dataset.vyErr = String(tries + 1);
      img.src = next;
      // こちらで代わりの画像を試す間は、各画面の「画像エラー」処理（代替画像への差し替えなど）を走らせない
      event.stopPropagation();
    }
  };
  document.addEventListener("load", onLoad, true);
  document.addEventListener("error", onError, true);

  // 読み込み前の画像だけを一時的に透明にし、完了時にふわっと表示する（既に表示済みの画像は触らない）
  const observer = new MutationObserver((mutations) => {
    if (root.dataset.vyMotion === "off") return;
    for (const m of mutations) {
      m.addedNodes.forEach((node) => {
        if (node.nodeType !== 1) return;
        const imgs = node.matches?.(THUMB_SELECTOR) ? [node] : node.querySelectorAll?.(THUMB_SELECTOR) || [];
        imgs.forEach((img) => {
          if (img.complete) return;
          img.classList.add("vy-img-pending");
          setTimeout(() => settle(img), 6000);
        });
      });
    }
  });
  const target = document.getElementById("app") || document.body;
  observer.observe(target, { childList: true, subtree: true });

  return () => {
    window.removeEventListener("scroll", onScroll);
    document.removeEventListener("load", onLoad, true);
    document.removeEventListener("error", onError, true);
    observer.disconnect();
  };
}
