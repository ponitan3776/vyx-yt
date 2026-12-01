/**
 * いいね管理（localStorage）
 * 既存の保存キーには触れず、新規キー vytube.likes.v1 のみを使用する。
 * 形式: { [videoId]: { id, title, authorName, thumbnail, likedAt } }
 */
const STORAGE_KEY = "vytube.likes.v1";
const CHANGE_EVENT = "vytube-likes-changed";

function readAll() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch {
    return {};
  }
}

function writeAll(map) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(map));
  } catch {
    return false;
  }
  try {
    window.dispatchEvent(new CustomEvent(CHANGE_EVENT));
  } catch {}
  return true;
}

export function isLiked(videoId) {
  return !!videoId && !!readAll()[videoId];
}

/** いいねを付ける（既にある場合は何もしない） */
export function addLike(video) {
  if (!video?.id) return false;
  const map = readAll();
  if (map[video.id]) return true;
  map[video.id] = {
    id: video.id,
    title: video.title || "",
    authorName: video.author?.name || video.authorName || "",
    thumbnail: typeof video.thumbnail === "string" ? video.thumbnail : "",
    likedAt: Date.now(),
  };
  return writeAll(map);
}

export function removeLike(videoId) {
  const map = readAll();
  if (!map[videoId]) return true;
  delete map[videoId];
  return writeAll(map);
}

/** 切り替え。戻り値は切り替え後の状態（true = いいね済み） */
export function toggleLike(video) {
  if (!video?.id) return false;
  if (isLiked(video.id)) {
    removeLike(video.id);
    return false;
  }
  addLike(video);
  return true;
}

/** 新しい順の一覧 */
export function getLikedVideos() {
  return Object.values(readAll()).sort(
    (a, b) => (b.likedAt || 0) - (a.likedAt || 0),
  );
}

export function getLikeCount() {
  return Object.keys(readAll()).length;
}

export function clearLikes() {
  return writeAll({});
}

/** 変更通知を購読。戻り値は解除関数 */
export function onLikesChanged(handler) {
  window.addEventListener(CHANGE_EVENT, handler);
  window.addEventListener("storage", handler);
  return () => {
    window.removeEventListener(CHANGE_EVENT, handler);
    window.removeEventListener("storage", handler);
  };
}
