#!/usr/bin/env python3
"""Concurrent link health checker for web/data.json -> web/link_health.json."""

from __future__ import annotations

import argparse
import json
import ssl
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timedelta, timezone
from pathlib import Path

WEB_DIR = Path(__file__).resolve().parent
DATA_JSON_PATH = WEB_DIR / "data.json"
OUT_HEALTH_PATH = WEB_DIR / "link_health.json"

BROWSER_UA = (
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
    "AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125.0.0.0 Safari/537.36"
)

BLOCKED_CODES = {401, 403, 406, 429}
RETRY_WITH_GET_CODES = {400, 403, 405, 501}


def probe_once(url: str, method: str, timeout: float, ssl_ctx: ssl.SSLContext) -> tuple[str, int | None]:
    headers = {
        "User-Agent": BROWSER_UA,
        "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    }
    if method == "GET":
        headers["Range"] = "bytes=0-0"

    req = urllib.request.Request(url, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=timeout, context=ssl_ctx) as resp:
            code = int(getattr(resp, "status", 200))
            if 200 <= code < 400:
                return "alive", code
            if code in BLOCKED_CODES:
                return "blocked", code
            return "dead", code
    except urllib.error.HTTPError as err:
        code = int(err.code)
        if 200 <= code < 400:
            return "alive", code
        if code in BLOCKED_CODES:
            return "blocked", code
        return "dead", code
    except Exception:
        return "dead", None


def check_url(url: str, timeout: float) -> tuple[str, str, int | None]:
    ssl_ctx = ssl.create_default_context()
    status, code = probe_once(url, "HEAD", timeout, ssl_ctx)
    if status != "alive" and (code in RETRY_WITH_GET_CODES or code is None):
        status2, code2 = probe_once(url, "GET", timeout, ssl_ctx)
        if status2 == "alive" or (status == "dead" and status2 == "blocked"):
            return url, status2, code2
        if code2 is not None and code is None:
            return url, status2, code2
    return url, status, code


def parse_iso(ts: str) -> datetime | None:
    try:
        return datetime.fromisoformat(ts.replace("Z", "+00:00"))
    except Exception:
        return None


def main() -> int:
    parser = argparse.ArgumentParser(description="Check link health for Awesome Remote Job resources.")
    parser.add_argument("--workers", type=int, default=30, help="Number of concurrent threads")
    parser.add_argument("--timeout", type=float, default=5.0, help="Per-request timeout in seconds")
    parser.add_argument("--max-age-days", type=int, default=0, help="Skip URLs checked within N days")
    parser.add_argument("--limit", type=int, default=0, help="Optional max URLs to probe (0 = all)")
    args = parser.parse_args()

    if not DATA_JSON_PATH.exists():
        raise FileNotFoundError(f"Missing {DATA_JSON_PATH}. Run build_data.py first.")

    data = json.loads(DATA_JSON_PATH.read_text(encoding="utf-8"))
    all_urls = list(dict.fromkeys(item["url"] for item in data.get("items", []) if item.get("url")))

    existing_urls: dict[str, dict] = {}
    if OUT_HEALTH_PATH.exists():
        try:
            old = json.loads(OUT_HEALTH_PATH.read_text(encoding="utf-8"))
            existing_urls = old.get("urls", {})
        except Exception:
            existing_urls = {}

    now = datetime.now(timezone.utc)
    cutoff = now - timedelta(days=args.max_age_days) if args.max_age_days > 0 else None

    to_check: list[str] = []
    for url in all_urls:
        cached = existing_urls.get(url)
        if cutoff and isinstance(cached, dict) and cached.get("checkedAt"):
            dt = parse_iso(cached["checkedAt"])
            if dt and dt >= cutoff:
                continue
        to_check.append(url)

    if args.limit > 0:
        to_check = to_check[: args.limit]

    now_iso = now.isoformat(timespec="seconds")
    if to_check:
        with ThreadPoolExecutor(max_workers=max(1, args.workers)) as pool:
            futures = {pool.submit(check_url, u, args.timeout): u for u in to_check}
            for fut in as_completed(futures):
                url, status, code = fut.result()
                existing_urls[url] = {
                    "status": status,
                    "code": code,
                    "checkedAt": now_iso,
                }

    # Keep only URLs currently in dataset so file stays clean
    url_set = set(all_urls)
    pruned_urls = {u: v for u, v in existing_urls.items() if u in url_set}

    counts = {"alive": 0, "blocked": 0, "dead": 0, "unknown": 0}
    for u in all_urls:
        st = pruned_urls.get(u, {}).get("status", "unknown")
        counts[st if st in counts else "unknown"] += 1

    payload = {
        "checkedAt": now_iso,
        "totalUniqueUrls": len(all_urls),
        "probedCount": len(to_check),
        "summary": counts,
        "urls": pruned_urls,
    }
    OUT_HEALTH_PATH.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(
        f"Checked {len(to_check)} URLs (total unique: {len(all_urls)}). "
        f"alive={counts['alive']}, blocked={counts['blocked']}, dead={counts['dead']}, unknown={counts['unknown']}"
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
