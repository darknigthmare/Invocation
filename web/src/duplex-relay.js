import { packet } from './duplex-wire.js'

// Optional on the bundled Python HTTP server. This never runs in the
// autonomous edition. Reading a room never submits a world action.
export function createRelay({ receive, status }) {
  let key,
    code,
    after = 0,
    stopped = false,
    timer,
    ready = false
  const post = async (op, card) => {
    const response = await fetch('/api/duet', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'omit',
      cache: 'no-store',
      keepalive: op === 'close',
      body: JSON.stringify({ op, key, code, after, card }),
      signal: AbortSignal.timeout(6000),
    })
    if (!response.ok) throw Error()
    return response.json()
  }
  function stop() {
    if (!stopped) status('lost')
    stopped = true
    clearTimeout(timer)
  }
  function apply(msg) {
    if (stopped) return
    if (msg.stage === 'lost') return stop()
    if (!ready && msg.stage === 'ready') {
      ready = true
      status('ready')
    }
    if (msg.seq > after && msg.card) {
      after = msg.seq
      receive(packet(msg.card))
    }
  }
  async function poll() {
    if (stopped) return
    try {
      apply(await post('read'))
      if (!stopped) timer = setTimeout(poll, 650)
    } catch {
      stop()
    }
  }
  function connect(msg) {
    if (!msg.key) throw Error('Invitation invalide.')
    key = msg.key
    code = msg.code || code
    if (stopped) {
      void post('close').catch(() => {})
      return ''
    }
    apply(msg)
    timer = setTimeout(poll, 320)
    return code
  }
  return {
    async invite() {
      return connect(await post('open'))
    },
    async join(text) {
      code = text.toUpperCase().replace(/[-\s]/g, '')
      if (!/^[A-Z2-9]{10}$/.test(code)) throw Error('Code invalide.')
      connect(await post('join'))
      return ''
    },
    send(value) {
      if (stopped || !ready) return false
      void post('post', packet(value)).then(apply, stop)
      return true
    },
    close() {
      clearTimeout(timer)
      if (!stopped && key) void post('close').catch(() => {})
      stopped = true
    },
  }
}
