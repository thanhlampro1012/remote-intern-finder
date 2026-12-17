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
import urllib.error
import urllib.request
from datetime import datetime, timezone
from email.message import EmailMessage
from pathlib import Path
from typing import Any

WEB_DIR = Path(__file__).resolve().parent
LIVE_JOBS_PATH = WEB_DIR / "live_jobs.json"
APP_URL = "https://thanhlampro1012.github.io/remote-intern-finder/"


def configure_utf8_stdout() -> None:
    if hasattr(sys.stdout, "reconfigure"):
        try:
            sys.stdout.reconfigure(encoding="utf-8", errors="replace")
        except Exception:
            pass


def load_candidate_jobs(path: Path) -> list[dict[str, Any]]:
    if not path.exists():
        return []
    raw = json.loads(path.read_text(encoding="utf-8"))
    jobs = raw.get("jobs", [])
    if not isinstance(jobs, list):
        return []

    cutoff = time.time() - 36 * 3600
    recent = [j for j in jobs if isinstance(j, dict) and (j.get("publishedTs") or 0) >= cutoff]
    pool = recent if recent else [j for j in jobs if isinstance(j, dict)]
    pool.sort(key=lambda j: j.get("publishedTs") or 0, reverse=True)
    return pool if recent else pool[:15]


def matches_subscription(job: dict[str, Any], sub: dict[str, Any]) -> bool:
    levels = [str(x).strip().lower() for x in (sub.get("levels") or []) if str(x).strip()]
    if levels:
        job_level = str(job.get("level") or "").strip().lower()
        if job_level not in levels:
            return False

    roles = [str(x).strip().lower() for x in (sub.get("roles") or []) if str(x).strip()]
    if roles:
        role_focus = str(job.get("roleFocus") or "").strip().lower()
        tags_lower = {str(t).strip().lower() for t in (job.get("tags") or [])}
        if role_focus not in roles and not any(r in tags_lower for r in roles):
            return False

    kw_raw = str(sub.get("keywords") or "").strip()
    if kw_raw:
        terms = [t.strip().lower() for t in kw_raw.split(",") if t.strip()]
        if terms:
            haystack = " ".join(
                [
                    str(job.get("title") or ""),
                    str(job.get("company") or ""),
                    str(job.get("location") or ""),
                    str(job.get("description") or ""),
                    " ".join(str(t) for t in (job.get("tags") or [])),
                ]
            ).lower()
            if not any(term in haystack for term in terms):
                return False

    return True


def build_email_bodies(jobs: list[dict[str, Any]]) -> tuple[str, str, str]:
    count = len(jobs)
    subject = f"[Remote & Intern Finder] {count} cơ hội Intern/Fullstack mới hôm nay"

    text_lines = [
        f"Chào bạn, hệ thống đã lọc được {count} tin tuyển dụng mới phù hợp hôm nay:",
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
        url = str(job.get("url") or APP_URL)

        text_lines.append(f"- {title} @ {company} [{level} | {role} | {location}] -> {url}")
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
                  <strong>{html.escape(company)}</strong> &bull; {html.escape(location)}
                </div>
              </td>
            </tr>
            <tr><td style="height:8px;"></td></tr>
            """.strip()
        )

    text_lines.extend(["", f"Xem tất cả và theo dõi trên Kanban: {APP_URL}"])
    plain_text = "\n".join(text_lines)

    html_body = f"""<!DOCTYPE html>
<html lang="vi">
<body style="margin:0;padding:24px;background:#22272e;color:#adbac7;font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:620px;margin:0 auto;background:#1c2128;border:1px solid #444c56;border-radius:8px;padding:20px;">
    <tr>
      <td style="padding-bottom:14px;border-bottom:1px solid #444c56;">
        <div style="font-size:18px;font-weight:700;color:#cdd9e5;">Remote &amp; Intern Finder — Bản tin 07:00</div>
        <div style="font-size:13px;color:#909dab;margin-top:4px;">Tìm thấy {count} tin tuyển dụng mới phù hợp với bộ lọc của bạn.</div>
      </td>
    </tr>
    <tr><td style="height:14px;"></td></tr>
    {''.join(cards_html)}
    <tr>
      <td style="padding-top:12px;border-top:1px solid #444c56;text-align:center;">
        <a href="{APP_URL}" style="display:inline-block;padding:10px 18px;background:#347d39;color:#ffffff;border-radius:6px;text-decoration:none;font-weight:600;font-size:13px;">
          Mở Remote &amp; Intern Finder
        </a>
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
            "levels": ["Intern", "Junior"],
            "roles": ["Fullstack", "Frontend", "Backend", "Software/Other"],
            "keywords": "",
        }
        matched = [j for j in candidates if matches_subscription(j, sample_sub)][:10]
        subject, plain_text, html_body = build_email_bodies(matched)
        print(f"DRY_RUN candidates={len(candidates)} matched={len(matched)} html_bytes={len(html_body.encode('utf-8'))}")
        print(f"SUBJECT: {subject}")
        for j in matched[:3]:
            print(f" - {j.get('title')} ({j.get('company')} | {j.get('level')} | {j.get('roleFocus')})")
        assert len(matched) > 0 and "<html" in html_body and APP_URL in plain_text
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

    subs = supabase_request(
        supabase_url,
        service_key,
        "GET",
        "alert_subscriptions?enabled=eq.true&select=user_id,email,levels,roles,keywords,last_sent_at",
    )
    if not isinstance(subs, list) or not subs:
        print("No active email alert subscribers found.")
        return 0

    sent_count = 0
    for sub in subs:
        to_email = str(sub.get("email") or "").strip()
        if not to_email or sent_recently(sub.get("last_sent_at")):
            continue
        matched = [j for j in candidates if matches_subscription(j, sub)][:10]
        if not matched:
            continue

        subject, plain_text, html_body = build_email_bodies(matched)
        try:
            if resend_key:
                send_via_resend(resend_key, from_email, to_email, subject, plain_text, html_body)
            else:
                send_via_smtp(smtp_host, smtp_port, smtp_user, smtp_pass, from_email, to_email, subject, plain_text, html_body)

            user_id = sub.get("user_id")
            if user_id:
                supabase_request(
                    supabase_url,
                    service_key,
                    "PATCH",
                    f"alert_subscriptions?user_id=eq.{user_id}",
                    {"last_sent_at": datetime.now(timezone.utc).isoformat()},
                )
            sent_count += 1
        except Exception as exc:
            print(f"Failed sending alert to {to_email}: {exc}", file=sys.stderr)

    print(f"Daily email alerts completed: sent={sent_count}/{len(subs)}.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
