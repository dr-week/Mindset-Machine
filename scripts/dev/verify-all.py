#!/usr/bin/env python3
"""
verify-all.py - Complete Mindset Machine verification pipeline.
Runs:
1. Monolith audit (< 150 lines strict enforcement)
2. TypeScript static analysis (vue-tsc)
3. Vitest unit tests
4. Vite production bundle compilation
5. Capacitor Android sync
"""

import platform
import shutil
import subprocess
import sys
import time
from pathlib import Path

# Fix Windows console UTF-8 output if supported
if hasattr(sys.stdout, "reconfigure"):
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")

ROOT_DIR = Path(__file__).resolve().parent.parent.parent


def run_step(idx: int, total: int, step_name: str, cmd: list[str]) -> bool:
    print("\n" + "=" * 50)
    print(f">> [{idx}/{total}] RUNNING: {step_name}")
    print(f"Command: {' '.join(cmd)}")
    print("=" * 50)
    start = time.monotonic()
    try:
        result = subprocess.run(cmd, cwd=ROOT_DIR)
    except FileNotFoundError:
        print(f"[FAIL] {step_name} — command not found: {cmd[0]}")
        return False
    elapsed = time.monotonic() - start
    if result.returncode != 0:
        print(f"[FAIL] {step_name} (exit code {result.returncode}, {elapsed:.1f}s)")
        return False
    print(f"[PASS] {step_name} ({elapsed:.1f}s)")
    return True


def main() -> int:
    npm_bin = "npm.cmd" if platform.system() == "Windows" else "npm"
    npx_bin = "npx.cmd" if platform.system() == "Windows" else "npx"

    for tool in ("node", npm_bin, npx_bin):
        if not shutil.which(tool):
            print(f"[ERROR] Required tool '{tool}' not found in PATH.")
            return 1

    steps = [
        ("Monolith Audit (< 150 lines)", [sys.executable, "scripts/dev/audit-monoliths.py"]),
        ("UI/UX & Mobile Alignment Audit", [sys.executable, "scripts/dev/audit-uiux.py"]),
        ("TypeScript Type-Check", [npm_bin, "run", "type-check"]),
        ("Unit Tests (Vitest)", [npm_bin, "test"]),
        ("Vite Production Build", [npm_bin, "run", "build-only"]),
        ("Capacitor Android Sync", [npx_bin, "cap", "sync", "android"]),
    ]

    total = len(steps)
    for idx, (name, cmd) in enumerate(steps, start=1):
        if not run_step(idx, total, name, cmd):
            return 1

    print("\n" + "=" * 50)
    print("SUCCESS: Codebase is 100% modular, healthy & synced!")
    print("=" * 50)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
