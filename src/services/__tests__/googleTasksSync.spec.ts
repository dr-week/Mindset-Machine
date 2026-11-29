import { describe, it, expect, vi, beforeEach } from 'vitest'
import { pullGoogleTasks } from '@/services/google/googleTasksSync'

describe('Google Tasks Sync', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('pulls tasks from Google Tasks API', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        items: [
          { id: 'g1', title: 'Prepare backend interview', status: 'needsAction' },
          { id: 'g2', title: 'Evening 5k run', status: 'needsAction' },
        ],
      }),
    } as Response)

    const items = await pullGoogleTasks('mock-token')
    expect(items.length).toBe(2)
    expect(items[0]?.title).toBe('Prepare backend interview')
  })
})
