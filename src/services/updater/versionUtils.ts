export const OTA_MANIFEST_URL =
  'https://dr-week.github.io/Mindset-Machine/download/ota-manifest.json'

export const APK_METADATA_URL =
  'https://dr-week.github.io/Mindset-Machine/download/release-metadata.json'

export const APK_DOWNLOAD_URL =
  'https://github.com/dr-week/Mindset-Machine/releases/latest/download/mindset-machine-release.apk'

export const CURRENT_APP_VERSION =
  (import.meta.env.VITE_APP_VERSION as string | undefined) || '0.0.0'

/**
 * Compare two semver strings (e.g. "1.2.3" vs "1.2.4").
 * Returns 1 if a > b, -1 if a < b, 0 if equal.
 */
export function compareSemver(a: string, b: string): number {
  const pa = a.replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0)
  const pb = b.replace(/^v/, '').split('.').map((n) => parseInt(n, 10) || 0)
  const len = Math.max(pa.length, pb.length, 3)
  for (let i = 0; i < len; i++) {
    const va = pa[i] ?? 0
    const vb = pb[i] ?? 0
    if (va > vb) return 1
    if (va < vb) return -1
  }
  return 0
}

export function isNewerVersion(latest: string, current: string): boolean {
  return compareSemver(latest, current) > 0
}
