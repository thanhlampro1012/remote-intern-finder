#!/usr/bin/env python3
"""Send daily morning remote/intern job digest emails to Supabase alert subscribers."""

from __future__ import annotations

import argparse
import html
import json
import os
import smtplib
import sys
import time
import unicodedata
import urllib.error
import urllib.request
from datetime import datetime, timezone
from email.message import EmailMessage
from pathlib import Path
from typing import Any

WEB_DIR = Path(__file__).resolve().parent
LIVE_JOBS_PATH = WEB_DIR / "live_jobs.json"
APP_URL = "https://thanhlampro1012.github.io/remote-intern-finder/"
UNSUBSCRIBE_URL = f"{APP_URL}?open=alerts"
MAX_SENT_HISTORY = 200


def configure_utf8_stdout() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass


def fold_vi(text: str) -> str:
    raw = str(text or "").replace("đ", "d").replace("Đ", "D")
    decomposed = unicodedata.normalize("NFD", raw)
    stripped = "".join(ch for ch in decomposed if unicodedata.category(ch) != "Mn")
    return stripped.lower()


def load_candidate_jobs(path: Path) -> list[dict[str, Any]]:
    if not path.exists():
        return []
    raw = json.loads(path.read_text(encoding="utf-8"))
    jobs = raw.get("jobs", [])
    if not isinstance(jobs, list):
        return []

    # Keep jobs posted in the last 72h; per-subscriber deduplication via sent_job_ids prevents duplicates.
    cutoff = time.time() - 72 * 3600
    recent = [j for j in jobs if isinstance(j, dict) and (j.get("publishedTs") or 0) >= cutoff]
    pool = recent if recent else [j for j in jobs if isinstance(j, dict)]
    pool.sort(key=lambda j: j.get("publishedTs") or 0, reverse=True)
    return pool


def matches_region(job: dict[str, Any], regions: list[str]) -> bool:
    if not regions:
        return True
    norm_regions = {r.strip().lower() for r in regions if r.strip()}
    if not norm_regions or "all" in norm_regions:
        return True

    job_region = str(job.get("region") or "").strip().lower()
    tags_lower = {str(t).strip().lower() for t in (job.get("tags") or [])}
    loc_folded = fold_vi(str(job.get("location") or ""))

    if "vietnam" in norm_regions:
        if job_region == "vietnam" or "vietnam" in tags_lower or "vietnam" in loc_folded or "viet nam" in loc_folded or "hanoi" in loc_folded or "ho chi minh" in loc_folded:
            return True
    if "apac" in norm_regions and job_region == "vietnam":
        return True
    if job_region in norm_regions:
        return True
    return False


def matches_subscription(job: dict[str, Any], sub: dict[str, Any], sent_ids: set[str]) -> bool:
    job_id = str(job.get("id") or "")
    if job_id and job_id in sent_ids:
        return False

    levels = [str(x).strip().lower() for x in (sub.get("levels") or []) if str(x).strip()]
    if levels:
        job_level = str(job.get("level") or "").strip().lower()
        if job_level not in levels and job_level != "all levels":
            return False

    roles = [str(x).strip().lower() for x in (sub.get("roles") or []) if str(x).strip()]
    if roles:
        role_focus = str(job.get("roleFocus") or "").strip().lower()
        tags_lower = {str(t).strip().lower() for t in (job.get("tags") or [])}
        if role_focus not in roles and not any(r in tags_lower for r in roles):
            return False

    regions = [str(x).strip() for x in (sub.get("regions") or []) if str(x).strip()]
    if regions and not matches_region(job, regions):
        return False

    kw_raw = str(sub.get("keywords") or "").strip()
    if kw_raw:
        terms = [fold_vi(t.strip()) for t in kw_raw.split(",") if t.strip()]
        if terms:
            haystack = fold_vi(
                " ".join(
                    [
                        str(job.get("title") or ""),
                        str(job.get("company") or ""),
                        str(job.get("location") or ""),
                        str(job.get("description") or ""),
                        " ".join(str(t) for t in (job.get("tags") or [])),
                    ]
                )
            )
            if not any(term in haystack for term in terms):
                return False

    return True


def build_subject_label(sub: dict[str, Any]) -> str:
    levels = [str(x).strip() for x in (sub.get("levels") or []) if str(x).strip()]
    roles = [str(x).strip() for x in (sub.get("roles") or []) if str(x).strip()]
    parts: list[str] = []
    if levels:
        parts.append("/".join(levels[:2]))
    if roles:
        parts.append("/".join(roles[:2]))
    return " · ".join(parts) if parts else "Remote Tech"


def build_email_bodies(jobs: list[dict[str, Any]], sub: dict[str, Any]) -> tuple[str, str, str]:
    count = len(jobs)
    focus_label = build_subject_label(sub)
    subject = f"[Remote & Intern Finder] {count} cơ hội {focus_label} mới hôm nay"

    text_lines = [
        f"Chào bạn, hệ thống đã lọc được {count} tin tuyển dụng mới ({focus_label}) phù hợp hôm nay:",
        "",
    ]
    cards_html = []
    for job in jobs:
        title = str(job.get("title") or "Untitled")
        company = str(job.get("company") or "Unknown")
        location = str(job.get("location") or "Remote")
        level = str(job.get("level") or "")
        role = str(job.get("roleFocus") or "")
        source = str(job.get("source") or "")
        salary = str(job.get("salary") or "")
        work_auth = str(job.get("workAuth") or "")
        url = str(job.get("url") or APP_URL)
        if not url.startswith(("http://", "https://")):
            url = APP_URL

        extra_meta = []
        if salary:
            extra_meta.append(salary)
        if work_auth:
            extra_meta.append(work_auth)
        extra_str = f" • {' • '.join(extra_meta)}" if extra_meta else ""

        text_lines.append(f"- {title} @ {company} [{level} | {role} | {location}{extra_str}] -> {url}")
        cards_html.append(
            f"""
            <tr>
              <td style="padding:12px 14px;border:1px solid #444c56;border-radius:6px;background:#2d333b;">
                <div style="font-size:12px;color:#8ddb8c;font-weight:600;margin-bottom:4px;">
                  {html.escape(level)} &middot; {html.escape(role)} &middot; {html.escape(source)}
                </div>
                <a href="{html.escape(url)}" style="font-size:15px;font-weight:700;color:#539bf5;text-decoration:none;">
                  {html.escape(title)}
                </a>
                <div style="font-size:13px;color:#adbac7;margin-top:4px;">
                  <strong>{html.escape(company)}</strong> &bull; {html.escape(location)}{html.escape(extra_str)}
                </div>
              </td>
            </tr>
            <tr><td style="height:8px;"></td></tr>
            """.strip()
        )

    text_lines.extend(
        [
            "",
            f"Xem tất cả và theo dõi trên Kanban: {APP_URL}",
            f"Đổi bộ lọc hoặc hủy đăng ký nhận email: {UNSUBSCRIBE_URL}",
        ]
    )
    plain_text = "\n".join(text_lines)

    html_body = f"""<!DOCTYPE html>
<html lang="vi">
<body style="margin:0;padding:24px;background:#22272e;color:#adbac7;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;margin:0 auto;background:#1c2128;border:1px solid #444c56;border-radius:8px;padding:20px;">
    <tr>
      <td style="padding-bottom:14px;border-bottom:1px solid #444c56;">
        <div style="font-size:18px;font-weight:700;color:#cdd9e5;">Remote &amp; Intern Finder — Bản tin 07:00</div>
        <div style="font-size:13px;color:#909dab;margin-top:4px;">Tìm thấy {count} tin tuyển dụng mới ({html.escape(focus_label)}) chưa từng gửi trước đó.</div>
      </td>
    </tr>
    <tr><td style="height:14px;"></td></tr>
    {''.join(cards_html)}
    <tr>
      <td style="padding-top:12px;border-top:1px solid #444c56;text-align:center;">
        <a href="{APP_URL}" style="display:inline-block;padding:10px 18px;background:#347d39;color:#ffffff;border-radius:6px;text-decoration:none;font-weight:600;font-size:13px;">
          Mở Remote &amp; Intern Finder
        </a>
        <div style="font-size:12px;color:#909dab;margin-top:12px;">
          Bạn nhận được email này vì đã đăng ký bản tin 07:00 sáng trên Remote &amp; Intern Finder.<br>
          <a href="{UNSUBSCRIBE_URL}" style="color:#539bf5;text-decoration:underline;">Tùy chỉnh bộ lọc hoặc Hủy đăng ký nhận email</a>
        </div>
      </td>
    </tr>
  </table>
</body>
</html>"""
    return subject, plain_text, html_body


def supabase_request(
    base_url: str,
    service_key: str,
    method: str,
    path_and_query: str,
    payload: dict[str, Any] | None = None,
) -> Any:
    url = f"{base_url.rstrip('/')}/rest/v1/{path_and_query.lstrip('/')}"
    data = json.dumps(payload).encode("utf-8") if payload is not None else None
    headers = {
        "apikey": service_key,
        "Authorization": f"Bearer {service_key}",
        "Content-Type": "application/json",
    }
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    with urllib.request.urlopen(req, timeout=15) as resp:
        raw = resp.read().decode("utf-8")
        return json.loads(raw) if raw else None


def fetch_active_subscribers(supabase_url: str, service_key: str) -> tuple[list[dict[str, Any]], bool]:
    """Fetch subscribers with new columns (regions, sent_job_ids), falling back safely to legacy schema."""
    try:
        rows = supabase_request(
            supabase_url,
            service_key,
            "GET",
            "alert_subscriptions?enabled=eq.true&select=user_id,email,levels,roles,regions,keywords,sent_job_ids,last_sent_at",
        )
        return (rows if isinstance(rows, list) else []), True
    except urllib.error.HTTPError as err:
        if err.code == 400:
            rows = supabase_request(
                supabase_url,
                service_key,
                "GET",
                "alert_subscriptions?enabled=eq.true&select=user_id,email,levels,roles,keywords,last_sent_at",
            )
            return (rows if isinstance(rows, list) else []), False
        raise


def send_via_resend(
    api_key: str,
    from_email: str,
    to_email: str,
    subject: str,
    plain_text: str,
    html_body: str,
) -> None:
    payload = {
        "from": from_email or "Remote & Intern Finder <onboarding@resend.dev>",
        "to": [to_email],
        "subject": subject,
        "text": plain_text,
        "html": html_body,
        "headers": {
            "List-Unsubscribe": f"<{UNSUBSCRIBE_URL}>",
        },
    }
    req = urllib.request.Request(
        "https://api.resend.com/emails",
        data=json.dumps(payload).encode("utf-8"),
        headers={
            "Authorization": f"Bearer {api_key}",
            "Content-Type": "application/json",
        },
        method="POST",
    )
    with urllib.request.urlopen(req, timeout=15) as resp:
        if resp.status >= 300:
            raise RuntimeError(f"Resend API returned HTTP {resp.status}")


def send_via_smtp(
    host: str,
    port: int,
    user: str,
    password: str,
    from_email: str,
    to_email: str,
    subject: str,
    plain_text: str,
    html_body: str,
) -> None:
    msg = EmailMessage()
    msg["Subject"] = subject
    msg["From"] = from_email or user
    msg["To"] = to_email
    msg["List-Unsubscribe"] = f"<{UNSUBSCRIBE_URL}>"
    msg.set_content(plain_text)
    msg.add_alternative(html_body, subtype="html")

    with smtplib.SMTP(host, port, timeout=20) as server:
        server.starttls()
        server.login(user, password)
        server.send_message(msg)


def sent_recently(last_sent_at: str | None) -> bool:
    if not last_sent_at:
        return False
    try:
        dt = datetime.fromisoformat(last_sent_at.replace("Z", "+00:00"))
        return (datetime.now(timezone.utc) - dt).total_seconds() < 18 * 3600
    except Exception:
        return False


def main() -> int:
    configure_utf8_stdout()
    parser = argparse.ArgumentParser(description="Send daily Remote & Intern Finder email alerts.")
    parser.add_argument("--dry-run", action="store_true", help="Filter sample jobs and print digest preview without sending.")
    args = parser.parse_args()

    candidates = load_candidate_jobs(LIVE_JOBS_PATH)
    if args.dry_run:
        sample_sub = {
            "email": "dryrun@example.com",
            "levels": ["Intern", "Junior", "Mid", "Senior"],
            "roles": ["Fullstack", "Frontend", "Backend", "AI/ML/Data", "Software/Other"],
            "regions": ["Vietnam", "APAC", "Worldwide", "Europe/UK"],
            "keywords": "",
        }
        matched = [j for j in candidates if matches_subscription(j, sample_sub, set())][:10]
        subject, plain_text, html_body = build_email_bodies(matched, sample_sub)
        print(f"DRY_RUN candidates={len(candidates)} matched={len(matched)} html_bytes={len(html_body.encode('utf-8'))}")
        print(f"SUBJECT: {subject}")
        for j in matched[:3]:
            print(f" - {j.get('title')} ({j.get('company')} | {j.get('level')} | {j.get('region')})")
        assert len(matched) > 0 and "<html" in html_body and UNSUBSCRIBE_URL in plain_text
        return 0

    supabase_url = os.environ.get("SUPABASE_URL", "").strip()
    service_key = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "").strip()
    if not supabase_url or not service_key:
        print("Skipping daily email alerts: SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY is not configured.")
        return 0

    resend_key = os.environ.get("RESEND_API_KEY", "").strip()
    from_email = os.environ.get("ALERT_FROM_EMAIL", "").strip()
    smtp_host = os.environ.get("SMTP_HOST", "smtp.gmail.com").strip() or "smtp.gmail.com"
    smtp_port = int(os.environ.get("SMTP_PORT", "587") or "587")
    smtp_user = os.environ.get("SMTP_USER", "").strip()
    smtp_pass = os.environ.get("SMTP_PASS", "").strip()

    if not resend_key and not (smtp_user and smtp_pass):
        print("Skipping daily email alerts: neither RESEND_API_KEY nor SMTP_USER/SMTP_PASS is configured.")
        return 0

    if not candidates:
        print("No candidate jobs found in web/live_jobs.json.")
        return 0

    subs, has_extended_cols = fetch_active_subscribers(supabase_url, service_key)
    if not subs:
        print("No active email alert subscribers found.")
        return 0

    sent_count = 0
    for sub in subs:
        to_email = str(sub.get("email") or "").strip()
        if not to_email or sent_recently(sub.get("last_sent_at")):
            continue

        prev_sent_list = [str(x) for x in (sub.get("sent_job_ids") or []) if str(x)]
        prev_sent_set = set(prev_sent_list)
        matched = [j for j in candidates if matches_subscription(j, sub, prev_sent_set)][:10]
        if not matched:
            continue

        subject, plain_text, html_body = build_email_bodies(matched, sub)
        try:
            if resend_key:
                send_via_resend(resend_key, from_email, to_email, subject, plain_text, html_body)
            else:
                send_via_smtp(smtp_host, smtp_port, smtp_user, smtp_pass, from_email, to_email, subject, plain_text, html_body)

            user_id = sub.get("user_id")
            if user_id:
                patch_payload: dict[str, Any] = {"last_sent_at": datetime.now(timezone.utc).isoformat()}
                if has_extended_cols:
                    new_ids = [str(j.get("id")) for j in matched if j.get("id")]
                    merged_ids = (prev_sent_list + [jid for jid in new_ids if jid not in prev_sent_set])[-MAX_SENT_HISTORY:]
                    patch_payload["sent_job_ids"] = merged_ids
                supabase_request(
                    supabase_url,
                    service_key,
                    "PATCH",
                    f"alert_subscriptions?user_id=eq.{user_id}",
                    patch_payload,
                )
            sent_count += 1
        except Exception as exc:
            print(f"Failed sending alert to {to_email}: {exc}", file=sys.stderr)

    print(f"Daily email alerts completed: sent={sent_count}/{len(subs)} (extended_schema={has_extended_cols}).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
