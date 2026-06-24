import { API_BASE } from './config';

export interface RiskAlert {
  id: number;
  postId: string;
  level: number;
  riskType: string;
  title: string;
  reason: string;
  region: string;
  category: string;
  platform: string;
  link: string;
  batch: string;
  createdAt: string;
}

export interface RiskSummary {
  L1: number;
  L2: number;
  L3: number;
  L4: number;
  byType: Record<string, number>;
}

export async function fetchRiskAlerts(limit = 50): Promise<{ alerts: RiskAlert[]; summary: RiskSummary }> {
  const res = await fetch(`${API_BASE}/api/v1/risk/alerts?limit=${limit}`);
  if (!res.ok) throw new Error(`加载风险预警失败 (${res.status})`);
  return res.json() as Promise<{ alerts: RiskAlert[]; summary: RiskSummary }>;
}
