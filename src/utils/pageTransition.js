/**
 * ページ遷移の種類を決める（純粋関数）。
 * 並び順が後ろのタブへ進む = forward（新しいページが右から入る）
 * 前のタブへ戻る = back（新しいページが左から入る）
 */
const TAB_ORDER = ["/", "/subscriptions", "/playlists", "/history", "/likes"];

export function transitionNameFor(fromPath, toPath) {
  if (!fromPath || fromPath === toPath) return "vy-page";
  if (toPath === "/watch") return "vy-watch";
  if (fromPath === "/watch") return "vy-fade";
  const from = TAB_ORDER.indexOf(fromPath);
  const to = TAB_ORDER.indexOf(toPath);
  if (from >= 0 && to >= 0) return to > from ? "vy-slide-forward" : "vy-slide-back";
  return "vy-page";
}
