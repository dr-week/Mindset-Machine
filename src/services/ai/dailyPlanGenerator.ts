import { callGeminiJson } from './geminiClient'
import { learnFromDailyLife } from './routineLearner'
import type { Task, Habit, TimeBlock, EnergyLevel } from '@/types/mindset'

export interface GeneratedPlanTask {
  title: string
  priority: 'high' | 'medium' | 'low'
  energy: EnergyLevel
}

export interface GeneratedTimeSlot {
  title: string
  startTime: string
  endTime: string
  category: 'deep' | 'vitality' | 'ritual' | 'admin' | 'rest'
}

export interface DailyPlanSuggestion {
  focusSummary: string
  tasks: GeneratedPlanTask[]
  timetable: GeneratedTimeSlot[]
  habitsToBuild: string[]
}

export async function generateDailyPlan(params: {
  lifeContext: string
  tasks: Task[]
  habits: Habit[]
  timetable: TimeBlock[]
  userEmail?: string | null
}): Promise<DailyPlanSuggestion> {
  const pattern = learnFromDailyLife(params.tasks, params.habits, params.timetable)
  const systemInstruction =
    'You are a practical daily life & career planner. Based on the user context (job interviews, portfolio projects, learning goals, gym/running, existing tasks, and learned peak hours), return strict JSON: ' +
    '{"focusSummary": string, "tasks": [{"title": string, "priority": "high"|"medium"|"low", "energy": "deep"|"flow"|"quick"}], "timetable": [{"title": string, "startTime": "HH:MM", "endTime": "HH:MM", "category": "deep"|"vitality"|"ritual"|"admin"|"rest"}], "habitsToBuild": [string]}. ' +
    'Keep everything concrete, human, and free of jargon.'

  const userPrompt = JSON.stringify({
    user: params.userEmail || 'local',
    lifeContext: params.lifeContext.trim() || 'Balanced day: deep work, portfolio/career growth, gym/run, and evening reset',
    peakMode: pattern.bestEnergyMode,
    strongestPeriod: pattern.strongestPeriod,
    activeTasks: params.tasks.filter((t) => !t.completed).map((t) => t.title),
  })

  const live = await callGeminiJson<DailyPlanSuggestion>(systemInstruction, userPrompt)
  if (live && Array.isArray(live.tasks) && Array.isArray(live.timetable)) {
    return live
  }

  return {
    focusSummary: `Peak ${pattern.strongestPeriod} ${pattern.bestEnergyMode} focus + health & career progress`,
    tasks: [
      { title: '45-min focused work on top portfolio or job task', priority: 'high', energy: 'deep' },
      { title: 'Apply to 2 target roles & review interview notes', priority: 'high', energy: 'flow' },
      { title: 'Gym workout or 30-min outdoor run', priority: 'medium', energy: 'flow' },
    ],
    timetable: [
      { title: 'Deep work on #1 priority', startTime: '08:30', endTime: '10:00', category: 'deep' },
      { title: 'Job prep & portfolio project', startTime: '11:00', endTime: '12:30', category: 'deep' },
      { title: 'Gym / Run & recovery', startTime: '18:00', endTime: '19:00', category: 'vitality' },
    ],
    habitsToBuild: ['15-min daily interview/skill study', 'Plan tomorrow top 3 before sleep'],
  }
}
