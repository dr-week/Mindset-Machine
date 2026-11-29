<script setup lang="ts">
import { ref, onMounted } from 'vue'
import { User, LogIn, LogOut, RefreshCw, Sparkles, Info, FileSpreadsheet, FileText } from 'lucide-vue-next'
import { CURRENT_APP_VERSION } from '@/services/updater/versionUtils'
import { useTasksStore } from '@/store/tasks'
import { loadFromStorage } from '@/data/persistence'
import { gisAuthClient } from '@/services/google/gisAuthClient'
import { googleAuthService } from '@/services/google/googleAuthService'
import { storageManager } from '@/services/storage/storageManager'
import { pullGoogleTasks } from '@/services/google/googleTasksSync'
import { syncTasksToGoogleSheet, exportRoutineToGoogleDoc } from '@/services/google/googleWorkspaceSync'
import { getGeminiApiKey, setGeminiApiKey, testGeminiConnection } from '@/services/ai/geminiClient'
import AppUpdatesPanel from './AppUpdatesPanel.vue'

const tasksStore = useTasksStore()
const user = ref(googleAuthService.getUser())
const geminiKey = ref(getGeminiApiKey())
const syncStatus = ref('')
const geminiStatus = ref('')

onMounted(() => { user.value = googleAuthService.getUser() })

function hydrateIsolatedUserStore(): void {
  tasksStore.tasks = loadFromStorage('tasks', [])
  tasksStore.goals = loadFromStorage('goals', [])
  tasksStore.timetable = loadFromStorage('timetable', [])
  tasksStore.habits = loadFromStorage('habits', [])
  tasksStore.notes = loadFromStorage('notes', [])
  geminiKey.value = getGeminiApiKey()
}

async function handleGoogleLogin(): Promise<void> {
  syncStatus.value = 'Connecting Google...'
  try {
    const token = await gisAuthClient.requestAccessToken()
    const profile = await googleAuthService.connectWithToken(token)
    user.value = profile
    tasksStore.googleUser = profile
    hydrateIsolatedUserStore()
    syncStatus.value = `Private workspace ready for ${profile.email}`
  } catch (err: unknown) {
    syncStatus.value = err instanceof Error ? err.message : 'Google Sign-In failed'
  }
}

function handleGoogleLogout(): void {
  gisAuthClient.clearToken(); googleAuthService.signOut(); user.value = null; tasksStore.googleUser = null
  tasksStore.tasks = []; tasksStore.goals = []; tasksStore.timetable = []; tasksStore.habits = []; tasksStore.notes = []; geminiKey.value = ''
  syncStatus.value = 'Signed out — workspace cleared'
}

async function handleSyncNow(): Promise<void> {
  syncStatus.value = 'Syncing...'
  const res = await storageManager.syncNow({ tasks: tasksStore.tasks, goals: tasksStore.goals, habits: tasksStore.habits, mindsetLogs: [] })
  syncStatus.value = res.success ? 'Synced to Drive' : 'Sync failed'
}

async function handlePullGoogleTasks(): Promise<void> {
  const token = user.value?.accessToken || gisAuthClient.getAccessToken()
  if (!token) { syncStatus.value = 'Sign in with Google first'; return }
  const items = await pullGoogleTasks(token)
  let added = 0
  for (const item of items) {
    if (!tasksStore.tasks.some((t) => t.title === item.title)) { tasksStore.addTask(item.title, 'medium', 'flow'); added += 1 }
  }
  syncStatus.value = added > 0 ? `Imported ${added} Google Tasks` : 'No new Google Tasks'
}

async function handleExportSheet(): Promise<void> {
  const token = user.value?.accessToken || gisAuthClient.getAccessToken()
  if (!token || !user.value) return
  syncStatus.value = 'Saving to Google Sheets...'
  syncStatus.value = (await syncTasksToGoogleSheet(token, user.value.email, tasksStore.tasks)).ok ? 'Saved to Google Sheets!' : 'Sheets export failed'
}

async function handleExportDoc(): Promise<void> {
  const token = user.value?.accessToken || gisAuthClient.getAccessToken()
  if (!token || !user.value) return
  syncStatus.value = 'Saving to Google Docs...'
  syncStatus.value = (await exportRoutineToGoogleDoc(token, user.value.email, tasksStore.timetable)).ok ? 'Saved to Google Docs!' : 'Docs export failed'
}

function handleSaveGemini(): void { setGeminiApiKey(geminiKey.value); geminiStatus.value = 'Saved!' }
async function handleTestGemini(): Promise<void> {
  setGeminiApiKey(geminiKey.value); geminiStatus.value = 'Testing...'
  geminiStatus.value = (await testGeminiConnection()).message
}
</script>

<template>
  <div class="profile-view">
    <section class="profile-card zuari-glass-surface zuari-gradient-indigo">
      <div class="card-head"><User :size="15" /><span>GOOGLE ACCOUNT</span></div>
      <div v-if="user" class="user-row">
        <div class="avatar">{{ (user.name || user.email || 'U')[0]?.toUpperCase() }}</div>
        <div class="user-meta"><strong>{{ user.name || 'Google User' }}</strong><span>{{ user.email }}</span></div>
      </div>
      <p v-else class="muted">Sign up or sign in with Google for your own private workspace &amp; Drive sync.</p>
      <div class="btn-row">
        <button v-if="!user" @click="handleGoogleLogin" class="btn-accent" type="button"><LogIn :size="13" /><span>Sign up / Sign in with Google</span></button>
        <template v-else>
          <button @click="handleSyncNow" class="btn-outline" type="button"><RefreshCw :size="13" /><span>Sync Drive</span></button>
          <button @click="handlePullGoogleTasks" class="btn-outline" type="button"><span>Pull Tasks</span></button>
          <button @click="handleExportSheet" class="btn-outline" type="button"><FileSpreadsheet :size="13" /><span>Sheets</span></button>
          <button @click="handleExportDoc" class="btn-outline" type="button"><FileText :size="13" /><span>Docs</span></button>
          <button @click="handleGoogleLogout" class="btn-outline" type="button"><LogOut :size="13" /><span>Sign Out</span></button>
        </template>
      </div>
      <p v-if="syncStatus" class="status-msg">{{ syncStatus }}</p>
    </section>

    <section class="profile-card zuari-glass-surface zuari-gradient-amber">
      <div class="card-head"><Sparkles :size="15" /><span>GEMINI AI</span></div>
      <input v-model="geminiKey" type="password" placeholder="Gemini API Key (AIza...)" class="key-input" />
      <div class="btn-row">
        <button @click="handleSaveGemini" class="btn-outline" type="button">Save Key</button>
        <button @click="handleTestGemini" class="btn-outline" type="button">Test</button>
      </div>
      <p v-if="geminiStatus" class="status-msg">{{ geminiStatus }}</p>
    </section>

    <AppUpdatesPanel />

    <section class="profile-card zuari-glass-surface zuari-gradient-emerald">
      <div class="card-head"><Info :size="15" /><span>ABOUT</span></div>
      <div class="user-meta">
        <strong>Mindset Machine · v{{ CURRENT_APP_VERSION }}</strong>
        <span>A local-first daily focus &amp; routine app built to turn goals into clear daily action.</span>
        <span>Built by danger.labs</span>
      </div>
    </section>
  </div>
</template>

<style lang="scss" scoped>
.profile-view { display: flex; flex-direction: column; gap: 12px; width: 100%; max-width: 100%; box-sizing: border-box; }
.profile-card { padding: var(--mm-pad-outer); display: flex; flex-direction: column; gap: 10px; }
.card-head { display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700; color: #ff7a45; letter-spacing: 0.06em; }
.user-row { display: flex; align-items: center; gap: 10px; }
.avatar { width: 38px; height: 38px; border-radius: 50%; background: #ff5722; color: #fff; font-weight: 700; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
.user-meta { display: flex; flex-direction: column; font-size: 12px; color: #fff; span { font-size: 11px; color: rgba(255,255,255,0.65); } }
.muted, .status-msg { margin: 0; font-size: 11.5px; color: rgba(255,255,255,0.72); }
.key-input { width: 100%; padding: 8px 10px; color: #fff; font-size: 12px; min-height: 36px; box-sizing: border-box; }
.btn-row { display: flex; flex-wrap: wrap; gap: 8px; }
.btn-outline, .btn-accent { display: inline-flex; align-items: center; gap: 6px; padding: 8px 12px; font-size: 11.5px; font-weight: 700; cursor: pointer; min-height: 36px; color: #fff; }
.btn-outline { background: rgba(255,255,255,0.06); border: 1px solid rgba(255,255,255,0.14); }
.btn-accent { background: #ff5722; border: 1px solid #ff7a45; }
</style>
