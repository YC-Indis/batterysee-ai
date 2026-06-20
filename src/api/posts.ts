import { API_BASE } from './config';
import type { UnifiedDataset, UnifiedPost } from '../types/post';

interface PostsResponse {
  generatedAt: string;
  total: number;
  posts: UnifiedPost[];
}

export async function fetchPosts(limit = 500): Promise<UnifiedDataset> {
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/v1/posts?limit=${limit}`);
  } catch {
    throw new Error('无法连接本地 API，请先运行 server/run-local.ps1 或双击桌面 BatterySee Dev');
  }
  if (!res.ok) {
    if (res.status === 502) {
      throw new Error('API 代理失败：后端未启动，请运行 server/run-local.ps1');
    }
    const text = await res.text().catch(() => '');
    throw new Error(text || `请求失败 (${res.status})`);
  }
  const data = (await res.json()) as PostsResponse;
  return {
    generatedAt: data.generatedAt,
    total: data.total,
    platforms: countByPlatform(data.posts),
    posts: data.posts,
  };
}

function countByPlatform(posts: UnifiedPost[]): Record<string, number> {
  const map: Record<string, number> = {};
  for (const p of posts) {
    map[p.platform] = (map[p.platform] || 0) + 1;
  }
  return map;
}
