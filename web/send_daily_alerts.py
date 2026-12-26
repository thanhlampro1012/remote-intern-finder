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
import urllib.parse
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
    # Tin chỉ ghi "Remote" vẫn gửi cho người chọn "Khắp nơi", để họ tự hỏi lại công ty
    if job_region == "unclear" and "worldwide" in norm_regions:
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


LEVEL_NAMES = {"Intern": "Thực tập", "Junior": "Mới ra trường", "Mid": "Đã có kinh nghiệm", "Senior": "Senior"}
EARLY_LEVELS = {"Intern", "Junior"}
INK = "#1d1c1a"
QUIET = "#5c5a55"
RED = "#b3261e"
PAPER = "#f1f1ee"


def place_line(job: dict[str, Any]) -> str:
    """Nói thẳng tin này nhận người ở đâu, không hứa thay công ty."""
    location = str(job.get("location") or "").strip()
    region = str(job.get("region") or "")
    if job.get("workAuth"):
        return "Chỉ nhận người có phép làm việc ở Mỹ"
    if region == "Worldwide":
        return "Làm từ xa, nhận người khắp nơi"
    if region == "Unclear" or not location:
        return "Làm từ xa, tin không ghi nhận người nước nào"
    # Nhiều tin ghi lặp: "Ho Chi Minh City, Ho Chi Minh City, Vietnam"
    parts = [p.strip() for p in location.split(",") if p.strip()]
    return ", ".join(dict.fromkeys(parts)) or location


def build_subject(jobs: list[dict[str, Any]]) -> str:
    early = sum(1 for j in jobs if j.get("level") in EARLY_LEVELS)
    if early == len(jobs):
        return f"{early} tin thực tập và mới ra trường hôm nay"
    if early:
        return f"{len(jobs)} tin tuyển dụng hôm nay, {early} tin cho người mới"
    return f"{len(jobs)} tin tuyển dụng hôm nay"


def build_email_bodies(jobs: list[dict[str, Any]], sub: dict[str, Any]) -> tuple[str, str, str]:
    # Tin cho người mới lên đầu, còn lại giữ nguyên thứ tự mới nhất
    jobs = sorted(jobs, key=lambda j: j.get("level") not in EARLY_LEVELS)
    subject = build_subject(jobs)
    intro = "Các tin này hợp với bộ lọc bạn đã chọn và chưa từng gửi cho bạn."

    text_lines = [intro, ""]
    ads_html = []
    for job in jobs:
        title = str(job.get("title") or "Tin không có tên")
        company = str(job.get("company") or "Không rõ công ty")
        level = LEVEL_NAMES.get(str(job.get("level") or ""), "")
        salary = str(job.get("salary") or "").strip()
        place = place_line(job)
        url = str(job.get("url") or APP_URL)
        if not url.startswith(("http://", "https://")):
            url = APP_URL

        details = ". ".join(x for x in (level, f"Lương {salary}" if salary else "") if x)
        text_lines.append(title)
        text_lines.append(f"{company}. {place}")
        if details:
            text_lines.append(details)
        text_lines.extend([url, ""])

        details_html = (
            f'<div style="font-size:14px;line-height:21px;color:{RED};">{html.escape(details)}</div>' if details else ""
        )
        ads_html.append(
            f"""
    <tr>
      <td style="padding:16px 0;border-top:1px solid #b9b7b0;">
        <a href="{html.escape(url)}" style="font-size:18px;line-height:25px;font-weight:700;color:{INK};text-decoration:underline;">{html.escape(title)}</a>
        <div style="font-size:15px;line-height:23px;color:{INK};margin-top:4px;"><strong>{html.escape(company)}</strong>. {html.escape(place)}</div>
        {details_html}
      </td>
    </tr>"""
        )

    text_lines.extend(
        [
            f"Xem tất cả tin: {APP_URL}",
            f"Đổi bộ lọc hoặc ngừng nhận thư: {UNSUBSCRIBE_URL}",
        ]
    )
    plain_text = "\n".join(text_lines)

    html_body = f"""<!DOCTYPE html>
<html lang="vi">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="light"><title>{html.escape(subject)}</title></head>
<body style="margin:0;padding:0;background:{PAPER};color:{INK};font-family:Arial,Helvetica,sans-serif;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" bgcolor="{PAPER}"><tr><td align="center" style="padding:28px 18px;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;text-align:left;">
    <tr>
      <td style="padding-bottom:18px;">
        <div style="font-size:26px;line-height:34px;font-weight:700;color:{INK};">{html.escape(subject)}</div>
        <div style="font-size:15px;line-height:23px;color:{QUIET};margin-top:6px;">{intro}</div>
      </td>
    </tr>{''.join(ads_html)}
    <tr>
      <td style="padding:20px 0 0;border-top:3px double {INK};font-size:14px;line-height:23px;color:{QUIET};">
        <a href="{APP_URL}" style="font-size:16px;font-weight:700;color:{INK};">Xem tất cả tin trên trang</a>
        <div style="margin-top:12px;">Đừng chuyển tiền hay gửi ảnh căn cước cho nơi tuyển trước khi ký hợp đồng.</div>
        <div style="margin-top:12px;">Bạn đã đăng ký nhận thư này lúc 7 giờ sáng. <a href="{UNSUBSCRIBE_URL}" style="color:{INK};">Đổi bộ lọc hoặc ngừng nhận</a></div>
      </td>
    </tr>
  </table>
  </td></tr></table>
</body>
</html>"""
    return subject, plain_text, html_body


def mask_email(address: str) -> str:
    """Log của GitHub Actions có thể công khai, không in địa chỉ người nhận."""
    name, _, domain = address.partition("@")
    return f"{name[:1]}***@{domain}" if domain else "***"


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
                    f"alert_subscriptions?user_id=eq.{urllib.parse.quote(str(user_id), safe='')}",
                    patch_payload,
                )
            sent_count += 1
        except Exception as exc:
            print(f"Failed sending alert to {mask_email(to_email)}: {type(exc).__name__}", file=sys.stderr)

    print(f"Daily email alerts completed: sent={sent_count}/{len(subs)} (extended_schema={has_extended_cols}).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
