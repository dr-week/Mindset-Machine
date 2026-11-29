import http from 'node:http'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const DATA_FILE = path.join(__dirname, 'data.json')
const PORT = Number(process.env.PORT || 8787)

function readStore() {
  if (!fs.existsSync(DATA_FILE)) return { tasks: [], updatedAt: new Date().toISOString() }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'))
}

function writeStore(data) {
  data.updatedAt = new Date().toISOString()
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2))
}

function sendJson(res, status, payload) {
  res.writeHead(status, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET,POST,PATCH,DELETE,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  })
  res.end(JSON.stringify(payload))
}

function parseBody(req) {
  return new Promise((resolve) => {
    let raw = ''
    req.on('data', (chunk) => { raw += chunk })
    req.on('end', () => {
      try { resolve(raw ? JSON.parse(raw) : {}) } catch { resolve({}) }
    })
  })
}

export function createBackendServer() {
  return http.createServer(async (req, res) => {
    if (req.method === 'OPTIONS') return sendJson(res, 204, {})
    const url = new URL(req.url || '/', `http://localhost:${PORT}`)
    const store = readStore()

    if (req.method === 'GET' && url.pathname === '/api/health') {
      return sendJson(res, 200, { ok: true, service: 'mindset-backend', tasksCount: store.tasks.length })
    }

    if (req.method === 'GET' && url.pathname === '/openapi.json') {
      return sendJson(res, 200, {
        openapi: '3.1.0',
        info: { title: 'Mindset Machine API', version: '1.0.0' },
        paths: {
          '/api/tasks': { get: { summary: 'List tasks' }, post: { summary: 'Create task' } },
          '/api/sync': { post: { summary: 'LWW sync tasks' } },
        },
      })
    }

    if (req.method === 'GET' && url.pathname === '/api/tasks') {
      return sendJson(res, 200, { tasks: store.tasks, updatedAt: store.updatedAt })
    }

    if (req.method === 'POST' && url.pathname === '/api/tasks') {
      const body = await parseBody(req)
      const task = {
        id: body.id || `t-${Date.now()}`,
        title: String(body.title || 'Untitled Task'),
        completed: Boolean(body.completed),
        priority: body.priority || 'medium',
        energy: body.energy || 'flow',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        microTasks: Array.isArray(body.microTasks) ? body.microTasks : [],
      }
      store.tasks.unshift(task)
      writeStore(store)
      return sendJson(res, 201, task)
    }

    if (req.method === 'PATCH' && url.pathname.startsWith('/api/tasks/')) {
      const id = url.pathname.replace('/api/tasks/', '')
      const body = await parseBody(req)
      const idx = store.tasks.findIndex((t) => t.id === id)
      if (idx === -1) return sendJson(res, 404, { error: 'Task not found' })
      store.tasks[idx] = { ...store.tasks[idx], ...body, id, updatedAt: new Date().toISOString() }
      writeStore(store)
      return sendJson(res, 200, store.tasks[idx])
    }

    if (req.method === 'DELETE' && url.pathname.startsWith('/api/tasks/')) {
      const id = url.pathname.replace('/api/tasks/', '')
      store.tasks = store.tasks.filter((t) => t.id !== id)
      writeStore(store)
      return sendJson(res, 200, { deleted: id })
    }

    if (req.method === 'POST' && url.pathname === '/api/sync') {
      const body = await parseBody(req)
      const incoming = Array.isArray(body.tasks) ? body.tasks : []
      const map = new Map(store.tasks.map((t) => [t.id, t]))
      for (const item of incoming) {
        const existing = map.get(item.id)
        if (!existing || new Date(item.updatedAt || 0) >= new Date(existing.updatedAt || 0)) {
          map.set(item.id, item)
        }
      }
      store.tasks = Array.from(map.values())
      writeStore(store)
      return sendJson(res, 200, { tasks: store.tasks, syncedAt: store.updatedAt })
    }

    return sendJson(res, 404, { error: 'Not found' })
  })
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  createBackendServer().listen(PORT, () => {
    console.log(`Mindset Machine Backend running at http://localhost:${PORT}`)
  })
}
