import { reactive, computed } from 'vue';
import type { UnifiedPost, UnifiedDataset, Platform, FilterState } from '../types/post';
import dataset from '../mock/unifiedPosts.json';

const data = dataset as unknown as UnifiedDataset;

// 所有平台和分类（供 filter 组件使用）
export const allPlatforms: Platform[] = ['YouTube', 'Facebook', 'TikTok', 'X', 'Google'];
export const allCategories = Array.from(new Set(data.posts.map(p => p.category).filter(Boolean))).sort();

// 全局状态
const state = reactive({
  posts: data.posts as UnifiedPost[],
  filters: {
    dateRange: null as FilterState['dateRange'],
    quickRange: null as FilterState['quickRange'],
    platforms: new Set<Platform>() as Set<Platform>,
    categories: new Set<string>() as Set<string>,
    keyword: '',
  } as FilterState,
  selectedPost: null as UnifiedPost | null,
});

// 按日期范围过滤
function inDateRange(post: UnifiedPost, start: string, end: string): boolean {
  if (!post.publishedAt) return false;
  return post.publishedAt >= start && post.publishedAt <= end;
}

// 计算过滤后的帖子
export const filteredPosts = computed<UnifiedPost[]>(() => {
  let result = state.posts;

  // 日期范围
  if (state.filters.dateRange) {
    const [s, e] = state.filters.dateRange;
    result = result.filter(p => inDateRange(p, s, e));
  } else if (state.filters.quickRange) {
    const now = new Date();
    const start = new Date(now.getTime() - state.filters.quickRange * 24 * 3600 * 1000);
    result = result.filter(p => p.publishedAt && p.publishedAt >= start.toISOString());
  }

  // 平台
  if (state.filters.platforms.size > 0) {
    result = result.filter(p => state.filters.platforms.has(p.platform));
  }

  // 分类
  if (state.filters.categories.size > 0) {
    result = result.filter(p => state.filters.categories.has(p.category));
  }

  // 关键词
  if (state.filters.keyword.trim()) {
    const kw = state.filters.keyword.trim().toLowerCase();
    result = result.filter(p => p.title.toLowerCase().includes(kw));
  }

  return result;
});

// ============ 聚合统计（供图表使用） ============

// 按平台聚合
export const platformStats = computed(() => {
  const map: Record<Platform, { count: number; engagement: number }> = {
    YouTube: { count: 0, engagement: 0 },
    Facebook: { count: 0, engagement: 0 },
    TikTok: { count: 0, engagement: 0 },
    X: { count: 0, engagement: 0 },
    Google: { count: 0, engagement: 0 },
  };
  for (const p of filteredPosts.value) {
    map[p.platform].count++;
    map[p.platform].engagement += totalEngagement(p);
  }
  return map;
});

// 按分类聚合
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

// 按日聚合情感趋势（简化：按日统计帖数作为热度）
export const dailyStats = computed(() => {
  const map: Record<string, { date: string; count: number; engagement: number }> = {};
  for (const p of filteredPosts.value) {
    if (!p.publishedAt) continue;
    const day = p.publishedAt.slice(0, 10);
    if (!map[day]) map[day] = { date: day, count: 0, engagement: 0 };
    map[day].count++;
    map[day].engagement += totalEngagement(p);
  }
  return Object.values(map).sort((a, b) => a.date.localeCompare(b.date));
});

// 热点 Top N（按互动量）
export const topPosts = computed(() => {
  return [...filteredPosts.value]
    .sort((a, b) => totalEngagement(b) - totalEngagement(a))
    .slice(0, 10);
});

// 关键词云（从标题抽取，按分类分色）
export const wordCloudData = computed(() => {
  const wordMap: Record<string, { count: number; category: string }> = {};
  for (const p of filteredPosts.value) {
    const words = extractKeywords(p.title);
    for (const w of words) {
      if (!wordMap[w]) wordMap[w] = { count: 0, category: p.category };
      wordMap[w].count++;
    }
  }
  return Object.entries(wordMap)
    .map(([name, info]) => ({ name, value: info.count, category: info.category }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 60);
});

// 雷达图：按分类维度聚合
export const radarData = computed(() => {
  const cats = allCategories.slice(0, 6);  // 取前6类
  const values = cats.map(cat => {
    const items = filteredPosts.value.filter(p => p.category === cat);
    return items.length;
  });
  return { indicators: cats.map(c => ({ name: c, max: Math.max(...values, 10) })), values };
});

// ============ 工具函数 ============

function totalEngagement(p: UnifiedPost): number {
  const m = p.metrics;
  return (m.views || 0) + (m.likes || 0) + (m.comments || 0) + (m.shares || 0) + (m.reposts || 0) + (m.replies || 0) + (m.quotes || 0);
}

function extractKeywords(title: string): string[] {
  // 简单分词：英文按空格，过滤停用词和短词
  const stop = new Set(['the', 'a', 'an', 'and', 'or', 'to', 'in', 'of', 'for', 'on', 'with', 'at', 'by', 'from', 'is', 'are', 'was', 'were', 'this', 'that', 'it', 'be', 'will', 'has', 'have', 'had', 'not', 'but', 'they', 'you', 'your', 'we', 'our', 'his', 'her', 'its', 'their']);
  const words = title.toLowerCase().split(/[^a-z0-9\u4e00-\u9fa5]+/).filter(w => {
    if (!w) return false;
    if (stop.has(w)) return false;
    if (w.length < 2) return false;
    return true;
  });
  return words;
}

// ============ Actions ============

export function setQuickRange(days: 7 | 14 | 30 | null) {
  state.filters.quickRange = days;
  state.filters.dateRange = null;
}

export function setDateRange(start: string | null, end: string | null) {
  if (!start || !end) {
    state.filters.dateRange = null;
  } else {
    state.filters.dateRange = [start, end];
  }
  state.filters.quickRange = null;
}

export function togglePlatform(p: Platform) {
  if (state.filters.platforms.has(p)) {
    state.filters.platforms.delete(p);
  } else {
    state.filters.platforms.add(p);
  }
}

export function toggleCategory(c: string) {
  if (state.filters.categories.has(c)) {
    state.filters.categories.delete(c);
  } else {
    state.filters.categories.add(c);
  }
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
