<script setup lang="ts">
import { ref, computed, onUnmounted } from 'vue'
import { Wind, Zap } from 'lucide-vue-next'
import { useTasksStore } from '@/store/tasks'

const tasksStore = useTasksStore()
const secondsLeft = ref(0)
const statusMsg = ref('Break distractions with a 60s reset.')
let timer: ReturnType<typeof setInterval> | null = null

const phaseLabel = computed(() => {
  if (secondsLeft.value <= 0) return '60s Breathing'
  const mod = (60 - secondsLeft.value) % 12
  if (mod < 4) return `Inhale · ${secondsLeft.value}s`
  if (mod < 8) return `Hold · ${secondsLeft.value}s`
  return `Exhale · ${secondsLeft.value}s`
})

function startBreathing(): void {
  if (timer) clearInterval(timer)
  secondsLeft.value = 60
  statusMsg.value = 'Follow the 4-4-4 breathing rhythm.'
  timer = setInterval(() => {
    secondsLeft.value -= 1
    if (secondsLeft.value <= 0 && timer) {
      clearInterval(timer)
      timer = null
      tasksStore.hunterStats.xp += 15
      statusMsg.value = 'Reset complete! +15 XP earned.'
    }
  }, 1000)
}

function completePushups(): void {
  tasksStore.hunterStats.xp += 15
  statusMsg.value = '15 Push-ups logged! +15 XP earned.'
}

onUnmounted(() => { if (timer) clearInterval(timer) })
</script>

<template>
  <section class="reset-card zuari-card">
    <div class="reset-head">
      <Wind :size="15" class="text-ember" />
      <span>Focus Reset</span>
    </div>
    <p class="reset-sub">{{ statusMsg }}</p>
    <div class="reset-actions">
      <button @click="startBreathing" class="btn-outline" type="button">{{ phaseLabel }}</button>
      <button @click="completePushups" class="btn-accent" type="button"><Zap :size="13" /><span>15 Push-ups</span></button>
    </div>
  </section>
</template>

<style lang="scss" scoped>
.reset-card { padding: var(--mm-pad-outer); display: flex; flex-direction: column; gap: 10px; }
.reset-head { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 700; color: #fff; }
.reset-sub { margin: 0; font-size: 11.5px; color: rgba(255, 255, 255, 0.72); }
.reset-actions { display: flex; flex-wrap: wrap; gap: 8px; }
.btn-outline, .btn-accent { display: inline-flex; align-items: center; gap: 5px; padding: 8px 12px; font-size: 11.5px; font-weight: 700; cursor: pointer; min-height: 36px; color: #fff; }
.btn-outline { background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.14); }
.btn-accent { background: #ff5722; border: 1px solid #ff7a45; }
.text-ember { color: #ff5722; }
</style>
