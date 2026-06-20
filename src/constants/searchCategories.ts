/** 内容检索固定标签（A–F），与账号人设方向对应 */
export const SEARCH_CATEGORIES = [
  { code: 'A', label: 'A 新能源乘用车', name: '新能源乘用车' },
  { code: 'B', label: 'B 商业交通', name: '商业交通' },
  { code: 'C', label: 'C 储能与电力', name: '储能与电力' },
  { code: 'D', label: 'D 产业观察', name: '产业观察' },
  { code: 'E', label: 'E 循环经济', name: '循环经济' },
  { code: 'F', label: 'F 未来能源', name: '未来能源' },
] as const;

export type SearchCategoryCode = (typeof SEARCH_CATEGORIES)[number]['code'];

export function categoryLabel(code: string): string {
  const found = SEARCH_CATEGORIES.find(c => c.code === code || c.label === code);
  return found?.label ?? code;
}

export function normalizeCategory(input: string): string {
  const t = input.trim();
  if (!t) return SEARCH_CATEGORIES[0].label;
  const byCode = SEARCH_CATEGORIES.find(c => c.code === t.toUpperCase());
  if (byCode) return byCode.label;
  const byLabel = SEARCH_CATEGORIES.find(c => c.label === t || c.name === t);
  if (byLabel) return byLabel.label;
  const prefix = SEARCH_CATEGORIES.find(c => t.startsWith(c.code + ' ') || t.startsWith(c.code + '　'));
  if (prefix) return prefix.label;
  return t;
}
