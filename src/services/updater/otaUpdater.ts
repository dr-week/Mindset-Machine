import { Capacitor } from '@capacitor/core'
import { CapacitorUpdater } from '@capgo/capacitor-updater'
import { CURRENT_APP_VERSION, OTA_MANIFEST_URL, isNewerVersion } from './versionUtils'

export interface OtaManifest {
  version: string
  url: string
  sha256: string
  releasedAt: string
}

export interface OtaCheckResult {
  hasUpdate: boolean
  currentVersion: string
  latestVersion: string
  manifest: OtaManifest | null
}

const OTA_VERSION_KEY = 'mindset_ota_version'

export function getLocalOtaVersion(): string {
  return localStorage.getItem(OTA_VERSION_KEY) || CURRENT_APP_VERSION
}

export async function fetchOtaManifest(): Promise<OtaManifest | null> {
  try {
    const res = await fetch(`${OTA_MANIFEST_URL}?t=${Date.now()}`, { cache: 'no-store' })
    if (!res.ok) return null
    const data = (await res.json()) as Partial<OtaManifest>
    if (!data.version || !data.url) return null
    return {
      version: data.version,
      url: data.url,
      sha256: data.sha256 ?? '',
      releasedAt: data.releasedAt ?? '',
    }
  } catch {
    return null
  }
}

export async function checkOtaUpdate(): Promise<OtaCheckResult> {
  const currentVersion = getLocalOtaVersion()
  const manifest = await fetchOtaManifest()
  if (!manifest) {
    return { hasUpdate: false, currentVersion, latestVersion: currentVersion, manifest: null }
  }
  return {
    hasUpdate: isNewerVersion(manifest.version, currentVersion),
    currentVersion,
    latestVersion: manifest.version,
    manifest,
  }
}

export async function applyOtaUpdate(manifest: OtaManifest): Promise<boolean> {
  if (!Capacitor.isNativePlatform()) return false
  try {
    const bundle = await CapacitorUpdater.download({
      url: manifest.url,
      version: manifest.version,
    })
    await CapacitorUpdater.set({ id: bundle.id })
    localStorage.setItem(OTA_VERSION_KEY, manifest.version)
    return true
  } catch {
    return false
  }
}

export async function initOtaUpdaterOnLaunch(): Promise<void> {
  if (!Capacitor.isNativePlatform()) return
  try {
    await CapacitorUpdater.notifyAppReady()
    const check = await checkOtaUpdate()
    if (check.hasUpdate && check.manifest) {
      await applyOtaUpdate(check.manifest)
    }
  } catch {
    // Non-fatal on launch
  }
}
