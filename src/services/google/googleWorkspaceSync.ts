import type { Task, TimeBlock } from '@/types/mindset'

export async function syncTasksToGoogleSheet(
  accessToken: string,
  userEmail: string,
  tasks: Task[]
): Promise<{ ok: boolean; spreadsheetUrl?: string }> {
  if (!accessToken) return { ok: false }
  try {
    const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        properties: { title: `Mindset Machine Tasks (${userEmail})` },
      }),
    })
    if (!createRes.ok) return { ok: false }
    const sheet = (await createRes.json()) as { spreadsheetId: string; spreadsheetUrl?: string }

    const rows = [
      ['ID', 'Title', 'Status', 'Priority', 'Energy', 'Time'],
      ...tasks.map((t) => [
        t.id,
        t.title,
        t.completed ? 'Done' : 'Active',
        t.priority,
        t.energy,
        t.time || 'Today',
      ]),
    ]

    await fetch(
      `https://sheets.googleapis.com/v4/spreadsheets/${sheet.spreadsheetId}/values/A1:F${rows.length}?valueInputOption=RAW`,
      {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ values: rows }),
      }
    )

    return { ok: true, spreadsheetUrl: sheet.spreadsheetUrl }
  } catch {
    return { ok: false }
  }
}

export async function exportRoutineToGoogleDoc(
  accessToken: string,
  userEmail: string,
  timetable: TimeBlock[]
): Promise<{ ok: boolean; documentId?: string }> {
  if (!accessToken) return { ok: false }
  try {
    const res = await fetch('https://docs.googleapis.com/v1/documents', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ title: `Mindset Machine Routine (${userEmail})` }),
    })
    if (!res.ok) return { ok: false }
    const doc = (await res.json()) as { documentId: string }

    const summary = timetable
      .map((b) => `${b.startTime}-${b.endTime}: ${b.title}`)
      .join('\n') || 'No routine blocks yet.'

    await fetch(`https://docs.googleapis.com/v1/documents/${doc.documentId}:batchUpdate`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        requests: [{ insertText: { location: { index: 1 }, text: `${summary}\n` } }],
      }),
    })

    return { ok: true, documentId: doc.documentId }
  } catch {
    return { ok: false }
  }
}
