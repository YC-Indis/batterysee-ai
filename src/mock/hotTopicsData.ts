// src/mock/hotTopicsData.ts
import type { HotTopicItem } from '../types/trendRadar';

export const hotTopicsMockData: HotTopicItem[] = [
  { rank: 1,  topic: '电动车购车补贴政策变化',       volume: 1820, changePercent: 35.2,  sentimentBreakdown: { positive: 65, negative: 20, neutral: 15 } },
  { rank: 2,  topic: '固态电池量产进展',             volume: 1650, changePercent: 28.6,  sentimentBreakdown: { positive: 72, negative: 8,  neutral: 20 } },
  { rank: 3,  topic: 'TikTok 电动车评测视频爆火',    volume: 1430, changePercent: 52.3,  sentimentBreakdown: { positive: 80, negative: 5,  neutral: 15 } },
  { rank: 4,  topic: '充电桩基础设施建设争议',        volume: 1280, changePercent: -12.5, sentimentBreakdown: { positive: 30, negative: 55, neutral: 15 } },
  { rank: 5,  topic: '电池回收政策落地',             volume: 1150, changePercent: 18.4,  sentimentBreakdown: { positive: 60, negative: 15, neutral: 25 } },
  { rank: 6,  topic: '家庭储能回本周期讨论',         volume: 980,  changePercent: 8.7,   sentimentBreakdown: { positive: 55, negative: 25, neutral: 20 } },
  { rank: 7,  topic: '网约车电动化成本对比',         volume: 860,  changePercent: 15.1,  sentimentBreakdown: { positive: 50, negative: 30, neutral: 20 } },
  { rank: 8,  topic: '欧洲禁燃令时间表',             volume: 820,  changePercent: -5.3,  sentimentBreakdown: { positive: 45, negative: 35, neutral: 20 } },
  { rank: 9,  topic: '快充对电池寿命影响',           volume: 750,  changePercent: 22.8,  sentimentBreakdown: { positive: 40, negative: 45, neutral: 15 } },
  { rank: 10, topic: 'AIDC 数据中心储能需求',        volume: 690,  changePercent: 42.1,  sentimentBreakdown: { positive: 68, negative: 10, neutral: 22 } },
];
