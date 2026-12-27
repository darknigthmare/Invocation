import { MathUtils } from 'three'
import { stations } from './encounter.js'

const { clamp, smoothstep } = MathUtils
const { sin, cos, PI, hypot, atan2 } = Math
const reach = 4.65
const bodySize = (e) => clamp(e.anatomy.scale_percent / 100, 0.75, 1.5)

// Project the requested paths onto opposite sides of a shared clearance
// disc. A lighter resident yields further. Anticipate contact smoothly to
// avoid a sudden change in heading when the obstacles first touch.
export function separate(dx, dz, a, b, side, extra = 0) {
  const clearance = a + b + extra
  const approach = Math.abs(dx) / (clearance * 2.45)
  const buffer = clearance * (1 - smoothstep(approach, 0, 1))
  const required = Math.sqrt(Math.max(0, clearance * clearance - dx * dx))
  const gap = Math.max(0, Math.max(buffer, required) - dz * side) * side
  return [(gap * b) / (a + b), (-gap * a) / (a + b)]
}

export function crossingPaths(pair, side = 1, wide = false) {
  const sizes = pair.map(bodySize)
  const radii = pair.map((e, i) => (e.genome.rig === 'biped' ? 1.19 : 1.32) * sizes[i])
  function position(i, u) {
    const x = reach * (2 * u - 1)
    const z = separate(x * 2, 0, ...radii, side, wide ? 0.75 : 0)
    return { x: i ? -x : x, z: z[i] }
  }
  const paths = pair.map((e, i) => {
    // Use complete half-strides so the first and last steps settle on
    // both soles. Include the yaw arc swept by the outer forepaw.
    const cycles = Math.ceil((2 * reach) / (sizes[i] * 0.57))
    const steps = stations.map((u) => Math.round(2 * cycles * u) / 2)
    function convert(v, from, to) {
      const k = v < from[1] ? 0 : v < from[2] ? 1 : 2
      const t = clamp((v - from[k]) / (from[k + 1] - from[k]), 0, 1)
      return to[k] + t * (to[k + 1] - to[k])
    }
    const at = (phase) => {
      const u = convert(phase, steps, stations)
      const { x, z } = position(i, u)
      const prev = position(i, u - 0.0005)
      const next = position(i, u + 0.0005)
      const yaw = atan2(next.x - prev.x, next.z - prev.z)
      return { x, z, yaw }
    }
    const size = sizes[i]
    return (u) => {
      const phase = convert(u, stations, steps)
      const { x, z, yaw } = at(phase)
      const other = position(1 - i, u)
      const contact = 1 - smoothstep(Math.abs(x), 1.86, 3.81)
      const look = Math.cos(yaw) * (other.x - x) - Math.sin(yaw) * (other.z - z)
      return {
        at,
        x,
        z,
        yaw,
        phase,
        size,
        proximity: contact,
        look: clamp(look, -1, 1),
        height: (e.genome.rig === 'biped' ? 3.13 : 2.74) * size,
        span: size * (e.genome.rig === 'biped' ? 2.49 - 0.74 * contact : 2.08),
        pace: smoothstep(Math.min(...steps.map((v) => Math.abs(v - phase))), 0, 0.46),
      }
    }
  })
  return (u) => paths.map((sample) => sample(clamp(u, 0, 1)))
}

export function walkingRig(actor) {
  const folds = []
  actor.group.traverse((mesh) => {
    const index = mesh.morphTargetDictionary?.Tuck
    if (index != null) folds.push([mesh.morphTargetInfluences, index])
  })
  return (pose, t, dt, answer = null, intent = 'bow') => {
    const wary = answer == null && intent === 'space'
    const reaction = answer == null ? (wary ? 'refuse' : 'watch') : answer ? 'accept' : 'refuse'
    actor.attention(pose.look, wary ? -0.26 : 0.16, reaction, 0.16 + 0.78 * pose.proximity)
    actor.update(t, dt, answer ? 'friendly' : 'patrolling', pose)
    for (const [weights, index] of folds) {
      const k = pose.proximity * (wary ? 1 : 0.92)
      for (let j = 0; j < index; j++) weights[j] *= 1 - k
      weights[index] = k
    }
  }
}

// Twenty-four tiny lunar rays cross the walkway. Each row keeps its own
// lateral slots. The front of the school rises over an approaching flank
// before the following rows, without clipping the tallest wing.
export const rayCount = 24
export function shoal(i, u, poses, time, reverse = false) {
  const row = Math.floor(i / 4),
    lane = i % 4
  const phase = time * 0.88 + i * 2.15
  const flow = (u - 0.5) * 12
  const x =
    (lane - 1.5) * 0.89 + 0.055 * sin(phase) + 0.11 * sin(time + row) + 0.61 * sin(row * 0.53 + flow * 0.51)
  const z = (reverse ? -1 : 1) * (flow + (row - 2.5) * 1.03 + 0.13 * cos(phase))
  const baseline = 1.35 + 0.47 * sin(phase + z * 0.5)
  let y = baseline
  for (const p of poses) {
    const d = hypot(x - p.x, z - p.z)
    const k = 1 - smoothstep(d, p.span + 0.4, p.span + 1.91)
    y = Math.max(y, baseline + (p.height + 0.38 - baseline) * k)
  }
  return { x, y, z, roll: 0.29 * cos(phase), yaw: (reverse ? PI : 0) + 0.21 * cos(0.51 * flow + row * 0.53) }
}
