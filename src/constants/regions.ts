/** 检索地区（前置限定） */
export const SEARCH_REGIONS = [
  '北美',
  '欧洲',
  '东南亚',
  '拉美',
  '中东',
  '大洋洲',
] as const;

export type SearchRegion = typeof SEARCH_REGIONS[number];

export function normalizeRegion(input: string): string {
  const t = (input || '').trim();
  if (!t) return SEARCH_REGIONS[0];
  const hit = SEARCH_REGIONS.find(r => r === t || t.includes(r));
  return hit || t;
}
