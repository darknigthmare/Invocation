import { statistics } from './performance.js'

export const steps = 120
export const settle = 12
export function track(frame) {
  const u = Math.max(0, frame) / (steps - 1)
  const blend = 0.5 - 0.5 * Math.cos(Math.PI * u)
  return {
    time: (frame + settle) / 30,
    dt: 1 / 30,
    yaw: -0.94 + 1.88 * blend,
    travel: 1 + 4 * Math.sin(Math.PI * u) ** 2,
    tilt: 0.15 * Math.sin(2 * Math.PI * u),
    zoom: 0,
    mood: 0,
    look: [0.41 * Math.cos(Math.PI * u), 0],
  }
}

// Stamp the interval at the start of the *following* animation frame. A
// warming render is not a measurement. Recreate the actor for each take.
export function take({ probe, render }) {
  let previous = null
  let frame = -settle
  const detail = [],
    samples = []
  return {
    tick(ms) {
      if (previous !== null) samples.push(ms - previous)
      if (frame === steps) {
        previous = null
        return true
      }
      if (frame < 0) render(track(frame))
      else {
        previous = ms
        const pose = track(frame)
        detail.push(probe.measure(() => render(pose)))
      }
      frame++
      return false
    },
    get progress() {
      return Math.max(0, frame)
    },
    finish() {
      if (samples.length !== steps || detail.length !== steps) throw Error('Parcours interrompu.')
      return {
        ...statistics(samples),
        intervalsMs: samples.map((n) => Math.round(n * 100) / 100),
        detail,
        ...probe.report(),
      }
    },
  }
}
