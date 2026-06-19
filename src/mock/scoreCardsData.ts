// src/mock/scoreCardsData.ts
import type { ScoreItem } from '../types/trendRadar';

export const scoreCardsMockData: ScoreItem[] = [
  { label: '受关注度', score: 88, description: 'EV购车决策 + 电池安全 话题最热' },
  { label: '内容传播力', score: 72, description: 'TikTok 短视频传播效率最高' },
  { label: '用户互动性', score: 35, description: '评论区互动偏低，需提升话题性' },
  { label: '品牌影响力', score: 60, description: 'D3品牌观察类内容增长中' },
  { label: '生产难度', score: 90, description: '电池技术类内容专业门槛高' },
];
