// src/api/trendRadar.ts
// 数据请求接口 - MVP 阶段直接返回 mock 数据，后续对接后端时替换

import { radarMockData } from '../mock/radarData';
import { scoreCardsMockData } from '../mock/scoreCardsData';
import { pieMockData } from '../mock/pieData';
import { wordCloudMockData } from '../mock/wordCloudData';
import { sentimentTrendMockData } from '../mock/sentimentTrendData';
import { hotTopicsMockData } from '../mock/hotTopicsData';

import type {
  RadarDataPoint,
  ScoreItem,
  PieDataItem,
  WordCloudItem,
  SentimentTrendPoint,
  HotTopicItem,
} from '../types/trendRadar';

// 模拟网络延迟
function delay<T>(data: T, ms = 300): Promise<T> {
  return new Promise((resolve) => setTimeout(() => resolve(data), ms));
}

export function fetchRadarData(): Promise<RadarDataPoint[]> {
  return delay(radarMockData);
}

export function fetchScoreCardsData(): Promise<ScoreItem[]> {
  return delay(scoreCardsMockData);
}

export function fetchPieData(): Promise<PieDataItem[]> {
  return delay(pieMockData);
}

export function fetchWordCloudData(): Promise<WordCloudItem[]> {
  return delay(wordCloudMockData);
}

export function fetchSentimentTrendData(): Promise<SentimentTrendPoint[]> {
  return delay(sentimentTrendMockData);
}

export function fetchHotTopicsData(): Promise<HotTopicItem[]> {
  return delay(hotTopicsMockData);
}
