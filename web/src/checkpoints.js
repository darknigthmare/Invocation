// The last two distinct signed worlds share a single transaction. Losing an
// in-flight write leaves the previous complete pair. All copies stay local.
const edition = import.meta.env.MODE === 'standalone' ? 'standalone' : 'server'
const database = 'abyssarium.1.checkpoints.' + edition
const table = 'sessions'

function transaction(write, install) {
  return new Promise((resolve) => {
    let expired = false,
      db,
      tx,
      result
    const finish = (value) => {
      if (expired) return
      expired = true
      clearTimeout(deadline)
      db?.close()
      resolve(value)
    }
    const deadline = setTimeout(() => {
      try {
        tx?.abort()
      } catch {
        /* A transaction may just have closed. */
      }
      finish(null)
    }, 2500)
    try {
      const open = indexedDB.open(database, 1)
      open.onupgradeneeded = () => open.result.createObjectStore(table)
      open.onerror = open.onblocked = () => finish(null)
      open.onsuccess = () => {
        db = open.result
        if (expired) {
          db.close()
          return
        }
        try {
          const mode = write ? 'readwrite' : 'readonly'
          tx = db.transaction(table, mode, write ? { durability: 'strict' } : undefined)
          tx.oncomplete = () => finish(result)
          tx.onabort = tx.onerror = () => finish(null)
          install(tx.objectStore(table), (value) => {
            result = value
          })
        } catch {
          finish(null)
        }
      }
    } catch {
      finish(null)
    }
  })
}

export function checkpoint(file) {
  return transaction(true, (store, set) => {
    const current = store.get('latest')
    current.onsuccess = () => {
      if (current.result?.save && current.result.save !== file.save) store.put(current.result, 'spare')
      store.put(file, 'latest')
      set(true)
    }
  })
}
export function checkpoints() {
  return transaction(false, (store, set) => {
    const last = store.get('latest')
    const spare = store.get('spare')
    spare.onsuccess = () => set({ latest: last.result, spare: spare.result })
  })
}
