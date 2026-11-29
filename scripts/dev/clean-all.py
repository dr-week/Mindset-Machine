#!/usr/bin/env python3
"""Clean build artifacts and caches to free disk space."""
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TARGETS = [
    ROOT / "dist",
    ROOT / "dist-release",
    ROOT / "coverage",
    ROOT / "android" / "app" / "build",
    ROOT / "node_modules" / ".vite",
]


def main() -> int:
    for path in TARGETS:
        if path.exists():
            shutil.rmtree(path, ignore_errors=True)
            print(f"[CLEANED] {path.relative_to(ROOT)}")
    print("Clean complete.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
