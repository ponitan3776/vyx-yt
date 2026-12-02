/**
 * ホーム画面の棚（おすすめ等）を、実際に取得できたデータだけから組み立てる。
 * 入力: trend（{ trending, music, gaming ... } の配列）, history, likes
 * 外部通信なし・乱数なし。同じ入力なら同じ結果になる。
 */

const SHELF_SIZE = 10;
const LIKE_WEIGHT = 3;
const HISTORY_WEIGHT = 1;

function norm(name) {
  return String(name || "").trim().toLowerCase();
}

function flattenTrend(trend) {
  const seen = new Set();
  const out = [];
  for (const cat of Object.keys(trend || {})) {
    const list = trend[cat];
    if (!Array.isArray(list)) continue;
    for (const item of list) {
      if (!item || !item.id || item.type === "channel") continue;
      if (seen.has(item.id)) continue;
      seen.add(item.id);
      out.push({ ...item, _cat: cat });
    }
  }
  return out;
}

function toCard(item) {
  return {
    id: item.id,
    title: item.title || "",
    channel: item.channel || item.authorName || "",
    channelId: item.channelId || "",
    thumb:
      item.thumbnails?.medium?.url ||
      item.thumbnails?.standard?.url ||
      (typeof item.thumbnail === "string" ? item.thumbnail : ""),
    viewCount: item.viewCount ?? null,
    publishedAt: item.publishedAt ?? null,
    duration: item.duration ?? null,
  };
}

export function buildHomeSections({ trend, history = [], likes = [] } = {}) {
  const items = flattenTrend(trend);
  const watchedIds = new Set(history.map((h) => h.id));

  // 好みの手がかり: 視聴した/いいねしたチャンネル名の重み
  const authorWeight = new Map();
  const bump = (name, w) => {
    const key = norm(name);
    if (!key) return;
    authorWeight.set(key, (authorWeight.get(key) || 0) + w);
  };
  history.forEach((h) => bump(h.authorName, HISTORY_WEIGHT));
  likes.forEach((l) => bump(l.authorName, LIKE_WEIGHT));

  // カテゴリの好み: 取得できたデータの中で、視聴・いいね済みの動画が属するカテゴリ
  const catWeight = {};
  const weightById = new Map();
  history.forEach((h) => weightById.set(h.id, (weightById.get(h.id) || 0) + HISTORY_WEIGHT));
  likes.forEach((l) => weightById.set(l.id, (weightById.get(l.id) || 0) + LIKE_WEIGHT));
  const cats = Object.keys(trend || {}).filter((c) => Array.isArray(trend[c]));
  cats.forEach((c) => (catWeight[c] = 0));
  for (const item of items) {
    if (weightById.has(item.id)) catWeight[item._cat] += weightById.get(item.id);
  }
  const hasSignal = authorWeight.size > 0;

  const unwatched = items.filter((i) => !watchedIds.has(i.id));
  const sections = [];

  // あなたへのおすすめ（手がかりが無ければ作らない）
  if (hasSignal) {
    const totalCat = Object.values(catWeight).reduce((a, b) => a + b, 0) || 1;
    const scored = unwatched
      .map((item, index) => {
        const a = authorWeight.get(norm(item.channel)) || 0;
        const c = (catWeight[item._cat] || 0) / totalCat;
        return { item, index, score: a * 2 + c };
      })
      .filter((s) => s.score > 0)
      .sort((x, y) => y.score - x.score || x.index - y.index);
    sections.push({
      key: "forYou",
      title: "あなたへのおすすめ",
      videos: scored.slice(0, SHELF_SIZE).map((s) => toCard(s.item)),
    });
  }

  // 急上昇（取得したデータの順序をそのまま使う）
  const trending = Array.isArray(trend?.trending) ? trend.trending : [];
  sections.push({
    key: "trending",
    title: "急上昇",
    videos: trending
      .filter((i) => i && i.id && i.type !== "channel")
      .slice(0, SHELF_SIZE)
      .map(toCard),
  });

  // 新着動画（公開日時が日時として読めるものだけを新しい順に）
  const dated = items
    .map((item) => ({ item, t: Date.parse(item.publishedAt) }))
    .filter((d) => Number.isFinite(d.t))
    .sort((x, y) => y.t - x.t);
  sections.push({
    key: "latest",
    title: "新着動画",
    videos: dated.slice(0, SHELF_SIZE).map((d) => toCard(d.item)),
  });

  // もっと発見（普段あまり触れていないカテゴリから）
  const catsByWeight = [...cats].sort((a, b) => catWeight[a] - catWeight[b]);
  const lowCats = new Set(
    hasSignal
      ? catsByWeight.slice(0, Math.max(1, Math.ceil(cats.length / 2)))
      : cats.filter((c) => c !== "trending"),
  );
  sections.push({
    key: "discover",
    title: "もっと発見",
    videos: unwatched.filter((i) => lowCats.has(i._cat)).slice(0, SHELF_SIZE).map(toCard),
  });

  // もう一度見る（視聴履歴といいねから、新しい順）
  const again = [];
  const seenAgain = new Set();
  const pool = [
    ...history.map((h) => ({ ...h, _t: h.timestamp || 0 })),
    ...likes.map((l) => ({ ...l, _t: l.likedAt || 0 })),
  ].sort((a, b) => b._t - a._t);
  for (const entry of pool) {
    if (seenAgain.has(entry.id)) continue;
    seenAgain.add(entry.id);
    again.push(toCard(entry));
    if (again.length >= SHELF_SIZE) break;
  }
  sections.push({ key: "again", title: "もう一度見る", videos: again });

  return sections.filter((s) => s.videos.length > 0);
}
