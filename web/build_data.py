#!/usr/bin/env python3
"""Parse README.md + intern_resources.json + link_health.json into web/data.json and web/data.js."""

from __future__ import annotations

import hashlib
import json
import re
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse, urlunparse

WEB_DIR = Path(__file__).resolve().parent
ROOT_DIR = WEB_DIR.parent
SOURCES_MD_PATH = ROOT_DIR / "data" / "awesome_remote_sources.md"
README_PATH = SOURCES_MD_PATH if SOURCES_MD_PATH.exists() else (ROOT_DIR / "README.md")
INTERN_RESOURCES_PATH = WEB_DIR / "intern_resources.json"
LINK_HEALTH_PATH = WEB_DIR / "link_health.json"
OUT_JSON_PATH = WEB_DIR / "data.json"
OUT_JS_PATH = WEB_DIR / "data.js"

LINK_RE = re.compile(r"\[([^\]]+)\]\(([^)]+)\)")
LIST_ITEM_RE = re.compile(r"^\s*(?:\d+\.|\*|-)\s+(.*)$")
HEADING_H2_RE = re.compile(r"^##\s+(.+?)\s*$")
HEADING_H4_RE = re.compile(r"^#{3,4}\s+(.+?)\s*$")

TECH_TAG_RULES: list[tuple[str, re.Pattern[str]]] = [
    (
        "Fullstack",
        re.compile(r"\b(full[- ]?stack|mern|mean|t3\s+stack|web\s+dev(?:elopment)?)\b", re.I),
    ),
    ("Python", re.compile(r"\b(python|django|flask|fastapi|pyjobs)\b", re.I)),
    (
        "JavaScript/TS",
        re.compile(r"\b(javascript|typescript|js|ts|es6|meteor|jquery|backbone)\b", re.I),
    ),
    ("React", re.compile(r"\b(react(?:\.js|js| native)?|next\.?js|flux|redux)\b", re.I)),
    ("Vue/Angular", re.compile(r"\b(vue(?:\.js|js)?|angular(?:js)?|ember(?:\.js|js)?)\b", re.I)),
    ("Node.js", re.compile(r"\b(node(?:\.js|js)?|express)\b", re.I)),
    (
        "SQL/Database",
        re.compile(r"\b(sql|postgres(?:ql)?|mysql|sqlite|mongodb|redis|prisma|database)\b", re.I),
    ),
    ("Ruby/Rails", re.compile(r"\b(ruby(?:\s+on\s+rails)?|rails|sidekiq)\b", re.I)),
    ("Go", re.compile(r"\b(golang)\b|\bGo\b")),
    ("PHP/WordPress", re.compile(r"\b(php|wordpress|laravel|symfony|codeigniter)\b", re.I)),
    ("Drupal", re.compile(r"\bdrupal\b", re.I)),
    ("Java/Kotlin", re.compile(r"\b(java|kotlin|groovy|clojure|erlang)\b", re.I)),
    ("C#/.NET", re.compile(r"(?:\bC#|c#|\.net\b|\bdotnet\b)", re.I)),
    ("Rust", re.compile(r"\brust\b", re.I)),
    ("Mobile", re.compile(r"\b(ios|android|mobile|swift|swiftui|objective-c|react native)\b", re.I)),
    (
        "AI/ML/Data",
        re.compile(
            r"\b(ai|ml|machine learning|deep learning|data science|analytics|big data|computer vision|llm|spark|kafka|elasticsearch)\b",
            re.I,
        ),
    ),
    (
        "DevOps/Cloud",
        re.compile(
            r"\b(devops|sre|cloud|aws|azure|gcs|gcp|kubernetes|k8s|docker|terraform|linux|ci/cd|infrastructure|monitoring)\b",
            re.I,
        ),
    ),
    ("Web3/Crypto", re.compile(r"\b(web3|crypto|blockchain|bitcoin|ethereum|token)\b", re.I)),
    ("Security", re.compile(r"\b(security|cyber\s*security|privacy|encrypted|bot protection|auth)\b", re.I)),
    ("Design/UX", re.compile(r"\b(design|ui/ux|ux|ui|prototyping|figma|whiteboard|css|tailwindcss)\b", re.I)),
    ("Open Source", re.compile(r"\b(open[- ]?source|oss|free software|gsoc|lfx|outreachy)\b", re.I)),
]

WORK_STYLE_TAG_RULES: list[tuple[str, re.Pattern[str]]] = [
    (
        "Intern/Junior",
        re.compile(
            r"\b(intern(?:ship)?s?|fresher|junior|entry[- ]level|student|mentorship|fellowship|gsoc|thực tập)\b",
            re.I,
        ),
    ),
    (
        "Vietnam",
        re.compile(r"\b(vietnam|việt nam|hanoi|ho chi minh|hcm|vn)\b", re.I),
    ),
    (
        "100% Remote",
        re.compile(
            r"\b(100%\s*remote|fully\s*remote|all[- ]remote|remote[- ]first|remote[- ]only|distributed\s+team|work\s+from\s+anywhere)\b",
            re.I,
        ),
    ),
    ("Async", re.compile(r"\b(async|asynchronous)\b", re.I)),
    (
        "Worldwide",
        re.compile(r"\b(worldwide|global(?:ly)?|anywhere|across\s+\d+\s+continents|all\s+around\s+the\s+world)\b", re.I),
    ),
    (
        "US/North America",
        re.compile(r"\b(us\s+only|united\s+states|north\s+america|canada|new\s+york|san\s+francisco|seattle|california|florida|boston)\b", re.I),
    ),
    (
        "Europe/UK",
        re.compile(r"\b(europe(?:an)?|uk|germany|german|spain|spanish|portugal|portuguese|poland|polish|france|italy|barcelona|london|paris|berlin|amsterdam|austria|switzerland|denmark)\b", re.I),
    ),
    (
        "Asia/APAC",
        re.compile(r"\b(asia|apac|australia|melbourne|singapore|china|chinese|india|indian|japan|bali|vietnam|việt nam)\b", re.I),
    ),
    ("LATAM", re.compile(r"\b(latam|latin\s+america|chile|chilean|colombia|brazil)\b", re.I)),
    ("Freelance/Contract", re.compile(r"\b(freelance|freelancers|contract|contractors|1099|hourly)\b", re.I)),
    ("4-Day Week", re.compile(r"\b4[- ]day\b", re.I)),
    ("No Login/Free", re.compile(r"\b(no\s+signup|no\s+login|free\s+to\s+start|free\s+and\s+no\s+signup|miễn phí)\b", re.I)),
]


def slugify(text: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return slug or "section"


def normalize_url(raw_url: str) -> str:
    url = raw_url.strip()
    if url.startswith("https//"):
        url = "https://" + url[len("https//") :]
    elif url.startswith("http//"):
        url = "http://" + url[len("http//") :]
    return url


def extract_domain(url: str) -> str:
    parsed = urlparse(url)
    host = parsed.netloc.lower()
    if ":" in host:
        host = host.split(":", 1)[0]
    if host.startswith("www."):
        host = host[4:]
    return host


def normalize_url_key(url: str) -> str:
    parsed = urlparse(url.strip())
    scheme = (parsed.scheme or "https").lower()
    netloc = parsed.netloc.lower()
    if netloc.startswith("www."):
        netloc = netloc[4:]
    path = parsed.path.rstrip("/") or "/"
    return urlunparse((scheme, netloc, path, "", parsed.query, ""))


def stable_resource_id(url: str, title: str) -> str:
    key = f"{normalize_url_key(url)}|{title.strip().lower()}"
    digest = hashlib.sha1(key.encode("utf-8")).hexdigest()[:12]
    return f"res-{digest}"


def clean_description(raw: str) -> str:
    text = raw.strip()
    if not text:
        return ""

    if text.startswith("."):
        text = text[1:].strip()
    text = re.sub(r"^[-–—]+\s*", "", text).strip()

    if text.startswith("*") and text.endswith("*") and len(text) > 2:
        text = text[1:-1].strip()
    elif text.startswith("* "):
        text = text[2:].strip()

    text = re.sub(r"\s+", " ", text).strip()

    if not text or text in {".", "-", "–", "—"}:
        return ""
    return text


def compute_tags(title: str, description: str, category: str) -> list[str]:
    haystack = f"{title} {description} {category}"
    tags: list[str] = []
    for tag, pattern in TECH_TAG_RULES:
        if pattern.search(haystack):
            tags.append(tag)
    for tag, pattern in WORK_STYLE_TAG_RULES:
        if pattern.search(haystack):
            tags.append(tag)
    return tags


def parse_single_link_line(body: str) -> tuple[str, str, str] | None:
    match = LINK_RE.search(body)
    if not match:
        return None
    title = match.group(1).strip()
    url = normalize_url(match.group(2))
    prefix = body[: match.start()].strip()
    suffix = body[match.end() :].strip()
    if prefix and not suffix:
        desc = prefix
    elif prefix and suffix:
        desc = f"{prefix} {suffix}"
    else:
        desc = suffix
    return title, url, clean_description(desc)


def load_curated_intern_resources() -> list[dict]:
    if not INTERN_RESOURCES_PATH.exists():
        return []
    raw = json.loads(INTERN_RESOURCES_PATH.read_text(encoding="utf-8"))
    items: list[dict] = []
    for cat in raw.get("categories", []):
        cat_name = cat.get("name", "").strip()
        if not cat_name:
            continue
        for entry in cat.get("items", []):
            url = normalize_url(entry.get("url", ""))
            title = entry.get("title", "").strip()
            if not title or not url.startswith(("http://", "https://")):
                continue
            items.append(
                {
                    "line": None,
                    "title": title,
                    "url": url,
                    "domain": extract_domain(url),
                    "description": clean_description(entry.get("description", "")),
                    "category": cat_name,
                    "subcategory": None,
                    "isCuratedIntern": True,
                }
            )
    return items


def load_link_health() -> tuple[str | None, dict[str, dict]]:
    if not LINK_HEALTH_PATH.exists():
        return None, {}
    try:
        raw = json.loads(LINK_HEALTH_PATH.read_text(encoding="utf-8"))
        return raw.get("checkedAt"), raw.get("urls", {})
    except Exception:
        return None, {}


def parse_readme_items(readme_path: Path) -> list[dict]:
    lines = readme_path.read_text(encoding="utf-8").splitlines()

    items: list[dict] = []
    in_toc = False
    current_category: str | None = None
    current_subcategory: str | None = None
    qa_parent: str | None = None
    toc_extra_items: list[dict] = []
    last_item: dict | None = None

    for line_no, raw_line in enumerate(lines, start=1):
        stripped = raw_line.strip()

        if "<!-- MarkdownTOC" in raw_line:
            in_toc = True
            continue
        if "<!-- /MarkdownTOC -->" in raw_line:
            in_toc = False
            continue

        if in_toc:
            if stripped:
                m_list = LIST_ITEM_RE.match(raw_line)
                if m_list:
                    parsed = parse_single_link_line(m_list.group(1))
                    if parsed and parsed[1].startswith(("http://", "https://")):
                        title, url, desc = parsed
                        toc_extra_items.append(
                            {
                                "line": line_no,
                                "title": title,
                                "url": url,
                                "domain": extract_domain(url),
                                "description": desc,
                                "category": "Tools",
                                "subcategory": "Communication",
                                "isCuratedIntern": False,
                            }
                        )
            continue

        h2 = HEADING_H2_RE.match(stripped)
        if h2:
            cat_name = h2.group(1).strip()
            if cat_name.lower() == "license":
                break
            if cat_name in {"Languages", "Table of Contents"}:
                current_category = None
                current_subcategory = None
                last_item = None
                qa_parent = None
                continue
            current_category = cat_name
            current_subcategory = None
            last_item = None
            qa_parent = None
            continue

        if current_category is None:
            continue

        h4 = HEADING_H4_RE.match(stripped)
        if h4:
            current_subcategory = h4.group(1).strip()
            last_item = None
            qa_parent = None
            continue

        if not stripped:
            last_item = None
            continue

        if current_category == "Q&A":
            m_list = LIST_ITEM_RE.match(raw_line)
            if m_list:
                body = m_list.group(1).strip()
                indent = len(raw_line) - len(raw_line.lstrip(" "))
                if indent <= 2 and body == "StackExchange":
                    qa_parent = "StackExchange"
                    last_item = None
                    continue

                if ":" in body:
                    prefix, rest = body.split(":", 1)
                    prefix = prefix.strip()
                    links = LINK_RE.findall(rest)
                    if links:
                        base = f"{qa_parent} ({prefix})" if qa_parent and indent > 2 else prefix
                        for link_title, link_url in links:
                            url = normalize_url(link_url)
                            items.append(
                                {
                                    "line": line_no,
                                    "title": f"{base}: {link_title.strip()}",
                                    "url": url,
                                    "domain": extract_domain(url),
                                    "description": f"Q&A topic on {base}",
                                    "category": current_category,
                                    "subcategory": current_subcategory,
                                    "isCuratedIntern": False,
                                }
                            )
                        last_item = None
                        continue

        m_list = LIST_ITEM_RE.match(raw_line)
        if m_list:
            body = m_list.group(1).strip()
            parsed = parse_single_link_line(body)
            if parsed:
                title, url, desc = parsed
                if url.startswith(("http://", "https://")):
                    item = {
                        "line": line_no,
                        "title": title,
                        "url": url,
                        "domain": extract_domain(url),
                        "description": desc,
                        "category": current_category,
                        "subcategory": current_subcategory,
                        "isCuratedIntern": False,
                    }
                    items.append(item)
                    last_item = item
                    continue

        if last_item is not None and (raw_line.startswith(" ") or raw_line.startswith("\t")):
            cont = clean_description(stripped)
            if cont:
                if last_item["description"]:
                    last_item["description"] = f"{last_item['description']} {cont}"
                else:
                    last_item["description"] = cont

    if toc_extra_items:
        insert_idx = len(items)
        for idx, it in enumerate(items):
            if it["category"] == "Tools" and it["subcategory"] == "Communication":
                insert_idx = idx
                break
        for offset, extra in enumerate(toc_extra_items):
            items.insert(insert_idx + offset, extra)

    return items


def build_dataset() -> dict:
    curated_items = load_curated_intern_resources()
    readme_items = parse_readme_items(README_PATH)
    items = curated_items + readme_items

    health_checked_at, health_map = load_link_health()
    health_summary = {"checkedAt": health_checked_at, "total": len(items), "alive": 0, "blocked": 0, "dead": 0, "unknown": 0}

    categories_map: dict[str, dict] = {}
    seen_ids: set[str] = set()
    for order_idx, item in enumerate(items, start=1):
        item["order"] = order_idx
        base_id = stable_resource_id(item["url"], item["title"])
        item_id = base_id
        suffix = 2
        while item_id in seen_ids:
            item_id = f"{base_id}-{suffix}"
            suffix += 1
        seen_ids.add(item_id)
        item["id"] = item_id
        item["tags"] = compute_tags(item["title"], item["description"], item["category"])

        h_info = health_map.get(item["url"])
        status = h_info.get("status", "unknown") if isinstance(h_info, dict) else "unknown"
        if status not in {"alive", "blocked", "dead", "unknown"}:
            status = "unknown"
        item["linkStatus"] = status
        item["linkHttpCode"] = h_info.get("code") if isinstance(h_info, dict) else None
        health_summary[status] += 1

        cat = item["category"]
        if cat not in categories_map:
            categories_map[cat] = {
                "name": cat,
                "slug": slugify(cat),
                "count": 0,
                "subcategories": {},
            }
        categories_map[cat]["count"] += 1
        sub = item["subcategory"]
        if sub:
            subs = categories_map[cat]["subcategories"]
            subs[sub] = subs.get(sub, 0) + 1

    categories_list = [
        {
            "name": cat_info["name"],
            "slug": cat_info["slug"],
            "count": cat_info["count"],
            "subcategories": [
                {"name": sub_name, "slug": slugify(sub_name), "count": sub_count}
                for sub_name, sub_count in cat_info["subcategories"].items()
            ],
        }
        for cat_info in categories_map.values()
    ]

    return {
        "generatedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "sourceFile": README_PATH.relative_to(ROOT_DIR).as_posix(),
        "totalItems": len(items),
        "readmeItemsCount": len(readme_items),
        "curatedInternCount": len(curated_items),
        "linkHealth": health_summary,
        "categories": categories_list,
        "tagGroups": {
            "tech": [name for name, _ in TECH_TAG_RULES],
            "workStyle": [name for name, _ in WORK_STYLE_TAG_RULES],
        },
        "items": items,
    }


def main() -> int:
    if not README_PATH.exists():
        raise FileNotFoundError(f"Cannot find {README_PATH}")

    dataset = build_dataset()

    OUT_JSON_PATH.write_text(
        json.dumps(dataset, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    js_payload = (
        "window.AWESOME_REMOTE_DATA = "
        + json.dumps(dataset, ensure_ascii=False, separators=(",", ":"))
        + ";\n"
    )
    OUT_JS_PATH.write_text(js_payload, encoding="utf-8")

    bad_urls = [
        it for it in dataset["items"] if not it["url"].startswith(("http://", "https://")) or " " in it["url"]
    ]
    lh = dataset["linkHealth"]
    print(
        f"Generated {dataset['totalItems']} items "
        f"(README: {dataset['readmeItemsCount']}, Intern/SV curated: {dataset['curatedInternCount']}) "
        f"across {len(dataset['categories'])} categories."
    )
    print(
        f"Link health: alive={lh['alive']}, blocked={lh['blocked']}, dead={lh['dead']}, unknown={lh['unknown']}"
    )
    if bad_urls:
        print(f"WARNING: Found {len(bad_urls)} invalid URLs:")
        for it in bad_urls:
            print(f"  {it['title']} -> {it['url']}")
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
