import { API_BASE } from './config';

export interface Diagnostics {
  api: boolean;
  llm: { configured: boolean; model: string };
  platform_keys?: Record<string, { set: boolean; hint: string }>;
}

async function readError(res: Response, fallback: string) {
  const err = await res.json().catch(() => ({})) as { detail?: string };
  return err.detail || `${fallback} (${res.status})`;
}

export async function fetchDiagnostics(): Promise<Diagnostics> {
  const res = await fetch(`${API_BASE}/api/v1/diagnostics`);
  if (!res.ok) throw new Error(await readError(res, '自检失败'));
  return res.json() as Promise<Diagnostics>;
}
