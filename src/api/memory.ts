import { API_BASE } from './config';

export interface Memory {
  id: number;
  kind: string;
  content: string;
  createdAt: string;
}

export async function fetchMemories(): Promise<Memory[]> {
  const res = await fetch(`${API_BASE}/api/v1/memory`);
  if (!res.ok) throw new Error(`加载记忆失败 (${res.status})`);
  const data = (await res.json()) as { memories: Memory[] };
  return data.memories;
}

export async function addMemory(content: string, kind = 'preference'): Promise<Memory> {
  const res = await fetch(`${API_BASE}/api/v1/memory`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content, kind }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { detail?: string };
    throw new Error(err.detail || `保存记忆失败 (${res.status})`);
  }
  return res.json() as Promise<Memory>;
}

export async function deleteMemory(id: number): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/memory/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error(`删除记忆失败 (${res.status})`);
}

export async function updateMemory(id: number, content: string): Promise<Memory> {
  const res = await fetch(`${API_BASE}/api/v1/memory/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { detail?: string };
    throw new Error(err.detail || `更新失败 (${res.status})`);
  }
  return res.json() as Promise<Memory>;
}
