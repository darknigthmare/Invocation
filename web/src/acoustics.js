import { throughGlass, transmission } from './glass-sound.js'

// Designed for the game's metre-scale rooms. Tail lengths are
// synthetic targets, not measurements of real architecture.
// RT60 (s), first reflection (ms), wet gain, air detail (Hz), gust rate (Hz).
const spaces = {
  hall: [1.32, 24, 0.32, 910, 0.081],
  crypt: [1.52, 33, 0.46, 540, 0.063],
  garden: [0.29, 8, 0.11, 2650, 0.19],
  gallery: [1.04, 17, 0.31, 1230, 0.097],
  depot: [0.47, 12, 0.15, 765, 0.109],
  wing: [0.81, 19, 0.23, 1370, 0.137],
  whisper: [0.59, 9, 0.19, 1080, 0.091],
  crucible: [1.14, 26, 0.35, 1850, 0.182],
  mirror: [0.94, 15, 0.36, 2160, 0.142],
  tide: [1.09, 21, 0.37, 610, 0.219],
  dream: [1.26, 29, 0.28, 3200, 0.073],
  void: [1.58, 45, 0.42, 368, 0.057],
  inferno: [0.88, 18, 0.23, 1520, 0.271],
  frost: [1.16, 25, 0.26, 3760, 0.116],
}
export function roomProfile(theme) {
  return Object.hasOwn(spaces, theme) ? spaces[theme] : spaces.hall
}

// A seeded pair of decorrelated, damped tails. Sparse wall reflections lead
// into the diffuse field. Keep the integrated level stable across sample rates.
export function roomImpulse(ctx, [duration, delay]) {
  const hz = ctx.sampleRate,
    length = Math.ceil(hz * duration)
  const buffer = ctx.createBuffer(2, length, hz)
  const falloff = Math.exp(-Math.log(1000) / length)
  const damping = 0.28 + 0.33 / (1 + duration)
  let seed = Math.round(duration * 104729)
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 2147483648 - 1
  }
  for (let ear = 0; ear < 2; ear++) {
    const data = buffer.getChannelData(ear)
    const start = Math.round(((delay + ear * 1.7) * hz) / 1000)
    let low = 0,
      envelope = 4.8 / Math.sqrt(length)
    for (let i = start; i < length; i++) {
      low += (random() - low) * damping
      data[i] = low * envelope
      envelope *= falloff
    }
    data[start] += 0.36
    data[Math.round(start * 1.59)] -= 0.24
    data[Math.round(start * 2.37)] += 0.16
  }
  return buffer
}

function point(v) {
  if (!v) return null
  const p = [v.x ?? v[0], v.y ?? v[1], v.z ?? v[2]]
  return p.every((n) => Number.isFinite(n) && Math.abs(n) < 1e5) ? p : null
}

// Three cameras look down local -Z with local +Y up, the same basis as
// Web Audio. Use a parented camera's world transform when available.
export function listenerPose(camera) {
  if (!camera) return null
  const m = camera.parent && camera.matrixWorld?.elements
  if (m) {
    const pose = [m[12], m[13], m[14], -m[8], -m[9], -m[10], m[4], m[5], m[6]]
    return pose.every(Number.isFinite) ? pose : null
  }
  const position = point(camera.position)
  const { x, y, z, w } = camera.quaternion ?? {}
  const norm = x * x + y * y + z * z + w * w
  if (!position || !Number.isFinite(norm) || norm < 1e-8) return null
  const k = 2 / norm
  return [
    ...position,
    -k * (x * z + w * y),
    -k * (y * z - w * x),
    k * (x * x + y * y) - 1,
    k * (x * y - w * z),
    1 - k * (x * x + z * z),
    k * (y * z + w * x),
  ]
}

function move(node, key, xyz, now, first) {
  for (const [i, axis] of ['X', 'Y', 'Z'].entries()) {
    const param = node[key + axis]
    if (first) param.setValueAtTime(xyz[i], now)
    else param.setTargetAtTime(xyz[i], now, 0.013)
  }
}
const changed = (a, b) => !a || a.some((v, i) => Math.abs(v - b[i]) > 0.00001)

// Geometric proxies for createHall(): two stone dividers at z=0 and the
// six piers at the vault spring points. The cage faces an open gallery.
// Taper the boundary of each pier so that grazing rays are only muffled.
export function hallOcclusion(listener, source) {
  const [x, y, z] = listener
  const dx = source[0] - x,
    dy = source[1] - y,
    dz = source[2] - z
  const length2 = dx * dx + dz * dz
  if (length2 < 1e-8) return 0
  if (z * source[2] < 0) {
    const t = -z / dz
    const cross = Math.abs(x + dx * t),
      height = y + dy * t
    if (cross >= 4.9 && cross <= 9.3 && height >= 0 && height <= 6) return 1
  }
  let coverage = 0
  for (const px of [-4.79, 4.79]) {
    for (const pz of [-6, 0, 6]) {
      const t = ((px - x) * dx + (pz - z) * dz) / length2
      if (t <= 0 || t >= 1 || y + t * dy < 0 || y + t * dy > 4.4) continue
      const distance2 = (x + t * dx - px) ** 2 + (z + t * dz - pz) ** 2
      coverage = Math.max(coverage, Math.min(1, (0.25 - distance2) / 0.19))
    }
  }
  return coverage
}

// Occlusion happens after binaural positioning, before the room receives
// the source. Stop scheduling once the listener and source have clear sight.
function screenEmitter(ctx, panner, pose, origin, send, panes) {
  const filter = ctx.createBiquadFilter(),
    level = ctx.createGain()
  filter.type = 'lowpass'
  filter.Q.value = -3
  const ring = panes && ctx.createBiquadFilter()
  if (ring) {
    ring.type = 'peaking'
    ring.frequency.value = 680
    ring.Q.value = 3.2
    panner.connect(ring).connect(filter)
  } else panner.connect(filter)
  filter.connect(level)
  send(level)
  let previous
  const open = Math.min(20000, ctx.sampleRate * 0.475)
  const controls = [filter.frequency, level.gain]
  if (ring) controls.push(ring.gain)
  function update(pose, source = origin) {
    let next
    if (panes) next = transmission(throughGlass(pose, source, panes()), open)
    else {
      const wall = hallOcclusion(pose, source)
      next = [open * (820 / open) ** wall, 1 - 0.69 * wall]
    }
    if (!changed(previous, next)) return
    for (let i = 0; i < controls.length; i++) {
      if (!previous) controls[i].value = next[i]
      else controls[i].setTargetAtTime(next[i], ctx.currentTime, 0.035)
    }
    previous = next
  }
  update(pose)
  return {
    update,
    disconnect() {
      filter.disconnect()
      ring?.disconnect()
      level.disconnect()
    },
  }
}

// One moving subject and at most three pinned emitters. All layers of a
// gesture share one HRTF and the whole room shares one stereo convolution.
export function createStage(ctx, effects) {
  const listener = ctx.listener
  const capable = !!(listener?.positionX && listener.forwardX && listener.upX && ctx.createPanner)
  const fixed = new Set()
  const screens = new Map()
  function disconnect(panner) {
    panner?.disconnect()
    screens.get(panner)?.disconnect()
    screens.delete(panner)
  }
  let enabled = true,
    pose,
    subject,
    tracking,
    response,
    wet,
    impulse
  let glass = null
  const panes = () => glass
  let profile = spaces.hall,
    next = 0
  function flush() {
    disconnect(tracking)
    tracking = null
    for (const panner of fixed) disconnect(panner)
    fixed.clear()
    response?.disconnect()
    wet?.disconnect()
    response = wet = null
  }
  function room(theme) {
    const space = roomProfile(theme)
    if (space !== profile) impulse = null
    profile = space
    glass = null
    pose = subject = null
    next = 0
  }
  function enable(on) {
    enabled = on
    if (!enabled) impulse = null
    pose = null
    next = 0
  }
  function frame(camera, origin, field = null) {
    const now = ctx.currentTime
    if (!enabled || !capable || now < next) return
    next = now + 1 / 30
    const location = listenerPose(camera)
    if (!location) return
    const moved = !pose || pose[0] !== location[0] || pose[1] !== location[1] || pose[2] !== location[2]
    if (changed(pose, location)) {
      move(listener, 'position', location, now, !pose)
      move(listener, 'forward', location.slice(3), now, !pose)
      move(listener, 'up', location.slice(6), now, !pose)
      pose = location
    }
    const p = point(origin) ?? [0, 1.15, 0]
    const shifted = changed(subject, p)
    if (shifted) {
      if (tracking) move(tracking, 'position', p, now, !subject)
      subject = p
    }
    // A seal may move glass while both the listener and source stand still.
    const windows = profile === spaces.gallery
    glass = windows ? field : null
    if (moved || windows) for (const pin of fixed) screens.get(pin)?.update(pose)
    if (moved || shifted || windows) screens.get(tracking)?.update(pose, subject)
  }
  function send(input) {
    input.connect(effects)
    if (!ctx.createConvolver) return
    if (!response) {
      response = ctx.createConvolver()
      response.normalize = false
      impulse ??= roomImpulse(ctx, profile)
      response.buffer = impulse
      wet = ctx.createGain()
      wet.gain.value = profile[2]
      response.connect(wet).connect(effects)
    }
    input.connect(response)
  }
  function emitter(position) {
    const p = ctx.createPanner()
    p.panningModel = 'HRTF'
    p.distanceModel = 'inverse'
    p.refDistance = 2.8
    p.rolloffFactor = 0.63
    p.maxDistance = 32
    move(p, 'position', position, ctx.currentTime, true)
    if (profile === spaces.hall) screens.set(p, screenEmitter(ctx, p, pose, position, send))
    else if (profile === spaces.gallery) screens.set(p, screenEmitter(ctx, p, pose, position, send, panes))
    else send(p)
    return p
  }
  function route(origin) {
    if (!enabled || !pose) return effects
    const p = point(origin)
    if (p && fixed.size < 3) {
      const pin = emitter(p)
      fixed.add(pin)
      return pin
    }
    tracking ??= emitter(subject)
    return tracking
  }
  function release(node) {
    if (fixed.delete(node)) disconnect(node)
  }
  return { frame, route, release, flush, room, enable }
}

// Two very slow control signals animate the air. Neither oscillator is
// connected to the speakers. The high band shares the original noise loop.
export function airMotion(ctx, wind, filter, background) {
  if (!filter.detune || !ctx.createOscillator) return () => {}
  const gust = ctx.createOscillator(),
    drift = ctx.createOscillator()
  const band = ctx.createBiquadFilter(),
    detail = ctx.createGain(),
    pan = ctx.createStereoPanner()
  const swell = ctx.createGain(),
    sweep = ctx.createGain(),
    width = ctx.createGain()
  band.type = 'bandpass'
  band.Q.value = 3
  detail.gain.value = 0.025
  width.gain.value = 0.47
  swell.gain.value = 0.018
  sweep.gain.value = 360
  wind.connect(band).connect(detail).connect(pan).connect(background)
  gust.connect(swell).connect(detail.gain)
  gust.connect(sweep).connect(filter.detune)
  drift.connect(width).connect(pan.pan)
  gust.frequency.value = drift.frequency.value = 0.1
  gust.start()
  drift.start()
  let previous, sunlight
  return (theme, day) => {
    const profile = roomProfile(theme)
    const light = Number.isFinite(day) ? Math.min(1, Math.max(0, day)) : 1
    if (previous === profile && Math.abs(light - sunlight) < 0.02) return
    const time = ctx.currentTime
    if (previous !== profile) {
      gust.frequency.setTargetAtTime(profile[4], time, 0.28)
      drift.frequency.setTargetAtTime(profile[4] * 0.618, time, 0.48)
    }
    band.frequency.setTargetAtTime(profile[3] * (0.61 + light * 0.39), time, 0.54)
    detail.gain.setTargetAtTime(0.022 + 0.013 * light, time, 0.6)
    previous = profile
    sunlight = light
  }
}
