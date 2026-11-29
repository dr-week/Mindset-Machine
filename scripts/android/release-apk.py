#!/usr/bin/env python3
"""
release-apk.py — Production Android APK Release Packager
Builds web assets, syncs Capacitor, compiles assembleRelease via Gradle,
calculates SHA-256 checksums, and copies the APK to public/download/ and dist-release/.
"""

import hashlib
import json
import os
import platform
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[2]
ANDROID_DIR = ROOT_DIR / "android"
PUBLIC_DOWNLOAD_DIR = ROOT_DIR / "public" / "download"
DIST_RELEASE_DIR = ROOT_DIR / "dist-release"


def calculate_sha256(filepath: Path) -> str:
    sha = hashlib.sha256()
    with open(filepath, "rb") as f:
        while chunk := f.read(65536):
            sha.update(chunk)
    return sha.hexdigest()


def run_cmd(cmd: list[str], cwd: Path = ROOT_DIR) -> int:
    print(f">> Executing: {' '.join(cmd)}")
    res = subprocess.run(cmd, cwd=cwd)
    return res.returncode


def main() -> int:
    print("==================================================")
    print(">> MINDSET MACHINE — ANDROID APK RELEASE PIPELINE")
    print("==================================================")

    npm_bin = "npm.cmd" if platform.system() == "Windows" else "npm"
    npx_bin = "npx.cmd" if platform.system() == "Windows" else "npx"

    # Step 1: Vite build
    print("\n[1/4] Building Vite Production Web Bundle...")
    if run_cmd([npm_bin, "run", "build-only"]) != 0:
        print("[ERROR] Vite build failed.")
        return 1

    # Step 2: Capacitor Sync
    print("\n[2/4] Syncing Web Bundle to Capacitor Android Container...")
    if run_cmd([npx_bin, "cap", "sync", "android"]) != 0:
        print("[ERROR] Capacitor Android sync failed.")
        return 1

    # Step 3: Ensure Keystore & Run Gradle assembleRelease (produces v2/v3 signed APK)
    print("\n[3/4] Compiling & Signing Release APK via Gradle...")
    keystore_path = os.environ.get("ANDROID_KEYSTORE_PATH", "").strip()
    keystore_pass = os.environ.get("ANDROID_KEYSTORE_PASSWORD", "").strip() or "mindset123"
    key_alias = os.environ.get("ANDROID_KEY_ALIAS", "").strip() or "mindset"
    key_pass = os.environ.get("ANDROID_KEY_PASSWORD", "").strip() or keystore_pass

    if not keystore_path or not Path(keystore_path).exists():
        fallback_ks = ANDROID_DIR / "app" / "release-fallback.keystore"
        if not fallback_ks.exists():
            print("[INFO] No release keystore provided; generating fallback keystore for APK signing...")
            run_cmd([
                "keytool", "-genkeypair", "-v",
                "-keystore", str(fallback_ks),
                "-alias", key_alias,
                "-keyalg", "RSA",
                "-keysize", "2048",
                "-validity", "10000",
                "-storepass", keystore_pass,
                "-keypass", key_pass,
                "-dname", "CN=Mindset Machine, OU=Mobile, O=DangerLabs, L=SF, ST=CA, C=US",
            ])
        os.environ["ANDROID_KEYSTORE_PATH"] = str(fallback_ks)
        os.environ.setdefault("ANDROID_KEYSTORE_PASSWORD", keystore_pass)
        os.environ.setdefault("ANDROID_KEY_ALIAS", key_alias)
        os.environ.setdefault("ANDROID_KEY_PASSWORD", key_pass)

    gradlew = ANDROID_DIR / ("gradlew.bat" if platform.system() == "Windows" else "gradlew")
    if platform.system() != "Windows" and gradlew.exists():
        os.chmod(gradlew, 0o755)

    if run_cmd([str(gradlew), "assembleRelease"], cwd=ANDROID_DIR) != 0:
        print("[ERROR] Gradle assembleRelease failed.")
        return 1

    signed_gradle_apk = ANDROID_DIR / "app/build/outputs/apk/release/app-release.apk"
    unsigned_apk = ANDROID_DIR / "app/build/outputs/apk/release/app-release-unsigned.apk"
    built_apk = signed_gradle_apk if signed_gradle_apk.exists() else unsigned_apk
    if not built_apk.exists():
        print(f"[ERROR] Expected APK not found at: {built_apk}")
        return 1

    # Optional Step 3b: Sign APK (use provided keystore or generate fallback keystore so APK is always installable)
    keystore_path = os.environ.get("ANDROID_KEYSTORE_PATH", "").strip()
    keystore_pass = os.environ.get("ANDROID_KEYSTORE_PASSWORD", "").strip() or "mindset123"
    key_alias = os.environ.get("ANDROID_KEY_ALIAS", "").strip() or "mindset"
    key_pass = os.environ.get("ANDROID_KEY_PASSWORD", "").strip() or keystore_pass

    if not keystore_path or not Path(keystore_path).exists():
        fallback_ks = ANDROID_DIR / "app" / "release-fallback.keystore"
        if not fallback_ks.exists():
            print("[INFO] No release keystore provided; generating fallback keystore for APK signing...")
            run_cmd([
                "keytool", "-genkeypair", "-v",
                "-keystore", str(fallback_ks),
                "-alias", key_alias,
                "-keyalg", "RSA",
                "-keysize", "2048",
                "-validity", "10000",
                "-storepass", keystore_pass,
                "-keypass", key_pass,
                "-dname", "CN=Mindset Machine, OU=Mobile, O=DangerLabs, L=SF, ST=CA, C=US",
            ])
        keystore_path = str(fallback_ks)

    apk_to_package = built_apk
    if built_apk == unsigned_apk and keystore_path and Path(keystore_path).exists():
        signed_apk = ANDROID_DIR / "app/build/outputs/apk/release/app-release-signed.apk"
        apksigner = shutil.which("apksigner")
        if apksigner:
            sign_cmd = [
                apksigner, "sign",
                "--ks", keystore_path,
                "--ks-pass", f"pass:{keystore_pass}",
                "--ks-key-alias", key_alias,
                "--key-pass", f"pass:{key_pass}",
                "--out", str(signed_apk),
                str(built_apk),
            ]
            if run_cmd(sign_cmd) == 0 and signed_apk.exists():
                apk_to_package = signed_apk
                print("[INFO] APK signed with apksigner.")
        else:
            shutil.copyfile(built_apk, signed_apk)
            jarsigner_cmd = [
                "jarsigner", "-verbose",
                "-sigalg", "SHA256withRSA",
                "-digestalg", "SHA-256",
                "-keystore", keystore_path,
                "-storepass", keystore_pass,
                "-keypass", key_pass,
                str(signed_apk), key_alias,
            ]
            if run_cmd(jarsigner_cmd) == 0:
                apk_to_package = signed_apk
                print("[INFO] APK signed with jarsigner.")

    # Step 4: Staging release artifacts and checksums
    print("\n[4/4] Packaging Release Artifacts & SHA-256 Checksums...")
    PUBLIC_DOWNLOAD_DIR.mkdir(parents=True, exist_ok=True)
    DIST_RELEASE_DIR.mkdir(parents=True, exist_ok=True)

    pkg_data = json.loads((ROOT_DIR / "package.json").read_text(encoding="utf-8"))
    app_version = os.environ.get("APP_VERSION_NAME", "").strip() or pkg_data.get("version", "1.0.0")
    apk_filename = f"mindset-machine-v{app_version}.apk"

    target_public_apk = PUBLIC_DOWNLOAD_DIR / apk_filename
    target_dist_apk = DIST_RELEASE_DIR / apk_filename

    shutil.copyfile(apk_to_package, target_public_apk)
    shutil.copyfile(apk_to_package, target_dist_apk)

    size_bytes = target_public_apk.stat().st_size
    size_mb = round(size_bytes / (1024 * 1024), 2)
    sha256_hash = calculate_sha256(target_public_apk)

    metadata = {
        "appName": "Mindset Machine",
        "packageName": "com.mindset.machine",
        "version": "1.0.0",
        "releaseDate": datetime.now(timezone.utc).isoformat(),
        "apkFileName": "mindset-machine-release.apk",
        "sizeBytes": size_bytes,
        "sizeMB": size_mb,
        "sha256": sha256_hash,
        "architecture": "universal-arm64-v8a-x86_64",
        "minSdk": 24,
        "targetSdk": 34,
    }

    meta_json = json.dumps(metadata, indent=2)
    (PUBLIC_DOWNLOAD_DIR / "release-metadata.json").write_text(meta_json)
    (DIST_RELEASE_DIR / "release-metadata.json").write_text(meta_json)

    print("\n==================================================")
    print(">> RELEASE BUILD SUCCESSFUL!")
    print(f"APK Location: {target_public_apk}")
    print(f"File Size:    {size_mb} MB ({size_bytes} bytes)")
    print(f"SHA-256:      {sha256_hash}")
    print("==================================================")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
