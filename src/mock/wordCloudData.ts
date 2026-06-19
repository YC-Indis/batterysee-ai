// src/mock/wordCloudData.ts
import type { WordCloudItem } from '../types/trendRadar';

export const wordCloudMockData: WordCloudItem[] = [
  // 受众人群标签
  { text: '#首次电动车购买', weight: 95, category: 'audience' },
  { text: '#成熟电动车车主', weight: 88, category: 'audience' },
  { text: '#家庭用车', weight: 82, category: 'audience' },
  { text: '#年轻城市通勤者', weight: 78, category: 'audience' },
  { text: '#网约车司机', weight: 75, category: 'audience' },
  { text: '#城市配送物流', weight: 70, category: 'audience' },
  { text: '#长途货运', weight: 62, category: 'audience' },
  { text: '#电池产业从业者', weight: 68, category: 'audience' },
  { text: '#行业观察者', weight: 65, category: 'audience' },
  { text: '#家庭储能用户', weight: 72, category: 'audience' },
  { text: '#工商业用能', weight: 58, category: 'audience' },
  { text: '#电池回收', weight: 55, category: 'audience' },
  { text: '#零碳生活实践者', weight: 50, category: 'audience' },
  { text: '#户外移动能源', weight: 48, category: 'audience' },

  // 内容选题标签
  { text: '#购车决策', weight: 92, category: 'content' },
  { text: '#真实使用体验', weight: 90, category: 'content' },
  { text: '#充电与补能', weight: 86, category: 'content' },
  { text: '#商用电动化', weight: 80, category: 'content' },
  { text: '#电池基础知识', weight: 85, category: 'content' },
  { text: '#快充技术', weight: 82, category: 'content' },
  { text: '#电池安全', weight: 95, category: 'content' },
  { text: '#电池寿命', weight: 78, category: 'content' },
  { text: '#固态电池', weight: 70, category: 'content' },
  { text: '#家庭储能', weight: 75, category: 'content' },
  { text: '#工商业储能', weight: 68, category: 'content' },
  { text: '#电网级储能', weight: 60, category: 'content' },
  { text: '#绿色通勤', weight: 65, category: 'content' },
  { text: '#零碳社区', weight: 52, category: 'content' },
  { text: '#电池制造', weight: 63, category: 'content' },
  { text: '#材料供应', weight: 55, category: 'content' },
  { text: '#梯次利用', weight: 50, category: 'content' },
  { text: '#EV市场趋势', weight: 77, category: 'content' },
  { text: '#储能市场', weight: 64, category: 'content' },

  // 区域场景标签
  { text: '#北美场景', weight: 85, category: 'region' },
  { text: '#欧洲场景', weight: 82, category: 'region' },
  { text: '#东南亚场景', weight: 75, category: 'region' },
  { text: '#中东场景', weight: 60, category: 'region' },
  { text: '#拉美场景', weight: 65, category: 'region' },
  { text: '#大洋洲场景', weight: 55, category: 'region' },
];
