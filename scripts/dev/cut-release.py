#!/usr/bin/env python3
"""Cut a new release: bump package.json, tag vX.Y.Z, and push to trigger CI."""
import json
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
PKG = ROOT / "package.json"


def run(cmd: list[str]) -> int:
    print(f">> {' '.join(cmd)}")
    return subprocess.run(cmd, cwd=ROOT).returncode


def main() -> int:
    if len(sys.argv) < 2:
        print("Usage: python3 scripts/dev/cut-release.py <version> (e.g. 1.0.1)")
        return 1

    version = sys.argv[1].lstrip("v")
    data = json.loads(PKG.read_text(encoding="utf-8"))
    data["version"] = version
    PKG.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")

    gradle_file = ROOT / "android" / "app" / "build.gradle"
    if gradle_file.exists():
        import re
        text = gradle_file.read_text(encoding="utf-8")
        m = re.search(r"versionCode\s+(?:\([^)]*\)|(\d+))", text)
        next_code = (int(m.group(1)) + 1) if (m and m.group(1)) else 2
        text = re.sub(r"versionCode\s+[^\n]+", f"versionCode {next_code}", text, count=1)
        text = re.sub(r"versionName\s+[^\n]+", f'versionName "{version}"', text, count=1)
        gradle_file.write_text(text, encoding="utf-8")

    tag = f"v{version}"
    if run(["git", "add", "package.json", "android/app/build.gradle"]) != 0:
        return 1
    if run(["git", "commit", "-m", f"chore(release): {tag}"]) != 0:
        return 1
    if run(["git", "tag", tag]) != 0:
        return 1
    return run(["git", "push", "origin", "main", "--tags"])


if __name__ == "__main__":
    raise SystemExit(main())
