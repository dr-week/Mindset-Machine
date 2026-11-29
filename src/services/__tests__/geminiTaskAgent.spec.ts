import { describe, it, expect, vi, beforeEach } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useTasksStore } from '@/store/tasks'
import * as geminiClient from '@/services/ai/geminiClient'
import { runGeminiTaskCommand } from '@/services/ai/geminiTaskAgent'

describe('Gemini Task Agent', () => {
  beforeEach(() => {
    setActivePinia(createPinia())
    vi.restoreAllMocks()
  })

  it('executes add, update, toggle, and delete actions from Gemini JSON', async () => {
    const store = useTasksStore()
    store.tasks = [
      {
        id: 't-1',
        title: 'Workout',
        completed: false,
        priority: 'medium',
        energy: 'flow',
        createdAt: new Date().toISOString(),
        microTasks: [],
      },
      {
        id: 't-2',
        title: 'Old Task',
        completed: false,
        priority: 'low',
        energy: 'quick',
        createdAt: new Date().toISOString(),
        microTasks: [],
      },
    ]

    vi.spyOn(geminiClient, 'callGeminiJson').mockResolvedValueOnce({
      summary: 'Updated tasks as requested.',
      actions: [
        { type: 'toggle', id: 't-1', completed: true },
        { type: 'update', id: 't-1', title: 'Morning Workout' },
        { type: 'add', title: 'Review PR', microSteps: ['Read diff', 'Run tests'] },
        { type: 'delete', id: 't-2' },
      ],
    })

    const res = await runGeminiTaskCommand('Complete workout, rename it, add Review PR, delete Old Task')
    expect(res.summary).toBe('Updated tasks as requested.')
    expect(store.tasks.find((t) => t.id === 't-1')?.completed).toBe(true)
    expect(store.tasks.find((t) => t.id === 't-1')?.title).toBe('Morning Workout')
    expect(store.tasks.find((t) => t.id === 't-2')).toBeUndefined()
    const added = store.tasks.find((t) => t.title === 'Review PR')
    expect(added).toBeDefined()
    expect(added?.microTasks.length).toBe(2)
  })
})
