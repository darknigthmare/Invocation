// Original sound effects. No audio files or external requests.
let ctx,
  master,
  wind,
  place = 'hall'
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

export function ambience(theme = 'hall') {
  heartbeat([])
  place = theme
  if (!wind) return
  const [cutoff, level, resonance] = acoustics[theme]
  wind.filter.frequency.setTargetAtTime(cutoff, ctx.currentTime, 0.58)
  wind.filter.Q.setTargetAtTime(resonance, ctx.currentTime, 0.4)
  wind.gain.gain.setTargetAtTime(level, ctx.currentTime, 0.68)
}
export function volume(level) {
  if (!ctx && window.AudioContext && level) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.connect(ctx.destination)
    // Filtered wind in the nave.
    wind = noise(6, 250, 0.1, true)
    ambience(place)
  }
  ctx?.resume().catch(() => {})
  if (master) master.gain.setTargetAtTime(level / 100, ctx.currentTime, 0.04)
}
function noise(seconds, frequency, amount, loop = false) {
  const b = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate)
  const data = b.getChannelData(0)
  for (let i = 0; i < data.length; i++)
    data[i] = (Math.random() * 2 - 1) * (loop ? 1 : (1 - i / data.length) ** 3)
  const src = ctx.createBufferSource(),
    filter = ctx.createBiquadFilter(),
    gain = ctx.createGain()
  src.buffer = b
  src.loop = loop
  filter.frequency.value = frequency
  gain.gain.value = amount
  src.connect(filter).connect(gain).connect(master)
  src.start()
  return { filter, gain }
}
export function sound(event) {
  if (!ctx) return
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
  if (event === 'step') noise(0.28, acoustics[place][3], 0.15)
  const start = ctx.currentTime,
    osc = ctx.createOscillator(),
    gain = ctx.createGain()
  osc.frequency.value = freq
  osc.frequency.exponentialRampToValueAtTime(
    event === 'portal' ? 38 : event === 'ritual' ? 32 : freq * 0.78,
    start + time,
  )
  gain.gain.value = 0.0001
  gain.gain.exponentialRampToValueAtTime(amp, start + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + time)
  osc.connect(gain).connect(master)
  osc.start()
  osc.stop(start + time)
}

// A short double thump, alternating spatially between both platforms.
const pulses = new Set()
export function heartbeat(beats) {
  for (const node of pulses) node.stop()
  pulses.clear()
  if (!ctx) return
  beats.forEach((count, side) => {
    for (let i = 0; i < count; i++)
      for (const echo of [0, 1]) {
        const t = ctx.currentTime + side * 2.05 + i * 0.45 + echo * 0.125
        const src = ctx.createOscillator(),
          gain = ctx.createGain(),
          pan = ctx.createStereoPanner()
        pan.pan.value = side ? 0.8 : -0.8
        src.frequency.setValueAtTime(echo ? 110 : 142, t)
        src.frequency.exponentialRampToValueAtTime(47, t + 0.105)
        gain.gain.setValueAtTime(0, t)
        gain.gain.linearRampToValueAtTime(echo ? 0.19 : 0.51, t + 0.01)
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.19)
        src.connect(gain).connect(pan).connect(master)
        pulses.add(src)
        src.onended = () => pulses.delete(src)
        src.start(t)
        src.stop(t + 0.2)
      }
  })
}
