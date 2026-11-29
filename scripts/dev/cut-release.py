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

    tag = f"v{version}"
    if run(["git", "add", "package.json"]) != 0:
        return 1
    if run(["git", "commit", "-m", f"chore(release): {tag}"]) != 0:
        return 1
    if run(["git", "tag", tag]) != 0:
        return 1
    return run(["git", "push", "origin", "main", "--tags"])


if __name__ == "__main__":
    raise SystemExit(main())
