import * as T from 'three'
import { shape } from './creature-motion.js'

const { smoothstep } = T.MathUtils

// The first wing target comes from foldWing(). The tail combines two
// quarter-cycle modes, so the wave reaches the barb after the root.
export function articulation(geo, wing) {
  if (!wing) {
    for (let i = 0; i < 2; i++) {
      shape(
        geo,
        (p) => {
          const weight = smoothstep(Math.hypot(p.x, p.y, p.z), 0.14, 1.22)
          const lag = 1.81 * weight + 0.86 * p.z + i * Math.PI * 0.5
          const tip = smoothstep(p.x, 0.32, 1.05)
          p.y += 0.183 * weight * Math.sin(lag)
          p.z += 0.173 * tip * Math.cos(lag)
          p.x += 0.094 * weight * Math.cos(lag)
        },
        i ? 'Barb' : 'Sweep',
      )
    }
  }
  // Last target folds fingers down around the shoulder or wraps the barb
  // towards the hip. The root stays at its original attachment.
  shape(
    geo,
    (p) => {
      if (wing) {
        const u = smoothstep(p.x, 0.04, 1.57)
        p.x = 0.298 * Math.sin(1.48 * p.x) + 0.041 * u
        p.y += 0.192 * u + 0.117 * Math.sin(2.7 * p.x)
        p.z = p.z * 0.34 + 0.13 * u
      } else {
        const u = smoothstep(Math.hypot(p.x, p.z), 0.08, 1.11)
        p.x = 0.42 * p.x + 0.146 * u
        p.z = 0.133 * p.z + 0.427 * u
        p.y += 0.174 * u
      }
    },
    'Tuck',
  )
}

// Extreme points include the spurs, membrane tips and horns of each pose.
// Build them once on the full mesh so a photo or quality change cannot move
// the joint. The per-frame test only projects this small set of probes.
function extremes(geo) {
  const indices = new Set()
  for (const a of [geo.attributes.position, ...geo.morphAttributes.position]) {
    for (let i = 0; i < 16; i++) {
      let maximum = -Infinity,
        index = 0
      const x = Math.cos((i * Math.PI) / 8),
        z = Math.sin((i * Math.PI) / 8)
      for (let j = 0; j < a.count; j++) {
        const d = a.getX(j) * x + a.getZ(j) * z
        if (d > maximum) {
          maximum = d
          index = j
        }
      }
      indices.add(index)
    }
  }
  return [...indices]
}

// Both gauges are convex. Interpolate towards the protected pose until
// every probe is inside. In the hall the rear bars describe a half ellipse.
// In the gallery the front pane follows the parabola of pane-fall.js.
function gauge(x, z, hall) {
  if (hall) return Math.hypot(x / 1.297, Math.min(z, 0) / 0.965)
  return Math.max(Math.abs(x) / 1.825, -z / 1.675, (z + 0.3 * x * x) / 1.717)
}

export function avoidFrame(mesh, group, boundary) {
  const { geometry } = mesh
  const rest = geometry.attributes.position
  const poses = geometry.morphAttributes.position
  const last = poses.length - 1
  const weights = mesh.morphTargetInfluences
  const relative = new T.Matrix4(),
    point = new T.Vector3(),
    target = new T.Vector3()
  let probes
  return () => {
    weights[last] = 0
    if (!boundary.room) return
    probes ??= extremes(geometry)
    mesh.updateWorldMatrix(true, false)
    relative.copy(group.matrixWorld).invert().multiply(mesh.matrixWorld)
    const scale = Math.abs(group.scale.x)
    const hall = boundary.room === 'hall'
    let fold = 0
    for (const i of probes) {
      const x = rest.getX(i),
        y = rest.getY(i),
        z = rest.getZ(i)
      point.set(x, y, z)
      for (let k = 0; k < last; k++) {
        point.x += weights[k] * (poses[k].getX(i) - x)
        point.y += weights[k] * (poses[k].getY(i) - y)
        point.z += weights[k] * (poses[k].getZ(i) - z)
      }
      point.applyMatrix4(relative)
      const reach = gauge(point.x * scale, point.z * scale, hall)
      if (reach <= 1) continue
      target.fromBufferAttribute(poses[last], i).applyMatrix4(relative)
      const compact = gauge(target.x * scale, target.z * scale, hall)
      fold = Math.max(fold, compact >= 1 ? 1 : (reach - 1) / (reach - compact))
    }
    for (let k = 0; k < last; k++) weights[k] *= 1 - fold
    weights[last] = fold
  }
}

// A signed expression lifts or draws the eyebrow down and back. The mouth
// has a separate pivot on the three canine heads. Keep the glass unchanged.
export function expression(geo, canine, channel = 'Brow') {
  shape(
    geo,
    (p) => {
      const x = Math.abs(p.x)
      const brow =
        smoothstep(p.y, 0.002, 0.042) *
        (1 - smoothstep(p.y, 0.076, 0.133)) *
        smoothstep(p.z, 0.057, 0.154) *
        (1 - smoothstep(x, 0.148, 0.22))
      const cheek =
        smoothstep(-p.y, 0.021, 0.093) *
        (1 - smoothstep(-p.y, 0.13, 0.19)) *
        smoothstep(p.z, 0.077, 0.139) *
        smoothstep(x, 0.012, 0.079)
      p.y += brow * (0.039 - 0.176 * x) + 0.022 * cheek
      p.z += 0.009 * brow
      p.x *= 1 + 0.113 * cheek
      if (canine) {
        const ear = smoothstep(p.y, 0.124, 0.29) * smoothstep(x, 0.071, 0.128)
        p.x -= Math.sign(p.x) * 0.052 * ear
        p.z += 0.081 * ear
        p.y += 0.029 * ear
      }
    },
    channel,
  )
}

export function comb(geo, chest) {
  const { uv } = geo.attributes
  shape(
    geo,
    (p, i) => {
      const v = uv.getY(i) - 4
      if (v <= 0) return
      const weight = v * v * (chest ? 0.089 : 0.049)
      const length = chest ? p.x : p.y
      p.x += weight * (0.57 * Math.cos(length * 25) + 0.38)
      p.y += weight * (0.52 + 0.19 * Math.sin(length * 27))
      p.z += weight * (0.85 + 0.24 * Math.cos(length * 29))
    },
    'Ruff',
  )
}
