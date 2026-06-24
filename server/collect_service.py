# -*- coding: utf-8 -*-
"""采集编排：双语检索词扩展、相关性/热度过滤、批量采集逻辑。"""

import json
import re
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import Any, Callable, Dict, List, Optional, Tuple
from urllib.parse import urlparse

import httpx

import collector

# 各类目锚定词（提高相关性，尤其 E 循环经济避免财经杂讯）
CATEGORY_ANCHORS: Dict[str, List[str]] = {
    "A 新能源乘用车": [
        "ev", "electric vehicle", "passenger car", "battery car", "新能源", "乘用车", "电动车", "续航",
    ],
    "B 商业交通": [
        "commercial vehicle", "bus", "truck", "fleet", "logistics", "商用车", "公交", "重卡", "物流车",
    ],
    "C 储能与电力": [
        "bess", "energy storage", "grid", "utility scale", "储能", "电化学储能", "电网", "调频",
    ],
    "D 产业观察": [
        "industry", "market", "supply chain", "manufacturing", "产业", "供应链", "产能", "龙头",
    ],
    "E 循环经济": [
        "recycling", "circular economy", "second life", "repurpose", "reuse", "battery recycling",
        "回收", "循环", "梯次", "再利用", "再生", "退役", "废旧电池",
    ],
    "F 未来能源": [
        "hydrogen", "solar", "renewable", "next gen battery", "氢能", "光伏", "新型电池", "钠离子",
    ],
}

# 删帖 / 不可用内容的标题特征
DELETED_TITLE_PATTERNS = [
    "has been deleted",
    "tweet is unavailable",
    "this tweet is unavailable",
    "this account",
    "account suspended",
    "content isn't available",
    "content is not available",
    "video unavailable",
    "this video isn't available",
    "this video is private",
    "private video",
    "deleted video",
    "page not found",
    "404 not found",
    "status is unavailable",
    "couldn't find this",
    "no longer available",
    "此内容不可用",
    "已被删除",
    "视频不存在",
    "内容不可用",
    "帖子已删除",
    "该内容无法查看",
    "账号不存在",
]

LINK_DEAD_HINTS = (
    "unavailable",
    "deleted",
    "removed",
    "notfound",
    "not-found",
    "error",
    "sorry",
    "suspend",
)

# 循环经济类目需排除的无关财经/泛娱乐词
CATEGORY_EXCLUDES: Dict[str, List[str]] = {
    "E 循环经济": [
        "stock", "forex", "crypto", "bitcoin", "nft", "trading", "dividend", "ipo",
        "理财", "股市", "基金", "证券", "期货", "外汇", "币圈",
    ],
}

ZH_EN_TERMS: Dict[str, str] = {
    "固态电池": "solid state battery",
    "储能": "energy storage BESS",
    "电池回收": "battery recycling",
    "循环经济": "circular economy battery",
    "梯次利用": "second life battery reuse",
    "新能源": "new energy EV",
    "电动车": "electric vehicle EV",
    "乘用车": "passenger EV",
    "商用车": "commercial EV bus truck",
    "热失控": "thermal runaway battery",
    "召回": "battery recall",
    "起火": "battery fire",
    "钠离子": "sodium ion battery",
    "锂电池": "lithium battery",
    "磷酸铁锂": "LFP lithium iron phosphate",
    "三元": "NMC ternary battery",
    "招标": "tender procurement",
    "量产": "mass production",
}


def _has_chinese(text: str) -> bool:
    return bool(re.search(r"[\u4e00-\u9fa5]", text or ""))


def _tokenize(text: str) -> List[str]:
    raw = re.split(r"[^0-9a-zA-Z\u4e00-\u9fa5]+", (text or "").lower())
    stop = {
        "the", "a", "an", "and", "or", "to", "in", "of", "for", "on", "with", "at", "by", "from",
        "is", "are", "was", "were", "的", "了", "和", "与", "在", "是",
    }
    return [w for w in raw if w and len(w) >= 2 and w not in stop]


def expand_query_bilingual(query: str, category: str) -> List[str]:
    """中文检索词同步扩展英文同义检索（出海内容以英文为主）。"""
    query = (query or "").strip()
    if not query:
        return []
    queries = [query]
    if not _has_chinese(query):
        return queries

    en_parts: List[str] = []
    remaining = query
    for zh, eng in sorted(ZH_EN_TERMS.items(), key=lambda x: -len(x[0])):
        if zh in remaining:
            en_parts.append(eng)
            remaining = remaining.replace(zh, " ")
    anchors = CATEGORY_ANCHORS.get(category, [])
    if anchors:
        en_parts.extend(anchors[:3])
    en_query = " ".join(en_parts).strip()
    if not en_query:
        # 类目兜底英文
        if "循环" in category or category.startswith("E"):
            en_query = "battery recycling circular economy"
        elif category.startswith("C"):
            en_query = "battery energy storage BESS"
        else:
            en_query = "battery " + " ".join(_tokenize(query)[:4])
    if en_query and en_query.lower() not in query.lower():
        queries.append(en_query)
    return queries


def relevance_score(post: Dict[str, Any], query: str, category: str) -> float:
    title = (post.get("title") or "").lower()
    query_raw = (query or "").strip()
    query_lower = query_raw.lower()
    text_tokens = set(_tokenize(title))
    query_tokens = set(_tokenize(query))
    anchors = [a.lower() for a in CATEGORY_ANCHORS.get(category, [])]

    overlap = len(text_tokens & query_tokens)
    anchor_hits = sum(1 for a in anchors if a in title)
    score = overlap * 2.0 + anchor_hits * 1.0

    if query_lower and query_lower in title:
        score += 3.0
    if "特斯拉" in query_raw and "tesla" in title:
        score += 4.0
    if "新能源" in query_raw and any(k in title for k in ("ev", "electric", "new energy", "新能源")):
        score += 3.0
    if "储能" in query_raw and any(k in title for k in ("storage", "bess", "储能", "battery")):
        score += 3.0

    excludes = CATEGORY_EXCLUDES.get(category, [])
    if any(ex in title for ex in excludes):
        score -= 6.0

    if category.startswith("E") or "循环" in category:
        has_anchor = anchor_hits > 0 or overlap >= 1
        if not has_anchor and score < 2:
            score -= 2.0

    return score


def engagement_score(metrics: Dict[str, Any]) -> float:
    m = metrics or {}
    views = int(m.get("views") or 0)
    likes = int(m.get("likes") or 0)
    comments = int(m.get("comments") or 0)
    shares = int(m.get("shares") or m.get("reposts") or 0)
    replies = int(m.get("replies") or 0)
    return views + likes * 3 + comments * 5 + shares * 4 + replies * 2


def filter_and_rank_posts(
    posts: List[Dict[str, Any]],
    query: str,
    category: str,
    top_n: int,
    min_relevance: float = -2.0,
) -> List[Dict[str, Any]]:
    """相关性优先，同等相关性下按热度排序。"""
    scored: List[Tuple[float, float, Dict[str, Any]]] = []
    for p in posts:
        rel = relevance_score(p, query, category)
        if rel < min_relevance:
            continue
        eng = engagement_score(p.get("metrics") or {})
        scored.append((rel, eng, p))

    if not scored and posts:
        for p in posts:
            t = (p.get("title") or "").strip()
            if not t or len(t) < 3:
                continue
            eng = engagement_score(p.get("metrics") or {})
            scored.append((0.0, eng, p))

    scored.sort(key=lambda x: (x[0], x[1]), reverse=True)
    return [p for _, _, p in scored[:top_n]]


def is_deleted_or_invalid_title(title: str) -> bool:
    t = (title or "").strip().lower()
    if not t or len(t) < 3:
        return True
    if t in {"undefined", "null", "error", "n/a", "unknown"}:
        return True
    return any(pat.lower() in t for pat in DELETED_TITLE_PATTERNS)


def is_valid_link(link: str, platform: str = "") -> bool:
    link = (link or "").strip()
    if not link.startswith(("http://", "https://")):
        return False
    try:
        parsed = urlparse(link)
    except ValueError:
        return False
    if not parsed.netloc:
        return False
    pf = (platform or "").lower()
    if pf == "youtube":
        if "watch?v=" in link and len(link.split("watch?v=", 1)[-1].split("&", 1)[0]) < 5:
            return False
        if "youtu.be/" in link and len(link.rsplit("/", 1)[-1].split("?", 1)[0]) < 5:
            return False
    return True


def verify_link_alive(link: str, timeout: float = 4.0) -> bool:
    headers = {"User-Agent": "Mozilla/5.0 (compatible; BatterySeeBot/1.0)"}
    try:
        with httpx.Client(follow_redirects=True, timeout=timeout, headers=headers) as client:
            resp = client.head(link)
            if resp.status_code in (403, 405):
                resp = client.get(link, headers={**headers, "Range": "bytes=0-0"})
            elif resp.status_code >= 400:
                return False
            if resp.status_code >= 400:
                return False
            final = str(resp.url).lower()
            if any(h in final for h in LINK_DEAD_HINTS):
                return False
            return True
    except Exception:
        return False


def filter_usable_posts(
    posts: List[Dict[str, Any]],
    verify_links: bool = False,
    max_workers: int = 8,
) -> Tuple[List[Dict[str, Any]], int]:
    """剔除删帖标题、无效链接及打不开的内容。"""
    candidates: List[Dict[str, Any]] = []
    skipped = 0
    for p in posts:
        if is_deleted_or_invalid_title(p.get("title") or ""):
            skipped += 1
            continue
        if not is_valid_link(p.get("link") or "", p.get("platform") or ""):
            skipped += 1
            continue
        candidates.append(p)

    if not verify_links or not candidates:
        return candidates, skipped

    alive: List[Dict[str, Any]] = []
    with ThreadPoolExecutor(max_workers=max_workers) as pool:
        futures = {pool.submit(verify_link_alive, p.get("link") or ""): p for p in candidates}
        for fut in as_completed(futures):
            post = futures[fut]
            try:
                if fut.result():
                    alive.append(post)
                else:
                    skipped += 1
            except Exception:
                skipped += 1
    return alive, skipped


def run_collect(
    items: List[Dict[str, str]],
    platforms: List[str],
    top_n: int,
    days: int,
    get_platform_key: Callable[[str], str],
    normalize_region: Callable[[str], str],
    normalize_category_label: Callable[[str], str],
    build_search_query: Callable[[str, str], str],
    normalize_metrics: Callable[[Dict[str, Any]], Dict[str, Any]],
    on_progress: Optional[Callable[[int, int, str], None]] = None,
) -> Dict[str, Any]:
    """执行采集（可被同步 API 或后台任务调用）。"""
    all_posts: List[Dict[str, Any]] = []
    seen = set()
    platform_summary = {p: {"posts": 0, "filtered": 0, "errors": []} for p in platforms}
    item_results = []
    total_filtered = 0

    # 预估总步数：每条 item × 每个 query变体 × 每个平台
    total_steps = 0
    expanded_items: List[Dict[str, Any]] = []
    for it in items:
        region = normalize_region(it.get("region") or "")
        query = (it.get("query") or "").strip()
        category = normalize_category_label((it.get("label") or "").strip() or query[:30])
        variants = expand_query_bilingual(query, category)
        expanded_items.append(
            {"region": region, "query": query, "category": category, "variants": variants}
        )
        total_steps += len(variants) * len(platforms)

    done_steps = 0
    fetch_multiplier = max(top_n * 3, top_n + 5)  # 多抓一些再过滤

    for it in expanded_items:
        region = it["region"]
        query = it["query"]
        category = it["category"]
        per_item = {"region": region, "query": query, "label": category, "platforms": {}}
        item_posts: List[Dict[str, Any]] = []

        for variant in it["variants"]:
            search_q = build_search_query(region, variant)
            for platform in platforms:
                done_steps += 1
                if on_progress:
                    on_progress(done_steps, total_steps, f"{region} · {platform} · {variant[:40]}")
                key = get_platform_key(platform)
                try:
                    raw = collector.collect_platform(
                        platform, search_q, category, key, fetch_multiplier, days
                    )
                    for p in raw:
                        p["region"] = region
                        p["category"] = category
                        p["metrics"] = normalize_metrics(p.get("metrics") or {})
                        p["_search_query"] = query
                    item_posts.extend(raw)
                except collector.CollectError as exc:
                    msg = str(exc)
                    if msg not in platform_summary[platform]["errors"]:
                        platform_summary[platform]["errors"].append(msg)
                    per_item.setdefault("platforms", {})
                    if platform not in per_item["platforms"]:
                        per_item["platforms"][platform] = {"ok": False, "error": msg}
                except Exception as exc:  # noqa: BLE001
                    msg = "采集异常：" + str(exc)
                    per_item.setdefault("platforms", {})
                    if platform not in per_item["platforms"]:
                        per_item["platforms"][platform] = {"ok": False, "error": msg}

        # 按平台分组过滤
        by_pf: Dict[str, List[Dict[str, Any]]] = {p: [] for p in platforms}
        for p in item_posts:
            pf = p.get("platform") or ""
            if pf in by_pf:
                by_pf[pf].append(p)

        for platform in platforms:
            ranked = filter_and_rank_posts(by_pf.get(platform, []), query, category, top_n)
            usable, dead = filter_usable_posts(ranked)
            total_filtered += dead
            platform_summary[platform]["filtered"] = platform_summary[platform].get("filtered", 0) + dead
            fresh = 0
            for p in usable:
                link = p.get("link")
                if not link or link in seen:
                    continue
                seen.add(link)
                p.pop("_search_query", None)
                all_posts.append(p)
                fresh += 1
            platform_summary[platform]["posts"] += fresh
            prev = per_item["platforms"].get(platform, {})
            if prev.get("ok") is False:
                continue
            per_item["platforms"][platform] = {"ok": True, "count": fresh}

        item_results.append(per_item)

    quota_errors = []
    quota_platforms = []
    for pf, summary in platform_summary.items():
        for err in summary.get("errors") or []:
            if any(k in err for k in ("429", "额度", "quota", "Quota", "subscription", "exceeded", "limit")):
                quota_errors.append(err)
                if pf not in quota_platforms:
                    quota_platforms.append(pf)

    return {
        "all_posts": all_posts,
        "platform_summary": platform_summary,
        "item_results": item_results,
        "filtered_dead": total_filtered,
        "quota_exceeded": bool(quota_errors),
        "quota_errors": quota_errors[:10],
        "quota_platforms": quota_platforms,
    }
