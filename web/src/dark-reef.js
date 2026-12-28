import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { hull, variation, paint, fibre } from './weathered.js'
import { sectors } from './sectors.js'

const { sin, cos, PI } = Math
const tau = 2 * PI

// Concentric calcite lamellae, a thick eroded mouth and a dark cavity.
// The shell is open, including its inner wall, at both detail levels.
export function balanus(full) {
  const n = full ? 19 : 11
  const bands = [
    [0, 1.14, 0.28],
    [0.35, 0.86, 0.418],
    [0.79, 0.57, 0.67],
    [1, 0.54, 0.88],
    [1.046, 0.39, 1],
    [0.969, 0.33, 0.32],
    [0.43, 0.31, 0.028],
    [0.37, 0.027, 0.014],
  ]
  const pos = [],
    rgb = [],
    idx = []
  for (const [j, [height, r, colour]] of bands.entries()) {
    for (let i = 0; i < n; ++i) {
      const a = (i * tau) / n
      const facet = 0.862 + 0.187 * Math.cos(a * 3 + 0.84 * height) + 0.09 * sin(7 * a + 0.061)
      const wave = 1 + 0.101 * sin(5 * a + 0.491)
      const w = r * facet
      const x = w * sin(a) + height * 0.22
      pos.push(x, height * wave, w * cos(a))
      const c = colour * (0.75 + 0.39 * facet)
      rgb.push(c, c * 0.827, c * 0.716)
      if (j > 0) {
        const b = j * n + i,
          d = j * n + ((i + 1) % n)
        idx.push(b - n, d - n, b, b, d - n, d)
      }
    }
  }
  return hull(pos, idx, rgb)
}

export function basalt(full) {
  const g = new T.IcosahedronGeometry(1, full ? 4 : 1)
  const p = g.attributes.position
  const v = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i)
    const { x, y, z } = v
    const fold = sin(5.1 * x + 1.6 * y) * sin(3.8 * y + 5.9 * z) * sin(3.43 * z + 1.34 * x)
    const crest = 0.764 + 0.195 * fold + 0.117 * sin(16.3 * x + 23 * y + 11.6 * z)
    v.multiplyScalar(crest)
    v.y *= 0.831 + 0.232 * sin(x * 3.1)
    v.x += 0.231 * x * y
    v.z += 0.127 * sin(y * 13 + z * 2.7)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}
function fans({ model, place, finish, level, shape }, s) {
  const rng = variation(8813 + 1459 * s)
  const reef = finish('brick', () => paint('stone', 0.612, 0.083))
  const skeleton = finish('skeleton', () => paint('bone', 0.41, 0.039, true))
  const tendril = finish('kelp', () => paint('skin', 0.384, 0.078, true))
  const rock = shape('cliff' + level, () => basalt(level === 2))
  const b = shape('limpet' + level, () => balanus(level === 2))
  const batches = []
  for (let i = 0; i < 34; i++) {
    const u = rng()
    const wide = 0.23 + 0.69 * rng()
    const x = s * (3.93 + u * 3.86)
    const y = -3.393 + u * 2.1 + 0.358 * rng()
    const z = -2.67 + rng() * 1.13
    place(
      rock,
      reef,
      new T.Color(0x567169).multiplyScalar(0.319 + 0.681 * rng()),
      x,
      y,
      z,
      wide * 1.229,
      wide * (1.09 + rng()),
      wide,
      [rng() * 0.52, rng() * tau, 0.29 * s],
    )
    // Keep the silhouettes grounded in the rocks.
    for (let k = 0; k < 8; ++k) {
      const a = tau * rng()
      const size = 0.05 + 0.138 * rng() ** 2
      place(
        b,
        skeleton,
        0xd4cab1,
        x + 0.66 * wide * cos(a),
        y + 0.23 * wide + 0.55 * wide * sin(a),
        z + 0.514 * wide,
        size,
        size * (1.12 + 1.1 * rng()),
        size,
        [1.05 + 0.349 * sin(a), rng() * tau, -0.243 * cos(a)],
      )
    }
  }
  for (let i = 0; i < 26; i++) {
    const length = 0.372 + 1.858 * rng()
    const offset = rng() * tau
    const base = 3.48 + 3.09 * rng()
    const z = -1.263 + 0.774 * rng()
    const ps = []
    for (let j = 0; j <= 8; j++) {
      const t = j / 8
      ps.push(
        new T.Vector3(
          (base + 0.16 * sin(8 * t + offset) - 0.26 * t) * s,
          -3.461 + t * length,
          z + 0.149 * sin(11 * t + offset),
        ),
      )
    }
    const tone = new T.Color().setHSL(0.378 + rng() * 0.116, 0.215 + rng() * 0.234, 0.091 + rng() * 0.144)
    const width = 0.023 + rng() * 0.053
    batches.push(
      fibre(new T.CatmullRomCurve3(ps), level === 2 ? 33 : 15, level === 2 ? 7 : 4, (t, a, c) => {
        const ridge = 0.5 + 0.5 * sin(a * 3 + t * 21)
        c.copy(tone).multiplyScalar((0.35 + 0.65 * t) * (0.619 + 0.661 * ridge))
        return width * (1.141 + 0.18 * ridge) * (1.017 - t ** 3)
      }),
    )
  }
  const kelp = mergeGeometries(batches)
  batches.forEach((item) => item.dispose())
  model(kelp, tendril)
}

// A hinge joins the two valves underneath the gold mount. The iridescent
// deposit sits behind the puzzle and never participates in its ray tests.
function hinge({ place, shape, finish, level }) {
  const pearl = finish('hinge', () => {
    const m = new T.MeshPhysicalMaterial({
      metalness: 0.26,
      roughness: 0.27,
      clearcoat: 1,
      clearcoatRoughness: 0.103,
      iridescence: 0.59,
      iridescenceIOR: 1.381,
      iridescenceThicknessRange: [140, 620],
    })
    m.userData.rock = 'shell'
    return m
  })
  const stone = finish('under', () => paint('shell', 0.48, 0.21))
  const lump = shape('deposit', () => new T.SphereGeometry(1, 34, 21))
  const s = shape('rib' + level, () => new T.SphereGeometry(1, level === 2 ? 14 : 7, 9))
  const rng = variation(3104)
  place(lump, stone, 0x293f3c, 0, -1.882, -3, 3.8, 1.66, 0.657)
  for (let i = 0; i < 37; ++i) {
    const a = 2.874 * (i / 36 - 0.5)
    const len = 2.12 + 0.099 * cos(i) + 0.174 * rng()
    const c = new T.Color(0x6a7264).multiplyScalar(0.381 + 0.659 * rng())
    place(
      s,
      stone,
      c,
      len * 0.7 * sin(a),
      -1.397 - len * 0.716 * cos(a),
      -2.214 + rng() * 0.24,
      0.215,
      len,
      0.27,
      [0, 0, a],
    )
  }
  for (let i = 0; i < 77; ++i) {
    const side = i % 2 ? 1 : -1
    const a = side * rng() * 1.86
    const r = 0.035 + 0.098 * rng() ** 3
    const x = (0.372 + 0.811 * rng()) * sin(a)
    const y = -1.373 - (0.312 + 0.491 * rng()) * cos(a)
    place(s, pearl, i % 7 ? 0x405453 : 0xd9aa79, x, y, -1.418 + 0.12 * sin(21 * a), r, r * 0.982, r)
  }
  const lip = shape('socket', () => new T.TorusGeometry(0.371, 0.047, 8, 56))
  const hinge = finish('pin', () => paint('frame', 0.523, 0.81))
  place(lip, hinge, 0xb39363, 0, -1.373, -1.294, 1, 1, 1)
  place(lip, hinge, 0xb39363, 0, -1.373, -1.347, 1.19, 1.19, 1)
  place(lump, pearl, 0x6ba494, 0, -1.373, -1.348, 0.358, 0.353, 0.359)
}
export function darkReef() {
  const reef = sectors()
  for (const s of [-1, 1])
    reef.zone([s < 0 ? -8 : 2, -5, -5], [s < 0 ? -2 : 8, 5, 1], 29, (tools) => fans(tools, s))
  reef.zone([-4, -5, -5], [4, 0.3, -1], 29, hinge)
  return reef
}
