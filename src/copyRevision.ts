// A Web Lock orders writers, but a second renderer can receive its lock before its
// localStorage cache sees the first write. Keep only a random copy ID and its counter
// in IndexedDB. No link, workout, exercise, timestamp or feedback is stored here.
export type CopyRevision = { id: string; version: number }
let opening: Promise<IDBDatabase | undefined> | undefined
const store = 'revisions'

function database() {
  if (!opening) {
    opening = new Promise<IDBDatabase | undefined>((resolve) => {
      const request = indexedDB.open('personalmax-copy', 1)
      request.onupgradeneeded = () => request.result.createObjectStore(store)
      request.onerror = request.onblocked = () => resolve(undefined)
      request.onsuccess = () => {
        const db = request.result
        db.onclose = db.onversionchange = () => {
          db.close()
          opening = undefined
        }
        resolve(db)
      }
    }).catch(() => undefined)
  }
  return opening
}

async function access(db: IDBDatabase, key: string, next?: number | null) {
  try {
    return await new Promise<number | undefined>((resolve) => {
      const tx = db.transaction(store, next === undefined ? 'readonly' : 'readwrite')
      const copies = tx.objectStore(store)
      const read = next === undefined ? copies.get(key) : undefined
      if (next === null) copies.delete(key)
      else if (next !== undefined) copies.put(next, key)
      tx.oncomplete = () => resolve(read?.result)
      tx.onabort = () => resolve(undefined)
    })
  } catch {
    // Browsers can deny storage. Preserve the existing Web Locks fallback.
    return undefined
  }
}

function visible(key: string, read: () => CopyRevision | undefined, expected: CopyRevision) {
  return new Promise<boolean>((resolve) => {
    const ready = () => {
      const current = read()
      return current?.id !== expected.id || current.version >= expected.version
    }
    const finish = (ok: boolean) => {
      clearTimeout(timeout)
      window.removeEventListener('storage', changed)
      resolve(ok)
    }
    const changed = (event: StorageEvent) => {
      if ((!event.key || event.key === key) && ready()) finish(true)
    }
    const timeout = window.setTimeout(() => finish(ready()), 3000)
    window.addEventListener('storage', changed)
    if (ready()) finish(true)
  })
}

// The caller holds the copy's Web Lock throughout this operation. A lost storage
// notification can delay a write but must never let an older copy replace a newer one.
export async function withCurrentCopy<T>(
  key: string,
  read: () => CopyRevision | undefined,
  commit: () => T,
  stale: () => void,
): Promise<T | undefined> {
  const db = await database()
  if (!db) return commit()
  const before = read()
  if (before) {
    const version = await access(db, before.id)
    if (
      version !== undefined &&
      version > before.version &&
      !(await visible(key, read, { ...before, version }))
    ) {
      stale()
      return
    }
  }
  const result = commit()
  const after = read()
  if (after && (before?.version !== after.version || before.id !== after.id))
    await access(db, after.id, after.version)
  if (before && !after) await access(db, before.id, null)
  return result
}
