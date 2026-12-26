// Original sound effects. No audio files or external requests.
let ctx, master
export function volume(level) {
  if (!ctx && window.AudioContext && level) {
    ctx = new AudioContext()
    master = ctx.createGain()
    master.connect(ctx.destination)
    // Filtered wind in the nave.
    noise(6, 250, 0.1, true)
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
}
export function sound(event) {
  if (!ctx) return
  const [freq, time, amp] = {
    hover: [410, 0.1, 0.032],
    choose: [188, 0.48, 0.12],
    ritual: [74, 2.2, 0.35],
    success: [720, 0.58, 0.09],
    step: [88, 0.18, 0.09],
  }[event]
  if (event === 'ritual') noise(3, 1200, 0.6)
  if (event === 'step') noise(0.28, 800, 0.15)
  const start = ctx.currentTime,
    osc = ctx.createOscillator(),
    gain = ctx.createGain()
  osc.frequency.value = freq
  osc.frequency.exponentialRampToValueAtTime(event === 'ritual' ? 32 : freq * 0.78, start + time)
  gain.gain.value = 0.0001
  gain.gain.exponentialRampToValueAtTime(amp, start + 0.012)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + time)
  osc.connect(gain).connect(master)
  osc.start()
  osc.stop(start + time)
}
