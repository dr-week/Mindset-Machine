<script setup lang="ts">
import { ref } from 'vue'
import { Capacitor } from '@capacitor/core'
import { DownloadCloud, RefreshCw } from 'lucide-vue-next'
import {
  checkOtaUpdate,
  applyOtaUpdate,
  getLocalOtaVersion,
  type OtaManifest,
} from '@/services/updater/otaUpdater'
import {
  checkApkUpdate,
  downloadAndInstallApk,
  getLocalApkVersion,
  type ApkReleaseMetadata,
} from '@/services/updater/apkUpdater'
import { checkWebUpdate, reloadWebApp } from '@/services/updater/webUpdater'

const isNative = Capacitor.isNativePlatform()
const webVersion = ref(getLocalOtaVersion())
const apkVersion = ref(getLocalApkVersion())
const checking = ref(false)
const statusText = ref('Up to date')
const otaManifest = ref<OtaManifest | null>(null)
const apkMeta = ref<ApkReleaseMetadata | null>(null)
const webHasUpdate = ref(false)

async function handleCheckUpdates(): Promise<void> {
  checking.value = true
  statusText.value = 'Checking for updates...'
  try {
    if (isNative) {
      const [ota, apk] = await Promise.all([checkOtaUpdate(), checkApkUpdate()])
      otaManifest.value = ota.hasUpdate ? ota.manifest : null
      apkMeta.value = apk.hasUpdate ? apk.metadata : null
      if (ota.hasUpdate) {
        statusText.value = `OTA bundle v${ota.latestVersion} ready`
      } else if (apk.hasUpdate) {
        statusText.value = `Native APK v${apk.latestVersion} available`
      } else {
        statusText.value = 'All tiers up to date'
      }
    } else {
      const web = await checkWebUpdate()
      webHasUpdate.value = web.hasUpdate
      statusText.value = web.hasUpdate
        ? `New web build v${web.latestVersion} live`
        : 'Web app is up to date'
    }
  } finally {
    checking.value = false
  }
}

async function handleInstallOta(): Promise<void> {
  if (!otaManifest.value) return
  statusText.value = 'Applying OTA bundle...'
  const ok = await applyOtaUpdate(otaManifest.value)
  if (ok) {
    webVersion.value = otaManifest.value.version
    otaManifest.value = null
    statusText.value = 'OTA applied! Reloading...'
    reloadWebApp()
  } else {
    statusText.value = 'OTA update failed'
  }
}

async function handleInstallApk(): Promise<void> {
  statusText.value = 'Launching APK installer...'
  await downloadAndInstallApk(apkMeta.value)
}
</script>

<template>
  <section class="drawer-box zuari-glass-surface zuari-gradient-cyan">
    <div class="box-label"><DownloadCloud :size="13" /><span>APP UPDATES</span></div>
    <div class="version-row">
      <span>Web: v{{ webVersion }}</span>
      <span v-if="isNative">APK: v{{ apkVersion }}</span>
    </div>
    <p class="status-text">{{ statusText }}</p>
    <div class="actions-row">
      <button @click="handleCheckUpdates" :disabled="checking" class="btn-outline" type="button">
        <RefreshCw :size="12" />
        <span>{{ checking ? 'Checking...' : 'Check for Updates' }}</span>
      </button>
      <button v-if="otaManifest" @click="handleInstallOta" class="btn-accent" type="button">
        Install OTA
      </button>
      <button v-if="apkMeta" @click="handleInstallApk" class="btn-accent" type="button">
        Update APK
      </button>
      <button v-if="webHasUpdate" @click="reloadWebApp" class="btn-accent" type="button">
        Reload
      </button>
    </div>
  </section>
</template>

<style lang="scss" scoped>
.drawer-box { background: rgba(255, 255, 255, 0.025); border: 1px solid rgba(255, 255, 255, 0.08); border-radius: 10px; padding: 11px; display: flex; flex-direction: column; gap: 8px; }
.box-label { display: flex; align-items: center; gap: 6px; font-size: 10px; font-weight: 700; color: #ff7a45; letter-spacing: 0.06em; }
.version-row { display: flex; justify-content: space-between; font-size: 11px; color: rgba(255, 255, 255, 0.8); }
.status-text { margin: 0; font-size: 11px; color: rgba(255, 255, 255, 0.65); }
.actions-row { display: flex; flex-wrap: wrap; gap: 6px; }
.btn-outline, .btn-accent { display: inline-flex; align-items: center; justify-content: center; gap: 5px; padding: 7px 11px; border-radius: 6px; font-size: 11px; font-weight: 700; cursor: pointer; min-height: 36px; }
.btn-outline { background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(255, 255, 255, 0.12); color: #fff; }
.btn-accent { background: #ff5722; border: 1px solid #ff7a45; color: #fff; }
</style>
