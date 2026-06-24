# -*- coding: utf-8 -*-
"""五平台采集：直接调用 RapidAPI，清洗为统一 Post 结构。

每个平台用各自的 RapidAPI Key（前端可分别填写）。任一平台失败/Key 无效
都会返回明确的错误信息，便于前端提示，不影响其它平台。
"""

import re
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, List, Optional, Tuple

import httpx

# 平台 RapidAPI host / url
PLATFORMS: Dict[str, Dict[str, str]] = {
    "YouTube": {
        "host": "youtube138.p.rapidapi.com",
        "url": "https://youtube138.p.rapidapi.com/search/",
    },
    "X": {
        "host": "twitter-api45.p.rapidapi.com",
        "url": "https://twitter-api45.p.rapidapi.com/search.php",
    },
    "TikTok": {
        "host": "tiktok-api23.p.rapidapi.com",
        "url": "https://tiktok-api23.p.rapidapi.com/api/search/general",
    },
    "LinkedIn": {
        "host": "linkedintel-post-search.p.rapidapi.com",
        "url": "https://linkedintel-post-search.p.rapidapi.com/post/search",
    },
}

SUPPORTED_PLATFORMS = list(PLATFORMS.keys())

_SPAM = re.compile(
    r"1[3-9]\d{9}|\+\d{2,3}[\s-]?\d{3}[\s-]?\d{4}|call\s*(us|now|today)|whatsapp.*\d"
    r"|telegram.*\d|联系方式|咨询电话|加微信|扫码|私信|dm me",
    re.IGNORECASE,
)


class CollectError(Exception):
    """采集错误，message 适合直接展示给用户。"""


def _now_ms() -> int:
    return int(datetime.now(timezone.utc).timestamp() * 1000)


def _iso_days_ago(days: float) -> str:
    return (datetime.now(timezone.utc) - timedelta(days=days)).isoformat()


def _days_ago_from_text(text: str) -> float:
    if not text:
        return 999.0
    for pat, mult in (
        (r"(\d+)\s*hour", 1 / 24),
        (r"(\d+)\s*day", 1),
        (r"(\d+)\s*week", 7),
        (r"(\d+)\s*month", 30),
        (r"(\d+)\s*year", 365),
    ):
        m = re.search(pat, text)
        if m:
            return int(m.group(1)) * mult
    return 999.0


def _parse_twitter_ms(s: str) -> Optional[int]:
    if not s:
        return None
    try:
        dt = datetime.strptime(s, "%a %b %d %H:%M:%S %z %Y")
        return int(dt.timestamp() * 1000)
    except (ValueError, TypeError):
        return None


def _http_get(url: str, host: str, key: str, params: Dict[str, str]) -> Any:
    headers = {"X-RapidAPI-Key": key, "X-RapidAPI-Host": host}
    try:
        with httpx.Client(timeout=30.0) as client:
            resp = client.get(url, headers=headers, params=params)
    except httpx.RequestError as exc:
        raise CollectError("网络请求失败：" + str(exc)) from exc
    if resp.status_code in (401, 403):
        raise CollectError("API Key 无效或未订阅该接口（%d）" % resp.status_code)
    if resp.status_code == 429:
        raise CollectError("API 调用超出额度限制（429）")
    if resp.status_code >= 400:
        raise CollectError("接口返回错误 %d：%s" % (resp.status_code, resp.text[:160]))
    try:
        return resp.json()
    except ValueError as exc:
        raise CollectError("接口返回非 JSON 数据") from exc


def _http_post(url: str, host: str, key: str, body: Dict[str, Any], timeout: float = 30.0) -> Any:
    headers = {
        "X-RapidAPI-Key": key,
        "X-RapidAPI-Host": host,
        "Content-Type": "application/json",
    }
    try:
        with httpx.Client(timeout=timeout) as client:
            resp = client.post(url, headers=headers, json=body)
    except httpx.RequestError as exc:
        raise CollectError("网络请求失败：" + str(exc)) from exc
    if resp.status_code in (401, 403):
        raise CollectError("API Key 无效或未订阅该接口（%d）" % resp.status_code)
    if resp.status_code == 429:
        raise CollectError("API 调用超出额度限制（429）")
    if resp.status_code >= 400:
        raise CollectError("接口返回错误 %d：%s" % (resp.status_code, resp.text[:160]))
    try:
        return resp.json()
    except ValueError as exc:
        raise CollectError("接口返回非 JSON 数据") from exc


# ------------------------- 各平台清洗 -------------------------

def _collect_youtube(query, category, key, top_n, days) -> List[Dict[str, Any]]:
    cfg = PLATFORMS["YouTube"]
    data = _http_get(cfg["url"], cfg["host"], key, {"q": query, "gl": "US", "hl": "en"})
    contents = (data or {}).get("contents") or []
    videos = []
    for i in contents:
        if not i or i.get("type") != "video" or not i.get("video"):
            continue
        v = i["video"]
        age = _days_ago_from_text(v.get("publishedTimeText") or "")
        videos.append(
            {
                "title": v.get("title", ""),
                "link": "https://youtube.com/watch?v=" + (v.get("videoId") or ""),
                "author": (v.get("author") or {}).get("title", ""),
                "views": (v.get("stats") or {}).get("views") or 0,
                "age": age,
            }
        )
    videos.sort(key=lambda x: x["views"], reverse=True)
    recent = [v for v in videos if v["age"] <= days]
    top = (recent or videos)[:top_n]
    return [
        {
            "platform": "YouTube",
            "title": v["title"],
            "link": v["link"],
            "author": v["author"],
            "category": category,
            "published_at": _iso_days_ago(v["age"] if v["age"] < 999 else days),
            "metrics": {"views": v["views"]},
        }
        for v in top
        if v["link"] != "https://youtube.com/watch?v="
    ]


def _collect_x(query, category, key, top_n, days) -> List[Dict[str, Any]]:
    cfg = PLATFORMS["X"]
    data = _http_get(cfg["url"], cfg["host"], key, {"query": query})
    posts = (data or {}).get("timeline") or []
    cutoff = _now_ms() - days * 86400000
    year = _now_ms() - 365 * 86400000

    def keep(p, bound):
        ms = _parse_twitter_ms(p.get("created_at") or "")
        text = p.get("text") or ""
        if len(text) <= 10:
            return False
        if ms is None:
            return True  # 解析不了时间就保留，避免误删
        return ms > bound

    recent = [p for p in posts if keep(p, cutoff)]
    if not recent:
        recent = [p for p in posts if keep(p, year)]
    recent.sort(key=lambda p: p.get("favorites", 0) or 0, reverse=True)
    out = []
    for p in recent[:top_n]:
        ui = p.get("user_info") or {}
        ms = _parse_twitter_ms(p.get("created_at") or "")
        out.append(
            {
                "platform": "X",
                "title": (p.get("text") or "")[:200],
                "link": "https://x.com/%s/status/%s"
                % (ui.get("screen_name", ""), p.get("tweet_id", "")),
                "author": "%s @%s" % (ui.get("name", ""), ui.get("screen_name", "")),
                "category": category,
                "published_at": datetime.fromtimestamp(ms / 1000, timezone.utc).isoformat()
                if ms
                else None,
                "metrics": {
                    "likes": p.get("favorites", 0) or 0,
                    "reposts": p.get("retweets", 0) or 0,
                    "replies": p.get("replies", 0) or 0,
                    "quotes": p.get("quotes", 0) or 0,
                },
            }
        )
    return out


def _collect_tiktok(query, category, key, top_n, days) -> List[Dict[str, Any]]:
    cfg = PLATFORMS["TikTok"]
    data = _http_get(cfg["url"], cfg["host"], key, {"keyword": query, "count": "10"})
    items = (data or {}).get("item_list") or (data or {}).get("data") or (data or {}).get("aweme_list") or []
    cutoff = _now_ms() - days * 86400000
    year = _now_ms() - 365 * 86400000

    def ct(v):
        return (v.get("createTime") or v.get("create_time") or 0) * 1000

    recent = [v for v in items if ct(v) > cutoff]
    if not recent:
        recent = [v for v in items if ct(v) > year]
    recent.sort(key=lambda v: (v.get("stats") or {}).get("playCount", 0) or 0, reverse=True)
    out = []
    for v in recent[:top_n]:
        author = v.get("author") or {}
        video = v.get("video") or {}
        stats = v.get("stats") or {}
        created = ct(v)
        out.append(
            {
                "platform": "TikTok",
                "title": (v.get("desc") or v.get("title") or "")[:200],
                "link": "https://tiktok.com/@%s/video/%s"
                % (author.get("uniqueId", ""), video.get("id") or v.get("aweme_id", "")),
                "author": author.get("nickname") or author.get("uniqueId") or "",
                "category": category,
                "published_at": datetime.fromtimestamp(created / 1000, timezone.utc).isoformat()
                if created
                else None,
                "metrics": {
                    "views": stats.get("playCount", 0) or 0,
                    "likes": stats.get("diggCount", 0) or 0,
                    "comments": stats.get("commentCount", 0) or 0,
                    "shares": stats.get("shareCount", 0) or 0,
                },
            }
        )
    return out


def _linkedin_posts_from_data(data: Any) -> List[Dict[str, Any]]:
    if isinstance(data, list):
        return [p for p in data if isinstance(p, dict)]
    if not isinstance(data, dict):
        return []
    for key in ("data", "results", "posts", "items", "elements", "content"):
        val = data.get(key)
        if isinstance(val, list):
            return [p for p in val if isinstance(p, dict)]
        if isinstance(val, dict):
            nested = _linkedin_posts_from_data(val)
            if nested:
                return nested
    return []


def _linkedin_text(p: Dict[str, Any]) -> str:
    for key in (
        "text",
        "commentary",
        "title",
        "description",
        "content",
        "postText",
        "postContent",
        "body",
        "message",
        "headline",
    ):
        val = p.get(key)
        if isinstance(val, str) and val.strip():
            return val.strip()[:200]
    return ""


def _linkedin_link(p: Dict[str, Any]) -> str:
    for key in ("postUrl", "post_url", "url", "link", "shareUrl", "share_url", "postLink"):
        val = p.get(key)
        if val:
            return str(val)
    urn = p.get("urn") or p.get("postUrn") or p.get("activityUrn") or p.get("entityUrn")
    if urn:
        urn = str(urn)
        if urn.startswith("urn:"):
            return "https://www.linkedin.com/feed/update/" + urn
        return "https://www.linkedin.com/feed/update/urn:li:activity:" + urn
    return ""


def _linkedin_author(p: Dict[str, Any]) -> str:
    author = p.get("author") or p.get("actor") or p.get("owner") or {}
    if isinstance(author, dict):
        name = author.get("name") or author.get("fullName")
        if name:
            return str(name)
        first = author.get("firstName") or author.get("first_name") or ""
        last = author.get("lastName") or author.get("last_name") or ""
        combined = (str(first) + " " + str(last)).strip()
        if combined:
            return combined
    for key in ("authorName", "author_name", "profileName", "actor_name", "actorName", "name"):
        val = p.get(key)
        if val:
            return str(val)
    return "LinkedIn User"


def _linkedin_metrics(p: Dict[str, Any]) -> Dict[str, int]:
    social = p.get("socialCounts") or p.get("stats") or p.get("metrics") or {}
    if not isinstance(social, dict):
        social = {}
    likes = (
        p.get("likeCount")
        or p.get("likes")
        or p.get("totalReactionCount")
        or p.get("numLikes")
        or p.get("reactions")
        or social.get("likes")
        or social.get("reactions")
        or 0
    )
    comments = (
        p.get("commentsCount")
        or p.get("comments")
        or p.get("commentCount")
        or p.get("numComments")
        or social.get("comments")
        or 0
    )
    shares = (
        p.get("repostsCount")
        or p.get("shares")
        or p.get("shareCount")
        or p.get("reposts")
        or social.get("shares")
        or 0
    )
    views = p.get("views") or p.get("viewCount") or social.get("views") or 0
    return {
        "views": int(views or 0),
        "likes": int(likes or 0),
        "comments": int(comments or 0),
        "shares": int(shares or 0),
    }


def _linkedin_published_ms(p: Dict[str, Any]) -> Optional[int]:
    for key in (
        "postedDateTimestamp",
        "posted_at_timestamp",
        "publishedAt",
        "published_at",
        "createdAt",
        "created_at",
        "created_time",
        "postedAt",
        "posted_at",
    ):
        val = p.get(key)
        if isinstance(val, (int, float)):
            ms = int(val)
            return ms if ms > 1_000_000_000_000 else ms * 1000
        if isinstance(val, str) and val:
            try:
                dt = datetime.fromisoformat(val.replace("Z", "+00:00"))
                return int(dt.timestamp() * 1000)
            except ValueError:
                pass
    posted_date = p.get("postedDate") or p.get("posted_date")
    if isinstance(posted_date, str) and posted_date:
        for fmt in ("%Y-%m-%d", "%Y-%m-%dT%H:%M:%S", "%Y-%m-%d %H:%M:%S"):
            try:
                dt = datetime.strptime(posted_date[:19], fmt).replace(tzinfo=timezone.utc)
                return int(dt.timestamp() * 1000)
            except ValueError:
                continue
    return None


def _collect_linkedin(query, category, key, top_n, days) -> List[Dict[str, Any]]:
    cfg = PLATFORMS["LinkedIn"]
    data = _http_post(cfg["url"], cfg["host"], key, {"searchQuery": query}, timeout=90.0)
    posts = _linkedin_posts_from_data(data)
    if not posts:
        raise CollectError(
            "LinkedIn 未返回帖子（请确认 RapidAPI 已订阅 LinkedIntel Post Search 且关键词有匹配结果）"
        )

    cutoff = _now_ms() - days * 86400000
    year = _now_ms() - 365 * 86400000
    cleaned: List[Tuple[int, Dict[str, Any]]] = []
    for p in posts:
        text = _linkedin_text(p)
        link = _linkedin_link(p)
        if not text and not link:
            continue
        if text and _SPAM.search(text.lower()):
            continue
        ms = _linkedin_published_ms(p)
        if ms is not None and ms < cutoff:
            continue
        metrics = _linkedin_metrics(p)
        engagement = metrics["likes"] + metrics["comments"] + metrics["shares"] + metrics["views"]
        cleaned.append((engagement, p, ms, text, link, metrics))

    if not cleaned:
        for p in posts:
            text = _linkedin_text(p)
            link = _linkedin_link(p)
            if not text and not link:
                continue
            ms = _linkedin_published_ms(p)
            if ms is not None and ms < year:
                continue
            metrics = _linkedin_metrics(p)
            engagement = metrics["likes"] + metrics["comments"] + metrics["shares"] + metrics["views"]
            cleaned.append((engagement, p, ms, text, link, metrics))

    cleaned.sort(key=lambda item: item[0], reverse=True)
    out: List[Dict[str, Any]] = []
    for _, p, ms, text, link, metrics in cleaned[:top_n]:
        if not link and not text:
            continue
        if not link:
            link = "https://www.linkedin.com/search/results/content/?keywords=" + query.replace(" ", "%20")
        out.append(
            {
                "platform": "LinkedIn",
                "title": text or link[:200],
                "link": link,
                "author": _linkedin_author(p),
                "category": category,
                "published_at": datetime.fromtimestamp(ms / 1000, timezone.utc).isoformat()
                if ms
                else None,
                "metrics": metrics,
            }
        )
    return out


_DISPATCH = {
    "YouTube": _collect_youtube,
    "X": _collect_x,
    "TikTok": _collect_tiktok,
    "LinkedIn": _collect_linkedin,
}


def collect_platform(
    platform: str, query: str, category: str, key: str, top_n: int = 5, days: int = 15
) -> List[Dict[str, Any]]:
    fn = _DISPATCH.get(platform)
    if not fn:
        raise CollectError("不支持的平台：" + str(platform))
    if not key:
        raise CollectError("未填写 %s 的 API Key" % platform)
    return fn(query, category, key, top_n, days)


def test_key(platform: str, key: str) -> Tuple[bool, str]:
    """用一次轻量查询验证 Key 是否可用。"""
    if not key:
        return False, "未填写 Key"
    try:
        collect_platform(platform, "battery", "test", key, top_n=1, days=3650)
        return True, "可用"
    except CollectError as exc:
        return False, str(exc)
    except Exception as exc:  # noqa: BLE001 防御性
        return False, "校验异常：" + str(exc)
