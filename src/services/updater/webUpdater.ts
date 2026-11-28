import { fetchOtaManifest } from './otaUpdater'
import { CURRENT_APP_VERSION, isNewerVersion } from './versionUtils'

export interface WebUpdateResult {
  hasUpdate: boolean
  currentVersion: string
  latestVersion: string
  releasedAt: string
}

export async function checkWebUpdate(): Promise<WebUpdateResult> {
  const manifest = await fetchOtaManifest()
  if (!manifest) {
    return {
      hasUpdate: false,
      currentVersion: CURRENT_APP_VERSION,
      latestVersion: CURRENT_APP_VERSION,
      releasedAt: '',
    }
  }
  return {
    hasUpdate: isNewerVersion(manifest.version, CURRENT_APP_VERSION),
    currentVersion: CURRENT_APP_VERSION,
    latestVersion: manifest.version,
    releasedAt: manifest.releasedAt,
  }
}

export function reloadWebApp(): void {
  window.location.reload()
}
