export type PageId =
  | 'home'
  | 'content-search'
  | 'data-library'
  | 'trend-radar'
  | 'content-opportunity'
  | 'topic-recommendation'
  | 'content-production'
  | 'risk-alert'
  | 'account-distribution'
  | 'settings';

export type NavGroupKey = 'workflow' | 'batterySocial';

export interface NavItemDef {
  id: PageId;
  icon?: string;
  group?: NavGroupKey;
  placeholderHint?: boolean;
}

/** Cockpit workflow order (page ids) */
export const COCKPIT_FLOW_IDS: PageId[] = [
  'trend-radar',
  'content-opportunity',
  'topic-recommendation',
  'content-production',
  'risk-alert',
  'account-distribution',
];

export const NAV_ITEMS: NavItemDef[] = [
  { id: 'home', icon: '🏠' },
  { id: 'content-search', icon: '🔍', group: 'workflow' },
  { id: 'data-library', icon: '🗂️', group: 'workflow' },
  { id: 'trend-radar', icon: '📡', group: 'batterySocial' },
  { id: 'content-opportunity', icon: '💡', group: 'batterySocial' },
  { id: 'topic-recommendation', icon: '🎯', group: 'batterySocial' },
  { id: 'content-production', icon: '✍️', group: 'batterySocial', placeholderHint: true },
  { id: 'risk-alert', icon: '⚠️', group: 'batterySocial', placeholderHint: true },
  { id: 'account-distribution', icon: '📤', group: 'batterySocial' },
  { id: 'settings', icon: '⚙️', group: 'workflow' },
];

/** @deprecated use pageLabel() from i18n */
export const PAGE_LABELS: Record<PageId, string> = {
  home: '首页',
  'content-search': '内容检索',
  'data-library': '内容库',
  'trend-radar': '趋势雷达',
  'content-opportunity': '内容机会',
  'topic-recommendation': '选题推荐',
  'content-production': '内容生产',
  'risk-alert': '风险预警',
  'account-distribution': '账号分发',
  settings: '系统设置',
};
