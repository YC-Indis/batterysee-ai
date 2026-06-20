import { API_BASE } from './config';

export interface AppSettings {
  deepseek_model: string;
  deepseek_base: string;
  deepseek_api_key_set: boolean;
  deepseek_api_key_hint: string;
  n8n_webhook_url: string;
}

export async function fetchSettings(): Promise<AppSettings> {
  const res = await fetch(`${API_BASE}/api/v1/settings`);
  if (!res.ok) throw new Error(`加载设置失败 (${res.status})`);
  return res.json() as Promise<AppSettings>;
}

export async function updateSettings(payload: {
  deepseek_api_key?: string;
  deepseek_model?: string;
  deepseek_base?: string;
  n8n_webhook_url?: string;
}): Promise<AppSettings> {
  const res = await fetch(`${API_BASE}/api/v1/settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { detail?: string };
    throw new Error(err.detail || `保存失败 (${res.status})`);
  }
  return res.json() as Promise<AppSettings>;
}
