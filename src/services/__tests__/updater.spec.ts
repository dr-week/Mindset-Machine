import { describe, it, expect, vi, beforeEach } from 'vitest'
import { compareSemver, isNewerVersion } from '@/services/updater/versionUtils'
import { checkOtaUpdate } from '@/services/updater/otaUpdater'
import { checkApkUpdate, downloadAndInstallApk } from '@/services/updater/apkUpdater'
import { Capacitor } from '@capacitor/core'

describe('Updater Services', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it('compares semver strings accurately', () => {
    expect(compareSemver('1.2.3', '1.2.3')).toBe(0)
    expect(compareSemver('1.2.4', '1.2.3')).toBe(1)
    expect(compareSemver('1.2.3', '1.3.0')).toBe(-1)
    expect(isNewerVersion('v2.0.0', '1.9.9')).toBe(true)
    expect(isNewerVersion('0.1.0', '0.1.0')).toBe(false)
  })

  it('parses OTA manifest and detects newer bundle', async () => {
    localStorage.setItem('mindset_ota_version', '0.1.0')
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        version: '0.1.5',
        url: 'https://dr-week.github.io/Mindset-Machine/download/dist-bundle.zip',
        sha256: 'abc123',
        releasedAt: '2026-11-28T00:00:00Z',
      }),
    } as Response)

    const result = await checkOtaUpdate()
    expect(result.hasUpdate).toBe(true)
    expect(result.currentVersion).toBe('0.1.0')
    expect(result.latestVersion).toBe('0.1.5')
    expect(result.manifest?.sha256).toBe('abc123')
  })

  it('detects newer APK release and triggers installer', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        version: '1.2.0',
        apkFileName: 'mindset-machine-release.apk',
        sizeMB: 4.5,
      }),
    } as Response)

    const apkCheck = await checkApkUpdate()
    expect(apkCheck.hasUpdate).toBe(true)
    expect(apkCheck.latestVersion).toBe('1.2.0')

    vi.spyOn(Capacitor, 'getPlatform').mockReturnValue('android')
    const openSpy = vi.spyOn(window, 'open').mockImplementation(() => null)
    const triggered = await downloadAndInstallApk(apkCheck.metadata)
    expect(triggered).toBe(true)
    expect(openSpy).toHaveBeenCalledWith(
      'https://github.com/dr-week/Mindset-Machine/releases/download/v1.2.0/mindset-machine-release.apk',
      '_system'
    )
  })
})
