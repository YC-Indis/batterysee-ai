import { computed, reactive } from 'vue';
import type { PageId } from '../types/navigation';
import en from './messages/en';
import zh from './messages/zh';

export type Locale = 'zh' | 'en';
export type MessageTree = Record<string, unknown>;

const STORAGE_KEY = 'batterysee-locale';

export const localeState = reactive({
  locale: (typeof localStorage !== 'undefined'
    ? (localStorage.getItem(STORAGE_KEY) as Locale | null)
    : null) || 'zh',
});

const catalogs: Record<Locale, MessageTree> = { zh, en };

function getNested(obj: Record<string, unknown>, path: string): unknown {
  return path.split('.').reduce<unknown>((acc, key) => {
    if (acc && typeof acc === 'object' && key in (acc as Record<string, unknown>)) {
      return (acc as Record<string, unknown>)[key];
    }
    return undefined;
  }, obj);
}

function interpolate(text: string, params?: Record<string, string | number>) {
  if (!params) return text;
  return Object.entries(params).reduce(
    (s, [k, v]) => s.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v)),
    text,
  );
}

export function initLocale() {
  document.documentElement.lang = localeState.locale === 'zh' ? 'zh-CN' : 'en';
}

export function setLocale(locale: Locale) {
  localeState.locale = locale;
  localStorage.setItem(STORAGE_KEY, locale);
  document.documentElement.lang = locale === 'zh' ? 'zh-CN' : 'en';
}

export function t(key: string, params?: Record<string, string | number>, fallback?: string): string {
  const loc = localeState.locale;
  const raw = getNested(catalogs[loc] as unknown as Record<string, unknown>, key);
  if (typeof raw === 'string') return interpolate(raw, params);
  if (loc !== 'zh') {
    const zhRaw = getNested(catalogs.zh as unknown as Record<string, unknown>, key);
    if (typeof zhRaw === 'string') return interpolate(zhRaw, params);
  }
  return fallback ?? key;
}

export function tArray(key: string): string[] {
  const loc = localeState.locale;
  let raw = getNested(catalogs[loc] as unknown as Record<string, unknown>, key);
  if (!Array.isArray(raw) && loc !== 'zh') {
    raw = getNested(catalogs.zh as unknown as Record<string, unknown>, key);
  }
  return Array.isArray(raw) ? raw.map(String) : [];
}

export function useI18n() {
  const locale = computed(() => localeState.locale);
  const tr = (key: string, params?: Record<string, string | number>, fallback?: string) => {
    void locale.value;
    return t(key, params, fallback);
  };
  const trList = (key: string) => {
    void locale.value;
    return tArray(key);
  };
  return { locale, t: tr, tList: trList, setLocale };
}

export function pageLabel(id: PageId): string {
  return t(`nav.${id}`);
}

export function pageTitle(id: PageId): string {
  return t(`pages.${id}.title`);
}

export function pageSubtitle(id: PageId): string {
  return t(`pages.${id}.subtitle`);
}
