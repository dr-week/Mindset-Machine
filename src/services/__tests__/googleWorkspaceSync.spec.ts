import { describe, it, expect, vi, beforeEach } from 'vitest'
import { syncTasksToGoogleSheet, exportRoutineToGoogleDoc } from '@/services/google/googleWorkspaceSync'

describe('Google Workspace (Sheets & Docs) Sync', () => {
  beforeEach(() => {
    vi.restoreAllMocks()
  })

  it('creates and populates a private Google Sheet for the signed-in user', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ spreadsheetId: 'sheet-123', spreadsheetUrl: 'https://docs.google.com/spreadsheets/d/sheet-123' }),
      } as Response)
      .mockResolvedValueOnce({ ok: true } as Response)

    const res = await syncTasksToGoogleSheet('token-abc', 'user@gmail.com', [])
    expect(res.ok).toBe(true)
    expect(res.spreadsheetUrl).toContain('sheet-123')
    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })

  it('creates and populates a private Google Doc routine summary', async () => {
    const fetchSpy = vi
      .spyOn(globalThis, 'fetch')
      .mockResolvedValueOnce({
        ok: true,
        json: async () => ({ documentId: 'doc-456' }),
      } as Response)
      .mockResolvedValueOnce({ ok: true } as Response)

    const res = await exportRoutineToGoogleDoc('token-abc', 'user@gmail.com', [])
    expect(res.ok).toBe(true)
    expect(res.documentId).toBe('doc-456')
    expect(fetchSpy).toHaveBeenCalledTimes(2)
  })
})
