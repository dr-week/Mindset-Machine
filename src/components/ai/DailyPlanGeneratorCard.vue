<script setup lang="ts">
import { ref } from 'vue'
import { Sparkles, Check } from 'lucide-vue-next'
import { useTasksStore } from '@/store/tasks'
import { generateDailyPlan, type DailyPlanSuggestion } from '@/services/ai/dailyPlanGenerator'

const tasksStore = useTasksStore()
const lifeContext = ref('')
const loading = ref(false)
const plan = ref<DailyPlanSuggestion | null>(null)
const applied = ref(false)

async function handleGenerate(): Promise<void> {
  loading.value = true
  applied.value = false
  try {
    plan.value = await generateDailyPlan({
      lifeContext: lifeContext.value,
      tasks: tasksStore.tasks,
      habits: tasksStore.habits,
      timetable: tasksStore.timetable,
      userEmail: tasksStore.googleUser?.email,
    })
  } finally {
    loading.value = false
  }
}

function handleApplyPlan(): void {
  if (!plan.value) return
  for (const t of plan.value.tasks) {
    tasksStore.addTask(t.title, t.priority, t.energy)
  }
  for (const b of plan.value.timetable) {
    tasksStore.addTimeBlock(b.title, b.category, b.startTime, b.endTime)
  }
  applied.value = true
}
</script>

<template>
  <section class="planner-card zuari-glass-surface zuari-gradient-indigo">
    <div class="planner-head">
      <Sparkles :size="14" class="text-ember" />
      <span>AI Daily Plan Generator</span>
    </div>
    <div class="planner-row">
      <input
        v-model="lifeContext"
        type="text"
        class="planner-input"
        placeholder="e.g. Interview prep, portfolio project, gym at 6pm..."
      />
      <button @click="handleGenerate" :disabled="loading" class="btn-gen" type="button">
        {{ loading ? 'Planning...' : 'Generate' }}
      </button>
    </div>

    <div v-if="plan" class="plan-preview">
      <p class="plan-summary">{{ plan.focusSummary }}</p>
      <ul class="plan-list">
        <li v-for="(t, i) in plan.tasks" :key="i">
          <span v-if="t.slot" class="slot-pill">{{ t.slot }}</span>
          <strong>{{ t.title }}</strong>
          <span v-if="t.why" class="why-text"> — {{ t.why }}</span>
        </li>
      </ul>
      <button @click="handleApplyPlan" :disabled="applied" class="btn-apply" type="button">
        <Check :size="13" />
        <span>{{ applied ? 'Added to Today!' : 'Apply to Today' }}</span>
      </button>
    </div>
  </section>
</template>

<style lang="scss" scoped>
.planner-card { padding: 12px; display: flex; flex-direction: column; gap: 8px; margin-bottom: 10px; }
.planner-head { display: flex; align-items: center; gap: 6px; font-size: 11px; font-weight: 700; color: #ff7a45; letter-spacing: 0.04em; }
.planner-row { display: flex; gap: 8px; min-width: 0; }
.planner-input { flex: 1; min-width: 0; padding: 8px 10px; color: #fff; font-size: 12px; min-height: 36px; box-sizing: border-box; }
.btn-gen, .btn-apply { display: inline-flex; align-items: center; justify-content: center; gap: 5px; padding: 8px 12px; border-radius: 8px; font-size: 11.5px; font-weight: 700; cursor: pointer; min-height: 36px; color: #fff; background: #ff5722; border: 1px solid #ff7a45; }
.plan-preview { display: flex; flex-direction: column; gap: 6px; padding-top: 6px; border-top: 1px solid rgba(255,255,255,0.1); }
.plan-summary { margin: 0; font-size: 11.5px; color: rgba(255,255,255,0.85); }
.plan-list { margin: 0; padding-left: 16px; font-size: 11.5px; color: rgba(255,255,255,0.85); display: flex; flex-direction: column; gap: 4px; }
.slot-pill { font-size: 10px; font-weight: 700; color: #ff7a45; margin-right: 5px; }
.why-text { font-size: 10.5px; color: rgba(255,255,255,0.62); }
.text-ember { color: #ff5722; }
</style>
