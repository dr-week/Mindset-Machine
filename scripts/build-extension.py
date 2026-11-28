#!/usr/bin/env python3
"""
build-extension.py — Packages Mindset Machine Chrome/Edge/Firefox Manifest V3 Extension
Creates a zip distribution in public/download/ and dist-release/.
"""

import hashlib
import json
import os
import shutil
import tempfile
import zipfile
from datetime import datetime, timezone
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[1]
EXTENSION_DIR = ROOT_DIR / "extension"
PUBLIC_DOWNLOAD_DIR = ROOT_DIR / "public" / "download"
DIST_RELEASE_DIR = ROOT_DIR / "dist-release"


def calculate_sha256(filepath: Path) -> str:
    sha = hashlib.sha256()
    with open(filepath, "rb") as f:
        while chunk := f.read(65536):
            sha.update(chunk)
    return sha.hexdigest()


def atomic_write_text(target: Path, content: str) -> None:
    target.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(
        mode="w", encoding="utf-8", dir=target.parent, delete=False, suffix=".tmp"
    ) as tmp:
        tmp.write(content)
        tmp_path = Path(tmp.name)
    os.replace(tmp_path, target)


def main() -> int:
    print("==================================================")
    print(">> PACKAGING MINDSET MACHINE BROWSER EXTENSION")
    print("==================================================")

    print("[1/3] Running pre-flight checks...")
    if not EXTENSION_DIR.is_dir():
        print(f"[ERROR] Extension directory not found: {EXTENSION_DIR}")
        return 1

    manifest_file = EXTENSION_DIR / "manifest.json"
    if not manifest_file.exists():
        print(f"[ERROR] Missing manifest file: {manifest_file}")
        return 1

    try:
        manifest = json.loads(manifest_file.read_text(encoding="utf-8"))
    except json.JSONDecodeError as exc:
        print(f"[ERROR] Invalid JSON in {manifest_file}: {exc}")
        return 1

    files_to_pack = sorted(
        p for p in EXTENSION_DIR.rglob("*") if p.is_file()
    )
    if not files_to_pack:
        print(f"[ERROR] No files found in extension directory: {EXTENSION_DIR}")
        return 1

    version = manifest.get("version", "1.0.0")
    PUBLIC_DOWNLOAD_DIR.mkdir(parents=True, exist_ok=True)
    DIST_RELEASE_DIR.mkdir(parents=True, exist_ok=True)

    zip_filename = "mindset-machine-extension.zip"
    target_public_zip = PUBLIC_DOWNLOAD_DIR / zip_filename
    target_dist_zip = DIST_RELEASE_DIR / zip_filename

    print(f"[2/3] Building zip bundle ({len(files_to_pack)} files)...")
    tmp_zip_path: Path | None = None
    try:
        with tempfile.NamedTemporaryFile(
            dir=PUBLIC_DOWNLOAD_DIR, delete=False, suffix=".zip.tmp"
        ) as tmp:
            tmp_zip_path = Path(tmp.name)

        with zipfile.ZipFile(tmp_zip_path, "w", zipfile.ZIP_DEFLATED) as zipf:
            for abs_path in files_to_pack:
                rel_path = abs_path.relative_to(EXTENSION_DIR)
                zipf.write(abs_path, rel_path)

        os.replace(tmp_zip_path, target_public_zip)
        tmp_zip_path = None
        shutil.copyfile(target_public_zip, target_dist_zip)
    except Exception as exc:
        if tmp_zip_path and tmp_zip_path.exists():
            tmp_zip_path.unlink(missing_ok=True)
        print(f"[ERROR] Failed to package extension zip: {exc}")
        return 1

    print("[3/3] Generating extension metadata & checksums...")
    size_bytes = target_public_zip.stat().st_size
    size_kb = round(size_bytes / 1024, 2)
    sha256 = calculate_sha256(target_public_zip)

    ext_metadata = {
        "name": manifest.get("name"),
        "version": version,
        "manifestVersion": manifest.get("manifest_version"),
        "releaseDate": datetime.now(timezone.utc).isoformat(),
        "fileName": zip_filename,
        "sizeBytes": size_bytes,
        "sizeKB": size_kb,
        "sha256": sha256,
    }

    meta_json = json.dumps(ext_metadata, indent=2)
    atomic_write_text(PUBLIC_DOWNLOAD_DIR / "extension-metadata.json", meta_json)
    atomic_write_text(DIST_RELEASE_DIR / "extension-metadata.json", meta_json)

    print(f"[SUCCESS] Browser Extension packaged: {target_public_zip} ({size_kb} KB)")
    print(f"SHA-256: {sha256}")
    print("==================================================")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
