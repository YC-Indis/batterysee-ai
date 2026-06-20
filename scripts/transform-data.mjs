// xlsx -> unifiedPosts.json
// 用法: node scripts/transform-data.mjs
// 输入: E:\feishu\电池热点监控.xlsx
// 输出: src/mock/unifiedPosts.json
//
// 将5个sheet(YouTube/Facebook/TikTok/X/Google)统一为 UnifiedPost[] 结构

import { read, utils, writeFile } from 'xlsx/xlsx.mjs';
import { createRequire } from 'module';
import { resolve, join } from 'path';
import { fileURLToPath } from 'url';

const require = createRequire(import.meta.url);
const XLSX = require('xlsx');
const __dirname = fileURLToPath(new URL('.', import.meta.url));

const SRC = String.raw`E:\feishu\电池热点监控.xlsx`;
const OUT = join(__dirname, '..', 'src', 'mock', 'unifiedPosts.json');

const wb = XLSX.readFile(SRC);
const sheetMap = {
  'youtube监控': 'YouTube',
  'Facebook监控': 'Facebook',
  'TikTok监控': 'TikTok',
  'X监控': 'X',
  'Google监控': 'Google',
};

function hash(s) {
  let h = 0;
  for (let i = 0; i < s.length; i++) {
    h = ((h << 5) - h + s.charCodeAt(i)) | 0;
  }
  return Math.abs(h).toString(36);
}

function parseDate(s) {
  if (!s) return null;
  s = String(s).trim();
  if (s === 'now') return new Date().toISOString();
  // ISO
  if (/^\d{4}-\d{2}-\d{2}T/.test(s)) return new Date(s).toISOString();
  // YYYY-MM-DD
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return new Date(s + 'T00:00:00Z').toISOString();
  // Twitter格式: Thu Jun 11 23:17:48 +0000 2026
  const m = s.match(/^[A-Z][a-z]{2} ([A-Z][a-z]{2}) (\d{1,2}) (\d{2}):(\d{2}):(\d{2}) ([+-]\d{4}) (\d{4})$/);
  if (m) {
    const monthMap = { Jan:0, Feb:1, Mar:2, Apr:3, May:4, Jun:5, Jul:6, Aug:7, Sep:8, Oct:9, Nov:10, Dec:11 };
    const d = new Date(Date.UTC(+m[7], monthMap[m[1]], +m[2], +m[3], +m[4], +m[5]));
    const tz = m[6];
    const off = (parseInt(tz.slice(1,3))*60 + parseInt(tz.slice(3,5))) * (tz[0]==='-' ? 1 : -1);
    d.setMinutes(d.getMinutes() + off);
    return d.toISOString();
  }
  // RFC2822: Wed, 10 Jun 2026 08:49:51 GMT
  if (/^[A-Z][a-z]{2}, /.test(s)) {
    const d = new Date(s);
    if (!isNaN(d)) return d.toISOString();
  }
  // "1 year ago" / "1 month ago" 等 - 用当前时间减去
  const ago = s.match(/^(\d+)\s+(year|month|week|day|hour|minute)s?\s+ago$/i);
  if (ago) {
    const d = new Date();
    const unit = ago[2].toLowerCase();
    const val = parseInt(ago[1]);
    if (unit === 'year') d.setFullYear(d.getFullYear() - val);
    else if (unit === 'month') d.setMonth(d.getMonth() - val);
    else if (unit === 'week') d.setDate(d.getDate() - val * 7);
    else if (unit === 'day') d.setDate(d.getDate() - val);
    else if (unit === 'hour') d.setHours(d.getHours() - val);
    else if (unit === 'minute') d.setMinutes(d.getMinutes() - val);
    return d.toISOString();
  }
  return null;
}

function pickCategory(row) {
  return row['分类'] || row['来源'] || '未分类';
}

function toNumber(v) {
  if (v == null) return undefined;
  const n = Number(v);
  return isNaN(n) ? undefined : n;
}

function normalize(sheetName, platform, raw) {
  const posts = [];
  for (const row of raw) {
    const title = String(row['标题'] || '').trim();
    const link = String(row['链接'] || '').trim();
    if (!title || title === 'test' || title === 'FB测试') continue;
    if (!link || link.includes('fb.com/test') || link.includes('tiktok.com') && !link.includes('@')) continue;
    const author = String(row['作者'] || row['频道'] || '').trim();
    const publishedAt = parseDate(row['发布时间']);
    const category = pickCategory(row);
    const batch = String(row['批次'] || '').trim();
    const post = {
      id: platform + '_' + hash(link),
      platform,
      title,
      link,
      author,
      publishedAt,
      category,
      batch,
      metrics: {},
    };
    // 平台特有指标
    if (platform === 'YouTube' || platform === 'TikTok') {
      post.metrics.views = toNumber(row['播放量']);
    }
    if (platform === 'TikTok') {
      post.metrics.likes = toNumber(row['点赞']);
      post.metrics.comments = toNumber(row['评论']);
      post.metrics.shares = toNumber(row['分享']);
    }
    if (platform === 'Facebook') {
      post.metrics.likes = toNumber(row['点赞']);
      post.metrics.comments = toNumber(row['评论']);
      post.metrics.shares = toNumber(row['转发']);
    }
    if (platform === 'X') {
      post.metrics.likes = toNumber(row['点赞']);
      post.metrics.reposts = toNumber(row['转发']);
      post.metrics.replies = toNumber(row['回复']);
      post.metrics.quotes = toNumber(row['引用']);
    }
    posts.push(post);
  }
  return posts;
}

function main() {
  const all = [];
  const stats = {};
  for (const [sheet, platform] of Object.entries(sheetMap)) {
    if (!wb.SheetNames.includes(sheet)) {
      console.warn(`[skip] sheet not found: ${sheet}`);
      continue;
    }
    const ws = wb.Sheets[sheet];
    const rows = utils.sheet_to_json(ws, { defval: null });
    const posts = normalize(sheet, platform, rows);
    stats[platform] = posts.length;
    all.push(...posts);
  }
  // 按时间倒序
  all.sort((a, b) => {
    if (!a.publishedAt) return 1;
    if (!b.publishedAt) return -1;
    return b.publishedAt.localeCompare(a.publishedAt);
  });

  const out = {
    generatedAt: new Date().toISOString(),
    total: all.length,
    platforms: stats,
    posts: all,
  };
  XLSX.writeFile ? null : null; // no-op to avoid lib writing
  // 用 fs 写 json
  const fs = require('fs');
  fs.mkdirSync(join(__dirname, '..', 'src', 'mock'), { recursive: true });
  fs.writeFileSync(OUT, JSON.stringify(out, null, 2), 'utf-8');
  console.log(`[done] ${all.length} posts -> ${OUT}`);
  console.log('  by platform:', stats);
}

main();
