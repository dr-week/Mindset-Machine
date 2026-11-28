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
import tempfile
from datetime import datetime, timezone
from pathlib import Path

ROOT_DIR = Path(__file__).resolve().parents[2]
ANDROID_DIR = ROOT_DIR / "android"
PUBLIC_DOWNLOAD_DIR = ROOT_DIR / "public" / "download"
DIST_RELEASE_DIR = ROOT_DIR / "dist-release"

SENSITIVE_FLAGS = {"--ks-pass", "--key-pass", "-storepass", "-keypass"}


def calculate_sha256(filepath: Path) -> str:
    sha = hashlib.sha256()
    with open(filepath, "rb") as f:
        while chunk := f.read(65536):
            sha.update(chunk)
    return sha.hexdigest()


def format_cmd_for_log(cmd: list[str]) -> str:
    redacted: list[str] = []
    mask_next = False
    for arg in cmd:
        if mask_next:
            redacted.append("***")
            mask_next = False
        elif arg in SENSITIVE_FLAGS:
            redacted.append(arg)
            mask_next = True
        else:
            redacted.append(arg)
    return " ".join(redacted)


def run_cmd(cmd: list[str], cwd: Path = ROOT_DIR) -> int:
    print(f">> Executing: {format_cmd_for_log(cmd)}")
    try:
        res = subprocess.run(cmd, cwd=cwd)
        return res.returncode
    except FileNotFoundError:
        print(f"[ERROR] Command not found: {cmd[0]}")
        return 127


def atomic_copy(src: Path, dst: Path) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(
        dir=dst.parent, delete=False, suffix=".tmp"
    ) as tmp:
        tmp_path = Path(tmp.name)
    try:
        shutil.copyfile(src, tmp_path)
        os.replace(tmp_path, dst)
    except Exception:
        tmp_path.unlink(missing_ok=True)
        raise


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
    print(">> MINDSET MACHINE — ANDROID APK RELEASE PIPELINE")
    print("==================================================")

    npm_bin = "npm.cmd" if platform.system() == "Windows" else "npm"
    npx_bin = "npx.cmd" if platform.system() == "Windows" else "npx"
    gradlew = ANDROID_DIR / ("gradlew.bat" if platform.system() == "Windows" else "gradlew")

    for tool in (npm_bin, npx_bin):
        if not shutil.which(tool):
            print(f"[ERROR] Required tool '{tool}' not found in PATH.")
            return 1

    if not ANDROID_DIR.is_dir() or not gradlew.exists():
        print(f"[ERROR] Android project or Gradle wrapper missing under: {ANDROID_DIR}")
        return 1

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

    # Step 3: Gradle assembleRelease
    print("\n[3/4] Compiling Release APK via Gradle...")
    if platform.system() != "Windows":
        os.chmod(gradlew, 0o755)

    if run_cmd([str(gradlew), "assembleRelease"], cwd=ANDROID_DIR) != 0:
        print("[ERROR] Gradle assembleRelease failed. Ensure JAVA_HOME and ANDROID_HOME are set.")
        return 1

    built_apk = ANDROID_DIR / "app/build/outputs/apk/release/app-release-unsigned.apk"
    if not built_apk.exists():
        print(f"[ERROR] Expected APK not found at: {built_apk}")
        return 1

    # Step 3b: Align APK with zipalign (if available) before signing
    apk_to_sign = built_apk
    aligned_apk = ANDROID_DIR / "app/build/outputs/apk/release/app-release-aligned.apk"
    zipalign = shutil.which("zipalign")
    if zipalign:
        if run_cmd([zipalign, "-p", "-f", "4", str(built_apk), str(aligned_apk)]) == 0 and aligned_apk.exists():
            apk_to_sign = aligned_apk
            print("[INFO] APK aligned with zipalign.")
        else:
            print("[WARN] zipalign failed; continuing with unaligned APK.")

    # Step 3c: Sign APK (use provided keystore or generate local-dev fallback keystore)
    keystore_path = os.environ.get("ANDROID_KEYSTORE_PATH", "").strip()
    keystore_pass = os.environ.get("ANDROID_KEYSTORE_PASSWORD", "").strip()
    key_alias = os.environ.get("ANDROID_KEY_ALIAS", "").strip() or "mindset"
    key_pass = os.environ.get("ANDROID_KEY_PASSWORD", "").strip() or keystore_pass
    generated_fallback_ks: Path | None = None

    if keystore_path:
        if not Path(keystore_path).exists():
            print(f"[ERROR] ANDROID_KEYSTORE_PATH does not exist: {keystore_path}")
            return 1
        if not keystore_pass:
            print("[ERROR] ANDROID_KEYSTORE_PASSWORD must be set when ANDROID_KEYSTORE_PATH is provided.")
            return 1
    else:
        fallback_ks = ANDROID_DIR / "app" / "release-fallback.keystore"
        keystore_pass = keystore_pass or "mindset-local-dev"
        key_pass = key_pass or keystore_pass
        if not fallback_ks.exists():
            if not shutil.which("keytool"):
                print("[ERROR] 'keytool' not found in PATH; cannot generate fallback keystore.")
                return 1
            print("[WARN] No ANDROID_KEYSTORE_PATH provided; generating local-dev fallback keystore...")
            rc = run_cmd([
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
            if rc != 0 or not fallback_ks.exists():
                print("[ERROR] Failed to generate fallback keystore with keytool.")
                return 1
            generated_fallback_ks = fallback_ks
        keystore_path = str(fallback_ks)

    signed_apk = ANDROID_DIR / "app/build/outputs/apk/release/app-release-signed.apk"
    try:
        apksigner = shutil.which("apksigner")
        if apksigner:
            sign_cmd = [
                apksigner, "sign",
                "--ks", keystore_path,
                "--ks-pass", f"pass:{keystore_pass}",
                "--ks-key-alias", key_alias,
                "--key-pass", f"pass:{key_pass}",
                "--out", str(signed_apk),
                str(apk_to_sign),
            ]
            if run_cmd(sign_cmd) != 0 or not signed_apk.exists():
                print("[ERROR] APK signing with apksigner failed.")
                return 1
            print("[INFO] APK signed with apksigner.")
        else:
            if not shutil.which("jarsigner"):
                print("[ERROR] Neither 'apksigner' nor 'jarsigner' found in PATH; cannot sign APK.")
                return 1
            atomic_copy(apk_to_sign, signed_apk)
            jarsigner_cmd = [
                "jarsigner", "-verbose",
                "-sigalg", "SHA256withRSA",
                "-digestalg", "SHA-256",
                "-keystore", keystore_path,
                "-storepass", keystore_pass,
                "-keypass", key_pass,
                str(signed_apk), key_alias,
            ]
            if run_cmd(jarsigner_cmd) != 0:
                signed_apk.unlink(missing_ok=True)
                print("[ERROR] APK signing with jarsigner failed.")
                return 1
            print("[INFO] APK signed with jarsigner.")
    finally:
        if generated_fallback_ks and os.environ.get("CI") == "true":
            generated_fallback_ks.unlink(missing_ok=True)

    apk_to_package = signed_apk

    # Step 4: Staging release artifacts and checksums
    print("\n[4/4] Packaging Release Artifacts & SHA-256 Checksums...")
    target_public_apk = PUBLIC_DOWNLOAD_DIR / "mindset-machine-release.apk"
    target_dist_apk = DIST_RELEASE_DIR / "mindset-machine-release.apk"

    atomic_copy(apk_to_package, target_public_apk)
    atomic_copy(apk_to_package, target_dist_apk)

    size_bytes = target_public_apk.stat().st_size
    size_mb = round(size_bytes / (1024 * 1024), 2)
    sha256_hash = calculate_sha256(target_public_apk)

    ref_name = os.environ.get("GITHUB_REF_NAME", "").strip()
    if ref_name.startswith("v") and len(ref_name) > 1 and ref_name[1].isdigit():
        app_version = ref_name[1:]
    else:
        pkg_json = ROOT_DIR / "package.json"
        app_version = json.loads(pkg_json.read_text(encoding="utf-8")).get("version", "1.0.0")

    metadata = {
        "appName": "Mindset Machine",
        "packageName": "com.mindset.app",
        "version": app_version,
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
    atomic_write_text(PUBLIC_DOWNLOAD_DIR / "release-metadata.json", meta_json)
    atomic_write_text(DIST_RELEASE_DIR / "release-metadata.json", meta_json)

    print("\n==================================================")
    print(">> RELEASE BUILD SUCCESSFUL!")
    print(f"APK Location: {target_public_apk}")
    print(f"File Size:    {size_mb} MB ({size_bytes} bytes)")
    print(f"SHA-256:      {sha256_hash}")
    print("==================================================")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
