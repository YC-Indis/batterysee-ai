export type PageId =
  | 'home'
  | 'trend-radar'
  | 'content-opportunity'
  | 'topic-recommendation'
  | 'content-production'
  | 'risk-alert'
  | 'account-distribution'
  | 'dify-workflow'
  | 'help';

export interface NavItem {
  id: PageId;
  label: string;
  icon?: string;
  group?: string;
  /** 占位页说明，后续填肉 */
  placeholderHint?: string;
}

/** 驾驶舱核心流程（展示用） */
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
  { id: 'trend-radar', label: '趋势雷达', icon: '📡', group: '热点舆情驾驶舱' },
  { id: 'content-opportunity', label: '内容机会', icon: '💡', group: '热点舆情驾驶舱' },
  { id: 'topic-recommendation', label: '选题推荐', icon: '🎯', group: '热点舆情驾驶舱' },
  { id: 'content-production', label: '内容生产', icon: '✍️', group: '热点舆情驾驶舱', placeholderHint: '看板型模块，后续迭代' },
  { id: 'risk-alert', label: '风险预警', icon: '⚠️', group: '热点舆情驾驶舱', placeholderHint: '看板型模块，后续迭代' },
  { id: 'account-distribution', label: '账号分发', icon: '📤', group: '热点舆情驾驶舱' },
  { id: 'dify-workflow', label: 'Dify 编排', icon: '⚙️', group: '工作流演示' },
  { id: 'help', label: '帮助文档', icon: '📖', group: '系统支持' },
];

export const PAGE_TITLES: Record<PageId, string> = {
  home: '首页 · 驾驶舱总览',
  'trend-radar': '趋势雷达 · 五维社媒分析',
  'content-opportunity': '内容机会 · 热点话题识别',
  'topic-recommendation': '选题推荐 · 分平台选题',
  'content-production': '内容生产 · 排期与剪辑规划',
  'risk-alert': '风险预警 · 舆情分级监测',
  'account-distribution': '账号分发 · 矩阵人设匹配',
  'dify-workflow': 'Dify 多智能体编排与 RAG',
  help: '帮助文档',
};

export const PAGE_PLACEHOLDER: Partial<Record<PageId, string>> = {
  home: '驾驶舱总览开发中。可先进入「趋势雷达」查看检索数据的五维分析与热点词云。',
  'content-opportunity': '基于检索数据识别内容机会：热门话题榜、机会评分、推荐发布平台。',
  'topic-recommendation': '将热点话题映射为 TikTok / YouTube / X / LinkedIn 等平台选题（LinkedIn 暂用 Google 新闻清洗补充）。',
  'content-production': '看板型模块：今日推荐、本周规划、精剪/粗剪/混剪数量建议。后续迭代。',
  'risk-alert': '看板型模块：Battery Fire、Recall、Policy Change 等风险分类与等级评估。后续迭代。',
  'account-distribution': '将选题与矩阵账号人设匹配，辅助多账号分发决策。',
};
