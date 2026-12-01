/**
 * 検索履歴（localStorage）。新規キー vytube.searchHistory.v1 のみ使用。
 * 検索API・通信処理には関与しない。
 */
const STORAGE_KEY = "vytube.searchHistory.v1";
const MAX_ITEMS = 20;

export function getSearchHistory() {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(parsed)
      ? parsed.filter((x) => typeof x === "string" && x)
      : [];
  } catch {
    return [];
  }
}

function save(list) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
  } catch {}
  return list;
}

/** 先頭に追加（重複は先頭へ移動）。保存後の配列を返す */
export function addSearchHistory(keyword) {
  const k = String(keyword || "").trim();
  if (!k) return getSearchHistory();
  const next = [k, ...getSearchHistory().filter((x) => x !== k)].slice(0, MAX_ITEMS);
  return save(next);
}

export function removeSearchHistory(keyword) {
  return save(getSearchHistory().filter((x) => x !== keyword));
}

export function clearSearchHistory() {
  return save([]);
}
