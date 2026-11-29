import { describe, it, expect, beforeEach } from 'vitest'
import { learnFromDailyLife, getSavedPatternProfile } from '@/services/ai/routineLearner'
import type { Task, Habit, TimeBlock } from '@/types/mindset'

describe('Daily Routine Learner', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('learns best energy mode, strongest period, and generates practical suggestions', () => {
    const tasks: Task[] = [
      {
        id: '1',
        title: 'Finish budget sheet',
        completed: true,
        priority: 'high',
        energy: 'deep',
        createdAt: '',
        microTasks: [],
      },
      {
        id: '2',
        title: 'Pay rent',
        completed: false,
        priority: 'medium',
        energy: 'quick',
        createdAt: '',
        microTasks: [],
      },
    ]
    const habits: Habit[] = [
      {
        id: 'h1',
        title: 'Morning walk',
        period: 'morning',
        iconEmoji: 'sun',
        streak: 5,
        completedToday: true,
        targetDaysPerWeek: 7,
        score: 90,
      },
    ]
    const blocks: TimeBlock[] = [
      {
        id: 'b1',
        title: 'Deep work',
        category: 'deep',
        startTime: '08:00',
        endTime: '09:30',
        completed: true,
      },
    ]

    const profile = learnFromDailyLife(tasks, habits, blocks)
    expect(profile.bestEnergyMode).toBe('deep')
    expect(profile.strongestPeriod).toBe('morning')
    expect(profile.completionRate).toBe(67)
    expect(profile.suggestedRoutineTasks.length).toBeGreaterThan(0)
    expect(getSavedPatternProfile()?.bestEnergyMode).toBe('deep')
  })
})
