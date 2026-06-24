import { API_BASE } from './config';
import { formatAiText } from '../utils/formatAiText';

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

export interface LlmSource {
  platform: string;
  title: string;
  link: string;
  author: string;
  category: string;
  publishedAt: string | null;
  engagement: number;
  score: number;
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface LlmReply {
  content: string;
  sources: LlmSource[];
}

export async function chatLlm(
  scene: LlmScene,
  message: string,
  context: LlmContext = {},
  history: ChatTurn[] = [],
): Promise<LlmReply> {
  const res = await fetch(`${API_BASE}/api/v1/llm/chat`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ scene, message, context, history }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { detail?: string };
    throw new Error(err.detail || `LLM 请求失败 (${res.status})`);
  }
  const data = (await res.json()) as { content: string; sources?: LlmSource[] };
  return {
    content: formatAiText(data.content),
    sources: data.sources ?? [],
  };
}
