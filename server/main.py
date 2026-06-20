# -*- coding: utf-8 -*-
"""BatterySee 本地数据 API — 供 n8n WF1 ingest 调用（SQLite，无需 VPS）。"""

import hashlib
import json
import os
import sqlite3
from contextlib import contextmanager
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import httpx
from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

BASE_DIR = os.path.dirname(os.path.abspath(__file__))


def load_env_file():
    env_path = os.path.join(BASE_DIR, ".env")
    if not os.path.isfile(env_path):
        return
    with open(env_path, "r", encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            key, val = key.strip(), val.strip()
            if key and key not in os.environ:
                os.environ[key] = val


load_env_file()

DB_PATH = os.getenv("BATTERY_DB_PATH", os.path.join(BASE_DIR, "data", "battery.db"))
API_KEY = os.getenv("DATA_API_KEY", "dev-local-key-change-me")
DEEPSEEK_API_KEY = os.getenv("DEEPSEEK_API_KEY", "")
DEEPSEEK_MODEL = os.getenv("DEEPSEEK_MODEL", "deepseek-chat")
DEEPSEEK_BASE = os.getenv("DEEPSEEK_BASE", "https://api.deepseek.com").rstrip("/")

SCHEMA = """
CREATE TABLE IF NOT EXISTS posts (
  id TEXT PRIMARY KEY,
  platform TEXT NOT NULL,
  title TEXT NOT NULL,
  link TEXT NOT NULL UNIQUE,
  author TEXT DEFAULT '',
  published_at TEXT,
  category TEXT DEFAULT '',
  batch TEXT DEFAULT '',
  metrics TEXT DEFAULT '{}',
  level INTEGER DEFAULT 4,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_posts_platform ON posts(platform);
CREATE INDEX IF NOT EXISTS idx_posts_category ON posts(category);
CREATE TABLE IF NOT EXISTS ingest_batches (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  batch TEXT NOT NULL,
  platform TEXT,
  count INTEGER DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS search_jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  query TEXT NOT NULL,
  category TEXT DEFAULT '',
  platforms TEXT NOT NULL,
  status TEXT DEFAULT 'pending',
  note TEXT DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_search_jobs_status ON search_jobs(status);
CREATE TABLE IF NOT EXISTS app_settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
"""

SEARCH_CATEGORY_LABELS = [
    "A 新能源乘用车",
    "B 商业交通",
    "C 储能与电力",
    "D 产业观察",
    "E 循环经济",
    "F 未来能源",
]


def init_db():
    db_dir = os.path.dirname(DB_PATH)
    if db_dir and not os.path.isdir(db_dir):
        os.makedirs(db_dir)
    conn = sqlite3.connect(DB_PATH)
    try:
        conn.executescript(SCHEMA)
        conn.commit()
    finally:
        conn.close()


@contextmanager
def get_conn():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    try:
        yield conn
        conn.commit()
    finally:
        conn.close()


def make_id(platform, link):
    h = hashlib.md5(link.encode("utf-8")).hexdigest()[:8]
    return "{}_{}".format(platform, h)


def now_iso():
    return datetime.now(timezone.utc).isoformat()


def get_setting(key: str, default: str = "") -> str:
    with get_conn() as conn:
        row = conn.execute("SELECT value FROM app_settings WHERE key = ?", (key,)).fetchone()
        return row["value"] if row else default


def set_setting(key: str, value: str):
    ts = now_iso()
    with get_conn() as conn:
        conn.execute(
            "INSERT INTO app_settings (key, value, updated_at) VALUES (?, ?, ?) "
            "ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=excluded.updated_at",
            (key, value, ts),
        )


def seed_settings():
    defaults = {
        "deepseek_api_key": DEEPSEEK_API_KEY,
        "deepseek_model": DEEPSEEK_MODEL,
        "deepseek_base": DEEPSEEK_BASE,
        "n8n_webhook_url": os.getenv("N8N_WEBHOOK_URL", ""),
    }
    for k, v in defaults.items():
        if v and not get_setting(k):
            set_setting(k, v)


def get_llm_config():
    key = get_setting("deepseek_api_key") or DEEPSEEK_API_KEY
    model = get_setting("deepseek_model") or DEEPSEEK_MODEL
    base = (get_setting("deepseek_base") or DEEPSEEK_BASE).rstrip("/")
    return key, model, base


def normalize_category_label(raw: str) -> str:
    t = (raw or "").strip()
    if not t:
        return SEARCH_CATEGORY_LABELS[0]
    upper = t.upper()
    for label in SEARCH_CATEGORY_LABELS:
        if t == label or label.endswith(t) and t in label:
            return label
        if label.startswith(upper + " ") or label.startswith(upper + "　"):
            return label
        if label[0] == upper and len(upper) == 1:
            return label
    return t


class PostMetrics(BaseModel):
    views: Optional[int] = None
    likes: Optional[int] = None
    comments: Optional[int] = None
    shares: Optional[int] = None
    reposts: Optional[int] = None
    replies: Optional[int] = None
    quotes: Optional[int] = None

    class Config:
        extra = "allow"


class PostIn(BaseModel):
    platform: str = ""
    title: str = ""
    link: str = ""
    author: str = ""
    category: str = ""
    published_at: Optional[str] = None
    metrics: Dict[str, Any] = {}


class IngestBody(BaseModel):
    batch: str = ""
    platform: str = "mixed"
    posts: List[PostIn] = []


class IngestResult(BaseModel):
    inserted: int = 0
    updated: int = 0
    batch: str = ""
    total: int = 0


class LlmChatRequest(BaseModel):
    scene: str = "agent"
    message: str = ""
    context: Dict[str, Any] = {}


class LlmChatResponse(BaseModel):
    content: str = ""
    model: str = ""


class SearchJobIn(BaseModel):
    query: str = ""
    category: str = ""
    label: str = ""
    platforms: List[str] = []


class SearchParseRequest(BaseModel):
    raw: str = ""
    default_label: str = ""


class SearchParseItem(BaseModel):
    label: str = ""
    query: str = ""


class SearchBatchIn(BaseModel):
    items: List[SearchParseItem] = []
    platforms: List[str] = []


class SearchJobUpdate(BaseModel):
    status: Optional[str] = None
    note: Optional[str] = None


class SettingsUpdate(BaseModel):
    deepseek_api_key: Optional[str] = None
    deepseek_model: Optional[str] = None
    deepseek_base: Optional[str] = None
    n8n_webhook_url: Optional[str] = None


SCENE_SYSTEM = {
    "agent": "你是 BatterySee 海外电池舆情监测平台的智能助手。结合用户提供的监测数据摘要，用简体中文回答，给出可执行建议。",
    "report": "你是资深舆情分析师。根据监测帖文与五维雷达数据，撰写结构化趋势分析报告（简体中文），包含：整体概况、五维解读、建议动作。",
    "topic": "你是出海社媒选题策划。根据热点话题为指定平台生成选题方案：标题建议、内容角度、3-5 个要点。简体中文。",
    "production": "你是短视频/图文脚本策划。根据 Idea 与平台特性生成可拍摄脚本：Hook、正文结构、CTA。简体中文。",
    "opportunity": "你是电池行业海外营销策略顾问。根据选中热点标签与监测数据，输出可落地的营销策略（平台、形式、节奏）。简体中文。",
}

PARSE_SEARCH_SYSTEM = (
    "你是检索任务解析器。标签必须是以下之一（完整字符串）："
    + json.dumps(SEARCH_CATEGORY_LABELS, ensure_ascii=False)
    + "。用户粘贴多行检索词；若行首有 A-F 或标签名则归入对应标签。"
    "输出 JSON 数组 [{\"label\":\"A 新能源乘用车\",\"query\":\"...\"}]。只输出 JSON。"
)


def deepseek_chat(system: str, user: str) -> str:
    api_key, model, base = get_llm_config()
    if not api_key:
        raise HTTPException(status_code=503, detail="DeepSeek API Key 未配置，请在系统设置中填写")
    payload = {
        "model": model,
        "messages": [
            {"role": "system", "content": system},
            {"role": "user", "content": user},
        ],
        "temperature": 0.7,
        "stream": False,
    }
    try:
        with httpx.Client(timeout=120.0) as client:
            resp = client.post(
                base + "/chat/completions",
                headers={
                    "Authorization": "Bearer " + api_key,
                    "Content-Type": "application/json",
                },
                json=payload,
            )
    except httpx.RequestError as exc:
        raise HTTPException(status_code=502, detail="DeepSeek 请求失败: " + str(exc)) from exc

    if resp.status_code >= 400:
        raise HTTPException(status_code=502, detail="DeepSeek 错误: " + resp.text[:500])

    data = resp.json()
    try:
        return data["choices"][0]["message"]["content"].strip()
    except (KeyError, IndexError, TypeError) as exc:
        raise HTTPException(status_code=502, detail="DeepSeek 响应格式异常") from exc


def job_row_to_dict(r):
    return {
        "id": r["id"],
        "query": r["query"],
        "label": r["category"] or "",
        "category": r["category"] or "",
        "platforms": json.loads(r["platforms"] or "[]"),
        "status": r["status"],
        "note": r["note"] or "",
        "createdAt": r["created_at"],
        "updatedAt": r["updated_at"],
    }


def resolve_label(body: SearchJobIn) -> str:
    return normalize_category_label(body.label or body.category or "")


def parse_search_fallback(raw: str, default_label: str = "") -> List[Dict[str, str]]:
    default = normalize_category_label(default_label)
    items = []
    for line in raw.splitlines():
        line = line.strip()
        if not line:
            continue
        label = default
        query = line
        for sep in ["\t", "|", "：", ":", "——", "—"]:
            if sep in line:
                left, right = line.split(sep, 1)
                label = normalize_category_label(left.strip())
                query = right.strip()
                break
        else:
            if len(line) >= 2 and line[0].upper() in "ABCDEF" and line[1] in " \t　":
                label = normalize_category_label(line[0])
                query = line[2:].strip()
        if query:
            items.append({"label": label, "query": query})
    return items


def parse_search_with_llm(raw: str) -> List[Dict[str, str]]:
    text = deepseek_chat(PARSE_SEARCH_SYSTEM, raw.strip())
    text = text.strip()
    if text.startswith("```"):
        text = text.split("\n", 1)[-1]
        if text.endswith("```"):
            text = text[:-3]
    data = json.loads(text)
    if not isinstance(data, list):
        raise ValueError("expected list")
    out = []
    for item in data:
        if not isinstance(item, dict):
            continue
        label = str(item.get("label") or item.get("category") or "").strip()
        query = str(item.get("query") or "").strip()
        if query:
            out.append({"label": normalize_category_label(label), "query": query})
    return out


def build_llm_user_prompt(scene: str, message: str, context: Dict[str, Any]) -> str:
    parts = []
    if context.get("page"):
        parts.append("当前页面：" + str(context["page"]))
    if context.get("topic"):
        parts.append("关注话题：" + str(context["topic"]))
    if context.get("platform"):
        parts.append("目标平台：" + str(context["platform"]))
    if context.get("angle"):
        parts.append("参考角度：" + str(context["angle"]))
    if context.get("tag"):
        parts.append("选中标签：" + str(context["tag"]))
    if context.get("idea"):
        parts.append("Idea：" + str(context["idea"]))
    if context.get("stats"):
        parts.append("数据摘要：\n" + json.dumps(context["stats"], ensure_ascii=False, indent=2))
    if context.get("posts"):
        sample = context["posts"][:12]
        lines = []
        for p in sample:
            lines.append("- [{platform}] {title} ({author})".format(**p))
        parts.append("近期监测帖文（节选）：\n" + "\n".join(lines))
    parts.append("\n用户请求：\n" + message)
    return "\n\n".join(parts)


app = FastAPI(title="BatterySee Data API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def verify_key(authorization=Header(default=None)):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=401, detail="Missing Bearer token")
    token = authorization.replace("Bearer ", "", 1).strip()
    if token != API_KEY:
        raise HTTPException(status_code=403, detail="Invalid API key")


@app.on_event("startup")
def startup():
    init_db()
    seed_settings()


@app.get("/health")
def health():
    key, model, _base = get_llm_config()
    return {
        "status": "ok",
        "db": DB_PATH,
        "llm_configured": bool(key),
        "llm_model": model,
        "supabase_project": os.getenv("SUPABASE_PROJECT_REF", ""),
    }


@app.post("/api/v1/posts/ingest", response_model=IngestResult)
def ingest(body: IngestBody, _auth=Depends(verify_key)):
    inserted = 0
    updated = 0
    ts = now_iso()
    batch = body.batch or datetime.now(timezone.utc).strftime("%Y-%m-%d #001")

    with get_conn() as conn:
        for p in body.posts:
            pid = make_id(p.platform, p.link)
            if isinstance(p.metrics, PostMetrics):
                metrics_json = json.dumps(p.metrics.dict(exclude_none=True), ensure_ascii=False)
            elif isinstance(p.metrics, dict):
                metrics_json = json.dumps(p.metrics, ensure_ascii=False)
            else:
                metrics_json = "{}"

            exists = conn.execute("SELECT id FROM posts WHERE link = ?", (p.link,)).fetchone()
            if exists:
                conn.execute(
                    "UPDATE posts SET platform=?, title=?, author=?, published_at=?, "
                    "category=?, batch=?, metrics=?, updated_at=? WHERE link=?",
                    (
                        p.platform,
                        p.title,
                        p.author,
                        p.published_at,
                        p.category,
                        batch,
                        metrics_json,
                        ts,
                        p.link,
                    ),
                )
                updated += 1
            else:
                conn.execute(
                    "INSERT INTO posts (id, platform, title, link, author, published_at, "
                    "category, batch, metrics, created_at, updated_at) "
                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)",
                    (
                        pid,
                        p.platform,
                        p.title,
                        p.link,
                        p.author,
                        p.published_at,
                        p.category,
                        batch,
                        metrics_json,
                        ts,
                        ts,
                    ),
                )
                inserted += 1

        conn.execute(
            "INSERT INTO ingest_batches (batch, platform, count, created_at) VALUES (?, ?, ?, ?)",
            (batch, body.platform, inserted + updated, ts),
        )

    return IngestResult(
        inserted=inserted,
        updated=updated,
        batch=batch,
        total=inserted + updated,
    )


@app.get("/api/v1/posts")
def list_posts(
    platform: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    limit: int = Query(50, le=500),
    offset: int = Query(0, ge=0),
):
    clauses = []
    params = []
    if platform:
        clauses.append("platform = ?")
        params.append(platform)
    if category:
        clauses.append("category = ?")
        params.append(category)
    where = ("WHERE " + " AND ".join(clauses)) if clauses else ""

    with get_conn() as conn:
        total = conn.execute("SELECT COUNT(*) FROM posts " + where, params).fetchone()[0]
        sql = (
            "SELECT * FROM posts "
            + where
            + " ORDER BY (published_at IS NULL), published_at DESC, updated_at DESC LIMIT ? OFFSET ?"
        )
        rows = conn.execute(sql, params + [limit, offset]).fetchall()

    posts = []
    for r in rows:
        posts.append(
            {
                "id": r["id"],
                "platform": r["platform"],
                "title": r["title"],
                "link": r["link"],
                "author": r["author"],
                "publishedAt": r["published_at"],
                "category": r["category"],
                "batch": r["batch"],
                "metrics": json.loads(r["metrics"] or "{}"),
            }
        )

    return {"generatedAt": now_iso(), "total": total, "posts": posts}


@app.post("/api/v1/llm/chat", response_model=LlmChatResponse)
def llm_chat(body: LlmChatRequest):
    if not body.message.strip():
        raise HTTPException(status_code=400, detail="message 不能为空")
    scene = body.scene if body.scene in SCENE_SYSTEM else "agent"
    system = SCENE_SYSTEM[scene]
    user_prompt = build_llm_user_prompt(scene, body.message.strip(), body.context or {})
    content = deepseek_chat(system, user_prompt)
    _key, model, _base = get_llm_config()
    return LlmChatResponse(content=content, model=model)


@app.get("/api/v1/settings")
def get_settings():
    key, model, base = get_llm_config()
    webhook = get_setting("n8n_webhook_url")
    return {
        "deepseek_model": model,
        "deepseek_base": base,
        "deepseek_api_key_set": bool(key),
        "deepseek_api_key_hint": (key[:8] + "..." if key else ""),
        "n8n_webhook_url": webhook,
    }


@app.put("/api/v1/settings")
def update_settings(body: SettingsUpdate):
    if body.deepseek_api_key is not None and body.deepseek_api_key.strip():
        set_setting("deepseek_api_key", body.deepseek_api_key.strip())
    if body.deepseek_model is not None and body.deepseek_model.strip():
        set_setting("deepseek_model", body.deepseek_model.strip())
    if body.deepseek_base is not None and body.deepseek_base.strip():
        set_setting("deepseek_base", body.deepseek_base.strip().rstrip("/"))
    if body.n8n_webhook_url is not None:
        set_setting("n8n_webhook_url", body.n8n_webhook_url.strip())
    return get_settings()


@app.get("/api/v1/search-jobs")
def list_search_jobs(status: Optional[str] = Query(None)):
    clauses = []
    params = []
    if status:
        clauses.append("status = ?")
        params.append(status)
    where = ("WHERE " + " AND ".join(clauses)) if clauses else ""
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM search_jobs " + where + " ORDER BY id DESC LIMIT 200",
            params,
        ).fetchall()
    jobs = []
    for r in rows:
        jobs.append(job_row_to_dict(r))
    return {"jobs": jobs, "total": len(jobs)}


@app.get("/api/v1/search-jobs/n8n-export")
def export_search_jobs_for_n8n(status: str = Query("pending")):
    """供 n8n「2. 搜索词配置」节点读取：返回 CATEGORIES 数组。"""
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM search_jobs WHERE status = ? ORDER BY id ASC LIMIT 500",
            (status,),
        ).fetchall()
    categories = []
    for r in rows:
        categories.append(
            {
                "category": r["category"] or ("task-" + str(r["id"])),
                "query": r["query"],
                "platforms": json.loads(r["platforms"] or "[]"),
                "jobId": r["id"],
            }
        )
    return {"categories": categories, "count": len(categories)}


@app.post("/api/v1/search-jobs/parse")
def parse_search_jobs(body: SearchParseRequest):
    raw = body.raw.strip()
    if not raw:
        raise HTTPException(status_code=400, detail="raw 不能为空")
    default_label = normalize_category_label(getattr(body, "default_label", "") or "")
    try:
        key, _model, _base = get_llm_config()
        if key:
            items = parse_search_with_llm(raw)
        else:
            items = parse_search_fallback(raw, default_label)
    except Exception:
        items = parse_search_fallback(raw, default_label)
    if not items:
        raise HTTPException(status_code=400, detail="未能解析出有效检索项")
    return {"items": items, "count": len(items)}


@app.post("/api/v1/search-jobs/trigger")
def trigger_search_jobs():
    """将 pending 任务推送给 n8n Webhook，并标记为 running。"""
    ts = now_iso()
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM search_jobs WHERE status = 'pending' ORDER BY id ASC LIMIT 500"
        ).fetchall()
    if not rows:
        raise HTTPException(status_code=400, detail="没有待采集任务，请先提交检索内容")

    categories = []
    job_ids = []
    for r in rows:
        job_ids.append(r["id"])
        categories.append(
            {
                "category": r["category"] or ("task-" + str(r["id"])),
                "query": r["query"],
                "platforms": json.loads(r["platforms"] or "[]"),
                "jobId": r["id"],
            }
        )

    payload = {"categories": categories, "count": len(categories), "triggeredAt": ts}
    webhook = get_setting("n8n_webhook_url")
    n8n_ok = False
    n8n_message = ""

    if webhook:
        try:
            with httpx.Client(timeout=60.0) as client:
                resp = client.post(webhook, json=payload)
            n8n_ok = resp.status_code < 400
            n8n_message = "n8n 已接收" if n8n_ok else ("n8n 返回 " + str(resp.status_code))
        except httpx.RequestError as exc:
            n8n_message = "n8n 连接失败: " + str(exc)
    else:
        n8n_message = "未配置 n8n Webhook，请在系统设置填写；任务仍可在 n8n 中 GET /api/v1/search-jobs/n8n-export"

    with get_conn() as conn:
        for jid in job_ids:
            conn.execute(
                "UPDATE search_jobs SET status='running', updated_at=? WHERE id=?",
                (ts, jid),
            )

    return {
        "triggered": True,
        "count": len(job_ids),
        "n8n_webhook_called": bool(webhook),
        "n8n_ok": n8n_ok,
        "message": n8n_message,
        "payload": payload,
    }


@app.post("/api/v1/search-jobs/batch")
def create_search_jobs_batch(body: SearchBatchIn):
    if not body.platforms:
        raise HTTPException(status_code=400, detail="请至少选择一个平台")
    if not body.items:
        raise HTTPException(status_code=400, detail="items 不能为空")
    ts = now_iso()
    platforms_json = json.dumps(body.platforms, ensure_ascii=False)
    created = []
    with get_conn() as conn:
        for item in body.items:
            query = item.query.strip()
            label = normalize_category_label(item.label.strip() or query[:30])
            if not query:
                continue
            cur = conn.execute(
                "INSERT INTO search_jobs (query, category, platforms, status, note, created_at, updated_at) "
                "VALUES (?, ?, ?, 'pending', '', ?, ?)",
                (query, label, platforms_json, ts, ts),
            )
            row = conn.execute(
                "SELECT * FROM search_jobs WHERE id = ?", (cur.lastrowid,)
            ).fetchone()
            created.append(job_row_to_dict(row))
    return {"created": created, "count": len(created)}


@app.post("/api/v1/search-jobs")
def create_search_job(body: SearchJobIn):
    if not body.query.strip():
        raise HTTPException(status_code=400, detail="query 不能为空")
    if not body.platforms:
        raise HTTPException(status_code=400, detail="请至少选择一个平台")
    label = resolve_label(body)
    ts = now_iso()
    platforms_json = json.dumps(body.platforms, ensure_ascii=False)
    with get_conn() as conn:
        cur = conn.execute(
            "INSERT INTO search_jobs (query, category, platforms, status, note, created_at, updated_at) "
            "VALUES (?, ?, ?, 'pending', '', ?, ?)",
            (body.query.strip(), label, platforms_json, ts, ts),
        )
        job_id = cur.lastrowid
        row = conn.execute("SELECT * FROM search_jobs WHERE id = ?", (job_id,)).fetchone()
    return job_row_to_dict(row)


@app.patch("/api/v1/search-jobs/{job_id}")
def update_search_job(job_id: int, body: SearchJobUpdate):
    ts = now_iso()
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM search_jobs WHERE id = ?", (job_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="任务不存在")
        status = body.status if body.status is not None else row["status"]
        note = body.note if body.note is not None else row["note"]
        conn.execute(
            "UPDATE search_jobs SET status=?, note=?, updated_at=? WHERE id=?",
            (status, note, ts, job_id),
        )
        row = conn.execute("SELECT * FROM search_jobs WHERE id = ?", (job_id,)).fetchone()
    return job_row_to_dict(row)


@app.delete("/api/v1/search-jobs/{job_id}")
def delete_search_job(job_id: int):
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM search_jobs WHERE id = ?", (job_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="任务不存在")
    return {"deleted": job_id}


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("PORT", "8000"))
    print("DB:", DB_PATH)
    print("Listen: http://127.0.0.1:{}/docs".format(port))
    uvicorn.run(app, host="127.0.0.1", port=port)
