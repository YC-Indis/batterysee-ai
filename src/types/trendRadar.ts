// src/types/trendRadar.ts

// ===== 通用 =====
export type Platform = 'TikTok' | 'X' | 'YouTube' | 'LinkedIn';
export type Sentiment = 'positive' | 'negative' | 'neutral';
export type TagCategory = 'audience' | 'content' | 'region';

// ===== 雷达图 =====
export interface RadarDataPoint {
  dimension: string;
  value: number;
  max?: number;
}
export interface RadarChartProps {
  data: RadarDataPoint[];
  title?: string;
  loading?: boolean;
  empty?: boolean;
}

// ===== 评分卡片 =====
export interface ScoreItem {
  label: string;
  score: number;
  description?: string;
}
export interface ScoreCardsProps {
  items: ScoreItem[];
  totalScore?: number;
  statusText?: string;
  loading?: boolean;
  empty?: boolean;
}

// ===== 饼图 =====
export interface PieDataItem {
  name: string;
  value: number;
  percentage: number;
  color: string;
}
export interface PieChartProps {
  data: PieDataItem[];
  title?: string;
  loading?: boolean;
  empty?: boolean;
}

// ===== 词云 =====
export interface WordCloudItem {
  text: string;
  weight: number;
  color?: string;
  category?: TagCategory;
}
export interface WordCloudProps {
  data: WordCloudItem[];
  onItemClick?: (item: WordCloudItem) => void;
  loading?: boolean;
  empty?: boolean;
}

// ===== 情感趋势 =====
export interface SentimentTrendPoint {
  date: string;
  positive: number;
  negative: number;
  neutral: number;
}
export interface SentimentTrendProps {
  data: SentimentTrendPoint[];
  title?: string;
  loading?: boolean;
  empty?: boolean;
}

// ===== 热点话题 =====
export interface HotTopicItem {
  rank: number;
  topic: string;
  volume: number;
  changePercent: number;
  sentimentBreakdown: {
    positive: number;
    negative: number;
    neutral: number;
  };
}
export interface HotTopicListProps {
  data: HotTopicItem[];
  loading?: boolean;
  empty?: boolean;
}
