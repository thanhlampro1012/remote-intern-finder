#!/usr/bin/env python3
"""Fetch live remote jobs and tech internships from public free APIs into web/live_jobs.json & web/live_jobs.js."""

from __future__ import annotations

import html
import json
import re
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path
from urllib.parse import urlparse

WEB_DIR = Path(__file__).resolve().parent
OUT_JSON_PATH = WEB_DIR / "live_jobs.json"
OUT_JS_PATH = WEB_DIR / "live_jobs.js"

USER_AGENT = "AwesomeRemoteInternFinder/1.0 (+https://github.com/thanhlampro1012/remote-intern-finder)"
MAX_TOTAL_JOBS = 280

HTML_TAG_RE = re.compile(r"<[^>]+>")
WS_RE = re.compile(r"\s+")

INTERN_RE = re.compile(
    r"\b(intern(?:ship)?s?|co-?op|student|trainee|apprentice|working student|werkstudent)\b",
    re.I,
)
JUNIOR_RE = re.compile(
    r"\b(junior|jr\.?|fresher|entry[- ]level|new\s+grad(?:uate)?|graduate|associate)\b",
    re.I,
)
SENIOR_RE = re.compile(
    r"\b(senior|sr\.?|staff|principal|lead|manager|director|head\s+of|vp|architect|distinguished)\b",
    re.I,
)
MID_RE = re.compile(r"\b(mid[- ]?level|intermediate)\b", re.I)

FULLSTACK_RE = re.compile(
    r"\b(full[- ]?stack|mern|mean|nextjs|next\.js|product engineer)\b",
    re.I,
)
FRONTEND_RE = re.compile(
    r"\b(front[- ]?end|react|vue|angular|svelte|ui\s+developer|ui\s+engineer|css|tailwind)\b",
    re.I,
)
BACKEND_RE = re.compile(
    r"\b(back[- ]?end|api\s+engineer|distributed\s+systems|microservices|node\.?js|django|fastapi|spring\s+boot|rails|golang)\b",
    re.I,
)
AIML_RE = re.compile(
    r"\b(ai|ml|machine\s+learning|deep\s+learning|data\s+scientist|data\s+engineer|data\s+analyst|llm|nlp|computer\s+vision|analytics|quant)\b",
    re.I,
)
DEVOPS_RE = re.compile(
    r"\b(devops|sre|site\s+reliability|platform\s+engineer|cloud\s+engineer|kubernetes|terraform|infrastructure|sysadmin)\b",
    re.I,
)
MOBILE_RE = re.compile(
    r"\b(mobile|ios|android|flutter|react\s+native|swift|kotlin)\b",
    re.I,
)
QA_SEC_RE = re.compile(
    r"\b(qa|quality\s+assurance|test\s+engineer|sdet|security|cybersecurity|appsec|pentest)\b",
    re.I,
)
DESIGN_PROD_RE = re.compile(
    r"\b(product\s+manager|product\s+designer|ux|ui/ux|figma|graphic\s+designer)\b",
    re.I,
)

TECH_TAG_RULES: list[tuple[str, re.Pattern[str]]] = [
    ("Fullstack", re.compile(r"\b(full[- ]?stack|mern|mean|t3\s+stack)\b", re.I)),
    ("JavaScript/TS", re.compile(r"\b(javascript|typescript|js|ts|es6)\b", re.I)),
    ("React", re.compile(r"\b(react(?:\.js|js| native)?|next\.?js|redux)\b", re.I)),
    ("Node.js", re.compile(r"\b(node(?:\.js|js)?|express|nestjs)\b", re.I)),
    ("Vue/Angular", re.compile(r"\b(vue(?:\.js|js)?|angular|svelte)\b", re.I)),
    ("Python", re.compile(r"\b(python|django|flask|fastapi)\b", re.I)),
    ("SQL/Database", re.compile(r"\b(sql|postgres(?:ql)?|mysql|mongodb|redis|prisma|database)\b", re.I)),
    ("Java/Kotlin", re.compile(r"\b(java|kotlin|spring)\b", re.I)),
    ("C#/.NET", re.compile(r"(?:\bC#|c#|\.net\b|\bdotnet\b)", re.I)),
    ("Go", re.compile(r"\b(golang)\b|\bGo\b")),
    ("Ruby/Rails", re.compile(r"\b(ruby(?:\s+on\s+rails)?|rails|ror)\b", re.I)),
    ("PHP/WordPress", re.compile(r"\b(php|laravel|wordpress|symfony)\b", re.I)),
    ("Rust", re.compile(r"\brust\b", re.I)),
    ("Mobile", re.compile(r"\b(ios|android|flutter|react\s+native|swift)\b", re.I)),
    ("AI/ML/Data", re.compile(r"\b(ai|ml|machine\s+learning|llm|data\s+science|data\s+engineer|analytics)\b", re.I)),
    ("DevOps/Cloud", re.compile(r"\b(devops|sre|aws|gcp|azure|docker|kubernetes|k8s|terraform|linux)\b", re.I)),
    ("Web3/Crypto", re.compile(r"\b(web3|crypto|blockchain|solidity)\b", re.I)),
]


def fetch_json(url: str, timeout: int = 18) -> dict | list:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": "application/json"})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        raw = resp.read().decode("utf-8", errors="replace")
    return json.loads(raw)


def strip_html(raw_html: str, max_len: int = 220) -> str:
    if not raw_html:
        return ""
    text = HTML_TAG_RE.sub(" ", raw_html)
    text = html.unescape(text)
    text = WS_RE.sub(" ", text).strip()
    if len(text) > max_len:
        text = text[: max_len - 1].rsplit(" ", 1)[0].rstrip(",.;:-") + "…"
    return text


def extract_domain(url: str) -> str:
    host = urlparse(url).netloc.lower()
    if ":" in host:
        host = host.split(":", 1)[0]
    if host.startswith("www."):
        host = host[4:]
    return host


def detect_level(title: str, seniority_list: list[str] | None = None, forced: str | None = None) -> str:
    if forced:
        return forced
    joined = f"{title} {' '.join(seniority_list or [])}"
    if INTERN_RE.search(joined):
        return "Intern"
    if JUNIOR_RE.search(joined):
        return "Junior"
    if SENIOR_RE.search(joined):
        return "Senior"
    if MID_RE.search(joined):
        return "Mid"
    return "All Levels"


def detect_role_focus(title: str, category: str = "", raw_tags: list[str] | None = None) -> str:
    haystack = f"{title} {category} {' '.join(raw_tags or [])}"
    if FULLSTACK_RE.search(haystack):
        return "Fullstack"
    has_fe = bool(FRONTEND_RE.search(haystack))
    has_be = bool(BACKEND_RE.search(haystack))
    if has_fe and has_be:
        return "Fullstack"
    if has_fe:
        return "Frontend"
    if has_be:
        return "Backend"
    if AIML_RE.search(haystack):
        return "AI/ML/Data"
    if DEVOPS_RE.search(haystack):
        return "DevOps/Cloud"
    if MOBILE_RE.search(haystack):
        return "Mobile"
    if QA_SEC_RE.search(haystack):
        return "QA/Security"
    if DESIGN_PROD_RE.search(haystack):
        return "Design/Product"
    return "Software/Other"


def detect_region(location_text: str) -> str:
    loc = (location_text or "").strip().lower()
    if not loc or any(k in loc for k in ("worldwide", "anywhere", "global", "remote only", "everywhere")):
        return "Worldwide"
    if loc == "remote":
        return "Worldwide"
    if any(k in loc for k in ("apac", "asia", "vietnam", "singapore", "australia", "japan", "india", "philippines", "indonesia")):
        return "APAC"
    if any(k in loc for k in ("europe", "emea", "eu", "uk", "united kingdom", "germany", "france", "spain", "poland", "netherlands", "berlin", "london", "munich", "austria", "switzerland")):
        return "Europe/UK"
    if any(k in loc for k in ("usa", "u.s.", "united states", "us ", "canada", "north america", "americas", "ny", "ca", "tx", "wa", "ma", "remote in usa", "remote - us")):
        return "US/NA"
    if any(k in loc for k in ("latam", "latin america", "brazil", "mexico", "argentina", "colombia", "chile")):
        return "LATAM"
    # US state codes like ", CA" or ", NY"
    if re.search(r",\s*(AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC)\b", location_text or ""):
        return "US/NA"
    return "Other"


def compute_job_tags(title: str, description: str, raw_tags: list[str], level: str, role_focus: str, region: str) -> list[str]:
    haystack = f"{title} {description} {' '.join(raw_tags)}"
    tags: list[str] = []
    if role_focus == "Fullstack":
        tags.append("Fullstack")
    if level in {"Intern", "Junior"}:
        tags.append(level)
    if region in {"Worldwide", "APAC"}:
        tags.append(region)
    for tag, pattern in TECH_TAG_RULES:
        if pattern.search(haystack) and tag not in tags:
            tags.append(tag)
    return tags


def parse_iso_ts(iso_str: str) -> int:
    try:
        clean = iso_str.replace("Z", "+00:00")
        dt = datetime.fromisoformat(clean)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return int(dt.timestamp())
    except Exception:
        return 0


def ts_to_iso(ts: int) -> str:
    if ts <= 0:
        return ""
    return datetime.fromtimestamp(ts, tz=timezone.utc).isoformat(timespec="seconds")


def fetch_simplify_internships() -> tuple[list[dict], str | None]:
    url = "https://raw.githubusercontent.com/SimplifyJobs/Summer2027-Internships/dev/.github/scripts/listings.json"
    try:
        raw = fetch_json(url, timeout=20)
    except Exception as exc:
        return [], str(exc)

    if not isinstance(raw, list):
        return [], "Unexpected JSON structure"

    allowed_cats = {"Software", "Data Science, AI & Machine Learning", "Product Management", "Hardware", "Quant"}
    active = [
        item
        for item in raw
        if item.get("active") and item.get("is_visible") and item.get("url") and item.get("category") in allowed_cats
    ]

    # Prioritize Remote internships first, then Software / Fullstack / newest
    def priority_key(it: dict) -> tuple[int, int, int]:
        locs = " ".join(it.get("locations") or []).lower()
        is_remote = 1 if "remote" in locs else 0
        is_sw = 1 if it.get("category") == "Software" else 0
        ts = int(it.get("date_posted") or it.get("date_updated") or 0)
        return (is_remote, is_sw, ts)

    active.sort(key=priority_key, reverse=True)

    jobs: list[dict] = []
    for it in active[:100]:
        job_url = str(it.get("url", "")).strip()
        if not job_url.startswith(("http://", "https://")):
            continue
        title = str(it.get("title", "")).strip()
        company = str(it.get("company_name", "")).strip()
        locs = [str(x).strip() for x in (it.get("locations") or []) if str(x).strip()]
        location_text = ", ".join(locs[:3]) if locs else "Remote / Check listing"
        if len(locs) > 3:
            location_text += f" (+{len(locs) - 3})"
        terms = ", ".join(it.get("terms") or [])
        sponsorship = it.get("sponsorship") or ""
        desc_parts = [f"Chương trình thực tập {terms}".strip()]
        if it.get("category"):
            desc_parts.append(f"Mảng: {it['category']}")
        if sponsorship and sponsorship != "Other":
            desc_parts.append(f"Sponsorship: {sponsorship}")
        description = " • ".join(desc_parts)

        ts = int(it.get("date_posted") or it.get("date_updated") or 0)
        level = "Intern"
        role_focus = detect_role_focus(title, str(it.get("category", "")), [])
        region = detect_region(location_text)
        tags = compute_job_tags(title, description, [str(it.get("category", ""))], level, role_focus, region)

        jobs.append(
            {
                "source": "SimplifyJobs",
                "title": title,
                "company": company,
                "url": job_url,
                "domain": extract_domain(job_url),
                "location": location_text,
                "region": region,
                "level": level,
                "roleFocus": role_focus,
                "employmentType": "Internship",
                "salary": "",
                "publishedAt": ts_to_iso(ts),
                "publishedTs": ts,
                "description": description,
                "tags": tags,
            }
        )
    return jobs, None


def fetch_remotive() -> tuple[list[dict], str | None]:
    url = "https://remotive.com/api/remote-jobs?category=software-dev&limit=80"
    try:
        raw = fetch_json(url, timeout=20)
    except Exception as exc:
        return [], str(exc)

    tech_cats = {
        "Software Development",
        "Information Technology",
        "DevOps / Sysadmin",
        "Data",
        "QA",
        "Product",
        "Design",
    }
    jobs: list[dict] = []
    for it in raw.get("jobs", []):
        cat = str(it.get("category", ""))
        title = str(it.get("title", "")).strip()
        if cat not in tech_cats and not FULLSTACK_RE.search(title):
            continue
        job_url = str(it.get("url", "")).strip()
        if not job_url.startswith(("http://", "https://")):
            continue
        company = str(it.get("company_name", "")).strip()
        location_text = str(it.get("candidate_required_location", "")).strip() or "Worldwide"
        raw_tags = [str(t) for t in (it.get("tags") or []) if str(t).strip()]
        description = strip_html(str(it.get("description", "")))
        ts = parse_iso_ts(str(it.get("publication_date", "")))
        level = detect_level(title)
        role_focus = detect_role_focus(title, cat, raw_tags)
        region = detect_region(location_text)
        tags = compute_job_tags(title, description, raw_tags, level, role_focus, region)

        jobs.append(
            {
                "source": "Remotive",
                "title": title,
                "company": company,
                "url": job_url,
                "domain": extract_domain(job_url),
                "location": location_text,
                "region": region,
                "level": level,
                "roleFocus": role_focus,
                "employmentType": str(it.get("job_type", "")).replace("_", " ").title() or "Full Time",
                "salary": str(it.get("salary", "")).strip(),
                "publishedAt": ts_to_iso(ts),
                "publishedTs": ts,
                "description": description,
                "tags": tags,
            }
        )
    return jobs[:80], None


def fetch_himalayas() -> tuple[list[dict], str | None]:
    url = "https://himalayas.app/jobs/api?limit=80"
    try:
        raw = fetch_json(url, timeout=20)
    except Exception as exc:
        return [], str(exc)

    jobs: list[dict] = []
    for it in raw.get("jobs", []):
        job_url = str(it.get("applicationLink") or it.get("guid") or "").strip()
        if not job_url.startswith(("http://", "https://")):
            continue
        title = str(it.get("title", "")).strip()
        company = str(it.get("companyName", "")).strip()
        locs = [str(x).strip() for x in (it.get("locationRestrictions") or []) if str(x).strip()]
        location_text = ", ".join(locs) if locs else "Worldwide"
        raw_cats = [str(c) for c in (it.get("categories") or []) if str(c).strip()]
        description = strip_html(str(it.get("excerpt") or it.get("description") or ""))

        salary_str = ""
        min_sal = it.get("minSalary")
        max_sal = it.get("maxSalary")
        cur = it.get("currency") or "USD"
        if min_sal and max_sal:
            salary_str = f"{cur} {int(float(min_sal)):,} - {int(float(max_sal)):,}"
        elif min_sal:
            salary_str = f"From {cur} {int(float(min_sal)):,}"

        ts = int(it.get("pubDate") or 0)
        seniority = [str(s) for s in (it.get("seniority") or [])]
        level = detect_level(title, seniority)
        role_focus = detect_role_focus(title, " ".join(raw_cats), raw_cats)
        region = detect_region(location_text)
        tags = compute_job_tags(title, description, raw_cats, level, role_focus, region)

        jobs.append(
            {
                "source": "Himalayas",
                "title": title,
                "company": company,
                "url": job_url,
                "domain": extract_domain(job_url),
                "location": location_text,
                "region": region,
                "level": level,
                "roleFocus": role_focus,
                "employmentType": str(it.get("employmentType", "")).strip() or "Full Time",
                "salary": salary_str,
                "publishedAt": ts_to_iso(ts),
                "publishedTs": ts,
                "description": description,
                "tags": tags,
            }
        )
    return jobs[:70], None


def fetch_arbeitnow() -> tuple[list[dict], str | None]:
    url = "https://www.arbeitnow.com/api/job-board-api"
    try:
        raw = fetch_json(url, timeout=20)
    except Exception as exc:
        return [], str(exc)

    jobs: list[dict] = []
    for it in raw.get("data", []):
        title = str(it.get("title", "")).strip()
        location_text = str(it.get("location", "")).strip()
        is_remote = bool(it.get("remote")) or "remote" in location_text.lower() or "remote" in title.lower()
        if not is_remote:
            continue
        job_url = str(it.get("url", "")).strip()
        if not job_url.startswith(("http://", "https://")):
            continue
        company = str(it.get("company_name", "")).strip()
        raw_tags = [str(t) for t in (it.get("tags") or []) if str(t).strip()]
        job_types = [str(t) for t in (it.get("job_types") or []) if str(t).strip()]
        description = strip_html(str(it.get("description", "")))
        ts = int(it.get("created_at") or 0)

        level = detect_level(title, job_types)
        role_focus = detect_role_focus(title, "", raw_tags)
        region = detect_region(location_text or "Europe")
        tags = compute_job_tags(title, description, raw_tags, level, role_focus, region)

        jobs.append(
            {
                "source": "Arbeitnow",
                "title": title,
                "company": company,
                "url": job_url,
                "domain": extract_domain(job_url),
                "location": location_text or "Remote",
                "region": region,
                "level": level,
                "roleFocus": role_focus,
                "employmentType": ", ".join(job_types) if job_types else "Full Time",
                "salary": "",
                "publishedAt": ts_to_iso(ts),
                "publishedTs": ts,
                "description": description,
                "tags": tags,
            }
        )
    return jobs[:60], None


def build_live_dataset() -> dict:
    fetchers = [
        ("SimplifyJobs", fetch_simplify_internships),
        ("Remotive", fetch_remotive),
        ("Himalayas", fetch_himalayas),
        ("Arbeitnow", fetch_arbeitnow),
    ]

    all_jobs: list[dict] = []
    source_status: list[dict] = []

    for name, fn in fetchers:
        items, err = fn()
        source_status.append(
            {
                "name": name,
                "count": len(items),
                "error": err,
            }
        )
        all_jobs.extend(items)

    # Deduplicate by URL and by (company, title)
    seen_urls: set[str] = set()
    seen_pairs: set[tuple[str, str]] = set()
    deduped: list[dict] = []

    # Sort newest first before deduping
    all_jobs.sort(key=lambda j: (j.get("publishedTs", 0), 1 if j.get("level") in {"Intern", "Junior"} else 0), reverse=True)

    for job in all_jobs:
        url_key = job["url"].split("?")[0].rstrip("/").lower()
        pair_key = (job["company"].lower().strip(), job["title"].lower().strip())
        if url_key in seen_urls or pair_key in seen_pairs:
            continue
        seen_urls.add(url_key)
        seen_pairs.add(pair_key)
        deduped.append(job)

    final_jobs = deduped[:MAX_TOTAL_JOBS]
    for idx, job in enumerate(final_jobs, start=1):
        job["order"] = idx
        job["id"] = f"live-{idx:04d}"

    # Aggregate counts for UI filters
    sources_summary: dict[str, int] = {}
    roles_summary: dict[str, int] = {}
    levels_summary: dict[str, int] = {}
    tag_counts: dict[str, int] = {}

    for job in final_jobs:
        sources_summary[job["source"]] = sources_summary.get(job["source"], 0) + 1
        roles_summary[job["roleFocus"]] = roles_summary.get(job["roleFocus"], 0) + 1
        levels_summary[job["level"]] = levels_summary.get(job["level"], 0) + 1
        for tag in job["tags"]:
            tag_counts[tag] = tag_counts.get(tag, 0) + 1

    ordered_tags = [t for t in ["Fullstack", "Intern", "Junior", "Worldwide", "APAC"] if tag_counts.get(t)]
    for tag, _ in TECH_TAG_RULES:
        if tag not in ordered_tags and tag_counts.get(tag):
            ordered_tags.append(tag)

    return {
        "fetchedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "totalJobs": len(final_jobs),
        "sourceStatus": source_status,
        "sources": [{"name": k, "count": v} for k, v in sources_summary.items()],
        "roles": [{"name": k, "count": v} for k, v in sorted(roles_summary.items(), key=lambda x: -x[1])],
        "levels": levels_summary,
        "availableTags": ordered_tags,
        "jobs": final_jobs,
    }


def main() -> int:
    dataset = build_live_dataset()

    OUT_JSON_PATH.write_text(
        json.dumps(dataset, ensure_ascii=False, indent=2),
        encoding="utf-8",
    )
    js_payload = (
        "window.LIVE_JOBS_DATA = "
        + json.dumps(dataset, ensure_ascii=False, separators=(",", ":"))
        + ";\n"
    )
    OUT_JS_PATH.write_text(js_payload, encoding="utf-8")

    print(f"Fetched {dataset['totalJobs']} live jobs.")
    for src in dataset["sourceStatus"]:
        status = f"OK ({src['count']})" if not src["error"] else f"ERR ({src['error']})"
        print(f"  - {src['name']}: {status}")
    print(f"  Levels: {dataset['levels']}")
    return 0 if dataset["totalJobs"] > 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
