# Mindset Machine — Backend & Task System Architecture

## 1. Overview
Mindset Machine uses a **local-first, hybrid-sync architecture**:
- **Client Store**: Pinia + IndexedDB (`idb-keyval`) for instant offline reads/writes.
- **Sync Layer**: Last-Write-Wins (LWW) merge via the local backend API (`/api/sync`) or Google Drive (`drive.file`).
- **Intelligence Layer**: Gemini 2.5 Flash task command agent (`geminiTaskAgent.ts`) + offline daily pattern learner (`routineLearner.ts`).

## 2. Task & Routine Data Model
```json
{
  "id": "string",
  "title": "string",
  "completed": false,
  "priority": "high | medium | low",
  "energy": "deep | flow | quick",
  "time": "Today | Evening | Tomorrow",
  "createdAt": "ISO-8601",
  "updatedAt": "ISO-8601",
  "microTasks": [{ "id": "string", "title": "string", "completed": false }]
}
```

## 3. Backend REST Endpoints (`backend/server.mjs`)
| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Service health & uptime check |
| `GET` | `/api/tasks` | List all persisted tasks |
| `POST` | `/api/tasks` | Create a new task |
| `PATCH` | `/api/tasks/:id` | Update task fields or toggle completion |
| `DELETE` | `/api/tasks/:id` | Delete a task by ID |
| `POST` | `/api/sync` | Last-Write-Wins (LWW) task array merge |
