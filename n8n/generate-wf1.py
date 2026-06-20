# -*- coding: utf-8 -*-
"""生成 WF1 四平台 n8n 工作流（YouTube / X / TikTok / Facebook→领英模块）"""
import json
import os
import uuid


def uid():
    return str(uuid.uuid4())


def load_cfg():
    path = os.path.join(os.path.dirname(__file__), "config", "search-queries.json")
    with open(path, "r", encoding="utf-8") as f:
        return json.load(f)


CFG = load_cfg()
RAPID_KEY = os.environ.get("RAPIDAPI_KEY") or CFG["rapidapi_key"]
DAYS = CFG.get("days_within", 15)
TOP_N = CFG.get("top_n", 5)
CATEGORIES = CFG["categories"]


def build_config_js():
    lines = [
        "// ============================================================",
        "// 【你只改这里】四个分类的搜索词",
        "// ============================================================",
        "const CATEGORIES = [",
    ]
    for c in CATEGORIES:
        q = c["query"].replace("'", "\\'")
        lines.append("  {{ category: '{0}', query: '{1}' }},".format(c["category"], q))
    lines.extend(
        [
            "];",
            "// ============================================================",
            "",
            "return CATEGORIES.map(c => ({ json: c }));",
        ]
    )
    return "\n".join(lines)


FORMAT_YT = r"""const data = $input.first().json;
const category = $('2. 搜索词配置').item.json.category;
const DAYS = __DAYS__;
const contents = data.contents || [];

function daysAgo(text) {
  if (!text) return 999;
  const h = text.match(/(\d+)\s*hour/); if (h) return parseInt(h[1]) / 24;
  const d = text.match(/(\d+)\s*day/); if (d) return parseInt(d[1]);
  const w = text.match(/(\d+)\s*week/); if (w) return parseInt(w[1]) * 7;
  const m = text.match(/(\d+)\s*month/); if (m) return parseInt(m[1]) * 30;
  const y = text.match(/(\d+)\s*year/); if (y) return parseInt(y[1]) * 365;
  return 999;
}

const videos = contents.filter(i => i && i.type === 'video' && i.video).map(i => ({
  title: i.video.title || '',
  link: 'https://youtube.com/watch?v=' + (i.video.videoId || ''),
  author: (i.video.author && i.video.author.title) || '',
  views: (i.video.stats && i.video.stats.views) || 0,
  published: i.video.publishedTimeText || '',
  age: daysAgo(i.video.publishedTimeText || ''),
})).sort((a, b) => b.views - a.views);

const recent = videos.filter(v => v.age <= DAYS);
const top = (recent.length ? recent : videos).slice(0, __TOP_N__);

return top.map(v => ({
  json: {
    platform: 'YouTube',
    title: v.title,
    link: v.link,
    author: v.author,
    category,
    views: v.views,
    published: v.published,
  }
}));"""

FORMAT_X = r"""const data = $input.first().json;
const category = $('2. 搜索词配置').item.json.category;
const DAYS = __DAYS__;
const posts = data.timeline || [];
const cutoff = Date.now() - DAYS * 86400000;
const year = Date.now() - 365 * 86400000;

let recent = posts.filter(p => {
  const d = new Date(p.created_at || 0).getTime();
  const t = p.text || '';
  return d > cutoff && t.length > 10;
});
if (!recent.length) {
  recent = posts.filter(p => {
    const d = new Date(p.created_at || 0).getTime();
    const t = p.text || '';
    return d > year && t.length > 10;
  });
}

return recent.sort((a, b) => (b.favorites || 0) - (a.favorites || 0)).slice(0, __TOP_N__).map(p => {
  const ui = p.user_info || {};
  return {
    json: {
      platform: 'X',
      title: (p.text || '').slice(0, 200),
      link: 'https://x.com/' + (ui.screen_name || '') + '/status/' + (p.tweet_id || ''),
      author: (ui.name || '') + ' @' + (ui.screen_name || ''),
      category,
      views: p.favorites || 0,
      published: p.created_at || '',
      metrics: { likes: p.favorites || 0, reposts: p.retweets || 0, replies: p.replies || 0, quotes: p.quotes || 0 },
    }
  };
});"""

FORMAT_TT = r"""const data = $input.first().json;
const category = $('2. 搜索词配置').item.json.category;
const DAYS = __DAYS__;
const items = data.item_list || data.data || data.aweme_list || [];
const cutoff = Date.now() - DAYS * 86400000;
const year = Date.now() - 365 * 86400000;

let recent = items.filter(v => (v.createTime || v.create_time || 0) * 1000 > cutoff);
if (!recent.length) recent = items.filter(v => (v.createTime || v.create_time || 0) * 1000 > year);

return recent.sort((a, b) => ((b.stats && b.stats.playCount) || 0) - ((a.stats && a.stats.playCount) || 0))
  .slice(0, __TOP_N__).map(v => ({
    json: {
      platform: 'TikTok',
      title: (v.desc || v.title || '').slice(0, 200),
      link: 'https://tiktok.com/@' + ((v.author && v.author.uniqueId) || '') + '/video/' + ((v.video && v.video.id) || v.aweme_id || ''),
      author: (v.author && (v.author.nickname || v.author.uniqueId)) || '',
      category,
      views: (v.stats && v.stats.playCount) || 0,
      published: new Date(((v.createTime || v.create_time || 0) * 1000)).toISOString(),
      metrics: { likes: (v.stats && v.stats.diggCount) || 0, comments: (v.stats && v.stats.commentCount) || 0, shares: (v.stats && v.stats.shareCount) || 0 },
    }
  }));"""

FORMAT_FB = r"""const data = $input.first().json;
const category = $('2. 搜索词配置').item.json.category;
const DAYS = __DAYS__;
const posts = data.results || [];
const cutoff = Date.now() - DAYS * 86400000;
const spam = /1[3-9]\d{9}|\+\d{2,3}[\s-]?\d{3}[\s-]?\d{4}|call\s*(us|now|today)|whatsapp.*\d|telegram.*\d|联系方式|咨询电话|加微信|扫码|私信|dm me/i;

return posts
  .filter(p => (p.timestamp || 0) * 1000 > cutoff)
  .filter(p => !spam.test((p.message || '').toLowerCase()))
  .sort((a, b) => (b.reactions_count || 0) - (a.reactions_count || 0))
  .slice(0, __TOP_N__)
  .map(p => ({
    json: {
      platform: 'LinkedIn',
      title: (p.message || '').slice(0, 200),
      link: p.url || p.link || '',
      author: (p.author && p.author.name) || 'Facebook User',
      category,
      views: p.reactions_count || 0,
      published: p.timestamp ? new Date(p.timestamp * 1000).toISOString() : '',
      metrics: { likes: p.reactions_count || 0, comments: p.comments_count || 0, shares: p.reshare_count || 0, source: 'facebook' },
    }
  }));"""

DEDUP_JS = r"""const seen = new Set();
const out = [];
for (const item of $input.all()) {
  const link = item.json.link;
  if (!link || seen.has(link)) continue;
  seen.add(link);
  out.push(item);
}
return out;"""

PREPARE_JS = r"""const posts = $input.all().map(i => ({
  platform: i.json.platform,
  title: i.json.title,
  link: i.json.link,
  author: i.json.author || '',
  category: i.json.category,
  published_at: i.json.published || null,
  metrics: Object.assign({ views: i.json.views || 0 }, i.json.metrics || {}),
}));
const batch = new Date().toISOString().slice(0, 10) + ' #001';
return [{ json: { batch, platform: 'mixed', posts, count: posts.length } }];"""

PLATFORMS = [
    {
        "key": "yt",
        "http_name": "3a. YouTube 搜索",
        "fmt_name": "4a. Format YouTube",
        "y": -200,
        "http": {
            "url": CFG["apis"]["youtube"]["url"],
            "sendQuery": True,
            "queryParameters": {
                "parameters": [
                    {"name": "q", "value": "={{ $json.query }}"},
                    {"name": "gl", "value": "US"},
                    {"name": "hl", "value": "en"},
                ]
            },
            "sendHeaders": True,
            "headerParameters": {
                "parameters": [
                    {"name": "X-RapidAPI-Key", "value": RAPID_KEY},
                    {"name": "X-RapidAPI-Host", "value": CFG["apis"]["youtube"]["host"]},
                ]
            },
            "options": {"timeout": 30000},
        },
        "format": FORMAT_YT,
    },
    {
        "key": "x",
        "http_name": "3b. X 搜索",
        "fmt_name": "4b. Format X",
        "y": 0,
        "http": {
            "url": CFG["apis"]["x"]["url"],
            "sendQuery": True,
            "queryParameters": {"parameters": [{"name": "query", "value": "={{ $json.query }}"}]},
            "sendHeaders": True,
            "headerParameters": {
                "parameters": [
                    {"name": "x-rapidapi-key", "value": RAPID_KEY},
                    {"name": "x-rapidapi-host", "value": CFG["apis"]["x"]["host"]},
                ]
            },
            "options": {"timeout": 30000, "retryOnFail": True, "maxRetries": 2},
        },
        "format": FORMAT_X,
    },
    {
        "key": "tt",
        "http_name": "3c. TikTok 搜索",
        "fmt_name": "4c. Format TikTok",
        "y": 200,
        "http": {
            "url": CFG["apis"]["tiktok"]["url"],
            "sendQuery": True,
            "queryParameters": {
                "parameters": [
                    {"name": "keyword", "value": "={{ $json.query }}"},
                    {"name": "count", "value": "8"},
                ]
            },
            "sendHeaders": True,
            "headerParameters": {
                "parameters": [
                    {"name": "x-rapidapi-key", "value": RAPID_KEY},
                    {"name": "x-rapidapi-host", "value": CFG["apis"]["tiktok"]["host"]},
                ]
            },
            "options": {"timeout": 30000, "retryOnFail": True, "maxRetries": 2},
        },
        "format": FORMAT_TT,
    },
    {
        "key": "fb",
        "http_name": "3d. Facebook 搜索",
        "fmt_name": "4d. Format Facebook",
        "y": 400,
        "http": {
            "url": CFG["apis"]["facebook"]["url"],
            "sendQuery": True,
            "queryParameters": {"parameters": [{"name": "query", "value": "={{ $json.query }}"}]},
            "sendHeaders": True,
            "headerParameters": {
                "parameters": [
                    {"name": "x-rapidapi-key", "value": RAPID_KEY},
                    {"name": "x-rapidapi-host", "value": CFG["apis"]["facebook"]["host"]},
                ]
            },
            "options": {"timeout": 30000, "retryOnFail": True, "maxRetries": 2},
        },
        "format": FORMAT_FB,
    },
]


nodes = [
    {
        "parameters": {},
        "id": "trigger",
        "name": "1. 手动触发",
        "type": "n8n-nodes-base.manualTrigger",
        "typeVersion": 1,
        "position": [-1100, 100],
    },
    {
        "parameters": {"jsCode": build_config_js()},
        "id": "config1",
        "name": "2. 搜索词配置",
        "type": "n8n-nodes-base.code",
        "typeVersion": 2,
        "position": [-800, 100],
    },
]

connections = {
    "1. 手动触发": {"main": [[{"node": "2. 搜索词配置", "type": "main", "index": 0}]]},
    "2. 搜索词配置": {"main": [[]]},
}

for i, p in enumerate(PLATFORMS):
    http_id = "http_" + p["key"]
    fmt_id = "fmt_" + p["key"]
    nodes.append(
        {
            "parameters": p["http"],
            "id": http_id,
            "name": p["http_name"],
            "type": "n8n-nodes-base.httpRequest",
            "typeVersion": 4.4,
            "position": [-500, p["y"]],
            "continueOnFail": True,
        }
    )
    fmt_code = p["format"].replace("__DAYS__", str(DAYS)).replace("__TOP_N__", str(TOP_N))
    nodes.append(
        {
            "parameters": {"jsCode": fmt_code},
            "id": fmt_id,
            "name": p["fmt_name"],
            "type": "n8n-nodes-base.code",
            "typeVersion": 2,
            "position": [-200, p["y"]],
        }
    )
    connections["2. 搜索词配置"]["main"][0].append({"node": p["http_name"], "type": "main", "index": 0})
    connections[p["http_name"]] = {"main": [[{"node": p["fmt_name"], "type": "main", "index": 0}]]}
    connections[p["fmt_name"]] = {"main": [[{"node": "5. Merge 四平台", "type": "main", "index": i}]]}

nodes.append(
    {
        "parameters": {"numberInputs": 4},
        "id": "merge1",
        "name": "5. Merge 四平台",
        "type": "n8n-nodes-base.merge",
        "typeVersion": 3.2,
        "position": [100, 100],
    }
)

nodes.extend(
    [
        {
            "parameters": {"jsCode": DEDUP_JS, "mode": "runOnceForAllItems"},
            "id": "dedup1",
            "name": "6. Dedup",
            "type": "n8n-nodes-base.code",
            "typeVersion": 2,
            "position": [350, 100],
        },
        {
            "parameters": {"jsCode": PREPARE_JS, "mode": "runOnceForAllItems"},
            "id": "prep1",
            "name": "7. Prepare Ingest",
            "type": "n8n-nodes-base.code",
            "typeVersion": 2,
            "position": [600, 100],
        },
        {
            "parameters": {
                "method": "POST",
                "url": "http://127.0.0.1:8000/api/v1/posts/ingest",
                "sendHeaders": True,
                "headerParameters": {
                    "parameters": [
                        {"name": "Authorization", "value": "Bearer dev-local-key-change-me"},
                        {"name": "Content-Type", "value": "application/json"},
                    ]
                },
                "sendBody": True,
                "specifyBody": "json",
                "jsonBody": "={{ JSON.stringify({ batch: $json.batch, platform: $json.platform, posts: $json.posts }) }}",
                "options": {"timeout": 30000},
            },
            "id": "ingest1",
            "name": "8. POST Ingest",
            "type": "n8n-nodes-base.httpRequest",
            "typeVersion": 4.4,
            "position": [900, 100],
            "continueOnFail": True,
        },
    ]
)

connections["5. Merge 四平台"] = {
    "main": [[{"node": "6. Dedup", "type": "main", "index": 0}]]
}
connections["6. Dedup"] = {"main": [[{"node": "7. Prepare Ingest", "type": "main", "index": 0}]]}
connections["7. Prepare Ingest"] = {
    "main": [[{"node": "8. POST Ingest", "type": "main", "index": 0}]]
}

wf = {
    "name": "BatterySee WF1 — 4 Platforms",
    "nodes": nodes,
    "connections": connections,
    "active": False,
    "settings": {"executionOrder": "v1"},
    "pinData": {},
    "versionId": "10.0.0",
    "id": "battery-wf1-4platform-v10-20260620",
    "meta": {"templateCredsSetupCompleted": True},
}

out = os.path.join(os.path.dirname(__file__), "battery-wf1-4platform-v10.json")
with open(out, "w", encoding="utf-8") as f:
    json.dump(wf, f, ensure_ascii=False, indent=2)
print("written:", out)

try:
    import subprocess
    r = subprocess.run(
        ["n8n", "import:workflow", "--input=" + out],
        capture_output=True,
        text=True,
        cwd=os.path.dirname(__file__),
    )
    if r.returncode == 0:
        print(r.stdout.strip() or "imported to n8n")
    else:
        print("import skipped:", r.stderr.strip() or r.stdout.strip())
except Exception as e:
    print("import skipped:", e)
