import type { Task, Goal, QuickNote } from '@/types/mindset'
import { createTaskEntity, createGoalEntity } from './factories'

export * from './seedHabitsTimetable'

export const sampleGoals: Goal[] = [
  createGoalEntity('Complete deep work block every morning'),
  createGoalEntity('Exercise 4 times this week'),
  createGoalEntity('Read 20 pages daily'),
]

export const sampleTasks: Task[] = [
  createTaskEntity({
    title: 'Pick top 3 priorities for today',
    priority: 'high',
    energy: 'deep',
    isTopThree: true,
    time: 'Today',
  }),
  createTaskEntity({
    title: '45-minute focused work session',
    priority: 'high',
    energy: 'deep',
    isTopThree: true,
    time: 'Today',
  }),
  createTaskEntity({
    title: '30-minute workout or walk',
    priority: 'medium',
    energy: 'flow',
    isTopThree: true,
    time: 'Today',
  }),
  createTaskEntity({
    title: 'Plan tomorrow before winding down',
    priority: 'low',
    energy: 'quick',
    isTopThree: false,
    time: 'Evening',
  }),
]

export const sampleNotes: QuickNote[] = [
  {
    id: 'n-1',
    title: '🧠 Mental Model: The 90m Deep Block',
    content: 'Dedicate the first 90 minutes of the morning to the single highest-friction high-priority directive. Zero notifications before completion.',
    updatedAt: new Date().toISOString(),
    pinned: true,
  },
  {
    id: 'n-2',
    title: '⚡ Solo Leveling: Stats Mapping',
    content: '- Strength: Completing high-impact tasks (+25 XP)\n- Intellect: Finishing Deep work blocks (+30 XP)\n- Vitality: 7+ hours sleep & 8k+ steps (+20 XP)\n- Discipline: Unbroken 14-day momentum density',
    updatedAt: new Date().toISOString(),
    pinned: false,
  },
]
