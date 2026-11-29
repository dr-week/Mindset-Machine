import { callGeminiJson } from './geminiClient'
import { useTasksStore } from '@/store/tasks'
import type { Task } from '@/types/mindset'

export type GeminiTaskAction =
  | { type: 'add'; title: string; microSteps?: string[] }
  | { type: 'update'; id: string; title?: string; microSteps?: string[] }
  | { type: 'toggle'; id: string; completed?: boolean }
  | { type: 'delete'; id: string }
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

  const systemInstruction =
    'You are Gemini Task Agent in Mindset Machine. Given the user command and current tasks JSON, return strict JSON: ' +
    '{"summary": string, "actions": [{"type": "add"|"update"|"toggle"|"delete"|"list", "id"?: string, "title"?: string, "completed"?: boolean, "microSteps"?: string[], "summary"?: string}]}. ' +
    'Match existing task IDs accurately. Keep summary concise.'

  const userPrompt = `Command: ${prompt.trim()}\nCurrent Tasks: ${JSON.stringify(snapshot)}`
  const res = await callGeminiJson<GeminiTaskAgentResponse>(systemInstruction, userPrompt)
  if (!res || !Array.isArray(res.actions)) {
    return { summary: 'No Gemini API key configured or invalid response.', actions: [] }
  }

  for (const action of res.actions) {
    if (action.type === 'add' && action.title) {
      store.addTask(action.title)
      const created = store.tasks.find((t: Task) => t.title === action.title)
      if (created && action.microSteps && action.microSteps.length > 0) {
        store.setTaskMicroTasks(
          created.id,
          action.microSteps.map((s) => ({ title: s }))
        )
      }
    } else if (action.type === 'update' && action.id) {
      const target = store.tasks.find((t: Task) => t.id === action.id)
      if (target) {
        if (action.title) target.title = action.title
        if (action.microSteps) {
          store.setTaskMicroTasks(
            action.id,
            action.microSteps.map((s) => ({ title: s }))
          )
        }
      }
    } else if (action.type === 'toggle' && action.id) {
      const target = store.tasks.find((t: Task) => t.id === action.id)
      if (target && (action.completed === undefined || target.completed !== action.completed)) {
        store.toggleTask(action.id)
      }
    } else if (action.type === 'delete' && action.id) {
      store.deleteTask(action.id)
    }
  }

  return res
}
