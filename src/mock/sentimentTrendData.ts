// src/mock/sentimentTrendData.ts
import type { SentimentTrendPoint } from '../types/trendRadar';

// 生成近 14 天的 mock 数据
function generateSentimentData(days: number): SentimentTrendPoint[] {
  const data: SentimentTrendPoint[] = [];
  const today = new Date('2026-06-19');
  const base = { positive: 320, negative: 80, neutral: 150 };
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const dateStr = d.toISOString().slice(0, 10);
    const growth = (days - i) / days;
    data.push({
      date: dateStr,
      positive: Math.round(base.positive * (1 + growth * 1.1) + Math.random() * 40),
      negative: Math.round(base.negative * (1 + growth * 1.5) + Math.random() * 30),
      neutral:  Math.round(base.neutral * (1 + growth * 0.9) + Math.random() * 20),
    });
  }
  return data;
}

export const sentimentTrendMockData: SentimentTrendPoint[] = generateSentimentData(14);
