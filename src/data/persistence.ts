import { get, set, del } from 'idb-keyval'

const STORAGE_PREFIX = 'mindset_'
const ACTIVE_USER_KEY = 'mindset_active_user_ns'
const COOKIE_NAME = 'mindset_user_ns'

export function setActiveUserNamespace(email: string | null): void {
  const ns = email ? email.toLowerCase().replace(/[^a-z0-9]/g, '_') : ''
  try {
    if (ns) localStorage.setItem(ACTIVE_USER_KEY, ns)
    else localStorage.removeItem(ACTIVE_USER_KEY)
  } catch { /* ignore */ }
  try {
    if (typeof document !== 'undefined') {
      document.cookie = ns
        ? `${COOKIE_NAME}=${encodeURIComponent(ns)}; path=/; max-age=2592000; SameSite=Lax`
        : `${COOKIE_NAME}=; path=/; max-age=0; SameSite=Lax`
    }
  } catch { /* ignore */ }
}

export function getActiveUserNamespace(): string {
  try {
    const ls = localStorage.getItem(ACTIVE_USER_KEY)
    if (ls) return ls
  } catch { /* ignore */ }
  try {
    if (typeof document !== 'undefined') {
      const m = document.cookie.match(new RegExp(`(?:^|; )${COOKIE_NAME}=([^;]*)`))
      if (m && m[1]) return decodeURIComponent(m[1])
    }
  } catch { /* ignore */ }
  return ''
}

export function getScopedKey(key: string): string {
  if (key === 'google_user_profile') return `${STORAGE_PREFIX}${key}`
  const ns = getActiveUserNamespace()
  return ns ? `${STORAGE_PREFIX}u_${ns}_${key}` : `${STORAGE_PREFIX}${key}`
}

function isIndexedDBAvailable(): boolean {
  return typeof window !== 'undefined' && typeof indexedDB !== 'undefined' && indexedDB !== null
}

/**
 * High-performance, non-blocking asynchronous storage.
 * Reads first from IndexedDB (unlimited quota, non-blocking),
 * falling back to synchronous localStorage if IndexedDB is unavailable in current context.
 */
export async function loadFromStorageAsync<T>(key: string, defaultValue: T): Promise<T> {
  const fullKey = getScopedKey(key)
  if (isIndexedDBAvailable()) {
    try {
      const idbValue = await get<T>(fullKey)
      if (idbValue !== undefined && idbValue !== null) {
        return idbValue
      }
    } catch {
      // fallback
    }
  }

  // Fallback to localStorage
  try {
    const raw = localStorage.getItem(fullKey)
    if (raw === null) return defaultValue
    return JSON.parse(raw) as T
  } catch {
    return defaultValue
  }
}

export async function saveToStorageAsync<T>(key: string, value: T): Promise<void> {
  const fullKey = getScopedKey(key)
  if (isIndexedDBAvailable()) {
    try { await set(fullKey, value) } catch { /* ignore */ }
  }
  try { localStorage.setItem(fullKey, JSON.stringify(value)) } catch { /* ignore */ }
}

export async function clearStorageAsync(): Promise<void> {
  const keys = ['tasks', 'goals', 'aiSuggestedTasks', 'aiMotivation']
  for (const k of keys) {
    const fullKey = getScopedKey(k)
    if (isIndexedDBAvailable()) {
      try { await del(fullKey) } catch { /* ignore */ }
    }
    try { localStorage.removeItem(fullKey) } catch { /* ignore */ }
  }
}

export function loadFromStorage<T>(key: string, defaultValue: T): T {
  try {
    const raw = localStorage.getItem(getScopedKey(key))
    if (raw === null) return defaultValue
    return JSON.parse(raw) as T
  } catch {
    return defaultValue
  }
}

export function saveToStorage<T>(key: string, value: T): void {
  const fullKey = getScopedKey(key)
  try {
    localStorage.setItem(fullKey, JSON.stringify(value))
  } catch (err) {
    console.error(`Failed to save ${key} to localStorage:`, err)
  }
  if (isIndexedDBAvailable()) {
    try { void set(fullKey, value).catch(() => {}) } catch { /* ignore */ }
  }
}
