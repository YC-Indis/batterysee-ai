import type { TagCategory } from './trendRadar';

/** 内容机会 · 热门 Hashtag（演示） */
export interface DemoHashtag {
  text: string;
  weight: number;
  category: TagCategory;
}

export const demoHashtags: DemoHashtag[] = [
  { text: '#SolidStateBattery', weight: 42, category: 'content' },
  { text: '#LithiumPrice', weight: 38, category: 'content' },
  { text: '#EVBattery', weight: 35, category: 'content' },
  { text: '#EnergyStorage', weight: 32, category: 'content' },
  { text: '#CATL', weight: 28, category: 'audience' },
  { text: '#ThermalRunaway', weight: 26, category: 'audience' },
  { text: '#BatteryRecall', weight: 24, category: 'audience' },
  { text: '#GridStorage', weight: 22, category: 'content' },
  { text: '#SodiumIon', weight: 20, category: 'content' },
  { text: '#RangeAnxiety', weight: 18, category: 'audience' },
];

/** Idea 策略库条目（演示） */
export interface DemoIdea {
  id: string;
  title: string;
  platforms: string[];
  source: string;
}

export const demoIdeas: DemoIdea[] = [
  {
    id: 'idea-1',
    title: 'Solid State Battery 海外传播策略',
    platforms: ['TikTok', 'YouTube'],
    source: '内容机会',
  },
];

/** 矩阵账号人设（演示） */
export interface DemoAccount {
  id: string;
  name: string;
  persona: string;
  platforms: string[];
  audience: string;
}

export const demoAccounts: DemoAccount[] = [
  { id: 'a1', name: 'BatteryTech Pro', persona: '技术解读', platforms: ['YouTube', 'LinkedIn'], audience: 'Professional' },
  { id: 'a2', name: 'EV Daily', persona: '消费科普', platforms: ['TikTok', 'X'], audience: 'General Public' },
  { id: 'a3', name: 'Energy Watch', persona: '行业趋势', platforms: ['X', 'YouTube'], audience: 'Investor' },
  { id: 'a4', name: 'Storage Insights', persona: '储能应用', platforms: ['LinkedIn', 'YouTube'], audience: 'Professional' },
];

/** 风险分类（演示） */
export interface RiskCategory {
  id: string;
  label: string;
  labelZh: string;
  color: string;
  count: number;
}

export const demoRiskCategories: RiskCategory[] = [
  { id: 'fire', label: 'Battery Fire', labelZh: '电池起火', color: '#ef4444', count: 0 },
  { id: 'thermal', label: 'Thermal Runaway', labelZh: '热失控', color: '#f97316', count: 0 },
  { id: 'recall', label: 'Recall', labelZh: '召回事件', color: '#eab308', count: 0 },
  { id: 'policy', label: 'Policy Change', labelZh: '政策变化', color: '#3b82f6', count: 0 },
  { id: 'controversy', label: 'Industry Controversy', labelZh: '行业争议', color: '#8b5cf6', count: 0 },
];

export const demoPlatforms = ['TikTok', 'YouTube', 'X', 'LinkedIn'] as const;

export const demoTopicTitle = 'Solid State Battery · 固态电池量产进展';
