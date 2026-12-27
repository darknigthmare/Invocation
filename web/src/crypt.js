import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { addMist } from './crypt-mist.js'
import { glowMap, sigil, lancet } from './hall-art.js'
import { atmospherics } from './hall-surface.js'
import { stonework } from './crypt-stone.js'
import { createDial } from './crypt-seal.js'

const pi = Math.PI,
  tau = 2 * pi
const sides = [-1, 1]
const slate = 0x516374,
  basalt = 0x302e3a,
  pale = 0x96a1a1,
  coal = 0x141923
const brass = 0xb17a3c,
  gold = 0xe0b05a,
  frost = 0x5affea,
  flame = 0xff9949

function canWalk(x, z) {
  return Math.abs(x) <= 2.3 && z >= -3.5 && z <= 6.2
}

export function createCrypt(scene) {
  const root = new T.Group()
  scene.add(root)
  const oldFog = scene.fog,
    oldSky = scene.background
  scene.background = new T.Color(0x020811)
  scene.fog = new T.FogExp2(0x102937, 0.046)
  let seed = 58263
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const time = { value: 0 },
    power = { value: 0 }
  const stone = stonework(root, rand, time, power)
  const { put, light } = stone
  const glow = glowMap()
  const air = atmospherics(root, glow, rand, time, power)
  const { billboard } = air
  const metal = (c) => Number(c === brass || c === gold)
  function box(x, y, z, w, h, d, c, rotation = 0, kind = metal(c), scale = 1) {
    put(new T.BoxGeometry(w, h, d).rotateZ(rotation), x, y, z, c, kind, scale)
  }
  function column(x, y, z, r, h, c, top = r, segments = 12, kind = metal(c)) {
    put(new T.CylinderGeometry(top, r, h, segments), x, y, z, c, kind)
  }
  function beam(a, b, w, d, c) {
    const from = new T.Vector3(...a),
      to = new T.Vector3(...b),
      dir = to.clone().sub(from)
    const geo = new T.BoxGeometry(w, dir.length() + 0.017, d)
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()))
    put(geo, ...from.lerp(to, 0.5).toArray(), c, metal(c))
  }
  function rim(x, y, z, r, t, c, upright = false) {
    const geo = new T.TorusGeometry(r, t, 6, Math.max(32, Math.round(r * 43)))
    if (!upright) geo.rotateX(pi / 2)
    put(geo, x, y, z, c, metal(c))
  }
  function sleeve(a, b, r, tip, c) {
    const from = new T.Vector3(...a),
      to = new T.Vector3(...b),
      dir = to.clone().sub(from)
    const geo = new T.CylinderGeometry(tip, r, dir.length() + 0.045, 12)
    geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()))
    put(geo, ...from.lerp(to, 0.5).toArray(), c, metal(c))
  }
  function crystal(x, y, z, w, h, c, lit = false) {
    put(new T.OctahedronGeometry(1).scale(w, h, w), x, y, z, c, lit ? 4 : metal(c))
  }
  function candles(x, y, z, count = 6, spread = 0.32) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.39,
        r = spread * Math.sqrt((i + 0.6) / count)
      const xx = x + r * Math.sin(a),
        zz = z + r * Math.cos(a)
      const h = 0.126 + rand() * 0.28
      const wax = new T.CylinderGeometry(0.046, 0.049, h, 14, 3)
      const points = wax.attributes.position
      for (let j = 0; j < points.count; j++) {
        const a = Math.atan2(points.getX(j), points.getZ(j))
        const waxDrip = (0.5 + 0.5 * Math.cos(a * 4 + xx * 3 + zz)) ** 3
        if (points.getY(j) > 0 && points.getY(j) < h * 0.49) {
          points.setY(j, h * (0.394 - 0.42 * waxDrip))
          points.setX(j, points.getX(j) * (1 + 0.133 * waxDrip))
          points.setZ(j, points.getZ(j) * (1 + 0.133 * waxDrip))
        } else if (points.getY(j) > 0) points.setY(j, h * 0.5 - 0.013 * waxDrip)
      }
      wax.computeVertexNormals()
      put(wax, xx, y + h * 0.5, zz, 0xc9a478, 5)
      column(xx, y + h + 0.004, zz, 0.005, 0.023, coal, 0.003, 5)
      column(xx, y + 0.003, zz, 0.063, 0.008, 0xb18758, 0.052, 9)
      billboard(xx, y + h + 0.051, zz, 0.076, 0.143, 0xffe6ac, 1.77, 4)
      billboard(xx, y + h + 0.05, zz, 0.8, 0.86, 0xff8a30, 0.22, 1)
    }
    billboard(x, y + 0.31, z, 2.1, 1.7, flame, 0.09)
    light(x, y + 0.38, z, flame, 1.46, 2.86)
  }
  function arch(x, y, z, r, h, w, d, c, side = false) {
    for (const dir of sides) {
      let last
      for (let i = 0; i <= 12; i++) {
        const a = (i * pi) / 24
        const reach = r * dir * Math.cos(a)
        const end = [
          x + (side ? 0 : reach),
          y + h * Math.sin(a) * (1 - 0.41 * Math.cos(a)),
          z + (side ? reach : 0),
        ]
        if (last) beam(last, end, side ? d : w, side ? w : d, c)
        last = end
      }
    }
  }

  // A causeway spans two inundated side aisles.
  box(0, -0.224, 0, 5.51, 0.39, 18, basalt)
  for (let i = -3; i < 3; i++)
    for (let j = -9; j < 9; j++) {
      const slab = new T.PlaneGeometry(0.879, 0.982, 3, 3).rotateX(-pi / 2)
      put(slab, (i + 0.5) * 0.897, 0, j + 0.5, slate, 2, 0.41 + rand() * 0.27)
    }
  for (const s of sides) {
    put(new T.PlaneGeometry(5.36, 18, 18, 36).rotateX(-pi / 2), 5.31 * s, -0.13, 0, 0x135052, 3)
    box(2.69 * s, 0.018, 0, 0.172, 0.125, 18, basalt)
    box(2.61 * s, 0.061, 0, 0.041, 0.046, 18, gold)
    box(2.48 * s, 0.012, 0, 0.032, 0.016, 18, brass)
    for (let j = -8; j < 8; j++) {
      box(2.55 * s, 0.015, j + 0.5, 0.09, 0.024, 0.094, gold)
    }
    box(s * 8, 3.8, 0, 0.39, 9.3, 18, slate)
    box(0, 4.55, s * 8.95, 16, 10, 0.39, basalt)
  }
  box(0, 9.4, 0, 16, 0.22, 18, basalt)
  // Recesses containing sealed stone caskets along the flooded galleries.
  const windows = []
  const bays = [-8.3, -4.24, -0.18, 3.88, 7.94]
  for (const s of sides)
    for (let k = 0; k < 4; k++) {
      const z = (bays[k] + bays[k + 1]) / 2
      const x = 4.47 * s
      arch(x, 3.19, z, 2.03, 3.28, 0.47, 0.63, slate, true)
      arch(x - 0.14 * s, 3.19, z, 1.84, 2.98, 0.16, 0.51, pale, true)
      arch(x - 0.18 * s, 3.19, z, 1.74, 2.92, 0.048, 0.44, brass, true)
      for (const d of sides) {
        beam([x, 3.66, z + 2 * d], [0, 8.35, z], 0.17, 0.23, slate)
        column(7.36 * s, 1.56, z + 1.23 * d, 0.19, 3.26, slate, 0.13)
        column(7.36 * s, 3.15, z + 1.23 * d, 0.235, 0.17, brass)
      }
      arch(7.34 * s, 3.13, z, 1.24, 2.21, 0.26, 0.33, pale, true)
      for (const d of sides) {
        const zz = z + d * 0.49
        windows.push(new T.PlaneGeometry(0.937, 3.72).rotateY((-s * pi) / 2).translate(7.12 * s, 2.67, zz))
        column(7.12 * s, 2.62, zz + 0.49 * d, 0.068, 3.44, brass, 0.044, 8)
      }
      column(7.12 * s, 2.61, z, 0.068, 3.53, gold, 0.049, 8)
      for (let i = 0; i < 5; i++) {
        const dz = z + (i - 2) * 0.49
        box(5.551 * s, 1.02, dz, 0.026, 0.173, 0.173, brass)
        crystal(5.531 * s, 1.02, dz, 0.059, 0.103, gold)
      }
      // Hanging trefoils and linked brass inlays follow the water-side
      // face of the tomb. Their silhouettes continue in the reflection.
      for (let i = -2; i <= 2; i++) {
        const dz = z + i * 0.49
        for (const y of [0.76, 1.28]) {
          put(new T.TorusGeometry(0.098, 0.011, 4, 12).rotateY(pi * 0.5), 5.518 * s, y, dz, brass, 1)
        }
        for (const d of sides) {
          beam([5.51 * s, 1.02, dz + d * 0.209], [5.51 * s, 0.837, dz], 0.017, 0.017, gold)
          beam([5.51 * s, 1.02, dz + d * 0.209], [5.51 * s, 1.203, dz], 0.017, 0.017, gold)
        }
        // Three arched lobes around a sapphire.
        for (let l = 0; l < 3; l++) {
          const a = (pi * 2 * l) / 3
          put(
            new T.TorusGeometry(0.087, 0.012, 5, 16).rotateY(pi * 0.5),
            5.197 * s,
            0.288 + 0.1 * Math.cos(a),
            dz + 0.1 * Math.sin(a),
            brass,
            1,
          )
        }
        crystal(5.185 * s, 0.288, dz, 0.035, 0.067, frost, true)
      }
      for (const y of [0.044, 0.497, 0.534]) {
        box(5.191 * s, y, z, 0.04, 0.021, 3.09, y > 0.52 ? gold : brass)
      }
      light(6.76 * s, 2.44, z, frost, 7, 5)
      billboard(6.74 * s, 2.16, z, 3.62, 6.12, frost, 0.24)
      box(6.22 * s, 0.25, z, 2.02, 0.76, 3.11, basalt)
      box(6.22 * s, 0.66, z, 1.69, 0.13, 2.94, pale)
      box(6.22 * s, 0.99, z, 1.32, 0.68, 2.58, slate)
      for (const y of [0.83, 1.22]) box(6.22 * s, y, z, 1.36, 0.052, 2.62, brass)
      box(6.22 * s, 1.39, z, 1.5, 0.18, 2.72, pale)
      for (const d of sides) crystal(6.22 * s, 1.58, z + 0.98 * d, 0.128, 0.213, gold)
      candles(5.42 * s, 0.638, z, 5, 0.24)
      light(x, 5.29, z, 0x49cfff, 5.52, 6)
    }
  root.add(
    new T.Mesh(
      mergeGeometries(windows),
      new T.MeshBasicMaterial({
        map: lancet(),
        alphaTest: 0.5,
        color: new T.Color(0.29, 0.82, 0.78),
      }),
    ),
  )
  // Rib vaults and clustered piers.
  for (const z of bays) {
    for (const s of sides) {
      const x = 4.47 * s
      column(x, 1.68, z, 0.582, 4, basalt, 0.428)
      for (let i = 0; i < 8; i++) {
        const a = (i * pi) / 4
        column(
          x + 0.444 * Math.cos(a),
          1.69,
          z + 0.444 * Math.sin(a),
          0.128,
          2.73,
          i % 2 ? pale : slate,
          0.112,
          8,
        )
      }
      for (const [h, r, w, c] of [
        [0.088, 0.84, 0.42, basalt],
        [0.329, 0.74, 0.088, gold],
        [0.43, 0.662, 0.133, pale],
        [2.98, 0.638, 0.088, brass],
        [3.14, 0.68, 0.18, slate],
        [3.29, 0.772, 0.103, gold],
        [3.51, 0.804, 0.25, basalt],
      ]) {
        column(x, h, z, r, w, c, r, 8)
      }
      for (const [h, r] of [
        [0.147, 0.795],
        [0.211, 0.81],
        [0.522, 0.639],
        [2.857, 0.587],
        [3.073, 0.667],
      ]) {
        rim(x, h, z, r, 0.016, brass)
      }
      for (let i = 0; i < 8; i++) {
        const a = (i + 0.5) * pi * 0.25
        const dx = Math.cos(a),
          dz = Math.sin(a)
        column(x + 0.552 * dx, 1.72, z + 0.552 * dz, 0.022, 2.38, brass, 0.012, 5)
        crystal(x + 0.582 * dx, 1.71, z + 0.582 * dz, 0.047, 0.19, gold)
        crystal(x + 0.619 * dx, 1.71, z + 0.619 * dz, 0.021, 0.093, frost, true)
      }
      light(3.66 * s, 0.44, z, frost, 1.6, 3)
      billboard(3.73 * s, 0.12, z, 3.43, 0.97, frost, 0.33)
      // Crystal lantern suspended on a chain.
      const lx = 3.63 * s
      column(lx, 4.17, z, 0.019, 2.88, brass, 0.019, 6)
      for (let i = 0; i < 8; i++) column(lx, 2.97 + i * 0.201, z, 0.034, 0.084, gold, 0.021, 6)
      column(lx, 2.72, z, 0.239, 0.226, brass, 0.051, 8)
      column(lx, 2.047, z, 0.045, 0.243, brass, 0.19, 8)
      crystal(lx, 2.389, z, 0.126, 0.372, frost, true)
      for (let i = 0; i < 5; i++) {
        const a = (tau * i) / 5
        column(lx + 0.152 * Math.cos(a), 2.388, z + 0.152 * Math.sin(a), 0.013, 0.48, brass, 0.011, 5)
      }
      billboard(lx, 2.39, z, 1.52, 2.31, 0x34faff, 0.59)
      light(lx, 2.41, z, frost, 2.43, 3.44)
    }
    arch(0, 3.46, z, 4.48, 5.49, 0.71, 0.64, basalt)
    arch(0, 3.46, z, 4.14, 5.01, 0.22, 0.52, pale)
    arch(0, 3.46, z, 4.01, 4.87, 0.067, 0.32, brass)
  }

  // Colossal veiled wardens, each cradling a funerary staff.
  for (const s of sides) {
    const x = 3.51 * s,
      z = -4.06
    column(x, 0.297, z, 0.918, 0.92, basalt, 0.826, 8)
    column(x, 0.782, z, 0.858, 0.153, brass, 0.898, 8)
    const folds = new T.LatheGeometry(
      [
        [0.716, 0.84],
        [0.562, 1.46],
        [0.41, 2.55],
        [0.578, 3.19],
        [0.369, 3.53],
        [0.31, 3.86],
      ].map((p) => new T.Vector2(...p)),
      48,
    )
    const p = folds.attributes.position
    for (let i = 0; i < p.count; i++) {
      const a = Math.atan2(p.getX(i), p.getZ(i))
      const q = 1 + 0.088 * Math.cos(12 * a + p.getY(i) * 0.67)
      p.setX(i, p.getX(i) * q)
      p.setZ(i, p.getZ(i) * q)
    }
    folds.computeVertexNormals()
    put(folds, x, 0, z, slate)
    for (const d of sides) {
      const elbow = [x + 0.534 * d, 2.48, z + 0.29]
      const wrist = [x + 0.125 * d, 2.71, z + 0.614]
      sleeve([x + 0.39 * d, 3.202, z], elbow, 0.206, 0.245, slate)
      sleeve(elbow, wrist, 0.235, 0.109, slate)
      sleeve([x + 0.225 * d, 2.656, z + 0.535], wrist, 0.147, 0.134, brass)
      put(new T.SphereGeometry(0.229, 12, 8), ...elbow, slate)
      put(new T.SphereGeometry(0.221, 12, 8), x + 0.39 * d, 3.16, z, slate)
      put(new T.SphereGeometry(0.138, 10, 7), x + 0.098 * d, 2.726, z + 0.657, slate)
      beam([x + 0.39 * d, 3.498, z + 0.234], [x, 2.85, z + 0.511], 0.055, 0.052, gold)
      column(x + d * 0.635, 2.18, z - 0.27, 0.104, 3.14, basalt, 0.057, 8)
      crystal(x + d * 0.635, 3.88, z - 0.27, 0.136, 0.339, brass)
    }
    put(new T.SphereGeometry(1, 18, 12).scale(0.438, 0.573, 0.403), x, 3.746, z, slate)
    put(new T.SphereGeometry(1, 16, 10).scale(0.297, 0.403, 0.163), x - 0.114 * s, 3.699, z + 0.303, coal)
    crystal(x - 0.145 * s, 3.717, z + 0.468, 0.037, 0.168, frost, true)
    for (const d of sides) {
      sleeve(
        [x - 0.135 * s, 4.087, z + 0.309],
        [x - 0.135 * s + d * 0.289, 3.763, z + 0.347],
        0.032,
        0.023,
        brass,
      )
      sleeve(
        [x - 0.135 * s + d * 0.289, 3.763, z + 0.347],
        [x - 0.135 * s + d * 0.231, 3.396, z + 0.373],
        0.023,
        0.033,
        brass,
      )
      sleeve([x + 0.37 * d, 3.46, z + 0.21], [x, 2.98, z + 0.534], 0.036, 0.022, gold)
    }
    for (const h of [1.01, 1.125, 2.33]) rim(x, h, z, h > 2 ? 0.463 : 0.717, 0.027, brass)
    rim(x, 3.8, z - 0.17, 0.672, 0.033, gold, true)
    column(x, 2.23, z + 0.692, 0.042, 3.06, brass)
    crystal(x, 3.21, z + 0.692, 0.108, 0.29, frost, true)
    billboard(x, 3.22, z + 0.79, 0.92, 1.49, frost, 0.44)
    light(x, 3.17, z + 1, frost, 2.13, 3.51)
  }

  // Opposite the apse, an iron-bound gate.
  for (const d of sides) {
    box(1.09 * d, 2.37, 7.26, 2.16, 4.74, 0.394, basalt)
    for (let j = 0; j < 7; j++) box((0.17 + j * 0.307) * d, 2.355, 7.036, 0.281, 4.6, 0.126, 0x412d32)
    for (const y of [0.32, 1.48, 3.21, 4.44]) box(1.09 * d, y, 6.952, 2.16, 0.128, 0.097, brass)
    column(d * 2.33, 2.34, 7.17, 0.294, 4.69, pale)
    candles(1.9 * d, 0.025, 6.76)
    rim(d * 0.42, 2.01, 6.846, 0.216, 0.041, gold, true)
  }
  arch(0, 4.58, 7.22, 2.32, 2.24, 0.45, 0.69, slate)
  arch(0, 4.58, 7.22, 2.14, 2.1, 0.09, 0.78, gold)

  for (const d of sides) {
    for (const y of [0.32, 1.48, 3.21, 4.44]) {
      for (let j = 0; j < 7; j++) crystal(d * (0.17 + 0.307 * j), y, 6.886, 0.054, 0.068, gold)
    }
    beam([d * 0.105, 3.24, 6.96], [d * 2.013, 4.406, 6.96], 0.12, 0.134, brass)
    beam([d * 0.105, 1.46, 6.96], [d * 2.013, 0.328, 6.96], 0.12, 0.134, brass)
  }
  rim(0, 5.375, 7.19, 0.751, 0.084, brass, true)
  for (let i = 0; i < 7; i++) {
    const a = (i * tau) / 7,
      b = a + (tau * 3) / 7
    beam(
      [Math.sin(a) * 0.734, 5.375 + Math.cos(a) * 0.734, 7.18],
      [Math.sin(b) * 0.734, 5.375 + Math.cos(b) * 0.734, 7.18],
      0.027,
      0.058,
      gold,
    )
  }
  light(0, 4.69, 6.21, frost, 5.23, 4.71)
  billboard(0, 5.37, 7.09, 2.61, 2.61, frost, 0.31)
  // The receiving dais is exactly 20 cm high at its centre.
  for (const [r, h, y, c] of [
    [1.87, 0.075, 0.0375, slate],
    [1.74, 0.076, 0.113, basalt],
    [1.61, 0.05, 0.175, coal],
  ]) {
    column(0, y, 0, r, h, c, r, 80)
    rim(0, y + h * 0.34, 0, r, 0.013, gold)
  }
  const glyph = new T.Mesh(
    new T.PlaneGeometry(3.184, 3.184),
    new T.MeshBasicMaterial({
      map: sigil(rand),
      color: 0x5afaff,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  glyph.rotation.x = -pi / 2
  glyph.position.y = 0.204
  root.add(glyph)
  for (const s of sides) {
    for (const z of [-2.64, 1.25, 5.75]) {
      const x = s * 2.88
      column(x, 0.18, z, 0.393, 0.693, basalt, 0.272, 8)
      column(x, 0.54, z, 0.321, 0.097, brass, 0.321, 8)
      column(x, 0.746, z, 0.244, 0.326, slate, 0.134, 8)
      column(x, 1.034, z, 0.141, 0.341, brass, 0.428)
      rim(x, 1.197, z, 0.425, 0.026, gold)
      for (const [h, r] of [
        [0.07, 0.343],
        [0.469, 0.28],
        [0.62, 0.24],
        [0.833, 0.179],
        [0.914, 0.196],
        [1.113, 0.35],
      ]) {
        rim(x, h, z, r, 0.016, h > 0.6 ? gold : brass)
      }
      for (let i = 0; i < 12; i++) {
        const angle = (i * pi) / 6,
          dx = Math.sin(angle),
          dz = Math.cos(angle)
        const pt = (r, y) => [x + r * dx, y, z + r * dz]
        sleeve(pt(0.157, 0.873), pt(0.439, 1.18), 0.019, 0.029, brass)
        sleeve(pt(0.263, 0.62), pt(0.153, 0.852), 0.017, 0.015, gold)
        sleeve(pt(0.389, -0.05), pt(0.291, 0.48), 0.019, 0.015, brass)
        crystal(...pt(0.349, 0.247), 0.04, 0.102, brass)
        crystal(...pt(0.372, 0.247), 0.023, 0.053, frost, true)
        put(new T.SphereGeometry(0.027, 7, 5), ...pt(0.438, 1.194), gold, 1)
      }
      for (let i = 0; i < 8; i++) {
        const a = i * pi * 0.25
        crystal(x + 0.39 * Math.cos(a), 1.232, z + 0.39 * Math.sin(a), 0.05, 0.132, basalt)
        const fx = x + 0.239 * Math.cos(a),
          fz = z + 0.239 * Math.sin(a)
        billboard(fx, 1.296 + rand() * 0.067, fz, 0.113, 0.36, 0xffdfa1, 1.58, 4)
        billboard(fx, 1.328, fz, 0.684, 0.967, flame, 0.219, 1)
      }
      billboard(x, 1.36, z, 2.65, 2.837, flame, 0.272)
      light(x, 1.55, z, flame, 4.132, 4.31)
      candles(2.219 * s, 0.021, z - 0.48)
    }
    for (const z of [-1.46, 1.64]) candles(1.784 * s, 0.018, z, 7)
    candles(1.91 * s, 0.006, -3.913, 14, 0.493)
  }
  // A great engraved mechanism closes the far end of the nave.
  put(new T.CylinderGeometry(2.84, 2.84, 0.438, 80).rotateX(pi / 2), 0, 2.78, -4.89, basalt)
  for (const r of [0.974, 1.493, 2.003, 2.513, 2.76]) rim(0, 2.78, -4.628, r, 0.04, brass, true)
  for (const r of [1.01, 1.467, 1.975, 2.49, 2.721]) rim(0, 2.78, -4.591, r, 0.014, gold, true)
  for (let i = 0; i < 36; i++) {
    const a = (i * pi) / 18
    box(Math.sin(a) * 2.617, 2.78 + Math.cos(a) * 2.617, -4.651, 0.144, 0.229, 0.229, brass, -a)
    crystal(
      Math.sin(a) * 2.617,
      2.78 + Math.cos(a) * 2.617,
      -4.506,
      0.051,
      0.072,
      i % 6 === 0 ? frost : gold,
      i % 6 === 0,
    )
  }
  crystal(0, 5.396, -4.378, 0.121, 0.226, gold)
  for (const s of sides) {
    column(s * 2.662, 3.08, -5.434, 0.399, 6.46, slate, 0.321)
    light(s * 2.358, 2.67, -4.09, 0x28edf9, 6.22, 4.9)
    billboard(s * 2.416, 2.643, -4.78, 4.76, 6.09, 0x31f4ef, 0.224)
  }
  arch(0, 3.29, -5.43, 2.78, 4.04, 0.388, 0.614, pale)
  light(0, 2.49, -3.84, frost, 7.72, 6.59)
  light(0, 1.419, 0, frost, 2.51, 4.12)
  billboard(0, 2.78, -4.486, 4.14, 4.13, frost, 0.153)
  const dial = createDial(root, time, power)
  addMist(root, stone.finish(), time, power)

  // Layers of mist gather above the water, below the player's sight line.
  for (let i = 0; i < 63; i++) {
    const side = i % 2 ? 1 : -1
    billboard(
      side * (1.55 + rand() * 4.1),
      rand() * 0.46,
      rand() * 13.7 - 6.24,
      2 + rand() * 3.89,
      0.44 + rand() * 0.89,
      0x42c7e9,
      0.059,
    )
  }
  for (let i = 0; i < 880; i++) {
    const size = 0.012 + 0.046 * rand()
    billboard(rand() * 12 - 6, rand() * 5, rand() * 14 - 6, size, size, i % 5 ? 0x57ffef : 0xffcb81, 1.42, 2)
  }
  air.finish()
  const sky = new T.HemisphereLight(0xbde9ff, 0x6974bf, 1.46)
  const key = new T.DirectionalLight(0xffcb98, 1.89)
  key.position.set(-4, 6, 3)
  const back = new T.DirectionalLight(0x66fffa, 2.94)
  back.position.set(0, 3, -4)
  const pulse = new T.PointLight(frost, 3, 4)
  pulse.position.set(0, 0.71, 1.22)
  root.add(sky, key, back, pulse)

  function update(t, dt, seal, motion = true) {
    time.value = motion ? t : 0
    const goal = seal?.ready ? 1 : seal ? 0.36 : 0
    power.value = motion ? T.MathUtils.damp(power.value, goal, 6.4, dt) : goal
    glyph.material.opacity = 0.42 + power.value * 0.48 + 0.035 * Math.sin(time.value * 1.41)
    pulse.intensity = 2.41 + 4.3 * power.value
    dial(dt, seal, motion)
  }
  function dispose() {
    root.removeFromParent()
    const assets = new Set()
    root.traverse((node) => {
      if (!node.isMesh) return
      assets.add(node.geometry)
      assets.add(node.material)
      if (node.material.map) assets.add(node.material.map)
      for (const u of Object.values(node.material.uniforms ?? {})) if (u.value?.isTexture) assets.add(u.value)
    })
    for (const item of assets) item.dispose()
    scene.background = oldSky
    scene.fog = oldFog
  }
  update(0, 0, null, false)
  return { canWalk, update, dispose }
}
