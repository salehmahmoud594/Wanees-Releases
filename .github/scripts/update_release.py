#!/usr/bin/env python3
"""Sync index.html + README.md with the latest published GitHub Release.

Run by .github/workflows/update-site-on-release.yml whenever a release is
published/edited (plus a daily safety check and manual dispatch), so the
public site and README always show the current version, download links,
file sizes, SHA-256 hashes and what's-new items with no manual step.

What's-new items are read from the release notes. For rich cards, write
bullets under a "What's new · الجديد" heading in this shape:

    - English title — English description · عنوان عربي — وصف عربي

The description parts are optional. An optional
.github/release-highlights.json whose "tag" matches the release overrides
the parsed bullets (used for hand-polished copy on a specific release).
"""
import argparse
import html
import json
import os
import re
import sys
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ARABIC = re.compile(r"[\u0600-\u06FF]")

ICONS = [
    '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>',
    '<circle cx="12" cy="12" r="9"/><polyline points="12 7 12 12 15.5 14"/>',
    '<path d="M17.5 19a4.5 4.5 0 0 0 .4-8.98 6 6 0 0 0-11.6 1.6A4 4 0 0 0 7 19h10.5z"/><path d="M12 2v2M4.9 4.9l1.4 1.4M19.1 4.9l-1.4 1.4"/>',
    '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-6.5 8-6.5s8 2.5 8 6.5"/>',
    '<path d="M17 8h1a4 4 0 1 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V8z"/><path d="M7 2v2M11 2v2"/>',
    '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/>',
]
ART = [14, 15, 2, 1, 16, 5]
CARD_CLASSES = ["wide", "has-art", "mint has-art", "warm has-art", "has-art", "mint has-art"]
EMOJIS = ["✨", "🎨", "🛠️", "📖", "🔋", "🌦️", "🍎", "🚀"]

KINDS = {
    "installer": dict(short_ar="مثبّت Windows", short_en="Windows installer",
        ar="Windows — المثبّت (Installer)", en="Windows — Installer",
        readme="Windows (Installer)", key="winSetupTitle"),
    "portable": dict(short_ar="Windows محمولة", short_en="portable Windows",
        ar="Windows — نسخة محمولة (Portable)", en="Windows — Portable Executable",
        readme="Windows (Portable)", key="winPortTitle"),
    "mac_universal": dict(short_ar="macOS Universal", short_en="macOS Universal",
        ar="macOS — Universal (Apple Silicon + Intel)",
        en="macOS — Universal (Apple Silicon + Intel)",
        readme="macOS Universal (Apple Silicon + Intel)", key="macUniversalTitle"),
    "mac_arm64": dict(short_ar="macOS Apple Silicon", short_en="macOS Apple Silicon",
        ar="macOS — Apple Silicon", en="macOS — Apple Silicon",
        readme="macOS (Apple Silicon)", key="macArmTitle"),
    "mac_x64": dict(short_ar="macOS Intel", short_en="macOS Intel",
        ar="macOS — Intel", en="macOS — Intel",
        readme="macOS (Intel)", key="macIntelTitle"),
}
ORDER = ["installer", "portable", "mac_universal", "mac_arm64", "mac_x64"]


def classify(name):
    low = name.lower()
    if low.endswith(".exe"):
        return "installer" if "setup" in low else "portable"
    if low.endswith(".dmg"):
        if "universal" in low:
            return "mac_universal"
        if "arm64" in low or "apple" in low:
            return "mac_arm64"
        return "mac_x64"
    return None


def size_mb(n):
    return f"{round(n / 1048576)} MB"


def clean_md(text):
    text = re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", text)
    text = text.replace("**", "").replace("`", "").strip()
    return re.sub(r"\s+", " ", text)


def split_title_desc(part):
    for sep in (" — ", " – ", " - ", ": "):
        if sep in part:
            title, desc = part.split(sep, 1)
            return title.strip(), desc.strip()
    return part.strip(), ""


def parse_whats_new(body, tag):
    lines = (body or "").splitlines()
    bullets, in_section, saw_section = [], False, False
    for line in lines:
        if re.match(r"\s*#{1,6}\s", line):
            in_section = bool(re.search(r"what'?s new|الجديد", line, re.I))
            saw_section = saw_section or in_section
            continue
        m = re.match(r"\s*[-*]\s+(.*\S)\s*$", line)
        if m and (in_section or not saw_section):
            bullets.append(m.group(1))
    if saw_section and not bullets:
        bullets = []
    items = []
    for bullet in bullets:
        parts = [clean_md(p) for p in bullet.split(" · ")]
        ar = next((p for p in parts if ARABIC.search(p)), "")
        en = next((p for p in parts if not ARABIC.search(p)), "")
        if not ar and not en:
            continue
        ar_title, ar_desc = split_title_desc(ar) if ar else ("", "")
        en_title, en_desc = split_title_desc(en) if en else ("", "")
        items.append(dict(
            ar_title=ar_title or en_title, ar_desc=ar_desc,
            en_title=en_title or ar_title, en_desc=en_desc))
    if not items:
        items = [dict(
            ar_title=f"إصدار جديد {tag}",
            ar_desc="شوف ملاحظات الإصدار الكاملة على صفحة الإصدارات في GitHub.",
            en_title=f"New release {tag}",
            en_desc="See the full release notes on the GitHub releases page.")]
    return items[:8]


def load_highlights(tag):
    path = ROOT / ".github" / "release-highlights.json"
    if path.exists():
        data = json.loads(path.read_text(encoding="utf-8"))
        if data.get("tag") == tag and data.get("items"):
            return data
    return None


def replace_between(text, start, end, new_inner, label):
    pattern = re.compile(re.escape(start) + r".*?" + re.escape(end), re.S)
    if not pattern.search(text):
        raise SystemExit(f"marker not found: {label} ({start} ... {end})")
    return pattern.sub(lambda _: start + new_inner + end, text, count=1)


def set_copy_values(text, pairs):
    """Replace COPY values; pairs maps key -> (ar_value, en_value), ar first."""
    for key, (ar_val, en_val) in pairs.items():
        pattern = re.compile(r"(\b" + key + r":\s*)('(?:[^'\\]|\\.)*'|\"(?:[^\"\\]|\\.)*\")")
        found = pattern.findall(text)
        if len(found) < 2:
            raise SystemExit(f"COPY key {key} found {len(found)} times, expected 2")
        values = iter([ar_val, en_val])
        text = pattern.sub(
            lambda m: m.group(1) + json.dumps(next(values), ensure_ascii=False),
            text, count=2)
    return text


def update_index(text, rel, assets, items, highlights):
    """New landing page: markers in index.html + app.js (handled in main)."""
    tag = rel["tag_name"]
    text = re.sub(r"\bv\d+\.\d+\.\d+\b", tag, text)
    by_kind = {a["kind"]: a for a in assets}
    kind_map = {"installer": "installer", "portable": "portable",
                "mac": "mac_universal"}
    for dl, kind in kind_map.items():
        a = by_kind.get(kind) or (by_kind.get("mac_arm64") if dl == "mac" else None) \
            or (by_kind.get("mac_x64") if dl == "mac" else None)
        if not a:
            continue
        text, n = re.subn(r'(data-dl="' + dl + r'" href=")[^"]*(")',
                          lambda m: m.group(1) + a["browser_download_url"] + m.group(2),
                          text)
        if n == 0:
            raise SystemExit(f"download link marker not found: {dl}")
        text = re.sub(r'(<small data-size="' + dl + r'">)[^<]*(</small>)',
                      lambda m: m.group(1) + size_mb(a["size"]) + m.group(2), text)
    lis = []
    for i, item in enumerate(items[:3], 1):
        ar = item["ar_title"] + (f' — {item["ar_desc"]}' if item["ar_desc"] else "")
        lis.append(f'        <li data-i18n="wn{i}">{html.escape(ar)}</li>')
    text = replace_between(text, "<!-- AUTO:WHATSNEW:START -->",
                           "<!-- AUTO:WHATSNEW:END -->",
                           "\n" + "\n".join(lis) + "\n        ", "whatsnew list")
    sha_rows = []
    for a in assets:
        digest = (a.get("digest") or "").removeprefix("sha256:")
        if not digest:
            continue
        sha_rows.append(
            f'      <div class="sha-row"><span class="sha-name">{html.escape(a["name"])}</span>'
            f'<code>{digest}</code>'
            f'<button type="button" class="copy-btn" data-copy="{digest}" '
            f'data-i18n="copyBtn">نسخ</button></div>')
    text = replace_between(text, "<!-- AUTO:SHA:START -->",
                           "<!-- AUTO:SHA:END -->",
                           "\n" + "\n".join(sha_rows) + "\n      ", "sha list")
    return text


def update_app_js(text, rel, items):
    text = re.sub(r"\bv\d+\.\d+\.\d+\b", rel["tag_name"], text)
    entries = []
    for i, item in enumerate(items[:3], 1):
        en = item["en_title"] + (f' — {item["en_desc"]}' if item["en_desc"] else "")
        entries.append(f'  wn{i}: {json.dumps(en, ensure_ascii=False)},')
    return replace_between(text, "/* AUTO:WN:START */", "/* AUTO:WN:END */",
                           "\n" + "\n".join(entries) + "\n  ", "whatsnew en")


def update_readme(text, rel, assets, items):
    tag = rel["tag_name"]
    text = re.sub(r"\bv\d+\.\d+\.\d+\b", tag, text)

    bullets = []
    for i, item in enumerate(items):
        en = item["en_desc"] or item["en_title"]
        bullets.append(f'- {EMOJIS[i % len(EMOJIS)]} **{item["ar_title"]}** — {en}')
    text = replace_between(text, "<!-- AUTO:WHATSNEW:START -->",
                           "<!-- AUTO:WHATSNEW:END -->",
                           "\n" + "\n".join(bullets) + "\n", "readme whatsnew")

    rows = ["| Platform | Download | Size |", "| :--- | :--- | ---: |"] + [f'| **{KINDS[a["kind"]]["readme"]}** | [`{a["name"]}`]({a["browser_download_url"]}) | {size_mb(a["size"])} |'
            for a in assets]
    text = replace_between(text, "<!-- AUTO:DOWNLOADS:START -->",
                           "<!-- AUTO:DOWNLOADS:END -->",
                           "\n" + "\n".join(rows) + "\n", "readme downloads")

    sha_rows = ["| File | SHA-256 |", "| :--- | :--- |"]
    for a in assets:
        digest = (a.get("digest") or "").removeprefix("sha256:")
        if digest:
            sha_rows.append(f'| `{a["name"]}` | `{digest}` |')
    text = replace_between(text, "<!-- AUTO:SHA:START -->", "<!-- AUTO:SHA:END -->",
                           "\n" + "\n".join(sha_rows) + "\n", "readme sha")
    return text


def fetch_latest(repo):
    req = urllib.request.Request(
        f"https://api.github.com/repos/{repo}/releases/latest",
        headers={"Accept": "application/vnd.github+json",
                 "User-Agent": "wanees-site-updater"})
    token = os.environ.get("GITHUB_TOKEN")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    with urllib.request.urlopen(req, timeout=30) as resp:
        return json.load(resp)


COMBINED_TAG = "v3.3.2"
COMBINED_NAMES = (
    "Wanees-Setup-3.3.2.exe", "Wanees-V3.exe", "Wanees-V3-universal.dmg",
    "Wanees-Mini-Setup-0.1.7.exe", "Wanees-Mini-Portable-0.1.7.exe",
    "Wanees-Mini-Universal-0.1.7.dmg",
)


def validate_combined_site(assets):
    """Keep the curated combined release intact, and fail closed if it drifts."""
    index = (ROOT / "index.html").read_text(encoding="utf-8")
    readme = (ROOT / "README.md").read_text(encoding="utf-8")
    links = re.findall(r'<a\b[^>]*href="([^"]+)"[^>]*>(.*?)</a>', index, re.S)
    rows = re.findall(r'<div class="sha-row">(.*?)</div>', index, re.S)
    for a in assets:
        name, url = a["name"], a["browser_download_url"]
        digest = a["digest"].removeprefix("sha256:")
        size = f'{a["size"] / 1048576:.1f} MiB'
        if not any(href == url and f"<small>{size}</small>" in body for href, body in links):
            raise SystemExit(f"Combined site download or size mismatch: {name}")
        matching = [row for row in rows if f'<span class="sha-name">{name}</span>' in row]
        if (len(matching) != 1 or f"<code>{digest}</code>" not in matching[0]
                or f'data-copy="{digest}"' not in matching[0]):
            raise SystemExit(f"Combined site checksum mismatch: {name}")
        if not any(f"[`{name}`]({url})" in line and size in line for line in readme.splitlines()):
            raise SystemExit(f"Combined README download or size mismatch: {name}")
        if not any(f'| `{name}` | `{digest}` |' in line for line in readme.splitlines()):
            raise SystemExit(f"Combined README checksum mismatch: {name}")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--repo", default=os.environ.get("GITHUB_REPOSITORY",
                                                     "salehmahmoud594/Wanees-Releases"))
    ap.add_argument("--release-json", help="read release JSON from a file (testing)")
    args = ap.parse_args()

    rel = (json.loads(Path(args.release_json).read_text(encoding="utf-8"))
           if args.release_json else fetch_latest(args.repo))
    if rel.get("draft") or rel.get("prerelease"):
        print(f'{rel["tag_name"]} is draft/prerelease; nothing to do.')
        return
    assets = []
    for a in rel.get("assets", []):
        kind = classify(a["name"])
        if kind and a.get("state", "uploaded") == "uploaded":
            assets.append({**a, "kind": kind})
    assets.sort(key=lambda a: ORDER.index(a["kind"]))
    if not assets:
        raise SystemExit(f'no downloadable assets on {rel["tag_name"]}; refusing to update')

    tag = rel["tag_name"]
    expected = (set(COMBINED_NAMES) if tag == COMBINED_TAG else
                {f"Wanees-Setup-{tag[1:]}.exe", "Wanees-V3.exe", "Wanees-V3-universal.dmg"})
    if not re.fullmatch(r"v[0-9]+\.[0-9]+\.[0-9]+", tag) or {a["name"] for a in assets} != expected:
        raise SystemExit("Incomplete or unsupported release. Keeping the previous site.")
    for asset in assets:
        url = f"https://github.com/{args.repo}/releases/download/{tag}/{asset['name']}"
        if (asset["browser_download_url"] != url or asset["size"] <= 0
                or not re.fullmatch(r"sha256:[a-f0-9]{64}", asset.get("digest") or "")):
            raise SystemExit("Unverified asset. Keeping the previous site.")
    if tag == COMBINED_TAG:
        validate_combined_site(assets)
        print(f"{tag}: verified curated Full and Mini downloads; preserving site and README.")
        return

    highlights = load_highlights(rel["tag_name"])
    items = highlights["items"] if highlights else parse_whats_new(rel.get("body"), rel["tag_name"])

    for name, fn in (("index.html", lambda t: update_index(t, rel, assets, items, highlights)),
                     ("assets/js/app.js", lambda t: update_app_js(t, rel, items)),
                     ("README.md", lambda t: update_readme(t, rel, assets, items))):
        path = ROOT / name
        old = path.read_text(encoding="utf-8")
        new = fn(old)
        if new != old:
            path.write_text(new, encoding="utf-8")
            print(f"{name}: updated to {rel['tag_name']}")
        else:
            print(f"{name}: already at {rel['tag_name']}")


if __name__ == "__main__":
    main()
