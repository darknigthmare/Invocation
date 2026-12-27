import { shape } from './creature-motion.js'

const { sin, cos, PI } = Math

// Local attachment ring: radius, height, depth and scale of growth.
// The three canine muzzles leave less clearance than a solitary hood.
const mounting = {
  biped: [0.151, 0.114, -0.006, 0.9],
  flying: [0.151, 0.114, -0.006, 1.02],
  quadruped: [0.131, 0.099, 0.009, 0.58],
  floating: [0.192, 0.174, 0.02, 1.19],
  serpentine: [0.216, 0.058, -0.091, 1.18],
  arachnid: [0.384, 1.533, -0.421, 1.47],
  amorphous: [0.379, 1.553, -0.023, 1.57],
  articulated_object: [0.378, 1.525, 0.031, 1.67],
}

// A closed cross-section with a ridge. V is measured from the basal ring,
// so the moving tip remains attached after reduction of the mesh.
export function crestSurface(rig, form, side, i) {
  const [radius, height, depth, scale] = mounting[rig]
  const { kind, spread, curve, pairs } = form
  const t = (i + 0.5) / pairs
  const fan = (0.12 + t * 1.23) * spread
  const length = scale * form.length * (0.448 - 0.18 * t)
  const width = scale * form.width * (0.082 - 0.02 * t) * Math.sqrt(3 / pairs)
  const baseX = radius * (0.29 + 0.59 * t),
    baseY = height - radius * 0.56 * t * t
  return (u, v) => {
    const a = 2 * PI * u
    let x = sin(fan) * v,
      y = cos(fan) * v,
      z = -0.18 * v
    let w = 1 - v ** 2,
      r = 0.42
    const belly = sin(PI * v)
    if (kind === 0) {
      // Carved vanes, with a swept-back rachis.
      w = (0.27 + 0.89 * belly) * (1 - v ** 4)
      z -= curve * 0.51 * v * v
      x += 0.24 * belly
      r = 0.23
    } else if (kind === 1) {
      w = (0.14 + 1.23 * sin(PI * v ** 1.46)) * (1 - v ** 8)
      y -= 0.21 * v * v
      x += curve * 0.26 * v * v
      z += 0.29 * belly
    } else if (kind === 2) {
      // A low-sided prism ends abruptly in a pyramidal tip.
      w = (0.58 + 0.33 * v) * Math.min(1, (1 - v) * 4.2)
      r = 0.84
      x += 0.16 * v
      y *= 1.33
    } else if (kind === 3) {
      // An outward spiral returns towards the ear.
      const bend = v * (3.46 + 0.76 * curve)
      x = 0.32 * sin(bend) + 0.47 * v + sin(fan) * 0.36 * v
      y = 0.334 * (1 - cos(bend)) + 0.22 * v * (1 - t)
      z += 0.31 * v * v
      r = 0.94
    } else if (kind === 4) {
      w = (0.33 + 0.36 * v) * (1 - v ** 9)
      x += curve * 0.41 * belly
      y += 0.16 * v * v
      z += 0.13 * belly
      r = 0.8
    } else {
      // Filament bearing a terminal pearl.
      const tip = Math.max(0, 1 - Math.abs(v - 0.902) * 10.2)
      w = (0.212 + 0.67 * Math.sqrt(tip)) * (1 - v ** 37)
      x += curve * 0.34 * v * v
      y = 0.84 * v - 0.75 * t * v * v + 0.41 * belly
      z += 0.29 * v * v
      r = 1
    }
    const edge = width * w * cos(a)
    return [
      side * (baseX + length * x + edge * cos(fan)),
      baseY + length * y - edge * sin(fan),
      depth + length * z + width * w * r * sin(a),
    ]
  }
}

// End each ornament in a short pedicle. In particular, the outside pair
// on a narrow head would otherwise float when the head pitches.
export function crestRoot(rig, form, side, i) {
  const shape = crestSurface(rig, form, side, i)
  const a = shape(0, 0),
    b = shape(0.5, 0)
  return a.map((v, k) => (v + b[k]) * 0.5)
}
export function growCrest(parent, rig, form, { panel, bake, hide, sweep, orb, brass }) {
  const [radius, height, depth] = mounting[rig]
  const width = radius * 0.16
  for (const side of [-1, 1])
    for (let i = 0; i < form.pairs; i++) {
      const geo = panel(form.kind === 2 ? 4 : 8, form.kind === 5 ? 20 : 12, crestSurface(rig, form, side, i))
      bake(parent, geo, hide, false, 12)
      const point = crestRoot(rig, form, side, i)
      const anchor = [side * radius * 0.14, height - 0.49 * radius, depth]
      const middle = point.map((v, k) => (v + anchor[k]) * 0.5)
      middle[1] -= 0.12 * radius
      sweep(parent, hide, [anchor, middle, point], [width * 1.35, width * 0.82, width * 0.74])
      orb(parent, brass, ...point, width * 0.95, width * 0.69, width * 0.86)
    }
}

export function bendCrest(geometry, form) {
  const { uv } = geometry.attributes
  shape(
    geometry,
    (p, i) => {
      if (uv.getX(i) < 11.95 || uv.getX(i) > 13.45) return
      const v = uv.getY(i),
        tip = v * v
      p.z += tip * 0.158 * form.length
      p.x += Math.sign(p.x) * tip * 0.087 * form.spread
      p.y -= tip * 0.041
    },
    'Crest',
  )
}
