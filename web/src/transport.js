// Signed saves stay on their original device and origin. The local HTTP
// edition uses the server's own key and never sends it to the browser.
export const standalone = import.meta.env.MODE === 'standalone'
let worker,
  sequence = 0,
  profileKey
const pending = new Map()
function getKey() {
  if (profileKey) return profileKey
  const slot = 'abyssarium.1.profileKey'
  try {
    const existing = localStorage.getItem(slot)
    if (existing !== null) {
      if (!/^[a-f0-9]{64}$/.test(existing)) throw Error()
      return (profileKey = existing)
    }
    const key = Array.from(crypto.getRandomValues(new Uint8Array(32)), (b) =>
      b.toString(16).padStart(2, '0'),
    ).join('')
    localStorage.setItem(slot, key)
    return (profileKey = key)
  } catch {
    throw Error('Vérifiez le stockage du navigateur pour pouvoir conserver votre partie.')
  }
}
function stop() {
  worker?.terminate()
  worker = null
  for (const { reject, timer } of pending.values()) {
    clearTimeout(timer)
    reject(Error('Moteur autonome indisponible. Rechargez la page pour réessayer.'))
  }
  pending.clear()
}
function runLocal(payload) {
  const key = getKey()
  if (!worker) {
    worker = new Worker(new URL('./runtime.worker.js', import.meta.url))
    worker.onerror = stop
    worker.onmessageerror = stop
    worker.onmessage = ({ data: { id, failed, reply } }) => {
      if (failed) return stop()
      const request = pending.get(id)
      if (!request) return
      clearTimeout(request.timer)
      pending.delete(id)
      request.resolve(reply)
    }
  }
  return new Promise((resolve, reject) => {
    const id = ++sequence
    pending.set(id, { resolve, reject, timer: setTimeout(stop, 90000) })
    worker.postMessage({ id, key, payload })
  })
}
export async function request(input) {
  const body = input ? JSON.stringify(input) : ''
  if (standalone) return runLocal(body)
  try {
    const res = await (input
      ? fetch('/api/action', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body })
      : fetch('/api/catalog'))
    return await res.json()
  } catch {
    throw Error('Serveur de jeu inaccessible. Démarrez web/server.py.')
  }
}
