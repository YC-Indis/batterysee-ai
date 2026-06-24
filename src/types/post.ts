// 统一帖子模型
export type Platform = 'YouTube' | 'TikTok' | 'X' | 'Google' | 'LinkedIn';

export interface PostMetrics {
  views?: number;
  likes?: number;
  comments?: number;
  shares?: number;
  reposts?: number;
  replies?: number;
  quotes?: number;
}

export interface UnifiedPost {
  id: string;
  platform: Platform;
  title: string;
  link: string;
  author: string;
  publishedAt: string | null;
  category: string;
  region?: string;
  batch: string;
  level?: number;
  riskType?: string;
  riskReason?: string;
  metrics: PostMetrics;
}

export interface UnifiedDataset {
  generatedAt: string;
  total: number;
  platforms: Record<string, number>;
  posts: UnifiedPost[];
}

// 筛选状态
export interface FilterState {
  dateRange: [string, string] | null;   // [start, end] ISO date
  quickRange: 7 | 14 | 30 | null;       // 快捷选项
  platforms: Set<Platform>;             // 空 = 全选
  categories: Set<string>;              // 空 = 全选
  keyword: string;
}
