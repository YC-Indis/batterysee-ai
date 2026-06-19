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

/** Dify 工作流节点（演示） */
export interface WorkflowNode {
  id: string;
  title: string;
  tag: string;
  desc: string;
  status: string;
  row: number;
  col: number;
}

export const demoWorkflowNodes: WorkflowNode[] = [
  { id: 'input', title: '文本话题输入', tag: 'Gateway', desc: '痛点放大（续航焦虑）', status: '文本直通', row: 0, col: 1 },
  { id: 'asr', title: '语音转文字', tag: 'ASR', desc: '等待音频流输入…', status: '演示', row: 1, col: 0 },
  { id: 'vision', title: '多模态解析', tag: 'Vision', desc: 'OCR / 表格还原', status: '演示', row: 1, col: 2 },
  { id: 'gateway', title: '意图鉴权网关', tag: 'Filter', desc: '输入安全审计', status: 'VIP 无感放行', row: 2, col: 1 },
  { id: 'rag', title: '知识库检索', tag: 'RAG', desc: '混合检索 · 召回 3 切片', status: '配置', row: 3, col: 0 },
  { id: 'sql', title: 'SQL 智能代理', tag: 'SQL', desc: '自然语言转 SQL', status: '演示', row: 3, col: 2 },
  { id: 'agent', title: '多 Agent 协同', tag: 'LLM', desc: '分工与多语调色', status: '集群就绪', row: 4, col: 0 },
  { id: 'audit', title: '合规审计', tag: 'Filter', desc: '违禁词过滤拦截', status: '严格模式', row: 4, col: 2 },
  { id: 'output', title: '结束输出', tag: 'Output', desc: '结果预览', status: '等待执行…', row: 5, col: 1 },
];

export const demoPlatforms = ['TikTok', 'YouTube', 'X', 'LinkedIn'] as const;

export const demoTopicTitle = 'Solid State Battery · 固态电池量产进展';
