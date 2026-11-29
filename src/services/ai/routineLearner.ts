import type { Task, Habit, TimeBlock, EnergyLevel } from '@/types/mindset'
import { loadFromStorage, saveToStorage } from '@/data/persistence'

export interface DailyPatternProfile {
  bestEnergyMode: EnergyLevel
  strongestPeriod: 'morning' | 'afternoon' | 'evening'
  completionRate: number
  topCompletedTitles: string[]
  suggestedRoutineTasks: { title: string; energy: EnergyLevel; reason: string }[]
  updatedAt: string
}

const PATTERN_KEY = 'mindset_daily_pattern_profile'

export function learnFromDailyLife(
  tasks: Task[],
  habits: Habit[],
  timetable: TimeBlock[]
): DailyPatternProfile {
  const completed = tasks.filter((t) => t.completed)
  const energyCounts: Record<EnergyLevel, number> = { deep: 0, flow: 0, quick: 0 }
  for (const t of completed) {
    energyCounts[t.energy ?? 'flow'] += 1
  }

  const bestEnergyMode = (Object.entries(energyCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ??
    'deep') as EnergyLevel

  const periodCounts: Record<'morning' | 'afternoon' | 'evening', number> = {
    morning: 0,
    afternoon: 0,
    evening: 0,
  }
  for (const h of habits) {
    if (h.completedToday) periodCounts[h.period] += 1
  }
  const strongestPeriod = (Object.entries(periodCounts).sort((a, b) => b[1] - a[1])[0]?.[0] ??
    'morning') as 'morning' | 'afternoon' | 'evening'

  const totalItems = tasks.length + timetable.length
  const doneItems = completed.length + timetable.filter((b) => b.completed).length
  const completionRate = totalItems > 0 ? Math.round((doneItems / totalItems) * 100) : 0

  const suggestedRoutineTasks: { title: string; energy: EnergyLevel; reason: string }[] = []

  if (tasks.filter((t) => !t.completed).length > 4) {
    suggestedRoutineTasks.push({
      title: 'Clear 2 quick 10-minute errands',
      energy: 'quick',
      reason: 'Keeps your active list light and builds momentum.',
    })
  }
  if (!habits.some((h) => h.period === 'evening' && h.completedToday)) {
    suggestedRoutineTasks.push({
      title: '15-min evening reset & plan tomorrow',
      energy: 'quick',
      reason: 'You finish most habits earlier; an evening reset locks in tomorrow.',
    })
  }
  suggestedRoutineTasks.push({
    title: `45-min ${bestEnergyMode} block during ${strongestPeriod}`,
    energy: bestEnergyMode,
    reason: `Learned from your ${strongestPeriod} completion streak.`,
  })

  const profile: DailyPatternProfile = {
    bestEnergyMode,
    strongestPeriod,
    completionRate,
    topCompletedTitles: completed.slice(0, 5).map((t) => t.title),
    suggestedRoutineTasks,
    updatedAt: new Date().toISOString(),
  }

  saveToStorage(PATTERN_KEY, profile)
  return profile
}

export function getSavedPatternProfile(): DailyPatternProfile | null {
  return loadFromStorage<DailyPatternProfile | null>(PATTERN_KEY, null)
}
