import { API_BASE } from './config';

export interface SearchJob {
  id: number;
  query: string;
  label: string;
  category: string;
  platforms: string[];
  status: 'pending' | 'running' | 'done' | 'failed' | string;
  note: string;
  createdAt: string;
  updatedAt: string;
}

export interface ParsedSearchItem {
  label: string;
  query: string;
}

async function readError(res: Response, fallback: string) {
  const err = await res.json().catch(() => ({})) as { detail?: string };
  return err.detail || `${fallback} (${res.status})`;
}

export async function fetchSearchJobs(): Promise<SearchJob[]> {
  const res = await fetch(`${API_BASE}/api/v1/search-jobs`);
  if (!res.ok) throw new Error(await readError(res, '加载失败'));
  const data = (await res.json()) as { jobs: SearchJob[] };
  return data.jobs;
}

export async function parseSearchInput(raw: string, defaultLabel = ''): Promise<ParsedSearchItem[]> {
  const res = await fetch(`${API_BASE}/api/v1/search-jobs/parse`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ raw, default_label: defaultLabel }),
  });
  if (!res.ok) throw new Error(await readError(res, 'AI 拆分失败'));
  const data = (await res.json()) as { items: ParsedSearchItem[] };
  return data.items;
}

export async function createSearchJob(payload: {
  query: string;
  label: string;
  platforms: string[];
}): Promise<SearchJob> {
  const res = await fetch(`${API_BASE}/api/v1/search-jobs`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: payload.query,
      label: payload.label,
      platforms: payload.platforms,
    }),
  });
  if (!res.ok) throw new Error(await readError(res, '创建失败'));
  return res.json() as Promise<SearchJob>;
}

export async function createSearchJobsBatch(
  items: ParsedSearchItem[],
  platforms: string[],
): Promise<SearchJob[]> {
  const res = await fetch(`${API_BASE}/api/v1/search-jobs/batch`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items, platforms }),
  });
  if (!res.ok) throw new Error(await readError(res, '批量提交失败'));
  const data = (await res.json()) as { created: SearchJob[] };
  return data.created;
}

export async function deleteSearchJob(id: number): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/search-jobs/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(await readError(res, '删除失败'));
}

export async function triggerSearchJobs(): Promise<{
  triggered: boolean;
  count: number;
  n8n_webhook_called: boolean;
  n8n_ok: boolean;
  message: string;
}> {
  const res = await fetch(`${API_BASE}/api/v1/search-jobs/trigger`, { method: 'POST' });
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { detail?: string };
    throw new Error(err.detail || `触发失败 (${res.status})`);
  }
  return res.json();
}

export async function fetchN8nExport(): Promise<{ categories: Array<{ category: string; query: string; platforms: string[]; jobId: number }> }> {
  const res = await fetch(`${API_BASE}/api/v1/search-jobs/n8n-export?status=pending`);
  if (!res.ok) throw new Error(await readError(res, '导出失败'));
  return res.json();
}
