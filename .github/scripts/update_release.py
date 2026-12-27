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
    tag = rel["tag_name"]
    by_kind = {a["kind"]: a for a in assets}
    win = by_kind.get("installer") or by_kind.get("portable")
    mac = by_kind.get("mac_universal") or by_kind.get("mac_arm64") or by_kind.get("mac_x64")

    # Every vX.Y.Z mention on the page is the release version.
    text = re.sub(r"\bv\d+\.\d+\.\d+\b", tag, text)

    # What's-new cards (Arabic is the static default; JS swaps via COPY).
    cards = []
    for i, item in enumerate(items, 1):
        wide = i == 1 and len(items) >= 5
        cls = "wide" if wide else ["has-art", "mint has-art", "warm has-art"][(i - 1) % 3]
        icon = ICONS[(i - 1) % len(ICONS)]
        art_cls = "wn-shot" if wide else "wn-art"
        desc = (f'\n            <p data-i18n="wn{i}Desc">{html.escape(item["ar_desc"])}</p>'
                if item["ar_desc"] or item["en_desc"] else "")
        cards.append(
            f'          <article class="wn-card {cls} reveal tilt">\n'
            f'            <span class="wn-badge" data-i18n="wnBadge">جديد</span>\n'
            f'            <span class="wn-icon"><svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{icon}</svg></span>\n'
            f'            <h3 data-i18n="wn{i}Title">{html.escape(item["ar_title"])}</h3>{desc}\n'
            f'            <img class="{art_cls}" data-pic-src="{ART[(i - 1) % len(ART)]}" alt="" loading="lazy" decoding="async" aria-hidden="true" />\n'
            f'          </article>')
    text, n = re.subn(r'<div class="whatsnew-grid[^"]*">',
                      f'<div class="whatsnew-grid wn-count-{min(len(items), 6)}">', text, count=1)
    if n != 1:
        raise SystemExit("whatsnew-grid element not found")
    text = replace_between(text, "<!-- AUTO:WHATSNEW:START -->",
                           "<!-- AUTO:WHATSNEW:END -->",
                           "\n" + "\n".join(cards) + "\n          ", "whatsnew cards")

    for lang in ("ar", "en"):
        entries = []
        for i, item in enumerate(items, 1):
            entries.append(
                f'        wn{i}Title: {json.dumps(item[lang + "_title"], ensure_ascii=False)},')
            entries.append(
                f'        wn{i}Desc: {json.dumps(item[lang + "_desc"], ensure_ascii=False)},')
        text = replace_between(text, f"// AUTO:WN:{lang.upper()}:START",
                               f"// AUTO:WN:{lang.upper()}:END",
                               "\n" + "\n".join(entries) + "\n        ",
                               f"whatsnew copy {lang}")

    # All-downloads list + SHA-256 list.
    rows = []
    for a in assets:
        meta = KINDS[a["kind"]]
        rows.append(
            f'            <a class="mini-dl" href="{a["browser_download_url"]}">\n'
            f'              <div><strong data-i18n="{meta["key"]}">{html.escape(meta["ar"])}</strong>'
            f'<small>{html.escape(a["name"])}</small></div>\n'
            f'              <span class="mini-dl-size">{size_mb(a["size"])}</span>\n'
            f'            </a>')
    text = replace_between(text, "<!-- AUTO:DOWNLOADS:START -->",
                           "<!-- AUTO:DOWNLOADS:END -->",
                           "\n" + "\n".join(rows) + "\n            ", "downloads list")

    sha_rows = []
    for a in assets:
        digest = (a.get("digest") or "").removeprefix("sha256:")
        if not digest:
            continue
        sha_rows.append(
            f'            <div class="sha-row"><div class="sha-meta">'
            f'<span class="sha-name">{html.escape(a["name"])}</span>'
            f'<span class="sha-hash">{digest}</span></div>'
            f'<button class="copy-btn" type="button" data-copy="{digest}" '
            f'data-i18n="copyBtn">نسخ</button></div>')
    text = replace_between(text, "<!-- AUTO:SHA:START -->", "<!-- AUTO:SHA:END -->",
                           "\n" + "\n".join(sha_rows) + "\n            ", "sha list")

    # Primary download assets used by renderPrimaryDownloadCard().
    assets_js = json.dumps(
        {"winPrimary": win["name"] if win else "",
         "macPrimary": mac["name"] if mac else ""}, ensure_ascii=False)
    text, n = re.subn(r"const RELEASE_ASSETS = \{[^}]*\}; // AUTO:ASSETS",
                      f"const RELEASE_ASSETS = {assets_js}; // AUTO:ASSETS", text)
    if n != 1:
        raise SystemExit("RELEASE_ASSETS marker not found")

    # Copy that depends on which assets exist.
    ar_names = "، ".join(KINDS[a["kind"]]["short_ar"] for a in assets)
    en_names = ", ".join(KINDS[a["kind"]]["short_en"] for a in assets)
    pairs = {
        "wnKicker": ((highlights or {}).get("kicker_ar", "أحدث إصدار"),
                     (highlights or {}).get("kicker_en", "Latest release")),
        "wnSub": ((highlights or {}).get(
                      "sub_ar", " · ".join(i["ar_title"] for i in items[:3]) + "."),
                  (highlights or {}).get(
                      "sub_en", " · ".join(i["en_title"] for i in items[:3]) + ".")),
        "dlSub": (f"اختار نسختك ({ar_names}) وابدأ في دقيقة — ومعاك خطوات التشغيل لأول مرة وبصمات التحقق SHA-256 لو حبيت تطمّن.",
                  f"Pick your build ({en_names}) and start in a minute — with first-launch steps and SHA-256 hashes below whenever you want them."),
    }
    if win:
        installer = win["kind"] == "installer"
        pairs["heroCtaWin"] = (
            f'تحميل لـ <bdi>Windows</bdi> (<bdi>{size_mb(win["size"])}</bdi>)',
            f'Download for Windows ({size_mb(win["size"])})')
        pairs["winCardSub"] = (
            "مثبّت قياسي لـ Windows 10 و Windows 11 (64-bit) — تثبيت لكل مستخدم من غير صلاحيات مسؤول، والنسخة المحمولة موجودة في كل الملفات تحت."
            if installer else
            "نسخة محمولة لـ Windows 10 و Windows 11 (64-bit) — شغّلها على طول من غير تثبيت ولا صلاحيات مسؤول.",
            "Standard per-user installer for Windows 10 & Windows 11 (64-bit) — no admin rights needed, with a portable build in all downloads below."
            if installer else
            "Portable build for Windows 10 & Windows 11 (64-bit) — run it directly, no installation or admin rights.")
        pairs["winCardBtn1"] = (
            f'<span>تحميل {"المثبّت" if installer else "النسخة المحمولة"} (<bdi>{size_mb(win["size"])}</bdi>)</span>',
            f'Download {"Installer" if installer else "Portable"} ({size_mb(win["size"])})')
        pairs["winCardHelper"] = (
            f'ملف واحد {win["name"]} — نزّله وثبّته في دقيقة.' if installer else
            f'ملف واحد {win["name"]} — نزّله وشغّله مباشرة.',
            f'One file, {win["name"]} — download and install in a minute.' if installer else
            f'One file, {win["name"]} — download and run it directly.')
    if mac:
        universal = mac["kind"] == "mac_universal"
        pairs["heroCtaMac"] = (
            f'تحميل لـ <bdi>macOS</bdi> (<bdi>{size_mb(mac["size"])}</bdi>)',
            f'Download for macOS ({size_mb(mac["size"])})')
        pairs["macCardTitle"] = (
            "ونيس لنظام macOS (Universal)" if universal else "ونيس لنظام macOS",
            "Wanees for macOS (Universal)" if universal else "Wanees for macOS")
        pairs["macCardSub"] = (
            "ملف واحد يعمل على Apple Silicon وIntel معًا." if universal else
            "اسحب Wanees إلى Applications وشغّله.",
            "One file that runs on both Apple Silicon and Intel." if universal else
            "Drag Wanees to Applications and open it.")
        pairs["macCardBtn1"] = (
            f'<span>تحميل <bdi>{"Universal DMG" if universal else "DMG"}</bdi> (<bdi>{size_mb(mac["size"])}</bdi>)</span>',
            f'Download {"Universal DMG" if universal else "DMG"} ({size_mb(mac["size"])})')
        pairs["macCardHelper"] = (
            f'مش محتاج تعرف نوع المعالج — نفس الملف {mac["name"]} بيشتغل على كل أجهزة Mac المدعومة.'
            if universal else f'ملف واحد {mac["name"]} — اسحبه إلى Applications.',
            f'No need to check your chip — the same {mac["name"]} works on every supported Mac.'
            if universal else f'One file, {mac["name"]} — drag it to Applications.')
    # Static Arabic defaults (shown before JS runs) match the COPY values.
    for key in ("wnKicker", "wnSub", "dlSub"):
        text, n = re.subn(r'(<[^>]*data-i18n="' + key + r'"[^>]*>).*?(</)',
                          lambda m: m.group(1) + html.escape(pairs[key][0]) + m.group(2),
                          text, count=1, flags=re.S)
        if n != 1:
            raise SystemExit(f"static {key} element not found")
    return set_copy_values(text, pairs)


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

    rows = [f'| **{KINDS[a["kind"]]["readme"]}** | [`{a["name"]}`]({a["browser_download_url"]}) | {size_mb(a["size"])} |'
            for a in assets]
    text = replace_between(text, "<!-- AUTO:DOWNLOADS:START -->",
                           "<!-- AUTO:DOWNLOADS:END -->",
                           "\n" + "\n".join(rows) + "\n", "readme downloads")

    sha_rows = []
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

    highlights = load_highlights(rel["tag_name"])
    items = highlights["items"] if highlights else parse_whats_new(rel.get("body"), rel["tag_name"])

    for name, fn in (("index.html", lambda t: update_index(t, rel, assets, items, highlights)),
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
