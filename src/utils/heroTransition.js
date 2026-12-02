/**
 * サムネイル → プレイヤーへ「近づいてくる」遷移。
 * クリック時にサムネイルの位置を記録し、視聴ページのプレイヤー枠へ向けて
 * 画面最前面のオーバーレイを拡大・移動させ、最後にフェードアウトさせる。
 * 既存のDOM・再生処理には触れない（オーバーレイは body 直下に一時的に置くだけ）。
 */
let pending = null;
const MAX_AGE = 1500;

function reducedMotion() {
  try {
    if (document.documentElement.dataset.vyMotion === "off") return true;
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  } catch {
    return false;
  }
}

export function captureHero(img) {
  if (!img) return;
  const r = img.getBoundingClientRect();
  if (r.width < 60 || r.height < 30 || r.bottom <= 0 || r.top >= window.innerHeight) return;
  const src = img.currentSrc || img.src;
  if (!src) return;
  let radius = "0px";
  try {
    radius = getComputedStyle(img.parentElement).borderTopLeftRadius || "0px";
  } catch {}
  pending = {
    src,
    rect: { left: r.left, top: r.top, width: r.width, height: r.height },
    radius,
    at: Date.now(),
  };
}

/** 位置と画像を直接指定して記録する（ミニプレイヤー → 元のサイズへ戻る時など） */
export function setHero({ src, rect, radius = "16px" }) {
  if (!src || !rect || rect.width < 40) return;
  pending = {
    src,
    rect: { left: rect.left, top: rect.top, width: rect.width, height: rect.height },
    radius,
    at: Date.now(),
  };
}

export function consumeHero(now = Date.now()) {
  const p = pending;
  pending = null;
  return p && now - p.at < MAX_AGE ? p : null;
}

export function playHero(target, hero) {
  if (!hero || !target || reducedMotion() || typeof document.body.animate !== "function") return;
  const t = target.getBoundingClientRect();
  if (t.width < 60 || t.bottom <= 0 || t.top >= window.innerHeight) return;

  const el = document.createElement("div");
  el.setAttribute("aria-hidden", "true");
  Object.assign(el.style, {
    position: "fixed",
    left: `${hero.rect.left}px`,
    top: `${hero.rect.top}px`,
    width: `${hero.rect.width}px`,
    height: `${hero.rect.height}px`,
    borderRadius: hero.radius,
    backgroundImage: `url(${JSON.stringify(hero.src)})`,
    backgroundSize: "cover",
    backgroundPosition: "center",
    backgroundColor: "#000",
    boxShadow: "0 18px 48px rgba(0, 0, 0, 0.35)",
    zIndex: "3000",
    pointerEvents: "none",
  });
  document.body.appendChild(el);

  const move = el.animate(
    [
      { left: `${hero.rect.left}px`, top: `${hero.rect.top}px`, width: `${hero.rect.width}px`, height: `${hero.rect.height}px`, borderRadius: hero.radius },
      { left: `${t.left}px`, top: `${t.top}px`, width: `${t.width}px`, height: `${t.height}px`, borderRadius: "16px" },
    ],
    { duration: 420, easing: "cubic-bezier(0.2, 0.8, 0.2, 1)", fill: "forwards" },
  );
  const cleanup = () => el.remove();
  move.finished
    .then(() => el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" }).finished)
    .then(cleanup, cleanup);
}

/** document 全体でクリックを監視し、/watch へ向かうカードのサムネイルを記録する */
export function installHeroCapture() {
  const handler = (event) => {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = event.target;
    if (!target || !target.closest) return;
    const anchor = target.closest("a[href]");
    if (anchor && !(anchor.getAttribute("href") || "").includes("/watch")) return;
    const card = target.closest(".video-item, .related-item, .shelf-card, .likes-card, .home-hero");
    const img = (card || anchor)?.querySelector?.("img");
    if (!anchor && !card) return;
    if (!anchor && card && !card.querySelector('a[href*="/watch"]')) return;
    captureHero(img);
  };
  document.addEventListener("click", handler, true);
  return () => document.removeEventListener("click", handler, true);
}
