// Original sound effects. No audio files or external requests.
import { skyMix } from './weather-sound.js'
import { droplets } from './current-sound.js'
import { winding } from './turbine-sound.js'
import { lensNoise } from './parallax-sound.js'
import { lineNoise } from './dial-sound.js'
import { laboratory } from './retort-sound.js'
import { castMetal } from './chime-sound.js'
import { voiceBank } from './resident-voice.js'
import { acceptsImpact, strike } from './impacts.js'
export { residentCaption } from './resident-voice.js'
import { cueFor } from './foley.js'
import { createStage, airMotion } from './acoustics.js'

const acoustics = {
  dream: [720, 0.084, 1.72, 1320],
  tide: [435, 0.115, 2.4, 915],
  mirror: [316, 0.116, 2.1, 712],
  crucible: [504, 0.12, 2.4, 1090],
  whisper: [368, 0.083, 1.8, 644],
  wing: [488, 0.082, 1.48, 1070],
  gallery: [211, 0.12, 1.32, 830],
  depot: [342, 0.075, 1.25, 545],
  crypt: [176, 0.145, 1.6, 1250],
  garden: [610, 0.064, 1.3, 440],
  hall: [250, 0.1, 0.65, 800],
  void: [135, 0.19, 1.8, 490],
  inferno: [390, 0.16, 0.48, 640],
  frost: [1120, 0.036, 2.4, 1950],
}

const clamp = (x, min, max) => Math.max(min, Math.min(max, x))
const level = (n) => (Number.isFinite(n) ? clamp(n / 100, 0, 1) : 0)
const maxSources = 24
// Alerts and interface feedback must remain clear even behind the listener.
// Footsteps belong to the listener. The mirror puzzle has its own stereo mix.
const local = new Set([
  'shuttle-a',
  'shuttle-b',
  'hover',
  'choose',
  'success',
  'step',
  'escape',
  'warning',
  'reject',
])

// A single loop also supplies short, non-looping grains. Never allocate a
// new PCM buffer for a footstep, a drop or a click.
function whiteNoise(ctx) {
  const b = ctx.createBuffer(1, ctx.sampleRate * 6, ctx.sampleRate)
  const data = b.getChannelData(0)
  for (let i = 0; i < data.length; ++i) data[i] = Math.random() * 2 - 1
  return b
}

export function createMixer(ctx) {
  const noise = whiteNoise(ctx)
  const wind = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    room = ctx.createGain()
  const master = ctx.createGain(),
    effects = ctx.createGain(),
    background = ctx.createGain()
  const limiter = ctx.createWaveShaper()
  // Soft knee above ±0.45, linear around silence. Both buses share headroom.
  limiter.curve = Float32Array.from({ length: 2049 }, (_, i) => {
    const x = i / 1024 - 1
    return Math.abs(x) < 0.45 ? x : Math.sign(x) * (0.45 + 0.47 * Math.tanh((Math.abs(x) - 0.45) / 0.47))
  })
  master.gain.value = effects.gain.value = background.gain.value = 0
  effects.connect(limiter)
  background.connect(limiter)
  limiter.connect(master).connect(ctx.destination)
  wind.buffer = noise
  wind.loop = true
  filter.frequency.value = 250
  room.gain.value = 0.1
  wind.connect(filter).connect(room).connect(background)
  wind.start()
  const stage = createStage(ctx, effects)
  const weatherSound = skyMix(ctx, noise, background)
  const air = airMotion(ctx, wind, filter, background)
  let theme = 'hall',
    daylight = 1,
    spatialAudio = true,
    hidden = false
  let preferences = [0, 100, 100]
  air(theme, daylight)
  function acousticFrame(camera, origin = null, light = 1, panes) {
    if (hidden) return
    daylight = light
    air(theme, daylight)
    if (audible) stage.frame(camera, origin, panes)
  }

  // Reserve the puzzle's pulses independently. Rapid UI sounds must never
  // steal a beat or change the clue that identifies the creature.
  const active = new Set(),
    pulses = new Set()
  let audible = false,
    surface = 800,
    offset = 0
  const sample = voiceBank(ctx)
  const lastImpact = new Map()
  let nextCall = 0
  function discard(node) {
    node.onended()
    node.onended = null
    node.stop()
    node.disconnect()
  }
  function stop(pool) {
    for (const src of pool) discard(src)
  }
  function stopCues() {
    stop(active)
    stop(pulses)
    stage.flush()
    lastImpact.clear()
    nextCall = 0
  }
  function quietAudio(value) {
    hidden = !!value
    levels(...preferences, spatialAudio)
  }
  function levels(total, fx = 100, bed = 100, spatial = true) {
    preferences = [total, fx, bed]
    if (spatialAudio !== spatial) {
      stop(active)
      stage.flush()
      stage.enable(spatial)
      spatialAudio = spatial
    }
    if (hidden) total = 0
    audible = level(total) > 0 && level(fx) > 0
    if (!audible) stopCues()
    for (const [bus, value] of [
      [master, total],
      [effects, fx],
      [background, bed],
    ]) {
      const gain = bus.gain
      gain.cancelScheduledValues(ctx.currentTime)
      if (!level(value)) gain.setValueAtTime(0, ctx.currentTime)
      else gain.setTargetAtTime(level(value), ctx.currentTime, 0.018)
    }
  }
  function ambience(name = 'hall') {
    stopCues()
    theme = name
    stage.room(theme)
    air(theme, daylight)
    const [cutoff, amount, resonance, step] = Object.hasOwn(acoustics, theme)
      ? acoustics[theme]
      : acoustics.hall
    surface = step
    filter.frequency.setTargetAtTime(cutoff, ctx.currentTime, 0.58)
    filter.Q.setTargetAtTime(resonance, ctx.currentTime, 0.4)
    room.gain.setTargetAtTime(amount, ctx.currentTime, 0.68)
  }
  function voiceMaker(start, pan, pool = active, destination = effects) {
    // All layers of the same event use one spatial channel. A cancelled
    // source releases its share immediately, even before a delayed start.
    let pending = 0
    const voice =
      (noisy) =>
      (delay, seconds, from, to, peak, attack = 0.006, side = 0, q = 1, sweep = seconds) => {
        if (pool === active && active.size >= maxSources) discard(active.values().next().value)
        const t = start + delay,
          end = t + seconds
        const gain = ctx.createGain(),
          spatial = ctx.createStereoPanner()
        spatial.pan.value = clamp(side + pan, -1, 1)
        gain.connect(spatial).connect(destination)
        const src = noisy ? ctx.createBufferSource() : ctx.createOscillator()
        let emitter = src
        if (noisy) {
          src.buffer = noise
          emitter = ctx.createBiquadFilter()
          emitter.type = q ? 'bandpass' : 'lowpass'
          emitter.Q.value = q || 1
          src.connect(emitter)
          offset = (offset + 0.371) % (noise.duration - seconds)
        }
        emitter.frequency.setValueAtTime(from, t)
        emitter.frequency.exponentialRampToValueAtTime(to, t + sweep)
        emitter.connect(gain)
        gain.gain.setValueAtTime(0, t)
        gain.gain.linearRampToValueAtTime(peak, t + attack)
        if (noisy) {
          gain.gain.linearRampToValueAtTime(peak * 0.32, t + attack + 0.43 * (seconds - attack))
          gain.gain.linearRampToValueAtTime(0, end)
        } else gain.gain.exponentialRampToValueAtTime(0.0001, end)
        pool.add(src)
        pending++
        src.onended = () => {
          if (pool.delete(src) && --pending === 0) stage.release(destination)
        }
        if (noisy) src.start(t, offset)
        else src.start(t)
        src.stop(end)
      }
    return [voice(false), voice(true)]
  }
  function playCue(id, family = 'infernal', pan = 0, start = ctx.currentTime, origin) {
    const cue = cueFor(id, family)
    if (!audible || !cue) return false
    const destination = local.has(id) ? effects : stage.route(origin)
    cue(...voiceMaker(start, Number.isFinite(pan) ? clamp(pan, -1, 1) : 0, active, destination))
    return true
  }
  function residentVoice(entity, reaction, origin) {
    const now = ctx.currentTime
    if (!audible || now < nextCall) return false
    const buffer = sample(entity, reaction)
    if (!buffer) return false
    nextCall = now + 0.15
    if (active.size >= maxSources) discard(active.values().next().value)
    const src = ctx.createBufferSource()
    const destination = stage.route(origin)
    src.buffer = buffer
    src.connect(destination)
    active.add(src)
    src.onended = () => {
      if (active.delete(src)) stage.release(destination)
    }
    // Let the action's contact transient precede the creature's response.
    src.start(now + 0.079)
    return true
  }
  function impact(material, strength = 1, origin) {
    const now = ctx.currentTime
    if (!audible || !acceptsImpact(material, strength)) return false
    if (now < lastImpact.get(material)) return false
    lastImpact.set(material, now + 0.036)
    strike(material, strength, ...voiceMaker(now, 0, active, stage.route(origin)))
    return true
  }
  function heartbeat(beats) {
    stop(pulses)
    if (!audible) return
    const [tone] = voiceMaker(ctx.currentTime, 0, pulses)
    beats.slice(0, 2).forEach((count, side) => {
      for (let i = 0; i < Math.min(count, 4); i++)
        for (const echo of [0, 1]) {
          const delay = side * 2.05 + i * 0.45 + echo * 0.125
          tone(delay, 0.19, echo ? 110 : 142, 47, echo ? 0.19 : 0.51, 0.01, side ? 0.8 : -0.8, 1, 0.105)
        }
    })
  }
  function sound(event, origin) {
    if (!audible) return
    const destination = local.has(event) ? effects : stage.route(origin)
    const [tone, air] = voiceMaker(ctx.currentTime, 0, active, destination)
    const noise = (time, freq, amp) => air(0, time, freq, freq, amp, 0.003, 0, 0)
    if (event === 'rose-turn') {
      air(0, 0.154, 1650, 712, 0.178, 0.003, 0, 1.81)
      tone(0.092, 0.082, 795, 498, 0.054, 0.002, 0, 1, 0.038)
      return
    }
    if (event === 'rose-grain') {
      for (let i = 0; i < 4; i++) air(i * 0.038, 0.061, 4210 - i * 490, 1410 - i * 155, 0.075, 0.002, 0, 2.1)
      tone(0.021, 0.162, 1420, 1270, 0.027, 0.002)
      return
    }
    if (event === 'rose-wire') {
      air(0, 0.237, 640, 4780, 0.102, 0.018, 0, 1.96)
      tone(0.017, 0.168, 340, 974, 0.055, 0.007, 0, 1, 0.106)
      tone(0.103, 0.331, 1601, 1430, 0.021, 0.012)
      return
    }
    if (event === 'rose-cool' || event === 'rose-flare') {
      const frost = event === 'rose-cool'
      air(0, 0.67, frost ? 4230 : 118, frost ? 910 : 692, 0.263, 0.031, 0, frost ? 2.45 : 0.73)
      air(0.06, 0.497, frost ? 1060 : 840, frost ? 2920 : 141, 0.162, 0.062, -0.095, 1.33)
      tone(0.035, 0.46, frost ? 1230 : 123, frost ? 1444 : 55, 0.058, 0.018, 0.14)
      tone(0, 0.592, 121, 48, 0.138, 0.005, 0, 1, 0.193)
      return
    }
    if (event === 'rose-cancel') {
      air(0, 0.38, 1204, 316, 0.19, 0.021)
      tone(0.02, 0.224, 361, 148, 0.066)
      return
    }
    if (event === 'shuttle-a' || event === 'shuttle-b') {
      const left = event === 'shuttle-a'
      const side = left ? -0.48 : 0.48
      const tap = left ? 463 : 582
      air(0, 0.204, 3540, 810, 0.184, 0.004, side, 1.34)
      air(0.083, 0.175, 920, 2340, 0.097, 0.011, side * 0.44, 2.1)
      tone(0.023, 0.126, tap * 1.72, tap, 0.064, 0.003, side, 1, 0.046)
      tone(0.089, 0.209, tap * 0.48, tap * 0.34, 0.047, 0.004, side * 0.56)
      return
    }
    const [freq, time, amp] = {
      silk: [875, 0.28, 0.036],
      splash: [490 + Math.random() * 180, 0.13, 0.048],
      bridge: [132, 0.83, 0.2],
      latch: [218, 0.38, 0.15],
      rupture: [103, 1.1, 0.2],
      stone: [118, 0.72, 0.19],
      hover: [410, 0.1, 0.032],
      choose: [188, 0.48, 0.12],
      ritual: [74, 2.2, 0.35],
      success: [720, 0.58, 0.09],
      portal: [165, 1.8, 0.22],
      gem: [1440, 0.82, 0.085],
      step: [88, 0.18, 0.09],
    }[event]
    if (event === 'ritual') noise(3, 1200, 0.6)
    if (event === 'portal') noise(2.4, 650, 0.63)
    if (event === 'gem') noise(0.28, 2600, 0.17)
    if (event === 'silk') {
      noise(0.58, 3120, 0.11)
      noise(0.29, 1530, 0.08)
    }
    if (event === 'splash') noise(0.34, 1620, 0.17)
    if (event === 'bridge') {
      noise(0.18, 1940, 0.33)
      noise(0.95, 220, 0.64)
    }
    if (event === 'latch') {
      noise(0.13, 4100, 0.44)
      noise(0.87, 690, 0.38)
    }
    if (event === 'rupture') {
      noise(1.7, 385, 0.77)
      noise(0.45, 2710, 0.195)
    }
    if (event === 'stone') noise(0.61, 1900, 0.32)
    if (event === 'step') noise(0.28, surface, 0.15)
    tone(0, time, freq, event === 'portal' ? 38 : event === 'ritual' ? 32 : freq * 0.78, amp, 0.012)
  }
  return {
    levels,
    ambience,
    weatherSound,
    playCue,
    sound,
    pearlNoise(...args) {
      if (audible) droplets(...voiceMaker(ctx.currentTime, 0), ...args)
    },
    windingNoise(...args) {
      if (audible) winding(...voiceMaker(ctx.currentTime, 0), ...args)
    },
    skyNoise(...args) {
      if (audible) lensNoise(...voiceMaker(ctx.currentTime, 0), ...args)
    },
    phoneNoise(...args) {
      if (audible) lineNoise(...voiceMaker(ctx.currentTime, 0), ...args)
    },
    workshopNoise(...args) {
      if (audible) laboratory(...voiceMaker(ctx.currentTime, 0), ...args)
    },
    bellImpact(...args) {
      if (!audible) return
      castMetal(...voiceMaker(ctx.currentTime, 0), ...args)
    },
    heartbeat,
    stopCues,
    acousticFrame,
    quietAudio,
    residentVoice,
    impact,
  }
}

let ctx,
  mixer,
  place = 'hall',
  quiet = false
export function volume(level, effects = 100, ambienceLevel = 100, spatialAudio = true) {
  if (!mixer && level && globalThis.AudioContext) {
    try {
      ctx = new AudioContext()
      mixer = createMixer(ctx)
      mixer.ambience(place)
      mixer.quietAudio(quiet)
    } catch {
      // A browser may disable audio. The player can still use visual cues.
      ctx?.close().catch(() => {})
      ctx = null
      return
    }
  }
  mixer?.levels(level, effects, ambienceLevel, spatialAudio)
  if (level && !quiet && ctx?.state === 'suspended') ctx.resume().catch(() => {})
}
export function weatherSound(...args) {
  mixer?.weatherSound(...args)
}
export function ambience(theme = 'hall') {
  place = theme
  mixer?.ambience(theme)
}
export function acousticFrame(camera, origin = null, daylight = 1, panes) {
  mixer?.acousticFrame(camera, origin, daylight, panes)
}
export function quietAudio(value) {
  quiet = !!value
  mixer?.quietAudio(quiet)
}
export function sound(event, origin) {
  mixer?.sound(event, origin)
}
export function heartbeat(beats) {
  mixer?.heartbeat(beats)
}
export function playCue(id, family = 'infernal', pan = 0, origin) {
  return mixer?.playCue(id, family, pan, undefined, origin) ?? false
}
export function stopCues() {
  mixer?.stopCues()
}

export function residentVoice(entity, reaction, origin) {
  return mixer?.residentVoice(entity, reaction, origin) ?? false
}
export function pearlNoise(...args) {
  mixer?.pearlNoise(...args)
}
export function windingNoise(...args) {
  mixer?.windingNoise(...args)
}
export function skyNoise(...args) {
  mixer?.skyNoise(...args)
}
export function phoneNoise(...args) {
  mixer?.phoneNoise(...args)
}
export function workshopNoise(...args) {
  mixer?.workshopNoise(...args)
}
export function bellImpact(...args) {
  mixer?.bellImpact(...args)
}
export function impact(material, strength, origin) {
  return mixer?.impact(material, strength, origin) ?? false
}
