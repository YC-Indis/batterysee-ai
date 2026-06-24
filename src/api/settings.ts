import { API_BASE } from './config';

export interface PlatformKeyStatus {
  set: boolean;
}

export interface LlmProfile {
  id: string;
  name: string;
  model: string;
  base_url: string;
  api_key_set: boolean;
}

/** 编辑态：api_key 仅在新填时发送 */
export interface LlmProfileDraft {
  id: string;
  name: string;
  model: string;
  base_url: string;
  api_key: string;
  api_key_set: boolean;
}

export interface AppSettings {
  llm_active_id: string;
  llm_profiles: LlmProfile[];
  deepseek_model: string;
  deepseek_base: string;
  deepseek_api_key_set: boolean;
  platform_keys: Record<string, PlatformKeyStatus>;
}

export interface SettingsUpdatePayload {
  llm_active_id?: string;
  llm_profiles?: Array<{
    id: string;
    name: string;
    model: string;
    base_url: string;
    api_key?: string;
  }>;
  deepseek_api_key?: string;
  deepseek_model?: string;
  deepseek_base?: string;
  rapidapi_key_youtube?: string;
  rapidapi_key_x?: string;
  rapidapi_key_tiktok?: string;
  rapidapi_key_linkedin?: string;
}

export const LLM_PROVIDER_PRESETS = [
  { label: 'DeepSeek', model: 'deepseek-chat', base_url: 'https://api.deepseek.com' },
  { label: 'OpenAI', model: 'gpt-4o-mini', base_url: 'https://api.openai.com/v1' },
  { label: '智谱 GLM', model: 'glm-4-flash', base_url: 'https://open.bigmodel.cn/api/paas/v4' },
  { label: 'Moonshot', model: 'moonshot-v1-8k', base_url: 'https://api.moonshot.cn/v1' },
  { label: '通义千问', model: 'qwen-plus', base_url: 'https://dashscope.aliyuncs.com/compatible-mode/v1' },
] as const;

export async function fetchSettings(): Promise<AppSettings> {
  const res = await fetch(`${API_BASE}/api/v1/settings`);
  if (!res.ok) throw new Error(`加载设置失败 (${res.status})`);
  return res.json() as Promise<AppSettings>;
}

export async function updateSettings(payload: SettingsUpdatePayload): Promise<AppSettings> {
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

export async function testPlatformKey(platform: string, key = ''): Promise<{ ok: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/api/v1/keys/test`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ platform, key }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { detail?: string };
    throw new Error(err.detail || `校验失败 (${res.status})`);
  }
  return res.json() as Promise<{ ok: boolean; message: string }>;
}

export async function testLlmProfile(profileId?: string): Promise<{ ok: boolean; message: string }> {
  const res = await fetch(`${API_BASE}/api/v1/llm/test`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(profileId ? { profile_id: profileId } : {}),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { detail?: string };
    throw new Error(err.detail || `测试失败 (${res.status})`);
  }
  return res.json() as Promise<{ ok: boolean; message: string }>;
}
