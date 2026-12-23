#!/usr/bin/env python3
"""Fetch live remote jobs and tech internships from public free APIs/RSS into web/live_jobs.json & web/live_jobs.js."""

from __future__ import annotations

import hashlib
import html
import json
import re
import urllib.error
import urllib.request
import xml.etree.ElementTree as ET
from concurrent.futures import ThreadPoolExecutor, as_completed
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path
from urllib.parse import parse_qsl, urlencode, urlparse, urlunparse

WEB_DIR = Path(__file__).resolve().parent
OUT_JSON_PATH = WEB_DIR / "live_jobs.json"
OUT_JS_PATH = WEB_DIR / "live_jobs.js"

USER_AGENT = "Mozilla/5.0 (compatible; AwesomeRemoteInternFinder/2.2; +https://github.com/thanhlampro1012/remote-intern-finder)"
MAX_TOTAL_JOBS = 460
MAX_JOB_AGE_DAYS = 60
MAX_SIMPLIFY_AGE_DAYS = 120
MAX_NEWS_ITEMS = 10

HTML_TAG_RE = re.compile(r"<[^>]+>")
WS_RE = re.compile(r"\s+")
ALNUM_RE = re.compile(r"[^a-z0-9]+")

INTERN_RE = re.compile(
    r"\b(intern(?:ship)?s?|co-?op|student|trainee|apprentice|working student|werkstudent|praktikum)\b",
    re.I,
)
JUNIOR_RE = re.compile(
    r"\b(junior|jr\.?|fresher|entry[- ]level|new\s+grad(?:uate)?|graduate|associate\s+(?:software|engineer|developer))\b",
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
    r"\b(product\s+manager|product\s+designer|ux|ui/ux|figma|design\s+systems)\b",
    re.I,
)

TECH_POSITIVE_RE = re.compile(
    r"\b(software|engineer|developer|programmer|coder|full[- ]?stack|front[- ]?end|back[- ]?end|"
    r"devops|sre|cloud|platform|infrastructure|data\s+scientist|data\s+engineer|data\s+analyst|"
    r"machine\s+learning|ai\s+engineer|ml\s+engineer|llm|nlp|qa|sdet|test\s+automation|"
    r"cybersecurity|security\s+engineer|appsec|pentest|mobile|ios|android|flutter|react|vue|"
    r"angular|node\.?js|python|golang|rust|java|kotlin|typescript|javascript|php|laravel|"
    r"ruby|rails|\.net|dotnet|c\+\+|embedded|firmware|blockchain|solidity|web3|architect|"
    r"product\s+designer|ui/ux|ux\s+designer|technical\s+product|tech\s+lead|cto|"
    r"database|dba|systems\s+engineer|network\s+engineer|site\s+reliability|it\s+support|helpdesk)\b",
    re.I,
)

NON_TECH_REJECT_RE = re.compile(
    r"\b(call\s*center|account\s+executive|sales\s+(?:rep|manager|director|development|executive|specialist)|"
    r"vertriebsmanager|vertrieb|business\s+development|bd\s+manager|recruiter|talent\s+acquisition|"
    r"customer\s+(?:support|service|success|care)|atenci[oó]n|asesor(?:a)?|telemarketing|cold\s+call|"
    r"copywriter|content\s+writer|social\s+media|seo\s+specialist|growth\s+marketer|marketing\s+manager|"
    r"human\s+resources|hr\s+(?:manager|generalist|partner)|accountant|bookkeeper|payroll|"
    r"legal\s+counsel|paralegal|attorney|lawyer|nurse|therapist|physician|pharmacist|"
    r"teacher|tutor|instructor|housekeeper|executive\s+assistant|virtual\s+assistant|"
    r"founders?\s+associate|operations\s+coordinator|supply\s+chain|logistics|prop\s+trading|"
    r"mechanical|manufacturing|production\s+planner|chemical|civil\s+engineer|electrical\s+design|"
    r"pcb\s+layout|hardware\s+electronic|ip\s+design\s+verification|analog\s+ic|ic\s+layout|"
    r"ai\s+data\s+rater|data\s+rater|ai\s+trainer|visual\s+evaluator|search\s+quality\s+rater|"
    r"procurement|purchasing|merchandising|warehouse|facility|facilities|ehs|safety\s+officer|"
    r"accounting|finance\s+intern|tax\s+intern|audit\s+intern|communications\s+intern)\b",
    re.I,
)

STRICT_TECH_TITLE_RE = re.compile(
    r"\b(software|developer|programmer|full[- ]?stack|front[- ]?end|back[- ]?end|"
    r"devops|sre|sdet|qa\s+engineer|data\s+scientist|data\s+engineer|ml\s+engineer|ai\s+engineer|"
    r"security\s+engineer|cloud\s+engineer|platform\s+engineer|mobile\s+engineer|systems\s+engineer|"
    r"network\s+engineer|embedded\s+software|firmware\s+engineer|web\s+developer|architect|tech\s+lead|"
    r"autosar|cybersecurity|machine\s+learning|computer\s+vision)\b",
    re.I,
)

NEWS_RELEVANT_RE = re.compile(
    r"\b(hiring|who\s+is\s+hiring|job\s+market|layoff|layoffs|intern(?:ship)?|remote\s+work|salary|salaries|"
    r"career|interview|developer\s+jobs|tech\s+jobs|engineer|tuy[eể]n\s+d[uụ]ng|vi[eệ]c\s+l[aà]m|"
    r"l[uươ]ơng|th[uự]c\s+t[aậ]p|nh[aâ]n\s+s[uự]|vietnam|vi[eệ]t\s+nam|ai\s+talent|new\s+grad|fresher)\b",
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

WORLDWIDE_RE = re.compile(
    r"\b(worldwide|anywhere(?:\s+in\s+the\s+world)?|global(?:ly)?|remote\s+only|everywhere|international|all\s+countries)\b",
    re.I,
)
VIETNAM_RE = re.compile(
    r"\b(vietnam|vi[eệ]t\s*nam|hanoi|ha\s+noi|ho\s+chi\s+minh|hcmc|saigon|da\s+nang)\b",
    re.I,
)
APAC_RE = re.compile(
    r"\b(apac|asia(?:-pacific)?|vietnam|vi[eệ]t\s*nam|singapore|australia|new\s+zealand|"
    r"japan|tokyo|korea|seoul|taiwan|china|hong\s+kong|india|philippines|indonesia|"
    r"malaysia|thailand|sydney|melbourne|bangalore|bengaluru|sea|southeast\s+asia)\b",
    re.I,
)
EUROPE_RE = re.compile(
    r"\b(europe(?:an)?|emea|eu|uk|united\s+kingdom|britain|england|scotland|ireland|dublin|"
    r"germany|deutschland|berlin|munich|m[uü]nchen|hamburg|frankfurt|stuttgart|cologne|k[oö]ln|"
    r"homeoffice|france|paris|lyon|spain|madrid|barcelona|poland|warsaw|krakow|netherlands|"
    r"amsterdam|austria|vienna|switzerland|zurich|sweden|stockholm|norway|denmark|finland|"
    r"portugal|lisbon|italy|milan|rome|belgium|czech|prague|romania|bucharest|estonia|ukraine|greece|hungary)\b",
    re.I,
)
US_NA_RE = re.compile(
    r"\b(usa|u\.s\.a?\.?|united\s+states|us\s+only|us\s+remote|remote\s*[-–—]\s*us|remote\s+in\s+us|"
    r"canada|toronto|vancouver|montreal|ottawa|north\s+america|americas|new\s+york|san\s+francisco|"
    r"seattle|austin|boston|chicago|los\s+angeles|bay\s+area|silicon\s+valley|washington\s+d\.?c\.?|"
    r"california|texas|florida|massachusetts|virginia|colorado|georgia|illinois|new\s+jersey)\b",
    re.I,
)
US_STATE_RE = re.compile(
    r"(?:,\s*|\bRemote\s*[-–(]\s*)(AL|AK|AZ|AR|CA|CO|CT|DE|FL|GA|HI|ID|IL|IN|IA|KS|KY|LA|ME|MD|MA|MI|MN|MS|MO|MT|NE|NV|NH|NJ|NM|NY|NC|ND|OH|OK|OR|PA|RI|SC|SD|TN|TX|UT|VT|VA|WA|WV|WI|WY|DC)\b"
)
# Viết tắt chỉ đúng khi viết hoa: "us" thường là đại từ
US_SHORT_RE = re.compile(r"\b(?:US|U\.S\.|AMER|NYC|SF)(?!\w)")
LATAM_RE = re.compile(
    r"\b(latam|latin\s+america|south\s+america|brazil|brasil|mexico|m[eé]xico|argentina|"
    r"colombia|chile|peru|per[uú]|uruguay|ecuador|costa\s+rica|panama|venezuela)\b",
    re.I,
)

KEEP_QUERY_KEYS = {"id", "job_id", "gh_jid", "jid", "posting", "position"}

NON_EN_TITLE_RE = re.compile(
    r"(?:\b(?:desarrollador(?:/a)?|ingeniero(?:/a)?|remoto|architekt(?:in)?|praktikum|praktikant(?:in)?|"
    r"werkstudent(?:in)?|entwickler(?:in)?|vertrieb\w*|berater(?:in)?|sachbearbeiter|d[eé]veloppeur|"
    r"ing[eé]nieur|mobiles\s+arbeiten|homeoffice|agentes\s+ia|para\s+empresa|desde\s+casa)\b|"
    r"\(\s*(?:m\s*[/|]\s*w\s*[/|]\s*d|w\s*[/|]\s*m\s*[/|]\s*d|f\s*[/|]\s*m\s*[/|]\s*d|gn|all\s+genders)\s*\)|"
    r"[\u4e00-\u9fff\u3040-\u30ff\uac00-\ud7af])",
    re.I,
)
NON_EN_DESC_RE = re.compile(
    r"\b(somos\s+una?\s+empresa|buscamos\s+un|nuestro\s+equipo|requisitos\s+m[ií]nimos|corr[ií]a\s+el\s+a[nñ]o|"
    r"[uü]ber\s+uns|deine\s+aufgaben|wir\s+suchen|ihr\s+profil|nous\s+recherchons|votre\s+profil|poste\s+bas[eé])\b",
    re.I,
)
SCAM_JOB_RE = re.compile(
    r"\b(upfront\s+fee|registration\s+fee|training\s+fee|send\s+money|wire\s+transfer|crypto\s+deposit|"
    r"gift\s+card|pay\s+to\s+apply|guaranteed\s+income|mlm|pyramid\s+scheme|check\s+cashing|"
    r"telegram\s+(?:interview|recruiter|only)|whatsapp\s+(?:interview|recruiter|only)|cashapp|venmo\s+payment)\b",
    re.I,
)
SHORTENER_DOMAINS = {
    "bit.ly",
    "tinyurl.com",
    "t.co",
    "goo.gl",
    "ow.ly",
    "is.gd",
    "rb.gy",
    "cutt.ly",
    "shorturl.at",
}
VERIFIED_ATS_HOST_SUFFIXES = (
    "greenhouse.io",
    "smartrecruiters.com",
    "ashbyhq.com",
    "lever.co",
    "myworkdayjobs.com",
    "workday.com",
    "icims.com",
    "bamboohr.com",
    "breezy.hr",
    "recruitee.com",
    "rippling.com",
    "careers.google.com",
    "careers.microsoft.com",
    "amazon.jobs",
    "metacareers.com",
    "apple.com",
    "stripe.com",
    "careers.datadoghq.com",
    "careers.airbnb.com",
)
BAD_CHARS_RE = re.compile(r"[\ufffd\u0000-\u0008\u000b\u000c\u000e-\u001f\u200b-\u200d\ufeff]")
US_CITIZEN_RE = re.compile(r"\b(u\.?s\.?\s+citizenship|u\.?s\.?\s+citizen\s+only|security\s+clearance)\b", re.I)
NO_SPONSOR_RE = re.compile(r"\b(does\s+not\s+offer\s+sponsorship|no\s+(?:visa\s+)?sponsorship|without\s+(?:visa\s+)?sponsorship)\b", re.I)
US_ONLY_AUTH_RE = re.compile(
    r"\b(u\.?s\.?\s+only|united\s+states\s+only|remote\s*[-–—(]\s*u\.?s\.?\s+only|"
    r"u\.?s\.?\s+work\s+authorization|authorized\s+to\s+work\s+in\s+the\s+u\.?s\.?|must\s+reside\s+in\s+the\s+u\.?s\.?)\b",
    re.I,
)


def detect_work_auth(location_text: str, description: str, existing: str = "") -> str:
    if existing:
        return existing
    haystack = f"{location_text} {description}"
    if US_CITIZEN_RE.search(haystack):
        return "Yêu cầu Quốc tịch Mỹ"
    if NO_SPONSOR_RE.search(haystack):
        return "Không hỗ trợ Visa"
    if US_ONLY_AUTH_RE.search(haystack):
        return "Chỉ tuyển tại Mỹ (US Only)"
    return ""


def is_safe_job_url(url: str) -> bool:
    if not url or not url.startswith("https://"):
        return False
    host = extract_domain(url)
    if not host or "." not in host or host in SHORTENER_DOMAINS:
        return False
    return True


def detect_trust_tier(source: str, domain: str) -> str:
    if source in {"Vietnam/APAC ATS", "Remote-First ATS"}:
        return "verified_ats"
    host = (domain or "").lower()
    for suffix in VERIFIED_ATS_HOST_SUFFIXES:
        if host == suffix or host.endswith("." + suffix):
            return "verified_ats"
    return "curated_board"


def clean_text(raw: str) -> str:
    if not raw:
        return ""
    text = html.unescape(str(raw))
    text = BAD_CHARS_RE.sub(" ", text)
    return WS_RE.sub(" ", text).strip()


def fetch_text(url: str, timeout: int = 18, accept: str = "application/json,application/xml,text/xml,*/*") -> str:
    req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT, "Accept": accept})
    with urllib.request.urlopen(req, timeout=timeout) as resp:
        return resp.read().decode("utf-8", errors="replace")


def fetch_json(url: str, timeout: int = 18) -> dict | list:
    return json.loads(fetch_text(url, timeout=timeout, accept="application/json"))


def strip_html(raw_html: str, max_len: int = 240) -> str:
    if not raw_html:
        return ""
    # Một số nguồn mã hóa thẻ hai lần (&lt;p&gt;), phải giải mã trước khi bỏ thẻ
    text = HTML_TAG_RE.sub(" ", html.unescape(html.unescape(str(raw_html))))
    text = clean_text(text)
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


def normalize_url_key(url: str) -> str:
    parsed = urlparse(url.strip())
    scheme = (parsed.scheme or "https").lower()
    netloc = parsed.netloc.lower()
    if netloc.startswith("www."):
        netloc = netloc[4:]
    path = parsed.path.rstrip("/") or "/"
    kept_params = [
        (k.lower(), v)
        for k, v in parse_qsl(parsed.query, keep_blank_values=False)
        if k.lower() in KEEP_QUERY_KEYS
    ]
    kept_params.sort()
    query = urlencode(kept_params)
    return urlunparse((scheme, netloc, path, "", query, ""))


def stable_live_id(url: str) -> str:
    digest = hashlib.sha1(normalize_url_key(url).encode("utf-8")).hexdigest()[:12]
    return f"live-{digest}"


def normalize_pair_part(text: str) -> str:
    return ALNUM_RE.sub(" ", (text or "").lower()).strip()


def is_tech_job(title: str, category: str = "", raw_tags: list[str] | None = None) -> bool:
    title_str = clean_text(title or "")
    if not title_str:
        return False
    if NON_EN_TITLE_RE.search(title_str):
        return False
    # Reject obvious non-tech roles unless title clearly states an engineering/dev role
    if NON_TECH_REJECT_RE.search(title_str) and not STRICT_TECH_TITLE_RE.search(title_str):
        return False
    haystack = f"{title_str} {category} {' '.join(raw_tags or [])}"
    if TECH_POSITIVE_RE.search(haystack):
        return True
    for _, pattern in TECH_TAG_RULES:
        if pattern.search(title_str):
            return True
    return False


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
    raw = (location_text or "").strip()
    loc = raw.lower()
    if not loc or loc == "remote":
        # Tin chỉ ghi "Remote": không được hứa là nhận người khắp nơi
        return "Unclear"
    if WORLDWIDE_RE.search(loc):
        return "Worldwide"
    if VIETNAM_RE.search(loc):
        return "Vietnam"
    if APAC_RE.search(loc):
        return "APAC"
    if EUROPE_RE.search(loc):
        return "Europe/UK"
    if US_NA_RE.search(loc) or US_STATE_RE.search(raw) or US_SHORT_RE.search(raw):
        return "US/NA"
    if LATAM_RE.search(loc):
        return "LATAM"
    return "Other"


def compute_job_tags(
    title: str,
    description: str,
    raw_tags: list[str],
    level: str,
    role_focus: str,
    region: str,
    location_text: str = "",
) -> list[str]:
    haystack = f"{title} {description} {' '.join(raw_tags)}"
    tags: list[str] = []
    if role_focus == "Fullstack":
        tags.append("Fullstack")
    if level in {"Intern", "Junior"}:
        tags.append(level)
    if region == "Vietnam" or VIETNAM_RE.search(f"{location_text} {title}"):
        tags.append("Vietnam")
    if region in {"Worldwide", "APAC"}:
        tags.append(region)
    for tag, pattern in TECH_TAG_RULES:
        if pattern.search(haystack) and tag not in tags:
            tags.append(tag)
    return tags


def parse_iso_ts(iso_str: str) -> int:
    try:
        clean = iso_str.strip().replace("Z", "+00:00")
        dt = datetime.fromisoformat(clean)
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        return int(dt.timestamp())
    except Exception:
        return 0


def parse_rfc2822_ts(date_str: str) -> int:
    try:
        dt = parsedate_to_datetime(date_str)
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
    now_year = datetime.now(timezone.utc).year
    candidate_years = [now_year + 1, now_year]
    raw = None
    last_err = None

    for yr in candidate_years:
        url = f"https://raw.githubusercontent.com/SimplifyJobs/Summer{yr}-Internships/dev/.github/scripts/listings.json"
        try:
            data = fetch_json(url, timeout=20)
            if isinstance(data, list) and len(data) > 0:
                raw = data
                break
        except Exception as exc:
            last_err = str(exc)

    if raw is None:
        return [], last_err or "Could not fetch SimplifyJobs listings"

    allowed_cats = {"Software", "Data Science, AI & Machine Learning", "Product Management", "Hardware", "Quant"}
    active = [
        item
        for item in raw
        if item.get("active") and item.get("is_visible") and item.get("url") and item.get("category") in allowed_cats
    ]

    def priority_key(it: dict) -> tuple[int, int, int, int]:
        locs = " ".join(it.get("locations") or []).lower()
        spons = str(it.get("sponsorship") or "").lower()
        is_remote = 1 if "remote" in locs else 0
        no_us_lock = 0 if ("does not offer" in spons or "u.s. citizenship" in spons) else 1
        is_sw = 1 if it.get("category") == "Software" else 0
        ts = int(it.get("date_posted") or it.get("date_updated") or 0)
        return (is_remote, no_us_lock, is_sw, ts)

    active.sort(key=priority_key, reverse=True)

    jobs: list[dict] = []
    for it in active[:60]:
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
        sponsorship = str(it.get("sponsorship") or "").strip()

        work_auth = ""
        spons_lower = sponsorship.lower()
        if "u.s. citizenship" in spons_lower:
            work_auth = "Yêu cầu Quốc tịch Mỹ"
        elif "does not offer" in spons_lower:
            work_auth = "Không hỗ trợ Visa"

        desc_parts = [f"Chương trình thực tập {terms}".strip()]
        if it.get("category"):
            desc_parts.append(f"Mảng: {it['category']}")
        if work_auth:
            desc_parts.append(work_auth)
        elif sponsorship and sponsorship != "Other":
            desc_parts.append(f"Sponsorship: {sponsorship}")
        description = " • ".join(desc_parts)

        ts = int(it.get("date_posted") or it.get("date_updated") or 0)
        level = "Intern"
        role_focus = detect_role_focus(title, str(it.get("category", "")), [])
        region = detect_region(location_text)
        tags = compute_job_tags(
            title,
            description,
            [str(it.get("category", ""))],
            level,
            role_focus,
            region,
            location_text,
        )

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
                "workAuth": work_auth,
                "publishedAt": ts_to_iso(ts),
                "publishedTs": ts,
                "description": description,
                "tags": tags,
            }
        )
    return jobs, None


def fetch_simplify_new_grad() -> tuple[list[dict], str | None]:
    url = "https://raw.githubusercontent.com/SimplifyJobs/New-Grad-Positions/dev/.github/scripts/listings.json"
    try:
        raw = fetch_json(url, timeout=22)
    except Exception as exc:
        return [], str(exc)

    if not isinstance(raw, list):
        return [], "Unexpected JSON structure"

    allowed_cats = {
        "Software",
        "Software Engineering",
        "AI/ML/Data",
        "Data Science, AI & Machine Learning",
        "Product Management",
        "Hardware",
        "Quant",
        "Quantitative Finance",
    }
    now_ts = int(datetime.now(timezone.utc).timestamp())
    cutoff_ts = now_ts - MAX_SIMPLIFY_AGE_DAYS * 86400

    active: list[dict] = []
    for item in raw:
        if not (item.get("active") and item.get("is_visible") and item.get("url")):
            continue
        cat = str(item.get("category") or "")
        title = str(item.get("title") or "")
        if cat not in allowed_cats and not is_tech_job(title, cat, [cat]):
            continue
        if not is_tech_job(title, cat, [cat]):
            continue
        ts = int(item.get("date_posted") or item.get("date_updated") or 0)
        if ts > 0 and ts < cutoff_ts:
            continue
        active.append(item)

    def priority_key(it: dict) -> tuple[int, int, int, int]:
        locs = " ".join(it.get("locations") or []).lower()
        spons = str(it.get("sponsorship") or "").lower()
        is_remote_or_apac = 1 if ("remote" in locs or APAC_RE.search(locs) or VIETNAM_RE.search(locs)) else 0
        no_us_lock = 0 if ("does not offer" in spons or "u.s. citizenship" in spons) else 1
        is_sw = 1 if "software" in str(it.get("category") or "").lower() else 0
        ts = int(it.get("date_posted") or it.get("date_updated") or 0)
        return (is_remote_or_apac, no_us_lock, is_sw, ts)

    active.sort(key=priority_key, reverse=True)

    jobs: list[dict] = []
    for it in active[:60]:
        job_url = str(it.get("url", "")).strip()
        if not job_url.startswith(("http://", "https://")):
            continue
        title = str(it.get("title", "")).strip()
        company = str(it.get("company_name", "")).strip()
        locs = [str(x).strip() for x in (it.get("locations") or []) if str(x).strip()]
        location_text = ", ".join(locs[:3]) if locs else "Remote / Check listing"
        if len(locs) > 3:
            location_text += f" (+{len(locs) - 3})"
        sponsorship = str(it.get("sponsorship") or "").strip()

        work_auth = ""
        spons_lower = sponsorship.lower()
        if "u.s. citizenship" in spons_lower:
            work_auth = "Yêu cầu Quốc tịch Mỹ"
        elif "does not offer" in spons_lower:
            work_auth = "Không hỗ trợ Visa"

        desc_parts = ["Vị trí New Grad / Junior Tech"]
        if it.get("category"):
            desc_parts.append(f"Mảng: {it['category']}")
        if work_auth:
            desc_parts.append(work_auth)
        elif sponsorship and sponsorship != "Other":
            desc_parts.append(f"Sponsorship: {sponsorship}")
        description = " • ".join(desc_parts)

        ts = int(it.get("date_posted") or it.get("date_updated") or 0)
        level = "Junior"
        role_focus = detect_role_focus(title, str(it.get("category", "")), [])
        region = detect_region(location_text)
        tags = compute_job_tags(
            title,
            description,
            [str(it.get("category", "")), "New Grad"],
            level,
            role_focus,
            region,
            location_text,
        )

        jobs.append(
            {
                "source": "SimplifyNewGrad",
                "title": title,
                "company": company,
                "url": job_url,
                "domain": extract_domain(job_url),
                "location": location_text,
                "region": region,
                "level": level,
                "roleFocus": role_focus,
                "employmentType": "Full Time (New Grad)",
                "salary": "",
                "workAuth": work_auth,
                "publishedAt": ts_to_iso(ts),
                "publishedTs": ts,
                "description": description,
                "tags": tags,
            }
        )
    return jobs, None


def fetch_vn_apac_ats() -> tuple[list[dict], str | None]:
    """Fetch real Vietnam & APAC engineering/internship roles from public Greenhouse & SmartRecruiters boards."""
    gh_boards = [
        ("opswat", "OPSWAT", 18, False),
        ("axon", "Axon", 18, False),
        ("worldquant", "WorldQuant", 12, False),
        ("agoda", "Agoda", 18, False),
    ]
    sr_boards = [
        ("BoschGroup", "Bosch Vietnam", "https://api.smartrecruiters.com/v1/companies/BoschGroup/postings?q=Vietnam&limit=40", 18),
        ("RenesasElectronics", "Renesas Vietnam", "https://api.smartrecruiters.com/v1/companies/RenesasElectronics/postings?q=Vietnam&limit=25", 14),
        ("Grab", "Grab", "https://api.smartrecruiters.com/v1/companies/Grab/postings?limit=40", 12),
    ]

    jobs: list[dict] = []
    errors: list[str] = []

    def fetch_gh_one(slug: str, company_label: str, limit: int, allow_global: bool) -> list[dict]:
        raw = fetch_json(f"https://boards-api.greenhouse.io/v1/boards/{slug}/jobs", timeout=18)
        out: list[dict] = []
        for it in raw.get("jobs", []):
            title = clean_text(str(it.get("title") or ""))
            loc_obj = it.get("location")
            location_text = clean_text(loc_obj.get("name", "") if isinstance(loc_obj, dict) else str(loc_obj or ""))
            if not title or not location_text:
                continue
            region = detect_region(location_text)
            if region not in {"Vietnam", "APAC"} and not (allow_global and region == "Worldwide"):
                continue
            if not is_tech_job(title, "", []):
                continue
            job_url = str(it.get("absolute_url") or "").strip()
            if not job_url.startswith(("http://", "https://")):
                continue
            ts = parse_iso_ts(str(it.get("updated_at") or it.get("first_published") or ""))
            level = detect_level(title)
            role_focus = detect_role_focus(title, "", [])
            desc = f"Tuyển dụng trực tiếp tại {company_label} ({location_text}) — Mảng {role_focus}."
            tags = compute_job_tags(title, desc, [company_label, role_focus], level, role_focus, region, location_text)
            out.append(
                {
                    "source": "Vietnam/APAC ATS",
                    "title": title,
                    "company": company_label,
                    "url": job_url,
                    "domain": extract_domain(job_url),
                    "location": location_text,
                    "region": region,
                    "level": level,
                    "roleFocus": role_focus,
                    "employmentType": "Internship" if level == "Intern" else "Full Time",
                    "salary": "",
                    "workAuth": "",
                    "publishedAt": ts_to_iso(ts),
                    "publishedTs": ts,
                    "description": desc,
                    "tags": tags,
                }
            )
        out.sort(
            key=lambda j: (
                1 if j["region"] == "Vietnam" else 0,
                1 if j["level"] in {"Intern", "Junior"} else 0,
                j["publishedTs"],
            ),
            reverse=True,
        )
        return out[:limit]

    def fetch_sr_one(identifier: str, company_label: str, url: str, limit: int) -> list[dict]:
        raw = fetch_json(url, timeout=18)
        out: list[dict] = []
        for it in raw.get("content", []):
            title = clean_text(str(it.get("name") or ""))
            pid = str(it.get("id") or "").strip()
            if not title or not pid:
                continue
            loc = it.get("location") if isinstance(it.get("location"), dict) else {}
            city = str(loc.get("city") or "").strip()
            country = str(loc.get("country") or "").strip().lower()
            full_loc = clean_text(str(loc.get("fullLocation") or ""))
            if country == "vn":
                location_text = f"{city}, Vietnam" if city else "Vietnam"
            elif full_loc:
                location_text = full_loc.replace(", ,", ",")
            else:
                location_text = f"{city} {country.upper()}".strip() or "APAC"

            region = "Vietnam" if country == "vn" else detect_region(location_text)
            if region not in {"Vietnam", "APAC", "Worldwide"}:
                continue

            exp_label = str((it.get("experienceLevel") or {}).get("label") or "")
            dept_label = str((it.get("department") or {}).get("label") or "")
            emp_label = str((it.get("typeOfEmployment") or {}).get("label") or "Full Time")
            if not is_tech_job(title, dept_label, [dept_label]):
                continue

            comp_id = str((it.get("company") or {}).get("identifier") or identifier)
            job_url = f"https://jobs.smartrecruiters.com/{comp_id}/{pid}"
            ts = parse_iso_ts(str(it.get("releasedDate") or ""))
            level = detect_level(title, [exp_label])
            role_focus = detect_role_focus(title, dept_label, [dept_label])
            desc_parts = [f"Tuyển trực tiếp tại {company_label} ({location_text})"]
            if exp_label:
                desc_parts.append(f"Cấp bậc: {exp_label}")
            if dept_label:
                desc_parts.append(f"Bộ phận: {dept_label}")
            desc = " • ".join(desc_parts)
            tags = compute_job_tags(title, desc, [dept_label, exp_label, role_focus], level, role_focus, region, location_text)

            out.append(
                {
                    "source": "Vietnam/APAC ATS",
                    "title": title,
                    "company": company_label,
                    "url": job_url,
                    "domain": "jobs.smartrecruiters.com",
                    "location": location_text,
                    "region": region,
                    "level": level,
                    "roleFocus": role_focus,
                    "employmentType": "Internship" if level == "Intern" else emp_label,
                    "salary": "",
                    "workAuth": "",
                    "publishedAt": ts_to_iso(ts),
                    "publishedTs": ts,
                    "description": desc,
                    "tags": tags,
                }
            )
        out.sort(
            key=lambda j: (
                1 if j["region"] == "Vietnam" else 0,
                1 if j["level"] in {"Intern", "Junior"} else 0,
                j["publishedTs"],
            ),
            reverse=True,
        )
        return out[:limit]

    with ThreadPoolExecutor(max_workers=7) as pool:
        futs = []
        for slug, label, lim, allow_g in gh_boards:
            futs.append((label, pool.submit(fetch_gh_one, slug, label, lim, allow_g)))
        for ident, label, url, lim in sr_boards:
            futs.append((label, pool.submit(fetch_sr_one, ident, label, url, lim)))
        for label, fut in futs:
            try:
                jobs.extend(fut.result())
            except Exception as exc:
                errors.append(f"{label}: {exc}")

    if not jobs and errors:
        return [], "; ".join(errors[:2])
    return jobs[:95], None


def fetch_remote_first_ats() -> tuple[list[dict], str | None]:
    """Fetch remote-first tech jobs (Worldwide/APAC) from public Greenhouse & Ashby boards."""
    gh_remote = [
        ("canonical", "Canonical", 20),
        ("gitlab", "GitLab", 16),
        ("grafanalabs", "Grafana Labs", 10),
    ]
    ashby_remote = [
        ("supabase", "Supabase", 12),
        ("posthog", "PostHog", 8),
        ("linear", "Linear", 8),
    ]

    jobs: list[dict] = []
    errors: list[str] = []

    def fetch_gh_remote(slug: str, company_label: str, limit: int) -> list[dict]:
        raw = fetch_json(f"https://boards-api.greenhouse.io/v1/boards/{slug}/jobs", timeout=18)
        out: list[dict] = []
        for it in raw.get("jobs", []):
            title = clean_text(str(it.get("title") or ""))
            loc_obj = it.get("location")
            location_text = clean_text(loc_obj.get("name", "") if isinstance(loc_obj, dict) else str(loc_obj or "")) or "Remote"
            if not title or not is_tech_job(title, "", []):
                continue
            loc_low = location_text.lower()
            region = detect_region(location_text)
            # Keep Remote Worldwide / APAC / Vietnam or explicitly global remote
            is_open_remote = region in {"Worldwide", "APAC", "Vietnam"} or (
                "remote" in loc_low and region not in {"US/NA", "Europe/UK"}
            )
            if not is_open_remote:
                continue
            job_url = str(it.get("absolute_url") or "").strip()
            if not job_url.startswith(("http://", "https://")):
                continue
            ts = parse_iso_ts(str(it.get("updated_at") or it.get("first_published") or ""))
            level = detect_level(title)
            role_focus = detect_role_focus(title, "", [])
            desc = f"Công ty Remote-First {company_label} ({location_text}) — Mảng {role_focus}."
            tags = compute_job_tags(title, desc, [company_label, role_focus], level, role_focus, region, location_text)
            out.append(
                {
                    "source": "Remote-First ATS",
                    "title": title,
                    "company": company_label,
                    "url": job_url,
                    "domain": extract_domain(job_url),
                    "location": location_text,
                    "region": region,
                    "level": level,
                    "roleFocus": role_focus,
                    "employmentType": "Internship" if level == "Intern" else "Full Time",
                    "salary": "",
                    "workAuth": "",
                    "publishedAt": ts_to_iso(ts),
                    "publishedTs": ts,
                    "description": desc,
                    "tags": tags,
                }
            )
        out.sort(
            key=lambda j: (
                1 if j["level"] in {"Intern", "Junior"} else 0,
                1 if j["region"] in {"Vietnam", "APAC", "Worldwide"} else 0,
                j["publishedTs"],
            ),
            reverse=True,
        )
        return out[:limit]

    def fetch_ashby_remote(slug: str, company_label: str, limit: int) -> list[dict]:
        raw = fetch_json(f"https://api.ashbyhq.com/posting-api/job-board/{slug}", timeout=18)
        out: list[dict] = []
        for it in raw.get("jobs", []):
            if it.get("isListed") is False:
                continue
            title = clean_text(str(it.get("title") or ""))
            dept = clean_text(str(it.get("department") or ""))
            team = clean_text(str(it.get("team") or ""))
            if not title or not is_tech_job(title, f"{dept} {team}", [dept, team]):
                continue
            location_text = clean_text(str(it.get("location") or "")) or "Remote"
            is_remote = bool(it.get("isRemote")) or "remote" in location_text.lower()
            region = detect_region(location_text)
            if not is_remote and region not in {"Vietnam", "APAC", "Worldwide"}:
                continue
            job_url = str(it.get("jobUrl") or it.get("applyUrl") or "").strip()
            if not job_url.startswith(("http://", "https://")):
                continue
            ts = parse_iso_ts(str(it.get("publishedAt") or ""))
            level = detect_level(title)
            role_focus = detect_role_focus(title, f"{dept} {team}", [dept, team])
            plain = strip_html(str(it.get("descriptionPlain") or ""), max_len=220)
            desc = plain or f"Công ty Remote-First {company_label} ({location_text}) — {dept or role_focus}."
            tags = compute_job_tags(title, desc, [dept, team, role_focus], level, role_focus, region, location_text)
            emp_type = str(it.get("employmentType") or "Full Time").replace("FullTime", "Full Time")
            out.append(
                {
                    "source": "Remote-First ATS",
                    "title": title,
                    "company": company_label,
                    "url": job_url,
                    "domain": extract_domain(job_url),
                    "location": location_text,
                    "region": region,
                    "level": level,
                    "roleFocus": role_focus,
                    "employmentType": "Internship" if level == "Intern" else emp_type,
                    "salary": "",
                    "workAuth": "",
                    "publishedAt": ts_to_iso(ts),
                    "publishedTs": ts,
                    "description": desc,
                    "tags": tags,
                }
            )
        out.sort(
            key=lambda j: (
                1 if j["region"] in {"Vietnam", "APAC", "Worldwide"} else 0,
                1 if j["level"] in {"Intern", "Junior"} else 0,
                j["publishedTs"],
            ),
            reverse=True,
        )
        return out[:limit]

    with ThreadPoolExecutor(max_workers=6) as pool:
        futs = []
        for slug, label, lim in gh_remote:
            futs.append((label, pool.submit(fetch_gh_remote, slug, label, lim)))
        for slug, label, lim in ashby_remote:
            futs.append((label, pool.submit(fetch_ashby_remote, slug, label, lim)))
        for label, fut in futs:
            try:
                jobs.extend(fut.result())
            except Exception as exc:
                errors.append(f"{label}: {exc}")

    if not jobs and errors:
        return [], "; ".join(errors[:2])
    return jobs[:65], None


def fetch_workingnomads() -> tuple[list[dict], str | None]:
    url = "https://www.workingnomads.com/api/exposed_jobs/"
    try:
        raw = fetch_json(url, timeout=20)
    except Exception as exc:
        return [], str(exc)

    if not isinstance(raw, list):
        return [], "Unexpected JSON structure"

    jobs: list[dict] = []
    for it in raw:
        if not isinstance(it, dict):
            continue
        job_url = str(it.get("url") or "").strip()
        if not job_url.startswith(("http://", "https://")):
            continue
        title = clean_text(str(it.get("title") or ""))
        company = clean_text(str(it.get("company_name") or ""))
        cat = clean_text(str(it.get("category_name") or ""))
        raw_tags = [t.strip() for t in str(it.get("tags") or "").split(",") if t.strip()]
        if not is_tech_job(title, cat, raw_tags):
            continue

        location_text = clean_text(str(it.get("location") or "")) or "Remote"
        description = strip_html(str(it.get("description") or ""))
        ts = parse_iso_ts(str(it.get("pub_date") or ""))
        level = detect_level(title, raw_tags)
        role_focus = detect_role_focus(title, cat, raw_tags)
        region = detect_region(location_text)
        tags = compute_job_tags(title, description, raw_tags, level, role_focus, region, location_text)

        jobs.append(
            {
                "source": "WorkingNomads",
                "title": title,
                "company": company or "WorkingNomads",
                "url": job_url,
                "domain": extract_domain(job_url),
                "location": location_text,
                "region": region,
                "level": level,
                "roleFocus": role_focus,
                "employmentType": "Full Time",
                "salary": "",
                "workAuth": "",
                "publishedAt": ts_to_iso(ts),
                "publishedTs": ts,
                "description": description,
                "tags": tags,
            }
        )
    jobs.sort(
        key=lambda j: (
            1 if j["region"] in {"Vietnam", "APAC", "Worldwide"} else 0,
            j["publishedTs"],
        ),
        reverse=True,
    )
    return jobs[:35], None


def fetch_jobicy() -> tuple[list[dict], str | None]:
    url = "https://jobicy.com/api/v2/remote-jobs?count=60&industry=dev"
    try:
        raw = fetch_json(url, timeout=20)
    except Exception as exc:
        return [], str(exc)

    items = raw.get("jobs", []) if isinstance(raw, dict) else []
    jobs: list[dict] = []
    for it in items:
        job_url = str(it.get("url") or "").strip()
        if not job_url.startswith(("http://", "https://")):
            continue
        title = html.unescape(str(it.get("jobTitle") or "").strip())
        company = html.unescape(str(it.get("companyName") or "").strip())
        industries = [html.unescape(str(x)) for x in (it.get("jobIndustry") or []) if str(x).strip()]
        if not is_tech_job(title, " ".join(industries), industries):
            continue

        geo = html.unescape(str(it.get("jobGeo") or "").strip()) or "Remote"
        if geo.lower() in {"anywhere", "worldwide", "anywhere in the world"}:
            geo = "Worldwide"
        job_level_raw = str(it.get("jobLevel") or "").strip()
        job_types = [str(x).strip() for x in (it.get("jobType") or []) if str(x).strip()]
        description = strip_html(str(it.get("jobExcerpt") or it.get("jobDescription") or ""))
        ts = parse_iso_ts(str(it.get("pubDate") or ""))

        salary_str = ""
        min_sal = it.get("salaryMin")
        max_sal = it.get("salaryMax")
        cur = str(it.get("salaryCurrency") or "USD").strip()
        try:
            if min_sal and max_sal and float(min_sal) > 0 and float(max_sal) > 0:
                salary_str = f"{cur} {int(float(min_sal)):,} - {int(float(max_sal)):,}"
            elif min_sal and float(min_sal) > 0:
                salary_str = f"From {cur} {int(float(min_sal)):,}"
        except Exception:
            salary_str = ""

        level = detect_level(title, [job_level_raw] + job_types)
        role_focus = detect_role_focus(title, " ".join(industries), industries)
        region = detect_region(geo)
        tags = compute_job_tags(title, description, industries, level, role_focus, region, geo)

        jobs.append(
            {
                "source": "Jobicy",
                "title": title,
                "company": company,
                "url": job_url,
                "domain": extract_domain(job_url),
                "location": geo,
                "region": region,
                "level": level,
                "roleFocus": role_focus,
                "employmentType": ", ".join(job_types) if job_types else "Full Time",
                "salary": salary_str,
                "workAuth": "",
                "publishedAt": ts_to_iso(ts),
                "publishedTs": ts,
                "description": description,
                "tags": tags,
            }
        )
    return jobs[:60], None


def fetch_remoteok() -> tuple[list[dict], str | None]:
    url = "https://remoteok.com/api"
    try:
        raw = fetch_json(url, timeout=20)
    except Exception as exc:
        return [], str(exc)

    if not isinstance(raw, list):
        return [], "Unexpected JSON structure"

    jobs: list[dict] = []
    for it in raw:
        if not isinstance(it, dict) or not it.get("position"):
            continue
        job_url = str(it.get("url") or it.get("apply_url") or "").strip()
        if not job_url.startswith(("http://", "https://")):
            continue
        title = html.unescape(str(it.get("position") or "").strip())
        company = html.unescape(str(it.get("company") or "").strip())
        raw_tags = [str(t).strip() for t in (it.get("tags") or []) if str(t).strip()]
        if not is_tech_job(title, "", raw_tags):
            continue

        location_text = html.unescape(str(it.get("location") or "").strip()) or "Remote"
        description = strip_html(str(it.get("description") or ""))
        ts = int(it.get("epoch") or 0) or parse_iso_ts(str(it.get("date") or ""))

        salary_str = ""
        min_sal = it.get("salary_min")
        max_sal = it.get("salary_max")
        try:
            if min_sal and max_sal and int(min_sal) > 0 and int(max_sal) > 0:
                salary_str = f"USD {int(min_sal):,} - {int(max_sal):,}"
            elif min_sal and int(min_sal) > 0:
                salary_str = f"From USD {int(min_sal):,}"
        except Exception:
            salary_str = ""

        level = detect_level(title, raw_tags)
        role_focus = detect_role_focus(title, "", raw_tags)
        region = detect_region(location_text)
        tags = compute_job_tags(title, description, raw_tags, level, role_focus, region, location_text)

        jobs.append(
            {
                "source": "RemoteOK",
                "title": title,
                "company": company,
                "url": job_url,
                "domain": extract_domain(job_url),
                "location": location_text,
                "region": region,
                "level": level,
                "roleFocus": role_focus,
                "employmentType": "Full Time",
                "salary": salary_str,
                "workAuth": "",
                "publishedAt": ts_to_iso(ts),
                "publishedTs": ts,
                "description": description,
                "tags": tags,
            }
        )
    return jobs[:65], None


def fetch_weworkremotely() -> tuple[list[dict], str | None]:
    url = "https://weworkremotely.com/categories/remote-programming-jobs.rss"
    try:
        xml_text = fetch_text(url, timeout=20, accept="application/rss+xml,application/xml,text/xml")
        root = ET.fromstring(xml_text)
    except Exception as exc:
        return [], str(exc)

    jobs: list[dict] = []
    for item in root.findall("./channel/item"):
        job_url = (item.findtext("link") or "").strip()
        if not job_url.startswith(("http://", "https://")):
            continue
        raw_title = html.unescape((item.findtext("title") or "").strip())
        if ":" in raw_title:
            company_part, title_part = raw_title.split(":", 1)
            company = company_part.strip()
            title = title_part.strip()
        else:
            company = "WeWorkRemotely"
            title = raw_title
        if not title:
            continue

        category = (item.findtext("category") or "Programming").strip()
        if not is_tech_job(title, category, [category]):
            continue

        raw_region = (item.findtext("region") or "").strip() or "Remote"
        if raw_region.lower() in {"anywhere in the world", "worldwide", "anywhere"}:
            raw_region = "Worldwide"
        description = strip_html(item.findtext("description") or "")
        ts = parse_rfc2822_ts((item.findtext("pubDate") or "").strip())

        level = detect_level(title)
        role_focus = detect_role_focus(title, category, [category])
        region = detect_region(raw_region)
        tags = compute_job_tags(title, description, [category], level, role_focus, region, raw_region)

        jobs.append(
            {
                "source": "WeWorkRemotely",
                "title": title,
                "company": company,
                "url": job_url,
                "domain": extract_domain(job_url),
                "location": raw_region,
                "region": region,
                "level": level,
                "roleFocus": role_focus,
                "employmentType": "Full Time",
                "salary": "",
                "workAuth": "",
                "publishedAt": ts_to_iso(ts),
                "publishedTs": ts,
                "description": description,
                "tags": tags,
            }
        )
    return jobs[:55], None


def fetch_remotive() -> tuple[list[dict], str | None]:
    tech_cats = {
        "Software Development",
        "Information Technology",
        "DevOps / Sysadmin",
        "Data",
        "QA",
        "Product",
        "Design",
    }
    raw_items: list[dict] = []
    last_err = None
    for url in (
        "https://remotive.com/api/remote-jobs?category=software-dev&limit=80",
        "https://remotive.com/api/remote-jobs?limit=80",
    ):
        try:
            raw = fetch_json(url, timeout=20)
            batch = raw.get("jobs", []) if isinstance(raw, dict) else []
            raw_items.extend(batch)
            if len(raw_items) >= 25:
                break
        except Exception as exc:
            last_err = str(exc)

    if not raw_items and last_err:
        return [], last_err

    jobs: list[dict] = []
    for it in raw_items:
        cat = str(it.get("category", ""))
        title = str(it.get("title", "")).strip()
        raw_tags = [str(t) for t in (it.get("tags") or []) if str(t).strip()]
        if cat not in tech_cats and not is_tech_job(title, cat, raw_tags):
            continue
        if not is_tech_job(title, cat, raw_tags):
            continue
        job_url = str(it.get("url", "")).strip()
        if not job_url.startswith(("http://", "https://")):
            continue
        company = str(it.get("company_name", "")).strip()
        location_text = str(it.get("candidate_required_location", "")).strip() or "Remote"
        description = strip_html(str(it.get("description", "")))
        ts = parse_iso_ts(str(it.get("publication_date", "")))
        level = detect_level(title)
        role_focus = detect_role_focus(title, cat, raw_tags)
        region = detect_region(location_text)
        tags = compute_job_tags(title, description, raw_tags, level, role_focus, region, location_text)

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
                "workAuth": "",
                "publishedAt": ts_to_iso(ts),
                "publishedTs": ts,
                "description": description,
                "tags": tags,
            }
        )
    return jobs[:55], None


def fetch_himalayas() -> tuple[list[dict], str | None]:
    raw_items: list[dict] = []
    last_err = None
    # Himalayas free API returns 20 items per page; paginate 4 pages for better tech yield
    for offset in (0, 20, 40, 60):
        url = f"https://himalayas.app/jobs/api?limit=20&offset={offset}"
        try:
            raw = fetch_json(url, timeout=18)
            batch = raw.get("jobs", []) if isinstance(raw, dict) else []
            if not batch:
                break
            raw_items.extend(batch)
        except Exception as exc:
            last_err = str(exc)
            break

    if not raw_items and last_err:
        return [], last_err

    jobs: list[dict] = []
    for it in raw_items:
        job_url = str(it.get("applicationLink") or it.get("guid") or "").strip()
        if not job_url.startswith(("http://", "https://")):
            continue
        title = str(it.get("title", "")).strip()
        company = str(it.get("companyName", "")).strip()
        raw_cats = [str(c) for c in (it.get("categories") or []) if str(c).strip()]
        if not is_tech_job(title, " ".join(raw_cats), raw_cats):
            continue

        locs = [str(x).strip() for x in (it.get("locationRestrictions") or []) if str(x).strip()]
        location_text = ", ".join(locs) if locs else "Worldwide"
        description = strip_html(str(it.get("excerpt") or it.get("description") or ""))

        salary_str = ""
        min_sal = it.get("minSalary")
        max_sal = it.get("maxSalary")
        cur = it.get("currency") or "USD"
        try:
            if min_sal and max_sal:
                salary_str = f"{cur} {int(float(min_sal)):,} - {int(float(max_sal)):,}"
            elif min_sal:
                salary_str = f"From {cur} {int(float(min_sal)):,}"
        except Exception:
            salary_str = ""

        ts = int(it.get("pubDate") or 0)
        seniority = [str(s) for s in (it.get("seniority") or [])]
        level = detect_level(title, seniority)
        role_focus = detect_role_focus(title, " ".join(raw_cats), raw_cats)
        region = detect_region(location_text)
        tags = compute_job_tags(title, description, raw_cats, level, role_focus, region, location_text)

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
                "workAuth": "",
                "publishedAt": ts_to_iso(ts),
                "publishedTs": ts,
                "description": description,
                "tags": tags,
            }
        )
    return jobs[:50], None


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
        if not is_tech_job(title, "", raw_tags):
            continue
        job_types = [str(t) for t in (it.get("job_types") or []) if str(t).strip()]
        description = strip_html(str(it.get("description", "")))
        ts = int(it.get("created_at") or 0)

        level = detect_level(title, job_types)
        role_focus = detect_role_focus(title, "", raw_tags)
        region = detect_region(location_text or "Europe")
        if region == "Other":
            region = "Europe/UK"
        tags = compute_job_tags(title, description, raw_tags, level, role_focus, region, location_text)

        jobs.append(
            {
                "source": "Arbeitnow",
                "title": title,
                "company": company,
                "url": job_url,
                "domain": extract_domain(job_url),
                "location": location_text or "Remote (Europe)",
                "region": region,
                "level": level,
                "roleFocus": role_focus,
                "employmentType": ", ".join(job_types) if job_types else "Full Time",
                "salary": "",
                "workAuth": "",
                "publishedAt": ts_to_iso(ts),
                "publishedTs": ts,
                "description": description,
                "tags": tags,
            }
        )
    return jobs[:40], None


def stable_news_id(url: str) -> str:
    digest = hashlib.sha1(normalize_url_key(url).encode("utf-8")).hexdigest()[:10]
    return f"news-{digest}"


def fetch_hiring_news() -> tuple[list[dict], list[dict]]:
    """Fetch curated tech hiring & market news from free public RSS/JSON feeds."""
    status: list[dict] = []
    all_items: list[dict] = []

    def fetch_itviec_rss() -> list[dict]:
        xml_text = fetch_text("https://itviec.com/blog/feed/", timeout=18, accept="application/rss+xml,application/xml,text/xml")
        root = ET.fromstring(xml_text)
        out: list[dict] = []
        for item in root.findall("./channel/item")[:10]:
            title = clean_text(item.findtext("title") or "")
            link = (item.findtext("link") or "").strip()
            if not title or not link.startswith(("http://", "https://")):
                continue
            summary = strip_html(item.findtext("description") or "", max_len=170)
            ts = parse_rfc2822_ts((item.findtext("pubDate") or "").strip())
            out.append(
                {
                    "title": title,
                    "url": link,
                    "source": "ITviec Blog",
                    "category": "Thị trường VN",
                    "publishedAt": ts_to_iso(ts),
                    "publishedTs": ts,
                    "summary": summary,
                }
            )
        return out[:4]

    def fetch_devto_career() -> list[dict]:
        out: list[dict] = []
        seen: set[str] = set()
        for url in (
            "https://dev.to/api/articles?tag=career&per_page=8&top=30",
            "https://dev.to/api/articles?tag=hiring&per_page=8&top=30",
        ):
            data = fetch_json(url, timeout=16)
            if not isinstance(data, list):
                continue
            for it in data:
                link = str(it.get("url") or "").strip()
                title = clean_text(str(it.get("title") or ""))
                if not title or not link.startswith(("http://", "https://")) or link in seen:
                    continue
                if int(it.get("positive_reactions_count") or 0) < 3:
                    continue
                summary = clean_text(str(it.get("description") or ""))[:170]
                if not NEWS_RELEVANT_RE.search(f"{title} {summary}"):
                    continue
                seen.add(link)
                ts = parse_iso_ts(str(it.get("published_at") or it.get("created_at") or ""))
                out.append(
                    {
                        "title": title,
                        "url": link,
                        "source": "Dev.to",
                        "category": "Kinh nghiệm & Career",
                        "publishedAt": ts_to_iso(ts),
                        "publishedTs": ts,
                        "summary": summary,
                    }
                )
        out.sort(key=lambda x: x["publishedTs"], reverse=True)
        return out[:3]

    def fetch_hn_hiring_news() -> list[dict]:
        url = "https://hn.algolia.com/api/v1/search_by_date?query=hiring&tags=story&hitsPerPage=18&numericFilters=points>25"
        data = fetch_json(url, timeout=16)
        out: list[dict] = []
        for hit in data.get("hits", []):
            title = clean_text(str(hit.get("title") or ""))
            oid = str(hit.get("objectID") or "").strip()
            link = str(hit.get("url") or "").strip() or (f"https://news.ycombinator.com/item?id={oid}" if oid else "")
            if not title or not link.startswith(("http://", "https://")):
                continue
            if not NEWS_RELEVANT_RE.search(title):
                continue
            pts = int(hit.get("points") or 0)
            comments = int(hit.get("num_comments") or 0)
            ts = parse_iso_ts(str(hit.get("created_at") or ""))
            out.append(
                {
                    "title": title,
                    "url": link,
                    "source": "Hacker News",
                    "category": "Global Tech",
                    "publishedAt": ts_to_iso(ts),
                    "publishedTs": ts,
                    "summary": f"{pts} điểm • {comments} bình luận thảo luận trên Hacker News.",
                }
            )
        out.sort(key=lambda x: x["publishedTs"], reverse=True)
        return out[:3]

    def fetch_tia_news() -> list[dict]:
        xml_text = fetch_text("https://www.techinasia.com/feed", timeout=18, accept="application/rss+xml,application/xml,text/xml")
        root = ET.fromstring(xml_text)
        out: list[dict] = []
        for item in root.findall("./channel/item")[:16]:
            title = clean_text(item.findtext("title") or "")
            link = (item.findtext("link") or "").strip()
            if not title or not link.startswith(("http://", "https://")):
                continue
            summary = strip_html(item.findtext("description") or "", max_len=170)
            if not NEWS_RELEVANT_RE.search(f"{title} {summary}"):
                continue
            ts = parse_rfc2822_ts((item.findtext("pubDate") or "").strip())
            out.append(
                {
                    "title": title,
                    "url": link,
                    "source": "Tech in Asia",
                    "category": "SEA / APAC",
                    "publishedAt": ts_to_iso(ts),
                    "publishedTs": ts,
                    "summary": summary,
                }
            )
        return out[:2]

    news_fetchers = [
        ("ITviec Blog", fetch_itviec_rss),
        ("Dev.to", fetch_devto_career),
        ("Hacker News", fetch_hn_hiring_news),
        ("Tech in Asia", fetch_tia_news),
    ]
    with ThreadPoolExecutor(max_workers=4) as pool:
        futs = [(name, pool.submit(fn)) for name, fn in news_fetchers]
        for name, fut in futs:
            try:
                items = fut.result()
                status.append({"name": name, "count": len(items), "error": None})
                all_items.extend(items)
            except Exception as exc:
                status.append({"name": name, "count": 0, "error": str(exc)})

    all_items.sort(
        key=lambda x: (
            1 if x["category"] == "Thị trường VN" else 0,
            x.get("publishedTs", 0),
        ),
        reverse=True,
    )
    seen_urls: set[str] = set()
    deduped_news: list[dict] = []
    for item in all_items:
        uk = normalize_url_key(item["url"])
        if uk in seen_urls:
            continue
        seen_urls.add(uk)
        item["id"] = stable_news_id(item["url"])
        deduped_news.append(item)
        if len(deduped_news) >= MAX_NEWS_ITEMS:
            break

    deduped_news.sort(key=lambda x: x.get("publishedTs", 0), reverse=True)
    return deduped_news, status


def build_live_dataset() -> dict:
    fetchers = [
        ("Vietnam/APAC ATS", fetch_vn_apac_ats),
        ("Remote-First ATS", fetch_remote_first_ats),
        ("SimplifyJobs", fetch_simplify_internships),
        ("SimplifyNewGrad", fetch_simplify_new_grad),
        ("Jobicy", fetch_jobicy),
        ("RemoteOK", fetch_remoteok),
        ("WeWorkRemotely", fetch_weworkremotely),
        ("WorkingNomads", fetch_workingnomads),
        ("Remotive", fetch_remotive),
        ("Himalayas", fetch_himalayas),
        ("Arbeitnow", fetch_arbeitnow),
    ]

    results_by_name: dict[str, tuple[list[dict], str | None]] = {}
    news_items: list[dict] = []
    news_status: list[dict] = []

    with ThreadPoolExecutor(max_workers=len(fetchers) + 1) as pool:
        future_map = {pool.submit(fn): name for name, fn in fetchers}
        news_future = pool.submit(fetch_hiring_news)
        for fut in as_completed(future_map):
            name = future_map[fut]
            try:
                results_by_name[name] = fut.result()
            except Exception as exc:
                results_by_name[name] = ([], str(exc))
        try:
            news_items, news_status = news_future.result()
        except Exception as exc:
            news_items, news_status = [], [{"name": "HiringNews", "count": 0, "error": str(exc)}]

    all_jobs: list[dict] = []
    source_status: list[dict] = []

    for name, _ in fetchers:
        items, err = results_by_name.get(name, ([], "No result"))
        source_status.append(
            {
                "name": name,
                "count": len(items),
                "error": err,
            }
        )
        all_jobs.extend(items)

    now_ts = int(datetime.now(timezone.utc).timestamp())
    standard_cutoff = now_ts - MAX_JOB_AGE_DAYS * 86400
    simplify_cutoff = now_ts - MAX_SIMPLIFY_AGE_DAYS * 86400

    # Sort newest first before deduping, boosting VN/APAC/Worldwide & no-US-lock & Intern/Junior
    all_jobs.sort(
        key=lambda j: (
            j.get("publishedTs", 0),
            2 if j.get("region") == "Vietnam" else (1 if j.get("region") in {"Worldwide", "APAC"} else 0),
            1 if not j.get("workAuth") else 0,
            1 if j.get("level") in {"Intern", "Junior"} else 0,
        ),
        reverse=True,
    )

    seen_urls: set[str] = set()
    seen_pairs: set[tuple[str, str]] = set()
    seen_ids: set[str] = set()
    deduped: list[dict] = []

    for job in all_jobs:
        job["title"] = clean_text(job.get("title", ""))
        job["company"] = clean_text(job.get("company", ""))
        job["location"] = clean_text(job.get("location", ""))
        job["description"] = clean_text(job.get("description", ""))
        job["workAuth"] = detect_work_auth(job["location"], job["description"], str(job.get("workAuth") or ""))
        if not job["title"] or NON_EN_TITLE_RE.search(job["title"]) or NON_EN_DESC_RE.search(job["description"]):
            continue
        if SCAM_JOB_RE.search(f"{job['title']} {job['description']}"):
            continue
        if not is_safe_job_url(job.get("url", "")):
            continue
        job["trustTier"] = detect_trust_tier(job.get("source", ""), job.get("domain", ""))

        # Freshness guard: skip expired postings
        pub_ts = int(job.get("publishedTs") or 0)
        is_simplify = job.get("source") in {"SimplifyJobs", "SimplifyNewGrad"}
        cutoff = simplify_cutoff if is_simplify else standard_cutoff
        if pub_ts > 0 and pub_ts < cutoff:
            continue

        url_key = normalize_url_key(job["url"])
        pair_key = (normalize_pair_part(job["company"]), normalize_pair_part(job["title"]))
        if url_key in seen_urls or (pair_key[0] and pair_key[1] and pair_key in seen_pairs):
            continue
        seen_urls.add(url_key)
        seen_pairs.add(pair_key)

        base_id = stable_live_id(job["url"])
        job_id = base_id
        suffix = 2
        while job_id in seen_ids:
            job_id = f"{base_id}-{suffix}"
            suffix += 1
        seen_ids.add(job_id)
        job["id"] = job_id
        deduped.append(job)

    # Balanced regional cap so US/NA never crowds out Vietnam, APAC, Worldwide & New Grad
    us_cap = int(MAX_TOTAL_JOBS * 0.42)
    final_jobs: list[dict] = []
    us_count = 0
    overflow_us: list[dict] = []
    for job in deduped:
        if len(final_jobs) >= MAX_TOTAL_JOBS:
            break
        if job.get("region") == "US/NA":
            if us_count < us_cap:
                final_jobs.append(job)
                us_count += 1
            else:
                overflow_us.append(job)
        else:
            final_jobs.append(job)
    if len(final_jobs) < MAX_TOTAL_JOBS and overflow_us:
        final_jobs.extend(overflow_us[: MAX_TOTAL_JOBS - len(final_jobs)])

    final_jobs.sort(
        key=lambda j: (
            j.get("publishedTs", 0),
            2 if j.get("region") == "Vietnam" else (1 if j.get("region") in {"Worldwide", "APAC"} else 0),
            1 if not j.get("workAuth") else 0,
        ),
        reverse=True,
    )
    for idx, job in enumerate(final_jobs, start=1):
        job["order"] = idx

    sources_summary: dict[str, int] = {}
    roles_summary: dict[str, int] = {}
    levels_summary: dict[str, int] = {}
    regions_summary: dict[str, int] = {}
    tag_counts: dict[str, int] = {}

    for job in final_jobs:
        sources_summary[job["source"]] = sources_summary.get(job["source"], 0) + 1
        roles_summary[job["roleFocus"]] = roles_summary.get(job["roleFocus"], 0) + 1
        levels_summary[job["level"]] = levels_summary.get(job["level"], 0) + 1
        regions_summary[job["region"]] = regions_summary.get(job["region"], 0) + 1
        for tag in job["tags"]:
            tag_counts[tag] = tag_counts.get(tag, 0) + 1

    ordered_tags = [t for t in ["Vietnam", "Intern", "Junior", "Fullstack", "Worldwide", "APAC"] if tag_counts.get(t)]
    for tag, _ in TECH_TAG_RULES:
        if tag not in ordered_tags and tag_counts.get(tag):
            ordered_tags.append(tag)

    return {
        "fetchedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "totalJobs": len(final_jobs),
        "sourceStatus": source_status,
        "sources": [{"name": k, "count": v} for k, v in sorted(sources_summary.items(), key=lambda x: -x[1])],
        "roles": [{"name": k, "count": v} for k, v in sorted(roles_summary.items(), key=lambda x: -x[1])],
        "levels": levels_summary,
        "regions": regions_summary,
        "availableTags": ordered_tags,
        "jobs": final_jobs,
        "hiringNews": news_items,
        "newsStatus": news_status,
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

    print(f"Fetched {dataset['totalJobs']} live tech jobs & {len(dataset.get('hiringNews', []))} hiring news items.")
    for src in dataset["sourceStatus"]:
        status = f"OK ({src['count']})" if not src["error"] else f"ERR ({src['error']})"
        print(f"  - {src['name']}: {status}")
    print(f"  Levels: {dataset['levels']}")
    print(f"  Regions: {dataset['regions']}")
    for ns in dataset.get("newsStatus", []):
        st = f"OK ({ns['count']})" if not ns["error"] else f"ERR ({ns['error']})"
        print(f"  - News/{ns['name']}: {st}")
    return 0 if dataset["totalJobs"] > 0 else 1


if __name__ == "__main__":
    raise SystemExit(main())
