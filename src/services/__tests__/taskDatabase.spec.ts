import { describe, it, expect, beforeEach } from 'vitest'
import { indexTasksToDatabase, queryTaskDatabase, inferTaskCategory } from '@/services/ai/taskDatabase'
import type { Task } from '@/types/mindset'

describe('Task Knowledge Database', () => {
  beforeEach(() => {
    localStorage.clear()
  })

  it('categorizes and archives tasks into the per-user database', () => {
    expect(inferTaskCategory('Practice backend interview')).toBe('career')
    expect(inferTaskCategory('Evening 5k run')).toBe('health')

    const tasks: Task[] = [
      { id: 't1', title: 'Practice backend interview', completed: true, priority: 'high', energy: 'deep', createdAt: '2026-11-29T00:00:00Z', microTasks: [] },
      { id: 't2', title: 'Evening 5k run', completed: false, priority: 'medium', energy: 'flow', createdAt: '2026-11-29T00:00:00Z', microTasks: [] },
    ]

    const db = indexTasksToDatabase(tasks)
    expect(db.length).toBe(2)
    expect(queryTaskDatabase('career').length).toBe(1)
    expect(queryTaskDatabase('health')[0]?.title).toBe('Evening 5k run')
  })
})
