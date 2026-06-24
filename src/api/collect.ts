import { API_BASE } from './config';
import type { UnifiedPost } from '../types/post';

export interface CollectItem {
  region: string;
  label: string;
  query: string;
}

export interface CollectPlatformSummary {
  posts: number;
  filtered?: number;
  errors: string[];
}

export interface CollectResult {
  batch: string;
  collected: number;
  inserted: number;
  updated: number;
  filteredDead?: number;
  quotaExceeded?: boolean;
  quotaErrors?: string[];
  quotaPlatforms?: string[];
  riskGraded?: number;
  platforms: Record<string, CollectPlatformSummary>;
  items: Array<{
    region: string;
    query: string;
    label: string;
    platforms: Record<string, { ok: boolean; count?: number; error?: string }>;
  }>;
  posts: UnifiedPost[];
}

export interface CollectJob {
  jobId: number;
  status: string;
  progress: { done: number; total: number; message?: string };
  batch: string;
  error: string;
  result: CollectResult | null;
  createdAt?: string;
  updatedAt?: string;
}

export async function startCollectJob(
  items: CollectItem[],
  platforms: string[],
  topN: number,
  days: number,
): Promise<{ jobId: number; status: string }> {
  const res = await fetch(`${API_BASE}/api/v1/collect/start`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items, platforms, top_n: topN, days }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { detail?: string };
    throw new Error(err.detail || `启动采集失败 (${res.status})`);
  }
  return res.json() as Promise<{ jobId: number; status: string }>;
}

export async function fetchCollectJob(jobId: number): Promise<CollectJob> {
  const res = await fetch(`${API_BASE}/api/v1/collect/jobs/${jobId}`);
  if (!res.ok) throw new Error(`查询任务失败 (${res.status})`);
  return res.json() as Promise<CollectJob>;
}

export async function fetchActiveCollectJob(): Promise<{ job: CollectJob | null }> {
  const res = await fetch(`${API_BASE}/api/v1/collect/jobs/active`);
  if (!res.ok) throw new Error(`查询活动任务失败 (${res.status})`);
  return res.json() as Promise<{ job: CollectJob | null }>;
}

/** @deprecated 同步采集，请用 startCollectJob */
export async function collectNow(
  items: CollectItem[],
  platforms: string[],
  topN: number,
  days: number,
): Promise<CollectResult> {
  const res = await fetch(`${API_BASE}/api/v1/collect`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items, platforms, top_n: topN, days }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { detail?: string };
    throw new Error(err.detail || `采集失败 (${res.status})`);
  }
  return res.json() as Promise<CollectResult>;
}
