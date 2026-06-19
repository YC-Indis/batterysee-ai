// src/mock/radarData.ts
import type { RadarDataPoint } from '../types/trendRadar';

export const radarMockData: RadarDataPoint[] = [
  { dimension: '受关注度', value: 88, max: 100 },
  { dimension: '内容传播力', value: 72, max: 100 },
  { dimension: '品牌影响力', value: 60, max: 100 },
  { dimension: '用户互动性', value: 35, max: 100 },
  { dimension: '生产难度', value: 90, max: 100 },
];
