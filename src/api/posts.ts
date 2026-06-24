import { API_BASE } from './config';
import type { UnifiedDataset, UnifiedPost } from '../types/post';

interface PostsResponse {
  generatedAt: string;
  total: number;
  posts: UnifiedPost[];
}

export interface FetchPostsOptions {
  limit?: number;
  offset?: number;
  batch?: string;
  region?: string;
  platform?: string;
  category?: string;
  keyword?: string;
}

export interface PostFormPayload {
  platform: string;
  title: string;
  link: string;
  author?: string;
  publishedAt?: string;
  category?: string;
  region?: string;
  batch?: string;
  level?: number;
  views?: number;
  likes?: number;
  comments?: number;
  shares?: number;
}

function countByPlatform(posts: UnifiedPost[]): Record<string, number> {
  const map: Record<string, number> = {};
  for (const p of posts) {
    map[p.platform] = (map[p.platform] || 0) + 1;
  }
  return map;
}

function formToBody(form: PostFormPayload) {
  return {
    platform: form.platform,
    title: form.title,
    link: form.link,
    author: form.author || '',
    published_at: form.publishedAt || null,
    category: form.category || '',
    region: form.region || '',
    batch: form.batch || '',
    level: form.level ?? 4,
    metrics: {
      views: form.views || 0,
      likes: form.likes || 0,
      comments: form.comments || 0,
      shares: form.shares || 0,
    },
  };
}

export async function fetchPosts(opts: FetchPostsOptions = {}): Promise<UnifiedDataset> {
  const params = new URLSearchParams();
  const limit = opts.limit ?? 500;
  params.set('limit', String(limit));
  if (opts.offset != null) params.set('offset', String(opts.offset));
  if (opts.batch) params.set('batch', opts.batch);
  if (opts.region) params.set('region', opts.region);
  if (opts.platform) params.set('platform', opts.platform);
  if (opts.category) params.set('category', opts.category);
  if (opts.keyword) params.set('keyword', opts.keyword);

  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/v1/posts?${params}`);
  } catch {
    throw new Error('无法连接本地 API，请先运行 .\\start-dev.ps1');
  }
  if (!res.ok) {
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

export async function createPost(form: PostFormPayload): Promise<UnifiedPost> {
  const res = await fetch(`${API_BASE}/api/v1/posts`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(formToBody(form)),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { detail?: string };
    throw new Error(err.detail || `创建失败 (${res.status})`);
  }
  return res.json() as Promise<UnifiedPost>;
}

export async function updatePost(id: string, form: PostFormPayload): Promise<UnifiedPost> {
  const res = await fetch(`${API_BASE}/api/v1/posts/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(formToBody(form)),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { detail?: string };
    throw new Error(err.detail || `更新失败 (${res.status})`);
  }
  return res.json() as Promise<UnifiedPost>;
}

export async function exportPosts(opts: {
  batch?: string;
  platform?: string;
  region?: string;
  format?: 'csv' | 'json';
} = {}): Promise<void> {
  const params = new URLSearchParams();
  params.set('format', opts.format ?? 'csv');
  if (opts.batch) params.set('batch', opts.batch);
  if (opts.platform) params.set('platform', opts.platform);
  if (opts.region) params.set('region', opts.region);

  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/v1/posts/export?${params}`);
  } catch {
    throw new Error('无法连接本地 API，请先运行 .\\start-dev.ps1');
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `导出失败 (${res.status})`);
  }

  if ((opts.format ?? 'csv') === 'json') {
    const data = await res.json();
    downloadBlob(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }), `battery-posts-${opts.batch || 'export'}.json`);
    return;
  }

  const blob = await res.blob();
  const name = opts.batch
    ? `battery-posts-${opts.batch.replace(/\s+/g, '-').replace(/#/g, '')}.csv`
    : 'battery-posts-export.csv';
  downloadBlob(blob, name);
}

export async function downloadImportTemplate(): Promise<void> {
  const res = await fetch(`${API_BASE}/api/v1/posts/import/template`);
  if (!res.ok) throw new Error(`下载模板失败 (${res.status})`);
  const blob = await res.blob();
  downloadBlob(blob, 'battery-posts-import-template.csv');
}

export async function importPostsCsv(file: File): Promise<{
  batch: string;
  inserted: number;
  updated: number;
  total: number;
  errors?: string[];
}> {
  const csv = await file.text();
  const res = await fetch(`${API_BASE}/api/v1/posts/import`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ csv }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({})) as { detail?: string };
    throw new Error(err.detail || `导入失败 (${res.status})`);
  }
  return res.json();
}

export async function deletePostsBatch(batch: string): Promise<{ deleted: number }> {
  const params = new URLSearchParams({ batch });
  let res: Response;
  try {
    res = await fetch(`${API_BASE}/api/v1/posts?${params}`, { method: 'DELETE' });
  } catch {
    throw new Error('无法连接本地 API，请先运行 .\\start-dev.ps1');
  }
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `删除失败 (${res.status})`);
  }
  return res.json() as Promise<{ deleted: number }>;
}

export async function deletePostsByIds(ids: string[]): Promise<{ deleted: number }> {
  if (!ids.length) return { deleted: 0 };
  const params = new URLSearchParams({ ids: ids.join(',') });
  const res = await fetch(`${API_BASE}/api/v1/posts?${params}`, { method: 'DELETE' });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(text || `删除失败 (${res.status})`);
  }
  return res.json() as Promise<{ deleted: number }>;
}

function downloadBlob(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
