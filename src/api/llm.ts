import { API_BASE } from './config';

export type LlmScene = 'agent' | 'report' | 'topic' | 'production' | 'opportunity';

export interface LlmContext {
  page?: string;
  topic?: string;
  platform?: string;
  angle?: string;
  tag?: string;
  idea?: string;
  stats?: Record<string, unknown>;
  posts?: Array<{ platform: string; title: string; author: string }>;
}

export async function chatLlm(scene: LlmScene, message: string, context: LlmContext = {}): Promise<string> {
  const res = await fetch(`${API_BASE}/api/v1/llm/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scene, message, context }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { detail?: string };
    throw new Error(err.detail || `LLM 请求失败 (${res.status})`);
  }
  const data = (await res.json()) as { content: string };
  return data.content;
}
