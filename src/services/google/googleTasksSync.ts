export interface GoogleTaskItem {
  id: string
  title: string
  status?: 'needsAction' | 'completed'
  notes?: string
}

export async function pullGoogleTasks(accessToken: string): Promise<GoogleTaskItem[]> {
  if (!accessToken) return []
  try {
    const res = await fetch(
      'https://tasks.googleapis.com/tasks/v1/lists/@default/tasks?showCompleted=false&maxResults=20',
      { headers: { Authorization: `Bearer ${accessToken}` } }
    )
    if (!res.ok) return []
    const data = (await res.json()) as { items?: GoogleTaskItem[] }
    return (data.items ?? []).filter((item) => Boolean(item.title?.trim()))
  } catch {
    return []
  }
}
