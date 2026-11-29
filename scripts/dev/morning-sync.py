#!/usr/bin/env python3
"""Morning dev sync: pull main, install deps if needed, and run verify-all."""
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]


def run(cmd: list[str]) -> int:
    print(f">> {' '.join(cmd)}")
    return subprocess.run(cmd, cwd=ROOT).returncode


def main() -> int:
    if run(["git", "pull", "--rebase", "origin", "main"]) != 0:
        return 1
    if run(["npm", "install"]) != 0:
        return 1
    return run([sys.executable, "scripts/dev/verify-all.py"])


if __name__ == "__main__":
    raise SystemExit(main())
