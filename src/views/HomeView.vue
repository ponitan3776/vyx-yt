<template>
  <div>
    <!-- カテゴリ切り替えボタン -->
    <nav class="category-nav">
      <button
        v-for="cat in categories"
        :key="cat.key"
        :class="{ active: selectedCategory === cat.key }"
        :aria-pressed="selectedCategory === cat.key ? 'true' : 'false'"
        @click="selectedCategory = cat.key"
      >
        {{ cat.label }}
      </button>
    </nav>

    <main>
      <div v-if="loading" class="home-skeleton" aria-busy="true" aria-label="読み込み中">
        <div v-for="n in 6" :key="n" class="home-skeleton-card">
          <div class="vy-skeleton home-skeleton-thumb"></div>
          <div class="vy-skeleton home-skeleton-line"></div>
          <div class="vy-skeleton home-skeleton-line short"></div>
        </div>
      </div>
      <ErrorState
        v-if="error"
        :message="error"
        :busy="loading"
        @retry="fetchTrendData"
      />

      <router-link
        v-if="!loading && !error && heroVideo"
        class="home-hero"
        :to="{ path: '/watch', query: { v: heroVideo.id } }"
      >
        <img class="home-hero-bg" :src="heroImage" alt="" decoding="async" />
        <span class="home-hero-shade"></span>
        <span class="home-hero-body">
          <span class="home-hero-eyebrow">急上昇</span>
          <h2 class="home-hero-title">{{ heroVideo.title }}</h2>
          <p class="home-hero-meta">{{ heroVideo.channel }}</p>
          <span class="home-hero-play"><AppIcon name="play" :size="16" filled /> 再生する</span>
        </span>
      </router-link>

      <div v-if="!loading && !error && sections.length" class="home-shelves">
        <HomeShelf
          v-for="sec in sections"
          :key="sec.key"
          :title="sec.title"
          :videos="sec.videos"
        />
      </div>

      <EmptyState
        v-if="!loading && !error && !sections.length && !selectedVideos.length"
        icon="video"
        title="表示できる動画がありません"
        description="しばらくしてからもう一度お試しください。"
      />

      <Transition :name="tabDirection" mode="out-in">
        <VideoList
          v-if="!loading && !error && selectedVideos.length"
          :key="selectedCategory"
          :videos="selectedVideos"
          :title="currentCategoryLabel"
        />
      </Transition>
    </main>
    <footer class="footer">
      <p style="margin-block-start: 1px; color: var(--text-primary);">VYTUBE</p>
      <p style="color: var(--text-primary);">
        <a href="https://github.com/ajgpw/siatube" target="_blank" rel="noopener noreferrer">GitHub</a> |
        <a href="https://line.me/ti/g2/PT62G9W_N5WOkD7VECW3tftJlCn2KTJIVt6k7g" target="_blank" rel="noopener noreferrer">LINE</a> |
        <a href="https://www.chatwork.com/g/siatube" target="_blank" rel="noopener noreferrer">ChatWork</a>
      </p>
      <div class="Accesscount">
        表示回数
        <img src="https://count.getloli.com/@:siatube?name=%3Asiatube&theme=minecraft&padding=7&offset=0&align=top&scale=1&pixelated=1&darkmode=auto" style="width: 50%; max-width: 380px;">
      </div>
      <div style="color: var(--text-secondary);">バージョン{{ appVersion }}</div>
    </footer>
  </div>
</template>

<script>
import AppIcon from "@/components/common/AppIcon.vue";
import EmptyState from "@/components/common/EmptyState.vue";
import ErrorState from "@/components/common/ErrorState.vue";
import VideoList from "@/components/video/VideoList.vue";
import HomeShelf from "@/components/video/HomeShelf.vue";
import { buildHomeSections } from "@/utils/recommendations.js";
import { getHistoryRecordsLight } from "@/services/storage/historyManager.js";
import { getLikedVideos } from "@/services/storage/likesManager.js";
import { getPrimaryThumbnail } from "@/utils/formatters.js";
import { hqThumb, currentDpr } from "@/utils/imageQuality.js";
import { getPref } from "@/services/storage/uiPrefs.js";
import { APP_VERSION } from "@/config/version.js";

// 画面を行き来しても読み込み待ちが出ないよう、取得済みデータをメモリに保持する（保存データではない）
let trendCache = null;
const TREND_FRESH_MS = 3 * 60 * 1000;

export default {
  components: { VideoList, HomeShelf, AppIcon, EmptyState, ErrorState },
  data() {
    return {
      appVersion: APP_VERSION,
      trend: {
        trending: [],
        music: [],
        gaming: [],
      },
      loading: false,
      error: null,
      sections: [],
      selectedCategory: "trending",
      tabDirection: "vy-tab-next",
      categories: [
        { key: "trending", label: "急上昇" },
        { key: "gaming", label: "ゲーム" },
        { key: "music", label: "音楽" },
      ],
    };
  },
  computed: {
    // 取得できた「急上昇」の先頭の1本を特集カードにする（データが無ければ表示しない）
    heroVideo() {
      const list = Array.isArray(this.trend?.trending) ? this.trend.trending : [];
      return list.find((v) => v && v.id && v.type !== "channel") || null;
    },
    heroImage() {
      const v = this.heroVideo;
      if (!v) return "";
      const original = v.thumbnails?.standard?.url || v.thumbnails?.medium?.url || getPrimaryThumbnail(v.id);
      return hqThumb(original, Math.min(window.innerWidth, 1100), { quality: getPref("imageQuality"), dpr: currentDpr() });
    },
    selectedVideos() {
      return this.trend[this.selectedCategory] || [];
    },
    currentCategoryLabel() {
      const found = this.categories.find(
        (c) => c.key === this.selectedCategory
      );
      return found ? found.label : "";
    },
  },
  watch: {
    // タブの並び順に合わせて、新しい一覧が入ってくる向きを決める
    selectedCategory(next, prev) {
      const keys = this.categories.map((c) => c.key);
      this.tabDirection = keys.indexOf(next) >= keys.indexOf(prev) ? "vy-tab-next" : "vy-tab-prev";
    },
  },
  created() {
    document.title = "VYTUBE - ホーム";
    this.fetchTrendData();
  },
  methods: {
    async refreshSections() {
      // 履歴の読み込みに失敗しても、ホーム自体の表示は止めない
      let history = [];
      try {
        history = await getHistoryRecordsLight();
      } catch {
        history = [];
      }
      this.sections = buildHomeSections({
        trend: this.trend,
        history,
        likes: getLikedVideos(),
      });
    },
    async fetchTrendData() {
      // 保持済みのデータがあれば即表示。新しければ再取得しない（古ければ裏で更新）
      const cached = trendCache;
      if (cached) {
        this.trend = cached.data;
        this.loading = false;
        this.error = null;
        await this.refreshSections();
        if (Date.now() - cached.at < TREND_FRESH_MS) return;
      } else {
        this.loading = true;
      }
      this.error = null;
      try {
        const res = await fetch("https://raw.githubusercontent.com/ajgpw/youtubedata/refs/heads/main/trend-base64.json", {redirect: "follow",});
        if (!res.ok) throw new Error("データ取得失敗");
        const data = await res.json();
        trendCache = { data, at: Date.now() };
        this.trend = data;
        await this.refreshSections();
      } catch (e) {
        // 裏更新に失敗しても、表示中のデータはそのまま残す
        if (!cached) this.error = e?.message || "データ取得失敗";
      } finally {
        this.loading = false;
      }
    },
  },
};
</script>

<style scoped>
.Accesscount {
  font-size: 1rem;
  color: var(--text-primary);
}
.category-nav {
  display: flex;
  gap: 1rem;
  padding: 1rem;
  justify-content: center;
  background-color: var(--bg-primary);
  transition: background-color 0.3s ease;
}
.category-nav button {
  padding: 0.5rem 1rem;
  border: none;
  background: var(--bg-secondary);
  color: var(--text-primary);
  cursor: pointer;
  border-radius: 4px;
  font-weight: bold;
  transition: background-color 0.3s ease, color 0.3s ease;
}
.category-nav button:hover {
  background-color: var(--hover-bg);
}
.category-nav button.active {
  background-color: var(--accent-color);
  color: var(--on-accent);
}
.home-shelves {
  padding: var(--vy-space-2) 0 var(--vy-space-3);
}
.home-skeleton {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
  gap: var(--vy-space-5) var(--vy-space-4);
  padding: var(--vy-space-3);
}
.home-skeleton-thumb {
  aspect-ratio: 16 / 9;
}
.home-skeleton-line {
  height: 14px;
  margin-top: var(--vy-space-2);
  border-radius: 6px;
}
.home-skeleton-line.short {
  width: 60%;
}
.error {
  color: var(--accent-weak);
  padding: 1rem;
}
.loading {
  padding: 1rem;
  text-align: center;
  color: var(--text-primary);
}
main {
  padding: 1rem;
  background-color: var(--bg-primary);
  transition: background-color 0.3s ease;
}
.footer {
  margin-top: 0px;
  padding: 1rem;
  text-align: center;
  font-size: 0.9rem;
  color: var(--text-secondary);
  background-color: var(--bg-secondary);
  border-top: 1px solid var(--border-color);
  transition: background-color 0.3s ease, color 0.3s ease, border-color 0.3s ease;
}

.footer a {
  color: var(--accent-color);
  text-decoration: none;
  margin: 0 0.5rem;
  transition: color var(--vy-dur-2, 200ms) ease;
}

.footer a:hover {
  text-decoration: underline;
}

@media (max-width: 789px) {
  main { padding: 0; }
  .category-nav { justify-content: flex-start; overflow-x: auto; gap: 8px; padding: 12px; }
  .category-nav button { flex-shrink: 0; min-height: 44px; }
}

</style>
