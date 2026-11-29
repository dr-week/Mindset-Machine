import { callGeminiJson } from './geminiClient'
import { useTasksStore } from '@/store/tasks'
import type { Task } from '@/types/mindset'

export type GeminiTaskAction =
  | { type: 'add'; title: string; microSteps?: string[] }
  | { type: 'update'; id: string; title?: string; microSteps?: string[] }
  | { type: 'toggle'; id: string; completed?: boolean }
  | { type: 'delete'; id: string }
  | { type: 'add_block'; title: string; startTime: string; endTime: string; category?: 'deep' | 'vitality' | 'ritual' | 'admin' | 'rest' }
  | { type: 'toggle_block'; id: string }
  | { type: 'delete_block'; id: string }
  | { type: 'list'; summary: string }

export interface GeminiTaskAgentResponse {
  summary: string
  actions: GeminiTaskAction[]
}

export async function runGeminiTaskCommand(prompt: string): Promise<GeminiTaskAgentResponse> {
  const store = useTasksStore()
  const snapshot = store.tasks.map((t: Task) => ({
    id: t.id,
    title: t.title,
    completed: t.completed,
    microSteps: (t.microTasks ?? []).map((m) => ({ id: m.id, title: m.title, completed: m.completed })),
  }))
  const schedule = store.timetable.map((b) => ({
    id: b.id,
    title: b.title,
    startTime: b.startTime,
    endTime: b.endTime,
    completed: b.completed,
  }))

  const systemInstruction =
    'You are Gemini Task & Routine Agent in Mindset Machine. Given the command, tasks, and schedule JSON, return strict JSON: ' +
    '{"summary": string, "actions": [{"type": "add"|"update"|"toggle"|"delete"|"add_block"|"toggle_block"|"delete_block"|"list", "id"?: string, "title"?: string, "completed"?: boolean, "microSteps"?: string[], "startTime"?: string, "endTime"?: string, "category"?: string, "summary"?: string}]}. ' +
    'Match existing IDs accurately. Keep summary concise.'

  const userPrompt = `Command: ${prompt.trim()}\nTasks: ${JSON.stringify(snapshot)}\nSchedule: ${JSON.stringify(schedule)}`
  const res = await callGeminiJson<GeminiTaskAgentResponse>(systemInstruction, userPrompt)
  if (!res || !Array.isArray(res.actions)) {
    return { summary: 'No Gemini API key configured or invalid response.', actions: [] }
  }

  for (const action of res.actions) {
    if (action.type === 'add' && action.title) {
      store.addTask(action.title)
      const created = store.tasks.find((t: Task) => t.title === action.title)
      if (created && action.microSteps?.length) {
        store.setTaskMicroTasks(created.id, action.microSteps.map((s) => ({ title: s })))
      }
    } else if (action.type === 'update' && action.id) {
      const target = store.tasks.find((t: Task) => t.id === action.id)
      if (target) {
        if (action.title) target.title = action.title
        if (action.microSteps) {
          store.setTaskMicroTasks(action.id, action.microSteps.map((s) => ({ title: s })))
        }
      }
    } else if (action.type === 'toggle' && action.id) {
      const target = store.tasks.find((t: Task) => t.id === action.id)
      if (target && (action.completed === undefined || target.completed !== action.completed)) {
        store.toggleTask(action.id)
      }
    } else if (action.type === 'delete' && action.id) {
      store.deleteTask(action.id)
    } else if (action.type === 'add_block' && action.title) {
      store.addTimeBlock(action.title, action.category ?? 'deep', action.startTime || '09:00', action.endTime || '10:00')
    } else if (action.type === 'toggle_block' && action.id) {
      store.toggleTimeBlock(action.id)
    } else if (action.type === 'delete_block' && action.id) {
      store.deleteTimeBlock(action.id)
    }
  }

  return res
}
