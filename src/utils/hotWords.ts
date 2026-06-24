/** 热词 / 词云：仅提取英文词（出海展示规范，不含中文） */

const STOP_WORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'to', 'in', 'of', 'for', 'on', 'with', 'at', 'by', 'from',
  'is', 'are', 'was', 'were', 'this', 'that', 'it', 'be', 'will', 'has', 'have', 'had',
  'not', 'but', 'they', 'you', 'your', 'we', 'our', 'his', 'her', 'its', 'their',
  'as', 'if', 'so', 'can', 'may', 'just', 'about', 'into', 'over', 'after', 'before',
]);

const URL_NOISE = new Set([
  'http', 'https', 'www', 'com', 'org', 'net', 'co', 'io', 'cn', 'uk', 'us', 'gov', 'edu',
  'html', 'htm', 'php', 'asp', 'amp', 'utm', 'ref', 'share', 'watch', 'video', 'posts',
  'lnkd', 'bit', 'ly', 'tco', 'me', 'id', 'url', 'link',
  'linkedin', 'youtube', 'facebook', 'twitter', 'tiktok', 'instagram', 'google',
]);

/** 2 字母英文缩写白名单（电池 / 出海领域常见） */
const SHORT_ALLOW = new Set(['ai', 'ev', 'lp', 'dc', 'ac', 'uk', 'us']);

/** 剔除 CJK 及全角字符，只保留拉丁字母片段 */
const CJK_PATTERN = /[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff\u3000-\u303f\uff00-\uffef]+/g;

function stripUrls(text: string): string {
  return text
    .replace(/https?:\/\/\S+/gi, ' ')
    .replace(/\bwww\.\S+/gi, ' ')
    .replace(/\b[a-z0-9-]+(?:\.[a-z0-9-]+)+\S*/gi, ' ')
    .replace(/\b(?:lnkd|bit)\.in\S*/gi, ' ')
    .replace(/\bt\.co\/\S+/gi, ' ');
}

function stripNonLatin(text: string): string {
  return text.replace(CJK_PATTERN, ' ');
}

function isEnglishHotWord(word: string): boolean {
  if (!word || !/^[a-z]+$/.test(word)) return false;
  if (STOP_WORDS.has(word) || URL_NOISE.has(word)) return false;
  if (/^\d+$/.test(word)) return false;

  if (word.length < 3) {
    return word.length === 2 && SHORT_ALLOW.has(word);
  }

  if (/^\d+[a-z]*$/.test(word) && word.length <= 4) return false;
  if (/^[a-f0-9]{6,}$/.test(word)) return false;
  if (/^[bcdfghjklmnpqrstvwxyz]{3,}$/.test(word)) return false;

  return true;
}

/** 从标题提取英文热词；中文及非拉丁字符一律丢弃，不做翻译 */
export function extractHotWords(title: string): string[] {
  const cleaned = stripNonLatin(stripUrls(title || ''));
  return cleaned
    .toLowerCase()
    .split(/[^a-z]+/)
    .filter(w => isEnglishHotWord(w));
}
