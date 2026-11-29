import { Capacitor } from '@capacitor/core'
import { APK_DOWNLOAD_URL, APK_METADATA_URL, isNewerVersion } from './versionUtils'

export interface ApkReleaseMetadata {
  appName: string
  packageName: string
  version: string
  releaseDate: string
  apkFileName: string
  sizeBytes: number
  sizeMB: number
  sha256: string
}

export interface ApkCheckResult {
  hasUpdate: boolean
  currentVersion: string
  latestVersion: string
  metadata: ApkReleaseMetadata | null
}

const NATIVE_APK_VERSION_KEY = 'mindset_native_apk_version'
const DEFAULT_NATIVE_VERSION = '1.0.0'

export function getLocalApkVersion(): string {
  return localStorage.getItem(NATIVE_APK_VERSION_KEY) || DEFAULT_NATIVE_VERSION
}

export async function fetchApkMetadata(): Promise<ApkReleaseMetadata | null> {
  try {
    const res = await fetch(`${APK_METADATA_URL}?t=${Date.now()}`, { cache: 'no-store' })
    if (!res.ok) return null
    const data = (await res.json()) as Partial<ApkReleaseMetadata>
    if (!data.version) return null
    return {
      appName: data.appName ?? 'Mindset Machine',
      packageName: data.packageName ?? 'com.dangerlabs.mindsetmachine',
      version: data.version,
      releaseDate: data.releaseDate ?? '',
      apkFileName: data.apkFileName ?? 'mindset-machine-release.apk',
      sizeBytes: data.sizeBytes ?? 0,
      sizeMB: data.sizeMB ?? 0,
      sha256: data.sha256 ?? '',
    }
  } catch {
    return null
  }
}

export async function checkApkUpdate(): Promise<ApkCheckResult> {
  const currentVersion = getLocalApkVersion()
  const metadata = await fetchApkMetadata()
  if (!metadata) {
    return { hasUpdate: false, currentVersion, latestVersion: currentVersion, metadata: null }
  }
  return {
    hasUpdate: isNewerVersion(metadata.version, currentVersion),
    currentVersion,
    latestVersion: metadata.version,
    metadata,
  }
}

export async function downloadAndInstallApk(metadata?: ApkReleaseMetadata | null): Promise<boolean> {
  const url =
    metadata?.version && metadata?.apkFileName
      ? `https://github.com/dr-week/Mindset-Machine/releases/download/v${metadata.version}/${metadata.apkFileName}`
      : APK_DOWNLOAD_URL
  if (Capacitor.getPlatform() === 'android') {
    window.open(url, '_system')
    if (metadata?.version) {
      localStorage.setItem(NATIVE_APK_VERSION_KEY, metadata.version)
    }
    return true
  }
  window.open(url, '_blank', 'noopener,noreferrer')
  return true
}
