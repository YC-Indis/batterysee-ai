export type PageId =
  | 'home'
  | 'content-search'
  | 'trend-radar'
  | 'content-opportunity'
  | 'topic-recommendation'
  | 'content-production'
  | 'risk-alert'
  | 'account-distribution'
  | 'settings';

export interface NavItem {
  id: PageId;
  label: string;
  icon?: string;
  group?: string;
  placeholderHint?: string;
}

export const COCKPIT_FLOW = [
  '趋势雷达',
  '内容机会',
  '选题推荐',
  '内容生产',
  '风险预警',
  '账号分发',
] as const;

export const NAV_ITEMS: NavItem[] = [
  { id: 'home', label: '首页', icon: '🏠' },
  { id: 'content-search', label: '内容检索', icon: '🔍', group: '工作流' },
  { id: 'trend-radar', label: '趋势雷达', icon: '📡', group: 'BATTERY SOCIAL' },
  { id: 'content-opportunity', label: '内容机会', icon: '💡', group: 'BATTERY SOCIAL' },
  { id: 'topic-recommendation', label: '选题推荐', icon: '🎯', group: 'BATTERY SOCIAL' },
  { id: 'content-production', label: '内容生产', icon: '✍️', group: 'BATTERY SOCIAL', placeholderHint: '看板型模块，后续迭代' },
  { id: 'risk-alert', label: '风险预警', icon: '⚠️', group: 'BATTERY SOCIAL', placeholderHint: '看板型模块，后续迭代' },
  { id: 'account-distribution', label: '账号分发', icon: '📤', group: 'BATTERY SOCIAL' },
  { id: 'settings', label: '系统设置', icon: '⚙️', group: '工作流' },
];

export const PAGE_TITLES: Record<PageId, string> = {
  home: '首页 · 驾驶舱总览',
  'content-search': '内容检索 · 工作流交互',
  'trend-radar': '趋势雷达 · 五维社媒分析',
  'content-opportunity': '内容机会 · 热点话题识别',
  'topic-recommendation': '选题推荐 · 分平台选题',
  'content-production': '内容生产 · 排期与剪辑规划',
  'risk-alert': '风险预警 · 舆情分级监测',
  'account-distribution': '账号分发 · 矩阵人设匹配',
  settings: '系统设置 · API 与工作流',
};

export const PAGE_PLACEHOLDER: Partial<Record<PageId, string>> = {
  home: '驾驶舱总览：模块入口与平台说明。',
  'content-search': '提交 A–F 标签检索词，触发 n8n 四平台采集。',
  'content-opportunity': '基于检索数据识别内容机会：热门话题榜、机会评分、推荐发布平台。',
  'topic-recommendation': '将热点话题映射为 TikTok / YouTube / X / LinkedIn 等平台选题。',
  'content-production': '看板型模块：今日推荐、本周规划、精剪/粗剪/混剪数量建议。',
  'risk-alert': '看板型模块：Battery Fire、Recall、Policy Change 等风险分类与等级评估。',
  'account-distribution': '将选题与矩阵账号人设匹配，辅助多账号分发决策。',
  settings: '配置 DeepSeek API Key、模型与 n8n Webhook。',
};

export const PAGE_LABELS: Record<PageId, string> = {
  home: '首页',
  'content-search': '内容检索',
  'trend-radar': '趋势雷达',
  'content-opportunity': '内容机会',
  'topic-recommendation': '选题推荐',
  'content-production': '内容生产',
  'risk-alert': '风险预警',
  'account-distribution': '账号分发',
  settings: '系统设置',
};
