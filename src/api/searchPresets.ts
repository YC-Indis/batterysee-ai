import { API_BASE } from './config';

export interface SearchPreset {
  id: number;
  region: string;
  category: string;
  keyword: string;
  enabled: boolean;
  sortOrder: number;
}

export async function fetchSearchPresets(): Promise<SearchPreset[]> {
  const res = await fetch(`${API_BASE}/api/v1/search-presets`);
  if (!res.ok) throw new Error(`加载检索条目失败 (${res.status})`);
  const data = await res.json() as { items: SearchPreset[] };
  return data.items || [];
}

export async function syncSearchPresets(
  items: Array<{ region: string; category: string; keyword: string; enabled: boolean; sortOrder?: number }>,
): Promise<SearchPreset[]> {
  const res = await fetch(`${API_BASE}/api/v1/search-presets`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ items }),
  });
  if (!res.ok) throw new Error(`保存检索条目失败 (${res.status})`);
  const data = await res.json() as { items: SearchPreset[] };
  return data.items || [];
}

export async function patchSearchPreset(id: number, patch: { enabled?: boolean }): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/search-presets/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patch),
  });
  if (!res.ok) throw new Error(`更新条目失败 (${res.status})`);
}

export async function deleteSearchPreset(id: number): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/search-presets/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(`删除条目失败 (${res.status})`);
}
