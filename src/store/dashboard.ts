import { reactive, computed } from 'vue';
import type { UnifiedPost, Platform, FilterState } from '../types/post';
import { fetchPosts } from '../api/posts';

export const allPlatforms: Platform[] = ['YouTube', 'Facebook', 'TikTok', 'X', 'Google', 'LinkedIn'];

const state = reactive({
  posts: [] as UnifiedPost[],
  loading: false,
  error: null as string | null,
  lastFetchedAt: null as string | null,
  filters: {
    dateRange: null as FilterState['dateRange'],
    quickRange: null as FilterState['quickRange'],
    platforms: new Set<Platform>() as Set<Platform>,
    categories: new Set<string>() as Set<string>,
    keyword: '',
  } as FilterState,
  selectedPost: null as UnifiedPost | null,
});

export const allCategories = computed(() =>
  Array.from(new Set(state.posts.map(p => p.category).filter(Boolean))).sort(),
);

function parsePublishedAt(raw: string | null): number | null {
  if (!raw) return null;
  const ms = Date.parse(raw);
  return Number.isNaN(ms) ? null : ms;
}

function inDateRange(post: UnifiedPost, start: string, end: string): boolean {
  const ms = parsePublishedAt(post.publishedAt);
  if (ms === null) return false;
  const startMs = Date.parse(start);
  const endMs = Date.parse(end + 'T23:59:59.999Z');
  return ms >= startMs && ms <= endMs;
}

export const filteredPosts = computed<UnifiedPost[]>(() => {
  let result = state.posts;

  if (state.filters.dateRange) {
    const [s, e] = state.filters.dateRange;
    result = result.filter(p => inDateRange(p, s, e));
  } else if (state.filters.quickRange) {
    const startMs = Date.now() - state.filters.quickRange * 24 * 3600 * 1000;
    result = result.filter(p => {
      const ms = parsePublishedAt(p.publishedAt);
      return ms !== null && ms >= startMs;
    });
  }

  if (state.filters.platforms.size > 0) {
    result = result.filter(p => state.filters.platforms.has(p.platform));
  }

  if (state.filters.categories.size > 0) {
    result = result.filter(p => state.filters.categories.has(p.category));
  }

  if (state.filters.keyword.trim()) {
    const kw = state.filters.keyword.trim().toLowerCase();
    result = result.filter(p => p.title.toLowerCase().includes(kw));
  }

  return result;
});

export const platformStats = computed(() => {
  const map: Record<Platform, { count: number; engagement: number }> = {
    YouTube: { count: 0, engagement: 0 },
    Facebook: { count: 0, engagement: 0 },
    TikTok: { count: 0, engagement: 0 },
    X: { count: 0, engagement: 0 },
    Google: { count: 0, engagement: 0 },
    LinkedIn: { count: 0, engagement: 0 },
  };
  for (const p of filteredPosts.value) {
    map[p.platform].count++;
    map[p.platform].engagement += totalEngagement(p);
  }
  return map;
});

export const categoryStats = computed(() => {
  const map: Record<string, { count: number; engagement: number }> = {};
  for (const p of filteredPosts.value) {
    if (!p.category) continue;
    if (!map[p.category]) map[p.category] = { count: 0, engagement: 0 };
    map[p.category].count++;
    map[p.category].engagement += totalEngagement(p);
  }
  return map;
});

export const dailyStats = computed(() => {
  const map: Record<string, { date: string; count: number; engagement: number }> = {};
  for (const p of filteredPosts.value) {
    const ms = parsePublishedAt(p.publishedAt);
    if (ms === null) continue;
    const day = new Date(ms).toISOString().slice(0, 10);
    if (!map[day]) map[day] = { date: day, count: 0, engagement: 0 };
    map[day].count++;
    map[day].engagement += totalEngagement(p);
  }
  return Object.values(map).sort((a, b) => a.date.localeCompare(b.date));
});

export const topPosts = computed(() =>
  [...filteredPosts.value].sort((a, b) => totalEngagement(b) - totalEngagement(a)).slice(0, 10),
);

export const wordCloudData = computed(() => {
  const wordMap: Record<string, { count: number; category: string }> = {};
  for (const p of filteredPosts.value) {
    for (const w of extractKeywords(p.title)) {
      if (!wordMap[w]) wordMap[w] = { count: 0, category: p.category };
      wordMap[w].count++;
    }
  }
  return Object.entries(wordMap)
    .map(([name, info]) => ({ name, value: info.count, category: info.category }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 60);
});

export const radarData = computed(() => {
  const cats = allCategories.value.slice(0, 6);
  const values = cats.map(cat => filteredPosts.value.filter(p => p.category === cat).length);
  return { indicators: cats.map(c => ({ name: c, max: Math.max(...values, 10) })), values };
});

function totalEngagement(p: UnifiedPost): number {
  const m = p.metrics;
  return (m.views || 0) + (m.likes || 0) + (m.comments || 0) + (m.shares || 0)
    + (m.reposts || 0) + (m.replies || 0) + (m.quotes || 0);
}

function extractKeywords(title: string): string[] {
  const stop = new Set(['the', 'a', 'an', 'and', 'or', 'to', 'in', 'of', 'for', 'on', 'with', 'at', 'by', 'from', 'is', 'are', 'was', 'were', 'this', 'that', 'it', 'be', 'will', 'has', 'have', 'had', 'not', 'but', 'they', 'you', 'your', 'we', 'our', 'his', 'her', 'its', 'their']);
  return title.toLowerCase().split(/[^a-z0-9\u4e00-\u9fa5]+/).filter(w => w && !stop.has(w) && w.length >= 2);
}

export async function loadPosts() {
  state.loading = true;
  state.error = null;
  try {
    const data = await fetchPosts();
    state.posts = data.posts;
    state.lastFetchedAt = data.generatedAt;
  } catch (e) {
    state.error = e instanceof Error ? e.message : '加载失败';
  } finally {
    state.loading = false;
  }
}

export function setQuickRange(days: 7 | 14 | 30 | null) {
  state.filters.quickRange = days;
  state.filters.dateRange = null;
}

export function setDateRange(start: string | null, end: string | null) {
  state.filters.dateRange = !start || !end ? null : [start, end];
  state.filters.quickRange = null;
}

export function togglePlatform(p: Platform) {
  if (state.filters.platforms.has(p)) state.filters.platforms.delete(p);
  else state.filters.platforms.add(p);
}

export function toggleCategory(c: string) {
  if (state.filters.categories.has(c)) state.filters.categories.delete(c);
  else state.filters.categories.add(c);
}

export function setKeyword(kw: string) {
  state.filters.keyword = kw;
}

export function selectPost(p: UnifiedPost | null) {
  state.selectedPost = p;
}

export function resetFilters() {
  state.filters.quickRange = null;
  state.filters.dateRange = null;
  state.filters.platforms.clear();
  state.filters.categories.clear();
  state.filters.keyword = '';
}

export function useStore() {
  return {
    state,
    filteredPosts,
    platformStats,
    categoryStats,
    dailyStats,
    topPosts,
    wordCloudData,
    radarData,
    loadPosts,
    setQuickRange,
    setDateRange,
    togglePlatform,
    toggleCategory,
    setKeyword,
    selectPost,
    resetFilters,
    allPlatforms,
    allCategories,
  };
}

export function buildPostsContext(limit = 12) {
  return state.posts.slice(0, limit).map(p => ({
    platform: p.platform,
    title: p.title.slice(0, 120),
    author: p.author,
  }));
}
