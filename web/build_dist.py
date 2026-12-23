#!/usr/bin/env python3
"""Package clean static site assets from web/ into _site/ with safe CSS/JS minification."""

from __future__ import annotations

import argparse
import re
import shutil
import subprocess
import sys
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parent.parent
WEB_DIR = ROOT_DIR / "web"

STATIC_FILES = [
    "index.html",
    "404.html",
    "styles.css",
    "app.js",
    "theme.js",
    "cloud_sync.js",
    "supabase_config.js",
    "live_jobs.js",
    "live_jobs.json",
    "data.json",
    "data.js",
    "favicon.svg",
    "icon-192.png",
    "icon-512.png",
    "og-image.png",
    "manifest.webmanifest",
    "sw.js",
    "robots.txt",
    "sitemap.xml",
]

MINIFY_JS_FILES = [
    "app.js",
    "theme.js",
    "cloud_sync.js",
    "sw.js",
    "modules/trust_utils.js",
    "modules/saved_searches.js",
    "modules/insights_view.js",
    "modules/ad_text.js",
    "modules/next_steps.js",
    "modules/letters.js",
]

CSS_COMMENT_RE = re.compile(r"/\*[\s\S]*?\*/")
CSS_WS_RE = re.compile(r"\s+")


def minify_css(css: str) -> str:
    out = CSS_COMMENT_RE.sub("", css)
    out = CSS_WS_RE.sub(" ", out)
    out = re.sub(r"\s*([{};,>~])\s*", r"\1", out)
    # Giữ khoảng trắng trước dấu hai chấm: ".the :hover" khác ".the:hover"
    out = re.sub(r":\s+", ":", out)
    out = out.replace(";}", "}")
    # Preserve required spaces around + and - inside calc()
    out = re.sub(r"calc\(([^)]+)\)", lambda m: "calc(" + re.sub(r"\s*([+-])\s*", r" \1 ", m.group(1)).strip() + ")", out)
    return out.strip() + "\n"


def minify_js_safe(js: str) -> str:
    """Safe line-oriented JS minifier that strips comments & indentation without touching strings/regexes."""
    out_lines: list[str] = []
    in_block_comment = False
    in_template = False

    for raw_line in js.splitlines():
        if in_template:
            # Inside multi-line template literal: preserve exact text/indentation
            out_lines.append(raw_line)
            # Count unescaped backticks
            i = 0
            while i < len(raw_line):
                if raw_line[i] == "\\":
                    i += 2
                    continue
                if raw_line[i] == "`":
                    in_template = not in_template
                i += 1
            continue

        stripped = raw_line.strip()
        if not stripped:
            continue

        if in_block_comment:
            end_idx = stripped.find("*/")
            if end_idx != -1:
                in_block_comment = False
                rem = stripped[end_idx + 2 :].strip()
                if rem:
                    out_lines.append(rem)
            continue

        if stripped.startswith("//"):
            continue
        if stripped.startswith("/*"):
            end_idx = stripped.find("*/", 2)
            if end_idx == -1:
                in_block_comment = True
                continue
            rem = stripped[end_idx + 2 :].strip()
            if rem:
                out_lines.append(rem)
            continue

        # Track whether this line opens a multi-line template string
        in_sq = False
        in_dq = False
        i = 0
        n = len(stripped)
        while i < n:
            ch = stripped[i]
            if ch == "\\":
                i += 2
                continue
            if not in_dq and not in_template and ch == "'":
                in_sq = not in_sq
            elif not in_sq and not in_template and ch == '"':
                in_dq = not in_dq
            elif not in_sq and not in_dq and ch == "`":
                in_template = not in_template
            elif not in_sq and not in_dq and not in_template and ch == "/" and i + 1 < n and stripped[i + 1] == "/":
                # Strip trailing line comment only if clearly preceded by space/semicolon (avoid https://)
                if i > 0 and stripped[i - 1] in " ;,)":
                    stripped = stripped[:i].rstrip()
                    break
            i += 1

        if stripped:
            out_lines.append(stripped)

    return "\n".join(out_lines) + "\n"


def try_esbuild_minify(src_path: Path, dst_path: Path) -> bool:
    esbuild = shutil.which("esbuild")
    if not esbuild:
        return False
    try:
        proc = subprocess.run(
            [esbuild, str(src_path), "--minify", f"--outfile={dst_path}"],
            capture_output=True,
            text=True,
            timeout=25,
            check=False,
        )
        return proc.returncode == 0 and dst_path.exists()
    except Exception:
        return False


def node_syntax_ok(js_path: Path) -> bool:
    node = shutil.which("node")
    if not node:
        return True
    proc = subprocess.run([node, "--check", str(js_path)], capture_output=True, text=True, timeout=15, check=False)
    return proc.returncode == 0


def build_dist(out_dir: Path) -> int:
    if out_dir.exists():
        shutil.rmtree(out_dir)
    out_dir.mkdir(parents=True, exist_ok=True)

    copied = 0
    for rel in STATIC_FILES:
        src = WEB_DIR / rel
        if src.exists():
            dst = out_dir / rel
            dst.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(src, dst)
            copied += 1

    modules_src = WEB_DIR / "modules"
    if modules_src.is_dir():
        modules_dst = out_dir / "modules"
        modules_dst.mkdir(parents=True, exist_ok=True)
        for js_file in sorted(modules_src.glob("*.js")):
            shutil.copy2(js_file, modules_dst / js_file.name)
            copied += 1

    fonts_src = WEB_DIR / "fonts"
    if fonts_src.is_dir():
        shutil.copytree(fonts_src, out_dir / "fonts")
        copied += sum(1 for f in fonts_src.iterdir() if f.is_file())

    saved_bytes = 0
    orig_total = 0

    # Minify CSS safely
    css_dst = out_dir / "styles.css"
    if css_dst.exists():
        raw_css = css_dst.read_text(encoding="utf-8")
        orig_len = len(raw_css.encode("utf-8"))
        orig_total += orig_len
        if not try_esbuild_minify(WEB_DIR / "styles.css", css_dst):
            mini_css = minify_css(raw_css)
            if mini_css.count("{") == mini_css.count("}"):
                css_dst.write_text(mini_css, encoding="utf-8")
        new_len = css_dst.stat().st_size
        saved_bytes += max(0, orig_len - new_len)

    # Minify JS files and strictly validate each with `node --check`
    for rel in MINIFY_JS_FILES:
        src = WEB_DIR / rel
        dst = out_dir / rel
        if not src.exists() or not dst.exists():
            continue
        raw_js = src.read_text(encoding="utf-8")
        orig_len = len(raw_js.encode("utf-8"))
        orig_total += orig_len

        used_esbuild = try_esbuild_minify(src, dst)
        if not used_esbuild:
            dst.write_text(minify_js_safe(raw_js), encoding="utf-8")

        if not node_syntax_ok(dst):
            # Guaranteed safe fallback if minification breaks syntax
            shutil.copy2(src, dst)
            print(f"WARN: Fallback to unminified {rel} (syntax check failed)", file=sys.stderr)
        else:
            saved_bytes += max(0, orig_len - dst.stat().st_size)

    pct = (saved_bytes / orig_total * 100.0) if orig_total else 0.0
    print(
        f"Built clean dist into {out_dir} ({copied} files; "
        f"minified CSS/JS saved {saved_bytes / 1024:.1f} KB / {orig_total / 1024:.1f} KB = -{pct:.1f}%)."
    )
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Build minified static site into _site directory.")
    parser.add_argument("--out", default="_site", help="Output directory relative to repo root.")
    args = parser.parse_args()
    out_dir = Path(args.out)
    if not out_dir.is_absolute():
        out_dir = ROOT_DIR / out_dir
    return build_dist(out_dir)


if __name__ == "__main__":
    raise SystemExit(main())
