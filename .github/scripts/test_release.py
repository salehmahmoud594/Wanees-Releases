"""Exercise the real updater against a disposable copy of the public site."""
import hashlib
import json
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest

ROOT = Path(__file__).resolve().parents[2]
PAGES = ("README.md", "index.html", "assets/js/app.js")


class ReleaseTest(unittest.TestCase):
    def test_sync(self):
        with tempfile.TemporaryDirectory() as tmp:
            site = Path(tmp)
            script = ".github/scripts/update_release.py"
            for filename in (*PAGES, script):
                (site / filename).parent.mkdir(parents=True, exist_ok=True)
                shutil.copy(ROOT / filename, site / filename)
            tag = "v98.76.54"
            release = dict(tag_name=tag, body="## What's new\n- Test sunrise · شروق تجريبي", assets=[])
            for name in ("Wanees-Setup-98.76.54.exe", "Wanees-V3.exe", "Wanees-V3-universal.dmg"):
                release["assets"].append(dict(name=name, size=1048576,
                    digest="sha256:" + hashlib.sha256(name.encode()).hexdigest(),
                    browser_download_url=f"https://github.com/salehmahmoud594/Wanees-Releases/releases/download/{tag}/{name}"))

            def run(code=0):
                (site / "release.json").write_text(json.dumps(release), encoding="utf-8")
                result = subprocess.run([sys.executable, script, "--repo", "salehmahmoud594/Wanees-Releases",
                                         "--release-json", "release.json"], cwd=site, capture_output=True)
                self.assertEqual(result.returncode, code, result.stderr)
                return [(site / f).read_text(encoding="utf-8") for f in PAGES]

            first = run()
            for page in first:
                self.assertIn(tag, page)
            self.assertIn("Test sunrise", first[2])
            self.assertIn("شروق تجريبي", first[1])
            for asset in release["assets"]:
                for page in first[:2]:
                    self.assertIn(asset["browser_download_url"], page)
                    self.assertIn(asset["digest"][7:], page)
            self.assertEqual(first, run())
            release["assets"][-1]["digest"] = None
            self.assertEqual(first, run(1))
            release["assets"].pop()
            self.assertEqual(first, run(1))


if __name__ == "__main__":
    unittest.main()
