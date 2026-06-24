# -*- coding: utf-8 -*-
"""BatterySee 本地数据 API — 五平台直采、SQLite 存储。"""

import hashlib
import csv
import io
import json
import os
import sqlite3
import threading
import uuid
from contextlib import contextmanager
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

import httpx
from fastapi import Depends, FastAPI, Header, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import Response
from pydantic import BaseModel

import collect_service
import collector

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
DEEPSEEK_MODEL = os.getenv("DEEPSEEK_MODEL", "deepseek-chat")  # 对话用 chat（较快）；reasoner 更慢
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
CREATE TABLE IF NOT EXISTS memories (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT DEFAULT 'preference',
  content TEXT NOT NULL,
  created_at TEXT NOT NULL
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
        migrate_db(conn)
    finally:
        conn.close()


def migrate_db(conn):
    """增量列：region / risk_reason / risk_type"""
    cols = {r[1] for r in conn.execute("PRAGMA table_info(posts)").fetchall()}
    if "region" not in cols:
        conn.execute("ALTER TABLE posts ADD COLUMN region TEXT DEFAULT ''")
    if "risk_reason" not in cols:
        conn.execute("ALTER TABLE posts ADD COLUMN risk_reason TEXT DEFAULT ''")
    if "risk_type" not in cols:
        conn.execute("ALTER TABLE posts ADD COLUMN risk_type TEXT DEFAULT ''")
    conn.executescript(
        """
        CREATE TABLE IF NOT EXISTS risk_alerts (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          post_id TEXT NOT NULL,
          level INTEGER NOT NULL,
          risk_type TEXT DEFAULT '',
          title TEXT DEFAULT '',
          reason TEXT DEFAULT '',
          region TEXT DEFAULT '',
          category TEXT DEFAULT '',
          platform TEXT DEFAULT '',
          link TEXT DEFAULT '',
          batch TEXT DEFAULT '',
          created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS collect_jobs (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          status TEXT DEFAULT 'pending',
          progress TEXT DEFAULT '{}',
          payload TEXT NOT NULL,
          result TEXT DEFAULT '',
          batch TEXT DEFAULT '',
          error TEXT DEFAULT '',
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS search_presets (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          region TEXT NOT NULL,
          category TEXT NOT NULL,
          keyword TEXT NOT NULL,
          enabled INTEGER DEFAULT 1,
          sort_order INTEGER DEFAULT 0,
          created_at TEXT NOT NULL,
          updated_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_risk_alerts_level ON risk_alerts(level);
        CREATE INDEX IF NOT EXISTS idx_posts_batch ON posts(batch);
        CREATE INDEX IF NOT EXISTS idx_posts_region ON posts(region);
        CREATE INDEX IF NOT EXISTS idx_collect_jobs_status ON collect_jobs(status);
        """
    )
    conn.commit()


SEARCH_REGIONS = ["北美", "欧洲", "东南亚", "拉美", "中东", "大洋洲"]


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
    }
    for k, v in defaults.items():
        if v and not get_setting(k):
            set_setting(k, v)
    # 便利：用一个共享 RAPIDAPI_KEY 预填 4 个平台 Key（未单独设置时）
    shared = os.getenv("RAPIDAPI_KEY", "")
    if shared:
        for name in (
            "rapidapi_key_youtube",
            "rapidapi_key_x",
            "rapidapi_key_tiktok",
            "rapidapi_key_linkedin",
        ):
            if not get_setting(name):
                set_setting(name, shared)


def get_llm_config():
    profiles = load_llm_profiles()
    if not profiles:
        key = get_setting("deepseek_api_key") or DEEPSEEK_API_KEY
        model = get_setting("deepseek_model") or DEEPSEEK_MODEL
        base = (get_setting("deepseek_base") or DEEPSEEK_BASE).rstrip("/")
        return key, model, base
    active_id = get_setting("llm_active_id") or profiles[0].get("id", "default")
    profile = next((p for p in profiles if p.get("id") == active_id), profiles[0])
    key = profile.get("api_key") or ""
    model = profile.get("model") or DEEPSEEK_MODEL
    base = (profile.get("base_url") or DEEPSEEK_BASE).rstrip("/")
    return key, model, base


def load_llm_profiles() -> List[Dict[str, Any]]:
    raw = get_setting("llm_profiles")
    if raw:
        try:
            data = json.loads(raw)
            if isinstance(data, list) and data:
                return data
        except json.JSONDecodeError:
            pass
    return migrate_legacy_llm_profiles()


def migrate_legacy_llm_profiles() -> List[Dict[str, Any]]:
    key = get_setting("deepseek_api_key") or DEEPSEEK_API_KEY
    model = get_setting("deepseek_model") or DEEPSEEK_MODEL
    base = (get_setting("deepseek_base") or DEEPSEEK_BASE).rstrip("/")
    profiles = [
        {
            "id": "default",
            "name": "默认模型",
            "model": model,
            "base_url": base,
            "api_key": key,
        }
    ]
    save_llm_profiles(profiles)
    if not get_setting("llm_active_id"):
        set_setting("llm_active_id", "default")
    return profiles


def save_llm_profiles(profiles: List[Dict[str, Any]]):
    set_setting("llm_profiles", json.dumps(profiles, ensure_ascii=False))


def llm_profiles_for_api() -> List[Dict[str, Any]]:
    return [
        {
            "id": p.get("id", ""),
            "name": p.get("name", ""),
            "model": p.get("model", ""),
            "base_url": p.get("base_url", ""),
            "api_key_set": bool(p.get("api_key")),
        }
        for p in load_llm_profiles()
    ]


def normalize_region(raw: str) -> str:
    t = (raw or "").strip()
    if not t:
        return SEARCH_REGIONS[0]
    for r in SEARCH_REGIONS:
        if t == r or r in t:
            return r
    return t


def normalize_metrics(metrics: Dict[str, Any]) -> Dict[str, Any]:
    """四平台指标统一：阅读/点赞/转发/评论等。"""
    m = metrics or {}
    shares = m.get("shares")
    if shares is None:
        shares = m.get("reposts")
    out: Dict[str, Any] = {}
    for key in ("views", "likes", "comments", "shares", "reposts", "replies", "quotes"):
        val = m.get(key)
        if key == "shares" and val is None:
            val = shares
        if isinstance(val, (int, float)) and val > 0:
            out[key] = int(val)
    return out


def build_search_query(region: str, query: str) -> str:
    region = normalize_region(region)
    query = (query or "").strip()
    if region and region not in query:
        return region + " " + query
    return query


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


class PostCreateBody(BaseModel):
    platform: str
    title: str
    link: str
    author: str = ""
    published_at: Optional[str] = None
    category: str = ""
    region: str = ""
    batch: str = ""
    level: int = 4
    metrics: Dict[str, Any] = {}


class PostUpdateBody(BaseModel):
    platform: Optional[str] = None
    title: Optional[str] = None
    link: Optional[str] = None
    author: Optional[str] = None
    published_at: Optional[str] = None
    category: Optional[str] = None
    region: Optional[str] = None
    batch: Optional[str] = None
    level: Optional[int] = None
    metrics: Optional[Dict[str, Any]] = None


class PostImportBody(BaseModel):
    csv: str = ""


class IngestResult(BaseModel):
    inserted: int = 0
    updated: int = 0
    batch: str = ""
    total: int = 0


class ChatTurn(BaseModel):
    role: str = "user"
    content: str = ""


class LlmChatRequest(BaseModel):
    scene: str = "agent"
    message: str = ""
    context: Dict[str, Any] = {}
    history: List[ChatTurn] = []
    use_rag: bool = True


class LlmChatResponse(BaseModel):
    content: str = ""
    model: str = ""
    sources: List[Dict[str, Any]] = []


class MemoryIn(BaseModel):
    content: str = ""
    kind: str = "preference"


class MemoryPatch(BaseModel):
    content: str = ""


class LlmProfileIn(BaseModel):
    id: str
    name: str = "默认模型"
    model: str = ""
    base_url: str = ""
    api_key: Optional[str] = None


class SettingsUpdate(BaseModel):
    llm_active_id: Optional[str] = None
    llm_profiles: Optional[List[LlmProfileIn]] = None
    deepseek_api_key: Optional[str] = None
    deepseek_model: Optional[str] = None
    deepseek_base: Optional[str] = None
    rapidapi_key_youtube: Optional[str] = None
    rapidapi_key_x: Optional[str] = None
    rapidapi_key_tiktok: Optional[str] = None
    rapidapi_key_linkedin: Optional[str] = None


class CollectItem(BaseModel):
    region: str = ""
    label: str = ""
    query: str = ""


class CollectRequest(BaseModel):
    items: List[CollectItem] = []
    platforms: List[str] = []
    top_n: int = 5
    days: int = 15


class KeyTestRequest(BaseModel):
    platform: str = ""
    key: str = ""


class SearchPresetItem(BaseModel):
    id: Optional[int] = None
    region: str = ""
    category: str = ""
    keyword: str = ""
    enabled: bool = True
    sortOrder: int = 0


class SearchPresetsSync(BaseModel):
    items: List[SearchPresetItem] = []


class SearchPresetPatch(BaseModel):
    enabled: Optional[bool] = None
    region: Optional[str] = None
    category: Optional[str] = None
    keyword: Optional[str] = None


# 平台 -> 存储 Key 的 setting 名
PLATFORM_KEY_SETTING = {
    "YouTube": "rapidapi_key_youtube",
    "X": "rapidapi_key_x",
    "TikTok": "rapidapi_key_tiktok",
    "LinkedIn": "rapidapi_key_linkedin",
}


def get_platform_key(platform: str) -> str:
    name = PLATFORM_KEY_SETTING.get(platform)
    if not name:
        return ""
    return get_setting(name) or ""


# 全局人性化风格约束：去 AI 腔、像懂行的同事说话
HUMAN_STYLE = (
    "\n\n【表达风格 · 必须遵守】\n"
    "1. 像一个懂行的同事在面对面交流，口语化、自然、有判断，而不是写八股报告。\n"
    "2. 直接给结论和理由，不要套话开场（禁止「在当今…的背景下」「综上所述」「希望以上」这类）。\n"
    "3. 不要无脑罗列，也不要硬凑工整的小标题；该用大白话就用大白话，必要时才分点。\n"
    "4. 允许有观点、有取舍，能说『我建议先做 X，因为…，Y 可以放后面』。\n"
    "5. 不确定就说不确定，不要编造数据或链接。\n"
    "6. 简短优先：能两句说清就不写五句。中文回答。\n"
    "7. 输出格式：纯文本段落，禁止 Markdown（#标题、**粗体**、```代码块```），禁止 JSON 结构；"
    "需要分点时用「·」或 1. 2. 3.，像微信工作消息一样易读。\n"
)

# RAG 接地约束：必须基于检索到的真实帖文，并用 [n] 引用
RAG_GUIDE = (
    "\n\n【数据使用 · 必须遵守】\n"
    "下面会给你一批从监测库里检索到的真实帖文（带编号）。你的判断要基于这些真实数据，"
    "引用具体内容时用 [1][2] 这样的角标标注来源；如果数据里没有相关信息，"
    "就直说『当前监测数据里没看到相关内容』，不要凭空编。\n"
)

SCENE_SYSTEM = {
    "agent": "你是电池出海舆情平台的搭档式助手，帮运营团队快速看懂海外社媒动态、给出能马上用的建议。",
    "report": "你是帮电池出海团队盯舆情的分析师。基于监测帖文和雷达数据,讲清楚这阵子海外在聊什么、值不值得跟、怎么跟。",
    "topic": "你是出海社媒选题搭档。基于热点给指定平台出选题：一个抓人的角度 + 几个能拍/能写的点子，别空谈。",
    "production": "你是短视频/图文脚本搭档。基于 Idea 和平台调性，给出能直接开拍的脚本：开头 3 秒钩子、中间怎么讲、结尾引导。",
    "opportunity": "你是电池出海营销顾问。基于选中标签和监测数据，给能落地的打法：在哪个平台、做什么形式、什么节奏。",
}


def llm_chat_completion(messages: List[Dict[str, str]], temperature: float = 0.8) -> str:
    api_key, model, base = get_llm_config()
    if not api_key:
        raise HTTPException(status_code=503, detail="大模型 API Key 未配置，请在系统设置中填写")
    payload = {
        "model": model,
        "messages": messages,
        "temperature": temperature,
        "frequency_penalty": 0.5,
        "presence_penalty": 0.3,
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
        raise HTTPException(status_code=502, detail="大模型请求失败: " + str(exc)) from exc

    if resp.status_code >= 400:
        raise HTTPException(status_code=502, detail="大模型错误: " + resp.text[:500])

    data = resp.json()
    try:
        return data["choices"][0]["message"]["content"].strip()
    except (KeyError, IndexError, TypeError) as exc:
        raise HTTPException(status_code=502, detail="大模型响应格式异常") from exc


def deepseek_messages(messages: List[Dict[str, str]], temperature: float = 0.8) -> str:
    return llm_chat_completion(messages, temperature)


def deepseek_chat(system: str, user: str) -> str:
    api_key, model, base = get_llm_config()
    if not api_key:
        raise HTTPException(status_code=503, detail="大模型 API Key 未配置，请在系统设置中填写")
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
        raise HTTPException(status_code=502, detail="大模型请求失败: " + str(exc)) from exc

    if resp.status_code >= 400:
        raise HTTPException(status_code=502, detail="大模型错误: " + resp.text[:500])

    data = resp.json()
    try:
        return data["choices"][0]["message"]["content"].strip()
    except (KeyError, IndexError, TypeError) as exc:
        raise HTTPException(status_code=502, detail="DeepSeek 响应格式异常") from exc


RISK_GRADE_SYSTEM = (
    "你是电池行业海外舆情风险分析师。对每条社媒内容定级："
    "L1=紧急（起火/爆炸/伤亡/大规模召回/重大安全）；"
    "L2=重大（重大政策/诉讼/龙头危机/供应链断裂）；"
    "L3=热点（争议/价格波动/高传播负面/行业口水战）；"
    "L4=常态（一般资讯）。"
    "risk_type 取 fire|thermal|recall|policy|controversy|price|other 之一。"
    "返回 JSON 数组 [{\"id\":\"帖子id\",\"level\":1-4,\"risk_type\":\"...\",\"reason\":\"一句话中文\"}]。只输出 JSON。"
)


def _parse_json_array(text: str) -> List[Dict[str, Any]]:
    t = (text or "").strip()
    if t.startswith("```"):
        t = t.split("\n", 1)[-1]
        if t.endswith("```"):
            t = t[:-3]
    data = json.loads(t)
    return data if isinstance(data, list) else []


def post_row_to_api(r) -> Dict[str, Any]:
    return {
        "id": r["id"],
        "platform": r["platform"],
        "title": r["title"],
        "link": r["link"],
        "author": r["author"],
        "publishedAt": r["published_at"],
        "category": r["category"],
        "region": r["region"] if "region" in r.keys() else "",
        "batch": r["batch"],
        "level": r["level"] if "level" in r.keys() else 4,
        "riskType": r["risk_type"] if "risk_type" in r.keys() else "",
        "riskReason": r["risk_reason"] if "risk_reason" in r.keys() else "",
        "metrics": normalize_metrics(json.loads(r["metrics"] or "{}")),
    }


def grade_posts_by_ids(post_ids: List[str], batch: str = "") -> int:
    """对新增帖文做 AI 风险定级，写入 posts.level 与 risk_alerts。"""
    if not post_ids:
        return 0
    key, _model, _base = get_llm_config()
    if not key:
        return 0

    graded = 0
    ts = now_iso()
    chunk_size = 12
    for i in range(0, len(post_ids), chunk_size):
        chunk_ids = post_ids[i : i + chunk_size]
        placeholders = ",".join("?" * len(chunk_ids))
        with get_conn() as conn:
            rows = conn.execute(
                "SELECT id, title, platform, category, region, link FROM posts WHERE id IN ("
                + placeholders
                + ")",
                chunk_ids,
            ).fetchall()
        if not rows:
            continue
        payload = [
            {
                "id": r["id"],
                "title": (r["title"] or "")[:160],
                "platform": r["platform"],
                "category": r["category"],
                "region": r["region"] if "region" in r.keys() else "",
            }
            for r in rows
        ]
        try:
            text = deepseek_chat(RISK_GRADE_SYSTEM, json.dumps(payload, ensure_ascii=False))
            results = _parse_json_array(text)
        except Exception:
            continue

        with get_conn() as conn:
            for item in results:
                if not isinstance(item, dict):
                    continue
                pid = str(item.get("id") or "")
                if not pid:
                    continue
                try:
                    level = max(1, min(4, int(item.get("level") or 4)))
                except (TypeError, ValueError):
                    level = 4
                risk_type = str(item.get("risk_type") or "other")[:32]
                reason = str(item.get("reason") or "")[:200]
                row = conn.execute("SELECT * FROM posts WHERE id = ?", (pid,)).fetchone()
                if not row:
                    continue
                conn.execute(
                    "UPDATE posts SET level=?, risk_type=?, risk_reason=?, updated_at=? WHERE id=?",
                    (level, risk_type, reason, ts, pid),
                )
                if level <= 3:
                    dup = conn.execute(
                        "SELECT id FROM risk_alerts WHERE post_id = ?", (pid,)
                    ).fetchone()
                    if not dup:
                        conn.execute(
                            "INSERT INTO risk_alerts (post_id, level, risk_type, title, reason, region, "
                            "category, platform, link, batch, created_at) VALUES (?,?,?,?,?,?,?,?,?,?,?)",
                            (
                                pid,
                                level,
                                risk_type,
                                row["title"],
                                reason,
                                row["region"] if "region" in row.keys() else "",
                                row["category"],
                                row["platform"],
                                row["link"],
                                batch or row["batch"],
                                ts,
                            ),
                        )
                graded += 1
            conn.commit()
    return graded


_TOKEN_STOP = set(
    "the a an and or to in of for on with at by from is are was were this that it be will "
    "has have had not but they you your we our 的 了 和 与 在 是 也 就 都 我 你 他 我们".split()
)


def _tokenize(text: str) -> List[str]:
    import re

    raw = re.split(r"[^0-9a-zA-Z\u4e00-\u9fa5]+", (text or "").lower())
    return [w for w in raw if w and w not in _TOKEN_STOP and len(w) >= 2]


def retrieve_relevant_posts(query: str, k: int = 8) -> List[Dict[str, Any]]:
    """轻量 RAG：从 SQLite 按关键词重合度 + 互动量 + 新鲜度排序，取 top-k 真实帖文。"""
    terms = _tokenize(query)
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT platform, title, link, author, category, published_at, metrics "
            "FROM posts ORDER BY (published_at IS NULL), published_at DESC LIMIT 400"
        ).fetchall()

    scored = []
    for r in rows:
        title = r["title"] or ""
        cat = r["category"] or ""
        haystack = (title + " " + cat).lower()
        overlap = sum(1 for t in terms if t in haystack) if terms else 0
        try:
            metrics = json.loads(r["metrics"] or "{}")
        except (ValueError, TypeError):
            metrics = {}
        engagement = sum(v for v in metrics.values() if isinstance(v, (int, float)))
        # 关键词重合为主，互动量为辅（取对数避免量纲压制）
        import math

        score = overlap * 10 + math.log10(engagement + 1)
        if terms and overlap == 0:
            score -= 5  # 无任何命中的帖文降权，但仍可作为近期背景
        scored.append((score, r, metrics, engagement))

    scored.sort(key=lambda x: x[0], reverse=True)
    out = []
    for score, r, metrics, engagement in scored[:k]:
        out.append(
            {
                "platform": r["platform"],
                "title": r["title"],
                "link": r["link"],
                "author": r["author"],
                "category": r["category"],
                "publishedAt": r["published_at"],
                "engagement": int(engagement),
                "score": round(score, 2),
            }
        )
    return out


def format_rag_block(posts: List[Dict[str, Any]]) -> str:
    if not posts:
        return "（监测库暂无可引用的帖文。）"
    lines = []
    for i, p in enumerate(posts, 1):
        when = (p.get("publishedAt") or "")[:10]
        lines.append(
            "[{idx}] {platform} · {cat} · 互动{eng} · {when}\n    {title}\n    {author} | {link}".format(
                idx=i,
                platform=p.get("platform", ""),
                cat=p.get("category", "") or "未分类",
                eng=p.get("engagement", 0),
                when=when or "时间未知",
                title=(p.get("title") or "").strip(),
                author=p.get("author", ""),
                link=p.get("link", ""),
            )
        )
    return "\n".join(lines)


def get_memories_text() -> str:
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT content FROM memories ORDER BY id DESC LIMIT 30"
        ).fetchall()
    items = [r["content"].strip() for r in rows if r["content"].strip()]
    if not items:
        return ""
    return "\n\n【你已知道的用户/项目偏好（请自然地遵循，不要复述）】\n- " + "\n- ".join(items)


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
    }


@app.get("/api/v1/diagnostics")
def diagnostics():
    """连接自检：本地 API / DeepSeek / 各平台采集 Key 是否就绪。供前端红绿灯展示。"""
    key, model, _base = get_llm_config()
    return {
        "api": True,
        "llm": {"configured": bool(key), "model": model},
        "platform_keys": platform_keys_status(),
    }


def do_ingest(batch: str, platform_label: str, posts: List[Dict[str, Any]]):
    """统一入库（供 HTTP ingest 与后端直采 /collect 共用）。posts 为 dict 列表。"""
    inserted = 0
    updated = 0
    inserted_ids: List[str] = []
    ts = now_iso()
    with get_conn() as conn:
        for p in posts:
            link = p.get("link") or ""
            if not link:
                continue
            platform = p.get("platform") or ""
            pid = make_id(platform, link)
            metrics = normalize_metrics(p.get("metrics") if isinstance(p.get("metrics"), dict) else {})
            metrics_json = json.dumps(metrics, ensure_ascii=False)
            region = normalize_region(str(p.get("region") or ""))
            exists = conn.execute("SELECT id FROM posts WHERE link = ?", (link,)).fetchone()
            if exists:
                conn.execute(
                    "UPDATE posts SET platform=?, title=?, author=?, published_at=?, "
                    "category=?, region=?, batch=?, metrics=?, updated_at=? WHERE link=?",
                    (
                        platform,
                        p.get("title", ""),
                        p.get("author", ""),
                        p.get("published_at"),
                        p.get("category", ""),
                        region,
                        batch,
                        metrics_json,
                        ts,
                        link,
                    ),
                )
                updated += 1
            else:
                conn.execute(
                    "INSERT INTO posts (id, platform, title, link, author, published_at, "
                    "category, region, batch, metrics, level, created_at, updated_at) "
                    "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 4, ?, ?)",
                    (
                        pid,
                        platform,
                        p.get("title", ""),
                        link,
                        p.get("author", ""),
                        p.get("published_at"),
                        p.get("category", ""),
                        region,
                        batch,
                        metrics_json,
                        ts,
                        ts,
                    ),
                )
                inserted += 1
                inserted_ids.append(pid)

        conn.execute(
            "INSERT INTO ingest_batches (batch, platform, count, created_at) VALUES (?, ?, ?, ?)",
            (batch, platform_label, inserted + updated, ts),
        )
        conn.commit()
    return inserted, updated, inserted_ids


@app.post("/api/v1/posts/ingest", response_model=IngestResult)
def ingest(body: IngestBody, _auth=Depends(verify_key)):
    batch = body.batch or datetime.now(timezone.utc).strftime("%Y-%m-%d #001")
    posts = []
    for p in body.posts:
        if isinstance(p.metrics, PostMetrics):
            metrics = p.metrics.dict(exclude_none=True)
        elif isinstance(p.metrics, dict):
            metrics = p.metrics
        else:
            metrics = {}
        posts.append(
            {
                "platform": p.platform,
                "title": p.title,
                "link": p.link,
                "author": p.author,
                "published_at": p.published_at,
                "category": p.category,
                "metrics": metrics,
            }
        )
    inserted, updated, _ids = do_ingest(batch, body.platform, posts)
    return IngestResult(inserted=inserted, updated=updated, batch=batch, total=inserted + updated)


@app.get("/api/v1/posts")
def list_posts(
    platform: Optional[str] = Query(None),
    category: Optional[str] = Query(None),
    region: Optional[str] = Query(None),
    batch: Optional[str] = Query(None),
    keyword: Optional[str] = Query(None),
    limit: int = Query(50, le=500),
    offset: int = Query(0, ge=0),
):
    total, posts = _posts_query(
        platform=platform,
        category=category,
        region=region,
        batch=batch,
        keyword=keyword,
        limit=limit,
        offset=offset,
    )
    return {"generatedAt": now_iso(), "total": total, "posts": posts}


POST_IMPORT_TEMPLATE = (
    "platform,region,category,title,author,publishedAt,views,likes,comments,shares,level,link\n"
    "YouTube,北美,C 储能与电力,示例标题（可删改）,作者名,2025-01-15,1000,50,10,5,4,"
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ\n"
)

IMPORT_FIELD_ALIASES = {
    "platform": ("platform", "平台"),
    "region": ("region", "地区"),
    "category": ("category", "类别"),
    "title": ("title", "标题"),
    "author": ("author", "作者"),
    "published_at": ("publishedat", "published_at", "发布时间", "日期"),
    "views": ("views", "阅读", "播放量"),
    "likes": ("likes", "点赞"),
    "comments": ("comments", "评论"),
    "shares": ("shares", "转发", "分享"),
    "level": ("level", "风险等级", "等级"),
    "link": ("link", "链接", "url"),
}


def _normalize_csv_header(name: str) -> str:
    return (name or "").strip().lower().replace(" ", "").replace("_", "")


def _csv_cell(row: Dict[str, str], field: str) -> str:
    aliases = IMPORT_FIELD_ALIASES.get(field, (field,))
    for key, val in row.items():
        nk = _normalize_csv_header(key)
        for alias in aliases:
            if nk == _normalize_csv_header(alias):
                return (val or "").strip()
    return ""


def _csv_row_to_post(row: Dict[str, str]) -> Optional[Dict[str, Any]]:
    link = _csv_cell(row, "link")
    title = _csv_cell(row, "title")
    platform = _csv_cell(row, "platform")
    if not link or not title or not platform:
        return None
    metrics = {}
    for mk in ("views", "likes", "comments", "shares"):
        raw = _csv_cell(row, mk)
        if raw.isdigit():
            metrics[mk] = int(raw)
    level_raw = _csv_cell(row, "level")
    level = 4
    if level_raw.isdigit():
        level = max(1, min(4, int(level_raw)))
    return {
        "platform": platform,
        "title": title,
        "link": link,
        "author": _csv_cell(row, "author"),
        "published_at": _csv_cell(row, "published_at") or None,
        "category": _csv_cell(row, "category"),
        "region": _csv_cell(row, "region"),
        "level": level,
        "metrics": metrics,
    }


@app.get("/api/v1/posts/import/template")
def posts_import_template():
    return Response(
        content="\ufeff" + POST_IMPORT_TEMPLATE,
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="battery-posts-import-template.csv"'},
    )


@app.post("/api/v1/posts/import")
def import_posts_csv(body: PostImportBody):
    text = (body.csv or "").strip()
    if not text:
        raise HTTPException(status_code=400, detail="csv 内容不能为空")
    reader = csv.DictReader(io.StringIO(text))
    posts: List[Dict[str, Any]] = []
    errors: List[str] = []
    for i, row in enumerate(reader, start=2):
        if not any((v or "").strip() for v in row.values()):
            continue
        parsed = _csv_row_to_post(row)
        if not parsed:
            errors.append(f"第 {i} 行缺少 platform/title/link")
            continue
        posts.append(parsed)
    if not posts:
        raise HTTPException(status_code=400, detail="没有可导入的有效行（需含 platform、title、link）")
    batch = "import-" + datetime.now(timezone.utc).strftime("%Y-%m-%d #%H%M")
    inserted, updated, _ids = do_ingest(batch, "import", posts)
    ts = now_iso()
    with get_conn() as conn:
        for p in posts:
            lv = p.get("level")
            if lv and int(lv) != 4:
                conn.execute(
                    "UPDATE posts SET level=?, updated_at=? WHERE link=?",
                    (max(1, min(4, int(lv))), ts, p["link"]),
                )
        conn.commit()
    return {
        "batch": batch,
        "inserted": inserted,
        "updated": updated,
        "total": inserted + updated,
        "errors": errors[:20],
    }


@app.post("/api/v1/posts")
def create_post(body: PostCreateBody):
    link = (body.link or "").strip()
    if not link:
        raise HTTPException(status_code=400, detail="link 不能为空")
    batch = (body.batch or "").strip() or ("manual-" + datetime.now(timezone.utc).strftime("%Y-%m-%d"))
    post_dict = {
        "platform": body.platform,
        "title": body.title,
        "link": link,
        "author": body.author,
        "published_at": body.published_at,
        "category": body.category,
        "region": body.region,
        "metrics": body.metrics or {},
    }
    inserted, updated, ids = do_ingest(batch, "manual", [post_dict])
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM posts WHERE link = ?", (link,)).fetchone()
    if not row:
        raise HTTPException(status_code=500, detail="创建失败")
    if body.level != 4:
        ts = now_iso()
        with get_conn() as conn:
            conn.execute("UPDATE posts SET level=?, updated_at=? WHERE id=?", (body.level, ts, row["id"]))
            conn.commit()
            row = conn.execute("SELECT * FROM posts WHERE id = ?", (row["id"],)).fetchone()
    return post_row_to_api(row)


@app.put("/api/v1/posts/{post_id}")
def update_post(post_id: str, body: PostUpdateBody):
    ts = now_iso()
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM posts WHERE id = ?", (post_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="帖子不存在")
        new_link = body.link if body.link is not None else row["link"]
        if new_link != row["link"]:
            dup = conn.execute(
                "SELECT id FROM posts WHERE link = ? AND id != ?", (new_link, post_id)
            ).fetchone()
            if dup:
                raise HTTPException(status_code=400, detail="该链接已被其他记录使用")
        metrics = normalize_metrics(json.loads(row["metrics"] or "{}"))
        if body.metrics is not None:
            metrics = normalize_metrics(body.metrics)
        conn.execute(
            "UPDATE posts SET platform=?, title=?, link=?, author=?, published_at=?, "
            "category=?, region=?, batch=?, metrics=?, level=?, updated_at=? WHERE id=?",
            (
                body.platform if body.platform is not None else row["platform"],
                body.title if body.title is not None else row["title"],
                new_link,
                body.author if body.author is not None else row["author"],
                body.published_at if body.published_at is not None else row["published_at"],
                body.category if body.category is not None else row["category"],
                body.region if body.region is not None else (
                    row["region"] if "region" in row.keys() else ""
                ),
                body.batch if body.batch is not None else row["batch"],
                json.dumps(metrics, ensure_ascii=False),
                body.level if body.level is not None else row["level"],
                ts,
                post_id,
            ),
        )
        conn.commit()
        updated = conn.execute("SELECT * FROM posts WHERE id = ?", (post_id,)).fetchone()
    return post_row_to_api(updated)


def _posts_query(
    platform: Optional[str] = None,
    category: Optional[str] = None,
    region: Optional[str] = None,
    batch: Optional[str] = None,
    keyword: Optional[str] = None,
    limit: int = 500,
    offset: int = 0,
):
    clauses = []
    params: List[Any] = []
    if platform:
        clauses.append("platform = ?")
        params.append(platform)
    if category:
        clauses.append("category = ?")
        params.append(category)
    if region:
        clauses.append("region = ?")
        params.append(region)
    if batch:
        clauses.append("batch = ?")
        params.append(batch)
    if keyword:
        clauses.append("title LIKE ?")
        params.append("%" + keyword.strip() + "%")
    where = ("WHERE " + " AND ".join(clauses)) if clauses else ""
    with get_conn() as conn:
        total = conn.execute("SELECT COUNT(*) FROM posts " + where, params).fetchone()[0]
        sql = (
            "SELECT * FROM posts "
            + where
            + " ORDER BY (published_at IS NULL), published_at DESC, updated_at DESC LIMIT ? OFFSET ?"
        )
        rows = conn.execute(sql, params + [limit, offset]).fetchall()
    return total, [post_row_to_api(r) for r in rows]


@app.get("/api/v1/posts/export")
def export_posts(
    batch: Optional[str] = Query(None),
    platform: Optional[str] = Query(None),
    region: Optional[str] = Query(None),
    format: str = Query("csv"),
    limit: int = Query(5000, le=10000),
):
    fmt = (format or "csv").lower()
    if fmt not in ("csv", "json"):
        raise HTTPException(status_code=400, detail="format 仅支持 csv 或 json")
    total, posts = _posts_query(platform=platform, region=region, batch=batch, limit=limit)
    if fmt == "json":
        return {"generatedAt": now_iso(), "total": total, "posts": posts}

    buf = io.StringIO()
    writer = csv.writer(buf)
    writer.writerow(
        [
            "platform",
            "region",
            "category",
            "title",
            "author",
            "publishedAt",
            "views",
            "likes",
            "comments",
            "shares",
            "level",
            "riskType",
            "link",
            "batch",
        ]
    )
    for p in posts:
        m = p.get("metrics") or {}
        writer.writerow(
            [
                p.get("platform") or "",
                p.get("region") or "",
                p.get("category") or "",
                p.get("title") or "",
                p.get("author") or "",
                p.get("publishedAt") or "",
                m.get("views") or 0,
                m.get("likes") or 0,
                m.get("comments") or 0,
                m.get("shares") or m.get("reposts") or 0,
                p.get("level") or 4,
                p.get("riskType") or "",
                p.get("link") or "",
                p.get("batch") or "",
            ]
        )
    fname = "battery-posts-" + (batch.replace(" ", "-").replace("#", "") if batch else "export") + ".csv"
    return Response(
        content="\ufeff" + buf.getvalue(),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": f'attachment; filename="{fname}"'},
    )


@app.delete("/api/v1/posts")
def delete_posts(
    batch: Optional[str] = Query(None),
    ids: Optional[str] = Query(None, description="逗号分隔的帖子 id"),
):
    if not batch and not ids:
        raise HTTPException(status_code=400, detail="请提供 batch 或 ids")
    id_list = [x.strip() for x in (ids or "").split(",") if x.strip()]
    with get_conn() as conn:
        if batch:
            rows = conn.execute("SELECT id FROM posts WHERE batch = ?", (batch,)).fetchall()
        else:
            placeholders = ",".join("?" * len(id_list))
            rows = conn.execute(
                "SELECT id FROM posts WHERE id IN (" + placeholders + ")",
                id_list,
            ).fetchall()
        post_ids = [r["id"] for r in rows]
        if not post_ids:
            return {"deleted": 0, "batch": batch or ""}
        ph = ",".join("?" * len(post_ids))
        conn.execute("DELETE FROM risk_alerts WHERE post_id IN (" + ph + ")", post_ids)
        conn.execute("DELETE FROM posts WHERE id IN (" + ph + ")", post_ids)
        if batch:
            conn.execute("DELETE FROM ingest_batches WHERE batch = ?", (batch,))
        conn.commit()
    return {"deleted": len(post_ids), "batch": batch or ""}


@app.get("/api/v1/risk/alerts")
def list_risk_alerts(limit: int = Query(50, le=200)):
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM risk_alerts ORDER BY level ASC, id DESC LIMIT ?",
            (limit,),
        ).fetchall()
        summary_rows = conn.execute(
            "SELECT level, COUNT(*) AS c FROM posts GROUP BY level"
        ).fetchall()
        type_rows = conn.execute(
            "SELECT risk_type, COUNT(*) AS c FROM posts WHERE risk_type != '' GROUP BY risk_type"
        ).fetchall()

    alerts = []
    for r in rows:
        alerts.append(
            {
                "id": r["id"],
                "postId": r["post_id"],
                "level": r["level"],
                "riskType": r["risk_type"],
                "title": r["title"],
                "reason": r["reason"],
                "region": r["region"],
                "category": r["category"],
                "platform": r["platform"],
                "link": r["link"],
                "batch": r["batch"],
                "createdAt": r["created_at"],
            }
        )

    summary = {"L1": 0, "L2": 0, "L3": 0, "L4": 0, "byType": {}}
    for r in summary_rows:
        key = "L" + str(r["level"])
        if key in summary:
            summary[key] = r["c"]
    for r in type_rows:
        summary["byType"][r["risk_type"] or "other"] = r["c"]

    return {"alerts": alerts, "summary": summary}


@app.post("/api/v1/llm/chat", response_model=LlmChatResponse)
def llm_chat(body: LlmChatRequest):
    if not body.message.strip():
        raise HTTPException(status_code=400, detail="message 不能为空")
    scene = body.scene if body.scene in SCENE_SYSTEM else "agent"
    message = body.message.strip()

    # 1) RAG：检索与本轮问题相关的真实帖文
    sources: List[Dict[str, Any]] = []
    rag_text = ""
    if body.use_rag:
        # 把关注话题/标签也并入检索词，命中更准
        ctx = body.context or {}
        query_seed = " ".join(
            str(ctx.get(k, "")) for k in ("topic", "tag", "angle", "idea")
        )
        sources = retrieve_relevant_posts((message + " " + query_seed).strip(), k=8)
        rag_text = "\n\n【检索到的真实监测帖文】\n" + format_rag_block(sources)

    # 2) System：人设 + 人性化风格 + 接地约束 + 记忆
    system = SCENE_SYSTEM[scene] + HUMAN_STYLE
    if body.use_rag:
        system += RAG_GUIDE
    system += get_memories_text()

    # 3) 组装多轮消息（带历史，agent 才有连续对话记忆）
    messages: List[Dict[str, str]] = [{"role": "system", "content": system}]
    for turn in body.history[-8:]:
        role = "assistant" if turn.role == "assistant" else "user"
        if turn.content.strip():
            messages.append({"role": role, "content": turn.content.strip()})

    prompt_ctx = dict(body.context or {})
    if body.use_rag:
        # RAG 块已是更准的检索结果，去掉前端粗略的 posts 摘要，避免重复
        prompt_ctx.pop("posts", None)
    user_prompt = build_llm_user_prompt(scene, message, prompt_ctx) + rag_text
    messages.append({"role": "user", "content": user_prompt})

    content = deepseek_messages(messages)
    _key, model, _base = get_llm_config()
    return LlmChatResponse(content=content, model=model, sources=sources)


@app.get("/api/v1/memory")
def list_memory():
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT id, kind, content, created_at FROM memories ORDER BY id DESC LIMIT 100"
        ).fetchall()
    return {
        "memories": [
            {"id": r["id"], "kind": r["kind"], "content": r["content"], "createdAt": r["created_at"]}
            for r in rows
        ]
    }


@app.post("/api/v1/memory")
def add_memory(body: MemoryIn):
    content = body.content.strip()
    if not content:
        raise HTTPException(status_code=400, detail="content 不能为空")
    ts = now_iso()
    with get_conn() as conn:
        cur = conn.execute(
            "INSERT INTO memories (kind, content, created_at) VALUES (?, ?, ?)",
            (body.kind or "preference", content, ts),
        )
        mid = cur.lastrowid
    return {"id": mid, "kind": body.kind or "preference", "content": content, "createdAt": ts}


@app.delete("/api/v1/memory/{memory_id}")
def delete_memory(memory_id: int):
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM memories WHERE id = ?", (memory_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="记忆不存在")
    return {"deleted": memory_id}


@app.put("/api/v1/memory/{memory_id}")
def update_memory(memory_id: int, body: MemoryPatch):
    content = (body.content or "").strip()
    if not content:
        raise HTTPException(status_code=400, detail="content 不能为空")
    with get_conn() as conn:
        cur = conn.execute("UPDATE memories SET content = ? WHERE id = ?", (content, memory_id))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="记忆不存在")
        row = conn.execute(
            "SELECT id, kind, content, created_at FROM memories WHERE id = ?", (memory_id,)
        ).fetchone()
        conn.commit()
    return {"id": row["id"], "kind": row["kind"], "content": row["content"], "createdAt": row["created_at"]}


def platform_keys_status():
    out = {}
    for platform, name in PLATFORM_KEY_SETTING.items():
        val = get_setting(name) or ""
        out[platform] = {"set": bool(val)}
    return out


@app.get("/api/v1/settings")
def get_settings():
    profiles = load_llm_profiles()
    active_id = get_setting("llm_active_id") or (profiles[0]["id"] if profiles else "default")
    key, model, base = get_llm_config()
    return {
        "llm_active_id": active_id,
        "llm_profiles": llm_profiles_for_api(),
        "deepseek_model": model,
        "deepseek_base": base,
        "deepseek_api_key_set": bool(key),
        "platform_keys": platform_keys_status(),
    }


@app.put("/api/v1/settings")
def update_settings(body: SettingsUpdate):
    if body.llm_profiles is not None:
        existing = {p.get("id"): p for p in load_llm_profiles()}
        merged: List[Dict[str, Any]] = []
        for item in body.llm_profiles:
            old = existing.get(item.id, {})
            new_key = item.api_key.strip() if item.api_key and item.api_key.strip() else old.get("api_key", "")
            merged.append(
                {
                    "id": item.id or str(uuid.uuid4()),
                    "name": (item.name or old.get("name") or "未命名模型").strip(),
                    "model": (item.model or old.get("model") or "").strip(),
                    "base_url": (item.base_url or old.get("base_url") or "").strip().rstrip("/"),
                    "api_key": new_key,
                }
            )
        if merged:
            save_llm_profiles(merged)
    if body.llm_active_id:
        set_setting("llm_active_id", body.llm_active_id.strip())
    if body.deepseek_api_key is not None and body.deepseek_api_key.strip():
        profiles = load_llm_profiles()
        active_id = get_setting("llm_active_id") or profiles[0]["id"]
        for p in profiles:
            if p.get("id") == active_id:
                p["api_key"] = body.deepseek_api_key.strip()
        save_llm_profiles(profiles)
        set_setting("deepseek_api_key", body.deepseek_api_key.strip())
    if body.deepseek_model is not None and body.deepseek_model.strip():
        profiles = load_llm_profiles()
        active_id = get_setting("llm_active_id") or profiles[0]["id"]
        for p in profiles:
            if p.get("id") == active_id:
                p["model"] = body.deepseek_model.strip()
        save_llm_profiles(profiles)
        set_setting("deepseek_model", body.deepseek_model.strip())
    if body.deepseek_base is not None and body.deepseek_base.strip():
        profiles = load_llm_profiles()
        active_id = get_setting("llm_active_id") or profiles[0]["id"]
        for p in profiles:
            if p.get("id") == active_id:
                p["base_url"] = body.deepseek_base.strip().rstrip("/")
        save_llm_profiles(profiles)
        set_setting("deepseek_base", body.deepseek_base.strip().rstrip("/"))
    for field, platform in (
        ("rapidapi_key_youtube", "YouTube"),
        ("rapidapi_key_x", "X"),
        ("rapidapi_key_tiktok", "TikTok"),
        ("rapidapi_key_linkedin", "LinkedIn"),
    ):
        val = getattr(body, field)
        if val is not None and val.strip():
            set_setting(PLATFORM_KEY_SETTING[platform], val.strip())
    return get_settings()


class LlmTestBody(BaseModel):
    profile_id: Optional[str] = None


@app.post("/api/v1/llm/test")
def test_llm(body: Optional[LlmTestBody] = None):
    body = body or LlmTestBody()
    if body.profile_id:
        profiles = load_llm_profiles()
        profile = next((p for p in profiles if p.get("id") == body.profile_id), None)
        if not profile:
            raise HTTPException(status_code=404, detail="模型配置不存在")
        key = profile.get("api_key") or ""
        model = profile.get("model") or ""
        base = (profile.get("base_url") or "").rstrip("/")
    else:
        key, model, base = get_llm_config()
    if not key or not base or not model:
        return {"ok": False, "message": "请先填写 API Key、模型名称和 API 地址"}
    payload = {
        "model": model,
        "messages": [{"role": "user", "content": "Reply with exactly: OK"}],
        "temperature": 0,
        "stream": False,
    }
    try:
        with httpx.Client(timeout=30.0) as client:
            resp = client.post(
                base + "/chat/completions",
                headers={"Authorization": "Bearer " + key, "Content-Type": "application/json"},
                json=payload,
            )
        if resp.status_code >= 400:
            return {"ok": False, "message": resp.text[:200]}
        return {"ok": True, "message": "连接成功"}
    except httpx.RequestError as exc:
        return {"ok": False, "message": str(exc)}


@app.post("/api/v1/keys/test")
def keys_test(body: KeyTestRequest):
    platform = body.platform
    if platform not in collector.SUPPORTED_PLATFORMS:
        raise HTTPException(status_code=400, detail="不支持的平台：" + str(platform))
    key = body.key.strip() or get_platform_key(platform)
    ok, message = collector.test_key(platform, key)
    return {"platform": platform, "ok": ok, "message": message}


def _update_job(job_id: int, status: str = None, progress: Dict = None, result: Dict = None, batch: str = None, error: str = None):
    ts = now_iso()
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM collect_jobs WHERE id = ?", (job_id,)).fetchone()
        if not row:
            return
        cur_status = status or row["status"]
        cur_progress = progress if progress is not None else json.loads(row["progress"] or "{}")
        cur_result = json.dumps(result, ensure_ascii=False) if result is not None else row["result"]
        cur_batch = batch if batch is not None else row["batch"]
        cur_error = error if error is not None else row["error"]
        conn.execute(
            "UPDATE collect_jobs SET status=?, progress=?, result=?, batch=?, error=?, updated_at=? WHERE id=?",
            (cur_status, json.dumps(cur_progress, ensure_ascii=False), cur_result, cur_batch, cur_error, ts, job_id),
        )
        conn.commit()


def execute_collect_pipeline(body: CollectRequest) -> Dict[str, Any]:
    items = [
        {"region": it.region, "label": it.label, "query": it.query}
        for it in body.items
        if it.query.strip()
    ]
    if not items:
        raise HTTPException(status_code=400, detail="请至少提供一个检索词")
    platforms = [p for p in body.platforms if p in collector.SUPPORTED_PLATFORMS]
    if not platforms:
        raise HTTPException(status_code=400, detail="请至少选择一个平台")

    top_n = max(1, min(body.top_n or 5, 30))
    days = max(1, min(body.days or 15, 365))

    def on_progress(done, total, msg):
        pass

    outcome = collect_service.run_collect(
        items,
        platforms,
        top_n,
        days,
        get_platform_key,
        normalize_region,
        normalize_category_label,
        build_search_query,
        normalize_metrics,
        on_progress=on_progress,
    )
    all_posts = outcome["all_posts"]
    batch = datetime.now(timezone.utc).strftime("%Y-%m-%d #%H%M")
    inserted, updated, inserted_ids = do_ingest(batch, "collect", all_posts) if all_posts else (0, 0, [])
    risk_graded = grade_posts_by_ids(inserted_ids, batch) if inserted_ids else 0

    batch_posts: List[Dict[str, Any]] = []
    if batch:
        with get_conn() as conn:
            rows = conn.execute(
                "SELECT * FROM posts WHERE batch = ? ORDER BY updated_at DESC LIMIT 500",
                (batch,),
            ).fetchall()
        batch_posts = [post_row_to_api(r) for r in rows]

    return {
        "batch": batch,
        "collected": len(all_posts),
        "inserted": inserted,
        "updated": updated,
        "filteredDead": outcome.get("filtered_dead", 0),
        "quotaExceeded": outcome.get("quota_exceeded", False),
        "quotaErrors": outcome.get("quota_errors", []),
        "quotaPlatforms": outcome.get("quota_platforms", []),
        "riskGraded": risk_graded,
        "platforms": outcome["platform_summary"],
        "items": outcome["item_results"],
        "posts": batch_posts,
    }


def _run_collect_job(job_id: int):
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM collect_jobs WHERE id = ?", (job_id,)).fetchone()
    if not row:
        return
    try:
        payload = json.loads(row["payload"])
        body = CollectRequest(**payload)
        _update_job(job_id, status="running", progress={"done": 0, "total": 1, "message": "采集中…"})

        items = [
            {"region": it.region, "label": it.label, "query": it.query}
            for it in body.items
            if it.query.strip()
        ]
        platforms = [p for p in body.platforms if p in collector.SUPPORTED_PLATFORMS]
        top_n = max(1, min(body.top_n or 5, 30))
        days = max(1, min(body.days or 15, 365))

        def on_progress(done, total, msg):
            _update_job(
                job_id,
                progress={"done": done, "total": max(total, 1), "message": msg},
            )

        outcome = collect_service.run_collect(
            items,
            platforms,
            top_n,
            days,
            get_platform_key,
            normalize_region,
            normalize_category_label,
            build_search_query,
            normalize_metrics,
            on_progress=on_progress,
        )
        all_posts = outcome["all_posts"]
        batch = datetime.now(timezone.utc).strftime("%Y-%m-%d #%H%M")
        inserted, updated, inserted_ids = do_ingest(batch, "collect", all_posts) if all_posts else (0, 0, [])
        risk_graded = grade_posts_by_ids(inserted_ids, batch) if inserted_ids else 0
        batch_posts: List[Dict[str, Any]] = []
        if batch:
            with get_conn() as conn:
                rows = conn.execute(
                    "SELECT * FROM posts WHERE batch = ? ORDER BY updated_at DESC LIMIT 500",
                    (batch,),
                ).fetchall()
            batch_posts = [post_row_to_api(r) for r in rows]

        result = {
            "batch": batch,
            "collected": len(all_posts),
            "inserted": inserted,
            "updated": updated,
            "filteredDead": outcome.get("filtered_dead", 0),
            "quotaExceeded": outcome.get("quota_exceeded", False),
            "quotaErrors": outcome.get("quota_errors", []),
            "quotaPlatforms": outcome.get("quota_platforms", []),
            "riskGraded": risk_graded,
            "platforms": outcome["platform_summary"],
            "items": outcome["item_results"],
            "posts": batch_posts,
        }
        _update_job(job_id, status="done", progress={"done": 1, "total": 1, "message": "完成"}, result=result, batch=batch)
    except Exception as exc:  # noqa: BLE001
        _update_job(job_id, status="failed", error=str(exc), progress={"message": str(exc)})


@app.post("/api/v1/collect")
def collect(body: CollectRequest):
    """同步采集（兼容旧调用）。"""
    return execute_collect_pipeline(body)


@app.post("/api/v1/collect/start")
def collect_start(body: CollectRequest):
    """后台采集：切换页面不中断，前端轮询任务状态。"""
    items = [it for it in body.items if it.query.strip()]
    if not items:
        raise HTTPException(status_code=400, detail="请至少提供一个检索词")
    if not [p for p in body.platforms if p in collector.SUPPORTED_PLATFORMS]:
        raise HTTPException(status_code=400, detail="请至少选择一个平台")

    ts = now_iso()
    payload = body.dict()
    with get_conn() as conn:
        cur = conn.execute(
            "INSERT INTO collect_jobs (status, progress, payload, created_at, updated_at) VALUES (?,?,?,?,?)",
            ("pending", "{}", json.dumps(payload, ensure_ascii=False), ts, ts),
        )
        job_id = cur.lastrowid
        conn.commit()

    thread = threading.Thread(target=_run_collect_job, args=(job_id,), daemon=True)
    thread.start()
    return {"jobId": job_id, "status": "pending"}


def _job_to_api(row) -> Dict[str, Any]:
    result = {}
    if row["result"]:
        try:
            result = json.loads(row["result"])
        except json.JSONDecodeError:
            result = {}
    progress = {}
    if row["progress"]:
        try:
            progress = json.loads(row["progress"])
        except json.JSONDecodeError:
            progress = {}
    return {
        "jobId": row["id"],
        "status": row["status"],
        "progress": progress,
        "batch": row["batch"],
        "error": row["error"],
        "result": result,
        "createdAt": row["created_at"],
        "updatedAt": row["updated_at"],
    }


@app.get("/api/v1/collect/jobs/active")
def collect_jobs_active():
    with get_conn() as conn:
        row = conn.execute(
            "SELECT * FROM collect_jobs WHERE status IN ('pending','running') ORDER BY id DESC LIMIT 1"
        ).fetchone()
    if not row:
        return {"job": None}
    return {"job": _job_to_api(row)}


@app.get("/api/v1/collect/jobs/{job_id}")
def collect_job_get(job_id: int):
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM collect_jobs WHERE id = ?", (job_id,)).fetchone()
    if not row:
        raise HTTPException(status_code=404, detail="任务不存在")
    return _job_to_api(row)


@app.get("/api/v1/search-presets")
def list_search_presets():
    with get_conn() as conn:
        rows = conn.execute(
            "SELECT * FROM search_presets ORDER BY sort_order ASC, id ASC"
        ).fetchall()
    return {
        "items": [
            {
                "id": r["id"],
                "region": r["region"],
                "category": r["category"],
                "keyword": r["keyword"],
                "enabled": bool(r["enabled"]),
                "sortOrder": r["sort_order"],
                "createdAt": r["created_at"],
                "updatedAt": r["updated_at"],
            }
            for r in rows
        ]
    }


@app.put("/api/v1/search-presets")
def sync_search_presets(body: SearchPresetsSync):
    """全量同步检索条目（自动记忆）。"""
    ts = now_iso()
    with get_conn() as conn:
        conn.execute("DELETE FROM search_presets")
        ids = []
        for i, it in enumerate(body.items):
            kw = (it.keyword or "").strip()
            if not kw:
                continue
            region = normalize_region(it.region or "")
            category = normalize_category_label(it.category or "")
            cur = conn.execute(
                "INSERT INTO search_presets (region, category, keyword, enabled, sort_order, created_at, updated_at) "
                "VALUES (?,?,?,?,?,?,?)",
                (region, category, kw, 1 if it.enabled else 0, it.sortOrder or i, ts, ts),
            )
            ids.append(cur.lastrowid)
        conn.commit()
    return list_search_presets()


@app.patch("/api/v1/search-presets/{preset_id}")
def patch_search_preset(preset_id: int, body: SearchPresetPatch):
    ts = now_iso()
    with get_conn() as conn:
        row = conn.execute("SELECT * FROM search_presets WHERE id = ?", (preset_id,)).fetchone()
        if not row:
            raise HTTPException(status_code=404, detail="条目不存在")
        region = normalize_region(body.region) if body.region is not None else row["region"]
        category = normalize_category_label(body.category) if body.category is not None else row["category"]
        keyword = body.keyword.strip() if body.keyword is not None else row["keyword"]
        enabled = (1 if body.enabled else 0) if body.enabled is not None else row["enabled"]
        conn.execute(
            "UPDATE search_presets SET region=?, category=?, keyword=?, enabled=?, updated_at=? WHERE id=?",
            (region, category, keyword, enabled, ts, preset_id),
        )
        conn.commit()
    return {"ok": True}


@app.delete("/api/v1/search-presets/{preset_id}")
def delete_search_preset(preset_id: int):
    with get_conn() as conn:
        cur = conn.execute("DELETE FROM search_presets WHERE id = ?", (preset_id,))
        if cur.rowcount == 0:
            raise HTTPException(status_code=404, detail="条目不存在")
        conn.commit()
    return {"deleted": preset_id}


if __name__ == "__main__":
    import uvicorn

    port = int(os.getenv("PORT", "8000"))
    print("DB:", DB_PATH)
    print("Listen: http://127.0.0.1:{}/docs".format(port))
    reload = os.getenv("UVICORN_RELOAD", "1") not in ("0", "false", "False")
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=port,
        reload=reload,
    )
