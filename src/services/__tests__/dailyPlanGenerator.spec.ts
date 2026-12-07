import { describe, it, expect, vi, beforeEach } from 'vitest'
import * as geminiClient from '@/services/ai/geminiClient'
import { generateDailyPlan } from '@/services/ai/dailyPlanGenerator'

describe('AI Daily Plan Generator', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
    localStorage.clear()
  })

  it('generates personalized tasks and timetable from Gemini response', async () => {
    vi.spyOn(geminiClient, 'callGeminiJson').mockResolvedValueOnce({
      focusSummary: 'Interview prep + evening gym',
      tasks: [{ title: 'Practice system design', priority: 'high', energy: 'deep', slot: 'Morning', why: 'Builds architecture confidence.' }],
      timetable: [{ title: 'Gym workout', startTime: '18:00', endTime: '19:00', category: 'vitality' }],
      habitsToBuild: ['30-min daily interview study'],
    })

    const plan = await generateDailyPlan({
      lifeContext: 'System design interview & gym at 6pm',
      tasks: [],
      habits: [],
      timetable: [],
      userEmail: 'user@gmail.com',
    })

    expect(plan.focusSummary).toBe('Interview prep + evening gym')
    expect(plan.tasks[0]?.title).toBe('Practice system design')
    expect(plan.tasks[0]?.slot).toBe('Morning')
    expect(plan.tasks[0]?.why).toBe('Builds architecture confidence.')
    expect(plan.timetable[0]?.startTime).toBe('18:00')
    expect(plan.habitsToBuild.length).toBe(1)
  })
})
