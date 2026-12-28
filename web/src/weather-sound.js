// Rain is one continuous bed plus a sparse layer of impacts. All sounds
// are synthesized from the mixer's noise, with no fetch and no timer.
// The filters and channel gains are kept alive between adjacent rooms.
const openAir = new Set(['gantry', 'confluence', 'crucible'])
const distant = new Set(['crypt', 'tide', 'rift', 'instrument', 'studio', 'mirror', 'mortar'])
function trickle(ctx, noise) {
  const hz = ctx.sampleRate
  const buffer = ctx.createBuffer(1, Math.floor(hz * 8.199), hz)
  const data = buffer.getChannelData(0),
    grain = noise.getChannelData(0)
  let state = 10971
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  // Short, randomly damped transients of rain striking glass and iron.
  for (let i = 0; i < 657; i++) {
    const start = Math.floor(random() * data.length)
    const f = 1200 + random() * 3900
    const amplitude = 0.033 + 0.15 * random() ** 3
    const life = 0.0032 + 0.009 * random()
    const offset = Math.floor(random() * grain.length)
    let memory = 0
    for (let k = 0; k < life * hz * 5; ++k) {
      const t = k / hz,
        raw = grain[(k + offset) % grain.length]
      memory = 0.45 * memory + 0.55 * raw
      const contact = Math.sin(6.2831853 * t * f * (1 - t * 3.1))
      const s = amplitude * Math.exp(-t / life) * Math.min(1, t * 5650)
      data[(start + k) % data.length] += s * (0.47 * contact + 0.93 * memory)
    }
  }
  return buffer
}
export function skyMix(ctx, noise, background) {
  let channels,
    prior = '',
    low
  function strand(buffer, rate, cutoff, offset, q = 0.48) {
    const src = ctx.createBufferSource(),
      tone = ctx.createBiquadFilter(),
      level = ctx.createGain(),
      side = ctx.createStereoPanner()
    src.buffer = buffer
    src.loop = true
    src.playbackRate.value = rate
    tone.type = 'lowpass'
    tone.frequency.value = cutoff
    tone.Q.value = q
    level.gain.value = 0
    src.connect(tone).connect(level).connect(side).connect(background)
    src.start(ctx.currentTime, offset)
    return { gain: level.gain, pan: side.pan, cut: tone.frequency }
  }
  function allocate() {
    const water = trickle(ctx, noise)
    low = strand(noise, 0.456, 92, 3.33, 1.52)
    channels = [-1, 1].map((s) => ({
      s,
      sheet: strand(noise, 0.78 + s * 0.052, 1870, 1.7 + s * 0.87),
      glass: strand(water, 0.96 + s * 0.063, 4240, 3.1 + s * 2.7),
    }))
  }
  let roll = -1
  function mix(place, air, angle = 0, stereo = true, pulse = -1) {
    const rain = air?.rain || 0,
      wind = air?.wind || 0,
      snow = air?.snow || 0
    if (!channels) {
      if (!rain && !snow && !wind) return
      allocate()
    }
    const now = ctx.currentTime
    const target = (param, value, k = 0.28) => param.setTargetAtTime(value, now, k)
    const open = openAir.has(place),
      vault = place === 'garden'
    const shelter = open ? 1 : vault ? 0.7 : distant.has(place) ? 0.055 : 0.26
    // Quantise the turning head to avoid audio automation on every frame.
    const gaze = stereo && vault ? Math.round(Math.sin(angle) * 16) / 16 : 0
    const next = [place, rain, wind, snow, stereo, gaze].join('|')
    if (next !== prior) {
      for (const { s, sheet, glass } of channels) {
        const pan = stereo ? s * 0.77 : 0
        target(sheet.pan, pan, 0.05)
        target(glass.pan, pan * (0.89 - 0.11 * s * gaze), 0.05)
        target(sheet.cut, 297 + 4150 * shelter - 711 * snow * shelter, 0.35)
        target(glass.cut, vault ? 7730 : open ? 4700 : 1040)
        target(sheet.gain, shelter * (0.072 * rain + 0.014 * wind + 0.011 * snow))
        target(glass.gain, rain * (vault ? 0.97 : 0.32 * shelter) * (1 - s * 0.29 * gaze))
      }
      if (wind < 0.76 || !prior) {
        low.gain.cancelScheduledValues(now)
        target(low.gain, 0.051 * wind * shelter)
      }
      prior = next
    }
    if (pulse >= 0 && pulse !== roll && wind > 0.76) {
      roll = pulse
      const amp = (0.086 + 0.19 * shelter) * wind
      low.gain.cancelScheduledValues(now)
      target(low.gain, amp, 0.13)
      low.cut.setTargetAtTime(141, now, 0.21)
      low.gain.setTargetAtTime(0.42 * amp, now + 0.512, 0.34)
      low.cut.setTargetAtTime(61, now + 0.636, 0.7)
      low.gain.setTargetAtTime(0.69 * amp, now + 1.126, 0.21)
      low.gain.setTargetAtTime(0.051 * wind * shelter, now + 1.39, 0.67)
    }
  }
  return mix
}
