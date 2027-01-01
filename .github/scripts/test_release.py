"""Exercise the updater against disposable copies of both site layouts."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
SCRIPT = ".github/scripts/update_release.py"
PAGES = ("index.html", "README.md", "assets/js/app.js")
REPO = "salehmahmoud594/Wanees-Releases"
FULL = ("Wanees-Setup-3.3.2.exe", "Wanees-V3.exe", "Wanees-V3-universal.dmg")
MINI = ("Wanees-Mini-Setup-0.1.7.exe", "Wanees-Mini-Portable-0.1.7.exe",
        "Wanees-Mini-Universal-0.1.7.dmg")


def release(tag, names):
    return dict(tag_name=tag, body="## What's new\n- Test sunrise · شروق تجريبي",
                assets=[dict(name=n, size=1048576, state="uploaded",
                             digest="sha256:" + hashlib.sha256(n.encode()).hexdigest(),
                             browser_download_url=f"https://github.com/{REPO}/releases/download/{tag}/{n}")
                        for n in names])


def combined_pages(rel):
    links, hashes, downloads, checksums = [], [], [], []
    for a in rel["assets"]:
        n, url, digest = a["name"], a["browser_download_url"], a["digest"][7:]
        links.append(f'<a href="{url}">Download <small>1.0 MiB</small></a>')
        hashes.append(f'<div class="sha-row"><span class="sha-name">{n}</span><code>{digest}</code>'
                      f'<button data-copy="{digest}">Copy</button></div>')
        downloads.append(f'| [`{n}`]({url}) | 1.0 MiB |')
        checksums.append(f'| `{n}` | `{digest}` |')
    return ("\n".join(links + hashes), "\n".join(downloads + checksums), "curated translation")


def legacy_pages():
    links = [f'<a data-dl="{kind}" href="old"><small data-size="{kind}">old</small></a>'
             for kind in ("installer", "portable", "mac")]
    return ("\n".join(links) + "\n<!-- AUTO:WHATSNEW:START --><!-- AUTO:WHATSNEW:END -->"
            "\n<!-- AUTO:SHA:START --><!-- AUTO:SHA:END -->",
            "<!-- AUTO:DOWNLOADS:START --><!-- AUTO:DOWNLOADS:END -->"
            "\n<!-- AUTO:SHA:START --><!-- AUTO:SHA:END -->"
            "\n<!-- AUTO:WHATSNEW:START --><!-- AUTO:WHATSNEW:END -->",
            "/* AUTO:WN:START *//* AUTO:WN:END */")


class ReleaseTest(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.site = Path(self.tmp.name)
        (self.site / SCRIPT).parent.mkdir(parents=True)
        shutil.copy(ROOT / SCRIPT, self.site / SCRIPT)
        (self.site / "assets/js").mkdir(parents=True)

    def pages(self, values=None):
        if values is not None:
            for path, value in zip(PAGES, values):
                (self.site / path).write_text(value, encoding="utf-8")
        return tuple((self.site / path).read_text(encoding="utf-8") for path in PAGES)

    def run_sync(self, rel, success):
        (self.site / "release.json").write_text(json.dumps(rel), encoding="utf-8")
        result = subprocess.run([sys.executable, SCRIPT, "--repo", REPO, "--release-json", "release.json"],
                                cwd=self.site, capture_output=True, text=True, encoding="utf-8")
        self.assertEqual(result.returncode == 0, success, result.stdout + result.stderr)
        return result

    def test_combined_preserves_curated_site(self):
        rel = release("v3.3.2", FULL + MINI)
        original = self.pages(combined_pages(rel))
        self.run_sync(rel, True)
        self.assertEqual(original, self.pages())
        self.run_sync(rel, True)
        self.assertEqual(original, self.pages())
        for field in ("digest", "size", "browser_download_url"):
            with self.subTest(field=field):
                bad = json.loads(json.dumps(rel))
                bad["assets"][-1][field] = {"digest": "sha256:" + "0" * 64,
                                             "size": 2097152,
                                             "browser_download_url": "https://example.com/file"}[field]
                self.run_sync(bad, False)
                self.assertEqual(original, self.pages())
        self.run_sync(release("v3.3.2", FULL), False)
        self.assertEqual(original, self.pages())

    def test_legacy_layout_still_updates(self):
        self.pages(legacy_pages())
        names = ("Wanees-Setup-98.76.54.exe", "Wanees-V3.exe", "Wanees-V3-universal.dmg")
        rel = release("v98.76.54", names)
        self.run_sync(rel, True)
        first = self.pages()
        for a in rel["assets"]:
            for page in first[:2]:
                self.assertIn(a["browser_download_url"], page)
                self.assertIn(a["digest"][7:], page)
        self.assertIn("Test sunrise", first[2])
        self.assertIn("شروق تجريبي", first[0])
        self.run_sync(rel, True)
        self.assertEqual(first, self.pages())
        rel["assets"][-1]["digest"] = None
        self.run_sync(rel, False)
        self.assertEqual(first, self.pages())


if __name__ == "__main__":
    unittest.main()
