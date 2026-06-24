import { SEARCH_CATEGORIES } from '../constants/searchCategories';
import { SEARCH_REGIONS } from '../constants/regions';
import { t } from './index';

export function regionLabel(region: string): string {
  if (!region) return '—';
  const hit = SEARCH_REGIONS.find(r => r === region);
  if (hit) return t(`regions.${hit}`, undefined, region);
  return region;
}

export function categoryDisplayLabel(codeOrLabel: string): string {
  const found = SEARCH_CATEGORIES.find(
    c => c.code === codeOrLabel || c.label === codeOrLabel || c.name === codeOrLabel,
  );
  if (!found) return codeOrLabel;
  return t(`categories.${found.code}`, undefined, found.label);
}

export function categoryOptions() {
  return SEARCH_CATEGORIES.map(c => ({
    code: c.code,
    label: t(`categories.${c.code}`, undefined, c.label),
    apiLabel: c.label,
  }));
}

export function regionOptions() {
  return SEARCH_REGIONS.map(r => ({
    value: r,
    label: regionLabel(r),
  }));
}
