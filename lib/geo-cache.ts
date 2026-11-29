import type { GeoPoint } from "./api/geo"

// Two-layer cache for geocoded points so the slow upstream isn't re-hit on
// every visit: an in-memory map (instant within a session) backed by IndexedDB
// (survives reloads). Keyed by the load scope (e.g. "all" or "d:HYDERABAD").

export const CACHE_TTL = 6 * 60 * 60 * 1000 // 6h
const DB_NAME = "gis-geo-cache"
const STORE = "points"
const VERSION = 1

interface Entry {
  key: string
  at: number
  total: number
  points: GeoPoint[]
}

const mem = new Map<string, Entry>()

function openDb(): Promise<IDBDatabase | null> {
  return new Promise((resolve) => {
    if (typeof indexedDB === "undefined") return resolve(null)
    try {
      const req = indexedDB.open(DB_NAME, VERSION)
      req.onupgradeneeded = () => {
        const db = req.result
        if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "key" })
      }
      req.onsuccess = () => resolve(req.result)
      req.onerror = () => resolve(null)
    } catch {
      resolve(null)
    }
  })
}

export async function getCache(key: string): Promise<Entry | null> {
  const m = mem.get(key)
  if (m && Date.now() - m.at < CACHE_TTL) return m
  const db = await openDb()
  if (!db) return null
  return new Promise((resolve) => {
    try {
      const tx = db.transaction(STORE, "readonly")
      const req = tx.objectStore(STORE).get(key)
      req.onsuccess = () => {
        const e = req.result as Entry | undefined
        if (e && Date.now() - e.at < CACHE_TTL) {
          mem.set(key, e)
          resolve(e)
        } else resolve(null)
      }
      req.onerror = () => resolve(null)
      tx.oncomplete = () => db.close()
    } catch {
      resolve(null)
    }
  })
}

export async function setCache(key: string, points: GeoPoint[], total: number): Promise<void> {
  const entry: Entry = { key, at: Date.now(), total, points }
  mem.set(key, entry)
  const db = await openDb()
  if (!db) return
  try {
    const tx = db.transaction(STORE, "readwrite")
    tx.objectStore(STORE).put(entry)
    tx.oncomplete = () => db.close()
  } catch {
    /* ignore quota / serialization errors */
  }
}

export async function clearCache(): Promise<void> {
  mem.clear()
  const db = await openDb()
  if (!db) return
  try {
    const tx = db.transaction(STORE, "readwrite")
    tx.objectStore(STORE).clear()
    tx.oncomplete = () => db.close()
  } catch {
    /* ignore */
  }
}
