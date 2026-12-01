import test from "node:test";
import assert from "node:assert/strict";
import { buildHomeSections } from "../src/utils/recommendations.js";

const v = (id, channel, extra = {}) => ({ id, title: `t-${id}`, channel, channelId: `c-${channel}`, ...extra });
const trend = {
  trending: [v("a1", "A"), v("b1", "B"), v("c1", "C")],
  music: [v("m1", "M", { publishedAt: "2026-11-30T00:00:00Z" }), v("m2", "M2", { publishedAt: "2026-12-01T00:00:00Z" })],
  gaming: [v("g1", "G"), v("g2", "A")],
};
const keys = (s) => s.map((x) => x.key);

test("履歴・いいねが無い場合は『あなたへのおすすめ』『もう一度見る』を作らない", () => {
  const s = buildHomeSections({ trend });
  assert.ok(!keys(s).includes("forYou"));
  assert.ok(!keys(s).includes("again"));
  assert.deepEqual(s.find((x) => x.key === "trending").videos.map((x) => x.id), ["a1", "b1", "c1"]);
});

test("視聴済みは除外し、同じチャンネルを優先する", () => {
  const s = buildHomeSections({ trend, history: [{ id: "a1", authorName: "A", timestamp: 1 }] });
  const forYou = s.find((x) => x.key === "forYou");
  const ids = forYou.videos.map((x) => x.id);
  assert.equal(ids[0], "g2");
  assert.ok(!ids.includes("a1"));
});

test("いいねは視聴より強く効く", () => {
  const s = buildHomeSections({
    trend,
    history: [{ id: "x", authorName: "B", timestamp: 1 }],
    likes: [{ id: "y", authorName: "G", likedAt: 2 }],
  });
  assert.equal(s.find((x) => x.key === "forYou").videos[0].id, "g1");
});

test("新着は読める日時だけを新しい順に並べ、捏造しない", () => {
  const s = buildHomeSections({ trend });
  assert.deepEqual(s.find((x) => x.key === "latest").videos.map((x) => x.id), ["m2", "m1"]);
});

test("もう一度見るは新しい順で重複しない", () => {
  const s = buildHomeSections({
    trend,
    history: [{ id: "a", title: "A", timestamp: 5 }, { id: "b", title: "B", timestamp: 9 }],
    likes: [{ id: "a", title: "A", likedAt: 7 }],
  });
  assert.deepEqual(s.find((x) => x.key === "again").videos.map((x) => x.id), ["b", "a"]);
});

test("もっと発見は好みの薄いカテゴリから出す", () => {
  const s = buildHomeSections({ trend, history: [{ id: "g1", authorName: "G", timestamp: 1 }] });
  const ids = s.find((x) => x.key === "discover").videos.map((x) => x.id);
  assert.ok(!ids.includes("g2"));
});
