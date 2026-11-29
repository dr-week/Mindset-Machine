import { describe, it, expect, beforeEach } from 'vitest'
import { loadFromStorage, saveToStorage, setActiveUserNamespace } from '@/data/persistence'

describe('Per-User Google Environment Isolation', () => {
  beforeEach(() => {
    localStorage.clear()
    setActiveUserNamespace(null)
  })

  it('isolates stored tasks and settings per Google user email', () => {
    setActiveUserNamespace('alice@gmail.com')
    saveToStorage('tasks', [{ id: 'a1', title: 'Alice Task' }])

    setActiveUserNamespace('bob@gmail.com')
    expect(loadFromStorage('tasks', [])).toEqual([])
    saveToStorage('tasks', [{ id: 'b1', title: 'Bob Task' }])

    setActiveUserNamespace('alice@gmail.com')
    expect(loadFromStorage<{ id: string; title: string }[]>('tasks', [])[0]?.title).toBe('Alice Task')

    setActiveUserNamespace('bob@gmail.com')
    expect(loadFromStorage<{ id: string; title: string }[]>('tasks', [])[0]?.title).toBe('Bob Task')
  })
})
