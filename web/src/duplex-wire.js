// Invitations contain WebRTC's one data channel only. Using a separate
// prefix for cards prevents a pasted letter from ever creating a peer.
const charms = ['sun', 'moon', 'feather']
const ticket = /^[0-9a-f]{32}$/
const outcomes = ['correct', 'bonded', 'wrong', 'retry']
const count = (n) => Number.isSafeInteger(n) && n >= 0
const check = (ok) => {
  if (!ok) throw Error('Ce sceau est incomplet ou appartient à un autre échange.')
}
export function packet(value) {
  check(value && typeof value === 'object' && typeof value.id === 'string' && ticket.test(value.id))
  const { kind, id, need, clue, stock, outcome } = value
  if (kind === 'reply') {
    check(charms.includes(need))
    return { kind, id, need }
  }
  check(count(stock))
  if (kind === 'receipt') {
    check(charms.includes(need) && outcomes.includes(outcome))
    return { kind, id, need, stock, outcome }
  }
  check(
    kind === 'call' &&
      typeof clue === 'string' &&
      clue.length > 0 &&
      clue.length < 250 &&
      !/[\x00-\x1f\u007f\u202a-\u202e\u2066-\u2069]/.test(clue),
  )
  return { kind, id, clue, stock }
}
const encode = (value) =>
  btoa(Array.from(new TextEncoder().encode(JSON.stringify(value)), (v) => String.fromCharCode(v)).join(''))
function decode(text, prefix, limit) {
  check(typeof text === 'string' && text.startsWith(prefix) && text.length <= limit)
  try {
    return JSON.parse(
      new TextDecoder('utf-8', { fatal: true }).decode(
        Uint8Array.from(atob(text.slice(prefix.length)), (c) => c.charCodeAt(0)),
      ),
    )
  } catch {
    check(false)
  }
}
export const letter = (value) => 'VERRE1.' + encode(packet(value))
export const openLetter = (text) => packet(decode(text, 'VERRE1.', 2400))

export function description(text, expected) {
  const { type, sdp } = decode(text, 'DUO1.', 32768) || {}
  check(
    type === expected &&
      (type === 'offer' || type === 'answer') &&
      typeof sdp === 'string' &&
      sdp.length < 23500,
  )
  const media = sdp.match(/^m=.*$/gm)
  check(media?.length === 1 && /^m=application \d+ UDP\/DTLS\/SCTP webrtc-datachannel$/.test(media[0]))
  check(!sdp.includes('\0'))
  return { type, sdp }
}

// Copy the complete local description once, including ICE candidates.
// No central signalling service, no TURN, no camera or microphone.
export function createLink({ receive, status }) {
  if (typeof RTCPeerConnection === 'undefined')
    throw Error('Le canal direct est indisponible. Utilisez les lettres.')
  const pc = new RTCPeerConnection({ iceServers: [] })
  let channel,
    disposed = false
  const report = (stage) => {
    if (!disposed) status(stage)
  }
  const send = (data) => {
    if (disposed || channel?.readyState !== 'open' || channel.bufferedAmount > 8192) return false
    try {
      channel.send(JSON.stringify(packet(data)))
      return true
    } catch {
      return false
    }
  }
  const install = (ch) => {
    if (disposed || channel || ch.label !== 'verre-1') {
      ch.close()
      return
    }
    channel = ch
    ch.onopen = () => report('ready')
    ch.onclose = () => report('lost')
    ch.onerror = () => report('lost')
    ch.onmessage = ({ data }) => {
      if (disposed || typeof data !== 'string' || data.length > 1536) return
      try {
        receive(packet(JSON.parse(data)))
      } catch {
        /* No command, HTML or executable data over the wire. */
      }
    }
    if (ch.readyState === 'open') report('ready')
  }
  pc.onconnectionstatechange = () => {
    if (['failed', 'disconnected', 'closed'].includes(pc.connectionState)) report('lost')
    else if (pc.connectionState === 'connected' && channel?.readyState === 'open') report('ready')
  }
  const seal = async (desc) => {
    await pc.setLocalDescription(desc)
    if (pc.iceGatheringState !== 'complete') {
      await new Promise((resolve) => {
        const finish = () => {
          clearTimeout(timer)
          pc.onicegatheringstatechange = null
          resolve()
        }
        const timer = setTimeout(finish, 4200)
        pc.onicegatheringstatechange = () => {
          if (pc.iceGatheringState === 'complete') finish()
        }
      })
    }
    check(!disposed)
    const { type, sdp } = pc.localDescription
    // A non-trickle invitation cannot work with zero candidates. Some
    // browsers deliberately disable peer addresses. Offer letters at once.
    check(/^a=candidate:/m.test(sdp))
    const token = 'DUO1.' + encode({ type, sdp })
    description(token, type)
    return token
  }
  return {
    send,
    async invite() {
      install(pc.createDataChannel('verre-1', { ordered: true }))
      return seal(await pc.createOffer())
    },
    async join(text) {
      pc.ondatachannel = (e) => install(e.channel)
      await pc.setRemoteDescription(description(text, 'offer'))
      return seal(await pc.createAnswer())
    },
    async accept(text) {
      await pc.setRemoteDescription(description(text, 'answer'))
    },
    close() {
      disposed = true
      channel?.close()
      pc.close()
    },
  }
}
