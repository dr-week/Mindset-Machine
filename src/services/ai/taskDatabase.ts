import type { Task } from '@/types/mindset'
import { loadFromStorage, saveToStorage } from '@/data/persistence'

export interface TaskArchiveEntry {
  id: string
  title: string
  category: string
  priority: Task['priority']
  energy: Task['energy']
  completed: boolean
  createdAt: string
  completedAt?: string
}

const TASK_DB_KEY = 'task_knowledge_db'

export function inferTaskCategory(title: string): string {
  const t = title.toLowerCase()
  if (/gym|run|workout|walk|sleep|water|meal/.test(t)) return 'health'
  if (/interview|resume|job|apply|portfolio|leetcode/.test(t)) return 'career'
  if (/code|build|api|deploy|bug|pr|app/.test(t)) return 'engineering'
  if (/read|study|learn|course|notes/.test(t)) return 'learning'
  return 'general'
}

export function indexTasksToDatabase(tasks: Task[]): TaskArchiveEntry[] {
  const existing = loadFromStorage<TaskArchiveEntry[]>(TASK_DB_KEY, [])
  const map = new Map(existing.map((e) => [e.id, e]))

  for (const t of tasks) {
    const prev = map.get(t.id)
    map.set(t.id, {
      id: t.id,
      title: t.title,
      category: inferTaskCategory(t.title),
      priority: t.priority,
      energy: t.energy,
      completed: t.completed,
      createdAt: t.createdAt || prev?.createdAt || new Date().toISOString(),
      completedAt: t.completed ? prev?.completedAt || new Date().toISOString() : undefined,
    })
  }

  const all = Array.from(map.values())
  saveToStorage(TASK_DB_KEY, all)
  return all
}

export function queryTaskDatabase(category?: string): TaskArchiveEntry[] {
  const all = loadFromStorage<TaskArchiveEntry[]>(TASK_DB_KEY, [])
  return category ? all.filter((e) => e.category === category) : all
}
