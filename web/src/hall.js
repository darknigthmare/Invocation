import * as T from 'three'
import { airDetail } from './performance.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { banner, glowMap, lancet, rose, sigil, manuscript } from './hall-art.js'
import { atmospherics, lightShafts, surfaces } from './hall-surface.js'

const pi = Math.PI
const stations = [
  { id: 'ritual', x: 0, y: 0.8, z: 0, view: [0, 4.6] },
  { id: 'market', x: -8, y: 1.1, z: 3, view: [-5.3, 3] },
  { id: 'alchemy', x: -8, y: 1.1, z: -3, view: [-5.3, -3] },
  { id: 'grimoire', x: 8, y: 1.1, z: 3, view: [5.3, 3] },
  { id: 'habitat', x: 8, y: 1, z: -3, view: [5, -3] },
]

function canWalk(x, z) {
  const X = Math.abs(x),
    Z = Math.abs(z)
  if (X > 7.05 || Z > 5.65) return false
  if (X > 4.04 && (Z < 0.78 || Z > 5.22)) return false
  if (z > 4.65 && X < 1.9) return false
  if (Z > 4.82 && (X < 2.1 || X > 2.65)) return false
  if (Math.hypot(X - 2.46, Z - 2.02) < 0.62) return false
  return true
}

export function createHall(scene) {
  let seed = 12741
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const time = { value: 0 },
    magic = { value: 0 },
    daylight = { value: 0 },
    slope = { value: new T.Vector2() }
  let moonWindow
  const glow = glowMap()
  const stone = surfaces(scene, rand, time, magic, daylight, slope)
  const air = atmospherics(scene, glow, rand, time, magic)
  const { put, light } = stone
  const { billboard } = air
  const dark = 0x34313a,
    grey = 0x847878,
    rock = 0x575560,
    gold = { color: 0xba8743, finish: 'GILT' },
    bronze = { color: 0x80502d, finish: 'GILT' },
    wood = { color: 0x492c28, finish: 'TIMBER' },
    iron = 0x2d2330,
    paving = { color: 0x454451, finish: 'PAVING' },
    masonryBlock = { color: rock, finish: 'MASONRY' },
    beeswax = { color: 0xb59a7d, finish: 'WAX' },
    label = { color: 0xdfbb84, finish: 'LABEL' }
  const axes = [-1, 1]
  function box(x, y, z, w, h, d, color, rot, brightness = 1) {
    return put(new T.BoxGeometry(w, h, d), color, x, y, z, rot, brightness)
  }
  function column(x, y, z, r, h, c, top = r, segments = 12) {
    return put(new T.CylinderGeometry(top, r, h, segments), c, x, y, z)
  }
  function hoop(x, y, z, r, thick, c, rot = [pi / 2, 0, 0]) {
    put(new T.TorusGeometry(r, thick, 6, Math.max(28, Math.round(r * 44))), c, x, y, z, rot)
  }
  function beam(start, end, w, d, c) {
    const a = new T.Vector3(...start),
      b = new T.Vector3(...end)
    const dir = b.clone().sub(a)
    const g = new T.BoxGeometry(w, dir.length() + 0.01, d)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()))
    put(g, c, ...a.lerp(b, 0.5).toArray())
  }
  function screen(x, y, z, w, h, map, rot, options = {}) {
    const material = new T.MeshBasicMaterial({
      map,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      ...options,
    })
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), material)
    material.userData.rock =
      options.blending === T.AdditiveBlending
        ? 'seal'
        : w > 3 || h === 3.06
          ? 'rose'
          : h > 3
            ? 'cloth'
            : 'paper'
    material.forceSinglePass = true
    mesh.position.set(x, y, z)
    mesh.rotation.set(...rot)
    scene.add(mesh)
    return mesh
  }
  const shade = []
  function shadow(x, z, w, d, y = 0.003) {
    const g = new T.PlaneGeometry(w, d)
    g.rotateX(-pi / 2).translate(x, y, z)
    shade.push(g)
  }
  function fire(x, y, z, s = 1) {
    billboard(x, y + 0.045 * s, z, 0.068 * s, 0.115 * s, 0xffe6a3, 1.62, 4)
    billboard(x, y + 0.055 * s, z, 0.46 * s, 0.59 * s, 0xff942e, 0.32, 1)
    billboard(x, y + 0.055 * s, z, 1.3 * s, 1.43 * s, 0xff762c, 0.07, 1)
  }
  const candles = []
  scene.userData.patina = { key: 'hall', candles }
  function candle(x, y, z, h, r = 0.049) {
    candles.push({ x, y, z, h, r })
    const wax = new T.CylinderGeometry(r * 0.92, r, h, 10, 2)
    const p = wax.attributes.position
    for (let i = 0; i < p.count; i++) {
      const phase = 3 * Math.atan2(p.getX(i), p.getZ(i)) + x * 6 + z * 2
      const drip = 0.5 + 0.3 * Math.sin(phase) + 0.2 * Math.sin(phase * 3)
      if (p.getY(i) > 0) p.setY(i, h * 0.5 - 0.011 * drip)
      else if (Math.abs(p.getY(i)) < 0.001) {
        p.setY(i, h * (0.43 - 0.4 * drip))
        p.setX(i, p.getX(i) * (1 + 0.12 * drip))
        p.setZ(i, p.getZ(i) * (1 + 0.12 * drip))
      }
    }
    wax.computeVertexNormals()
    put(wax, beeswax, x, y + h / 2, z)
    // A fluted collar and one cooled trail on the wax.
    const a = 5 * x + 9 * z
    const wick = new T.SphereGeometry(1, 7, 6).scale(0.17 * r, 0.206 * h, 0.17 * r)
    put(
      wick,
      { color: 0xe0bb84, finish: 'COLLAR' },
      x + Math.cos(a) * r * 0.94,
      y + 0.77 * h,
      z + Math.sin(a) * r * 0.94,
    )
    put(
      new T.TorusGeometry(r * 0.88, r * 0.128, 5, 14).rotateX(pi / 2),
      { color: 0xe2be8b, finish: 'COLLAR' },
      x,
      y + h - 0.009,
      z,
    )
    column(x, y + h + 0.009, z, 0.004, 0.021, iron, 0.003, 4)
    fire(x, y + h, z)
    shadow(x, z, r * 6, r * 6, y + 0.003)
  }
  function votives(x, y, z, count = 6, spread = 0.32) {
    for (let i = 0; i < count; i++) {
      const a = i * 2.4,
        r = spread * Math.sqrt((i + 0.6) / count)
      candle(x + r * Math.sin(a), y, z + r * Math.cos(a), 0.12 + rand() * 0.28, 0.04 + rand() * 0.035)
    }
    light(x, y + 0.4, z, 0xff9949, 1.1, 2.6)
    shadow(x, z, spread * 4, spread * 3, y + 0.002)
  }

  // Floor tiles and staggered courses of stone have physical joints.
  scene.background = new T.Color(0x0b121e)
  scene.fog = new T.FogExp2(0x243548, 0.037)
  box(0, -0.116, 0, 19, 0.2, 14, 0x211c23)
  for (let i = -9; i < 9; i++)
    for (let j = -7; j < 7; j++) {
      const tile = new T.PlaneGeometry(0.989, 0.989, 2, 2).rotateX(-pi / 2)
      put(tile, paving, i + 0.5, 0, j + 0.5, null, 0.72 + rand() * 0.38)
    }
  function masonry(x, z, width, height, sideways) {
    const n = Math.ceil(width / 1.26),
      w = width / n
    box(x, height / 2, z, sideways ? 0.16 : width, height, sideways ? width : 0.16, dark)
    for (let i = 0; i < height * 2; i++)
      for (let j = 0; j <= n; j++) {
        if (j === n && i % 2 === 0) continue
        const k = i % 2 && (j === n || j === 0) ? 0.5 : 1
        const center = (j + (i % 2 ? 0 : 0.5) + (k < 1 ? (j === 0 ? 0.25 : -0.25) : 0)) * w - width / 2
        const wide = w * k - 0.016,
          deep = 0.23 + rand() * 0.038
        box(
          x + (sideways ? 0 : center),
          0.25 + i * 0.5,
          z + (sideways ? center : 0),
          sideways ? deep : wide,
          0.485,
          sideways ? wide : deep,
          masonryBlock,
          null,
          0.52 + rand() * 0.41,
        )
      }
  }
  for (const s of axes) {
    masonry(0, s * 6.5, 18.6, 9, false)
    masonry(s * 9.3, 0, 13, 6, true)
    masonry(s * 7.1, 0, 4.4, 6, false)
    box(s * 4.85, 7.7, 0, 0.29, 3.8, 13, dark)
    box(s * 7.1, 6.1, 0, 4.5, 0.4, 13, dark)
    box(0, 0.15, s * 6.24, 18.5, 0.3, 0.2, grey)
    box(0, 0.35, s * 6.22, 18.5, 0.055, 0.27, gold)
  }
  box(0, 9, 0, 10, 0.4, 13, iron)

  // Nested ogival archivolts around the main vault and four side chapels.
  function arch(x, y, z, rise, radius, depth, thick, c, acrossZ = false) {
    for (const sign of axes) {
      let last
      for (let i = 0; i <= 12; i++) {
        const a = ((i / 12) * pi) / 2
        const reach = sign * radius * Math.cos(a)
        const next = [
          x + (acrossZ ? 0 : reach),
          y + rise * Math.sin(a) * (1 - 0.32 * Math.cos(a)),
          z + (acrossZ ? reach : 0),
        ]
        if (last) beam(last, next, acrossZ ? depth : thick, acrossZ ? thick : depth, c)
        last = next
      }
    }
  }
  function pier(x, z) {
    scene.userData.diffusion.blocks.push([x - 0.396, 0, z - 0.396, x + 0.396, 4.6, z + 0.396])
    column(x, 2.2, z, 0.49, 4.4, dark, 0.415, 12)
    for (let i = 0; i < 8; i++) {
      const a = (i * pi) / 4
      column(
        x + 0.392 * Math.sin(a),
        2.13,
        z + 0.392 * Math.cos(a),
        0.104,
        3.5,
        i % 2 ? rock : grey,
        0.096,
        8,
      )
    }
    for (const top of [0, 1]) {
      const y = top ? 4.5 : 0,
        sign = top ? -1 : 1
      for (const [offset, r, h, c] of [
        [0.09, 0.69, 0.18, dark],
        [0.21, 0.66, 0.054, gold],
        [0.29, 0.59, 0.12, grey],
        [0.43, 0.56, 0.17, dark],
        [0.55, 0.56, 0.052, bronze],
        [0.61, 0.53, 0.06, gold],
      ]) {
        column(x, y + offset * sign, z, r, h, c, r, 8)
      }
    }
    shadow(x, z, 3.8, 3.8)
  }
  for (const z of [-6, 0, 6]) {
    for (const s of axes) pier(4.79 * s, z)
    arch(0, 4.2, z, 4.55, 4.8, 0.72, 0.74, rock)
    arch(0, 4.2, z, 4.24, 4.5, 0.51, 0.19, grey)
    arch(0, 4.2, z, 4.17, 4.44, 0.22, 0.07, gold)
  }
  for (const s of axes)
    for (const side of axes) {
      const x = 4.8 * s,
        z = 3 * side
      arch(x, 3.87, z, 3.05, 3, 0.6, 0.54, rock, true)
      arch(x - 0.13 * s, 3.87, z, 2.86, 2.76, 0.46, 0.17, grey, true)
      arch(x - 0.15 * s, 3.87, z, 2.76, 2.68, 0.22, 0.055, gold, true)
      // Springing beams and diagonal ribs in each vault bay
      for (const dir of axes) beam([x, 4.34, z + dir * 3], [0, 8.75, z], 0.17, 0.23, rock)
    }

  const glass = rose(rand),
    cloth = banner(),
    sideWindow = lancet()
  for (const s of axes) {
    const z = 6.02 * s
    // Distinct north and south windows act as orientation landmarks.
    const moon = s < 0
    const glassLight = moon ? new T.Color().setScalar(0.74) : new T.Color(2.2, 0.46, 0.13)
    const roseWindow = screen(0, 4.04, z, 3.58, 3.58, glass, [0, 0, 0], { color: glassLight, fog: false })
    if (moon) moonWindow = roseWindow.material
    for (const [r, w, c] of [
      [1.82, 0.13, rock],
      [1.68, 0.028, gold],
      [1.97, 0.062, grey],
      [2.075, 0.029, gold],
    ]) {
      hoop(0, 4.04, z, r, w, c, [0, 0, 0])
    }
    for (let i = 0; i < 32; i++) {
      const a = (i * pi) / 16
      const x = Math.sin(a) * 1.82,
        y = 4.04 + Math.cos(a) * 1.82
      const face = z - 0.129 * s
      box(x, y, face, 0.126, 0.126, 0.058, i % 2 ? bronze : gold, [0, 0, pi / 4 - a])
      put(new T.OctahedronGeometry(0.056), i % 2 ? gold : iron, x, y, face - 0.032 * s)
    }
    billboard(0, 4.04, z - 0.12 * s, 7.7, 7.7, moon ? 0x69dbff : 0xff9a62, 0.23)
    billboard(0, 4.04, z - 0.2 * s, 11.9, 11.9, moon ? 0x5ca7ff : 0xff894f, 0.13)
    for (const side of axes) {
      const niche = side * 6.53
      for (const wing of axes) {
        const xx = niche + 0.51 * wing
        column(xx, 1.58, z, 0.094, 3.16, grey, 0.094, 8)
        column(xx, 0.44, z, 0.136, 0.14, gold)
        column(xx, 3.08, z, 0.111, 0.065, bronze)
      }
      arch(niche, 3.1, z, 1.12, 0.52, 0.24, 0.14, grey)
      arch(niche, 3.1, z, 1.01, 0.44, 0.28, 0.036, bronze)
      box(niche, 1.97, z + 0.09 * s, 0.96, 2.38, 0.13, iron)
      box(niche, 0.78, z, 1.23, 0.12, 0.43, grey)
      screen(niche, 2.38, z - 0.018 * s, 0.87, 3.06, sideWindow, [0, 0, 0], {
        alphaTest: 0.5,
        color: new T.Color(0.6, 0.65, 0.76),
      })
      billboard(niche, 2.58, z - 0.2 * s, 2.53, 5.31, 0x68c8ff, 0.25)
      light(niche, 2.96, z - 0.48 * s, 0x6ccdf4, 4.1, 3.98)
      const x = 3.04 * side
      screen(x, 3.85, z - 0.12 * s, 1.22, 3.66, cloth, [0, 0, 0], {
        color: new T.Color(0.49, 0.43, 0.48),
        alphaTest: 0.3,
      })
      box(x, 5.75, z - 0.14 * s, 1.57, 0.052, 0.061, gold)
      for (const d of axes) column(x + d * 0.738, 5.75, z - 0.14 * s, 0.084, 0.21, bronze, 0.01, 8)
      for (const k of [0.66, 1.06, 1.46, 3.98]) {
        const xk = k * side
        column(xk, 1.09, z, 0.083, 2.17, rock)
        column(xk, 2.32, z, 0.109, 0.57, bronze, 0.005)
      }
      arch(x, 2.12, z, 4.74, 0.94, 0.13, 0.14, grey)
      arch(x, 2.12, z, 4.56, 0.84, 0.16, 0.03, gold)
      for (const dir of axes) {
        column(x + 0.93 * dir, 1.06, z, 0.108, 2.12, grey)
        column(x + 0.93 * dir, 1.24, z, 0.163, 0.119, gold)
      }
    }
    light(0, 4, z - 0.63 * s, moon ? 0x64d4ff : 0xffb476, 13, 9)
    for (const side of axes) {
      const x = 3.31 * side
      const bz = z - 0.77 * s
      shadow(x, bz, 2.8, 2.8)
      column(x, 0.24, bz, 0.47, 0.48, dark, 0.39, 8)
      column(x, 0.77, bz, 0.32, 0.71, grey, 0.22, 8)
      column(x, 1.14, bz, 0.28, 0.11, gold)
      column(x, 1.37, bz, 0.19, 0.41, bronze, 0.54)
      hoop(x, 1.58, bz, 0.54, 0.037, gold)
      for (let i = 0; i < 10; i++) {
        const a = (i * pi) / 5
        column(x + 0.507 * Math.cos(a), 1.69, bz + 0.507 * Math.sin(a), 0.05, 0.32, iron, 0, 5)
        fire(x + rand() * 0.52 - 0.26, 1.62 + rand() * 0.12, bz + rand() * 0.5 - 0.25, 1.25 + rand() * 1.8)
      }
      light(x, 2, bz, 0xff9342, 5.1, 3.8)
      votives(x - 0.58 * side, 0.005, bz - 0.37 * s, 6)
    }
    const az = z - 0.41 * s
    box(0, 0.55, az, 3.45, 1.1, 0.94, dark)
    for (const y of [0.13, 0.93, 1.12]) box(0, y, az, 3.6, 0.062, 1.03, gold)
    for (let i = -4; i <= 4; i++) {
      const px = i * 0.38
      for (const sign of axes) {
        box(px + sign * 0.168, 0.54, az - 0.48 * s, 0.027, 0.69, 0.059, bronze)
        beam([px + sign * 0.168, 0.67, az - 0.48 * s], [px, 0.88, az - 0.48 * s], 0.035, 0.059, gold)
        beam([px + sign * 0.168, 0.41, az - 0.48 * s], [px, 0.21, az - 0.48 * s], 0.035, 0.059, gold)
      }
      box(px, 0.54, az - 0.48 * s, 0.077, 0.077, 0.068, gold, [0, 0, 0.785])
      candle(i * 0.38, 1.16, az, 0.11 + rand() * 0.4)
    }
    votives(1.35, 1.16, az - 0.19 * s)
    votives(-1.35, 1.16, az - 0.19 * s)
    light(0, 1.68, az - 0.3 * s, 0xff9632, 2.3, 3.2)
    // Small shelves on the two pillars separating the chapels.
    const x = 4.79 * s
    box(x - 0.56 * s, 1.96, 0, 0.27, 0.102, 1.19, bronze)
    for (const k of [-0.4, 0, 0.4]) candle(x - 0.59 * s, 2.01, k, 0.24 + rand() * 0.25)
    light(x - 0.9 * s, 2.49, 0, 0xff9437, 2.9, 3.5)
  }

  // Suspended sanctuary lamps frame the nave clear of walking height.
  for (const side of axes) {
    const x = 3.24 * side,
      z = 0.36,
      y = 2.62
    column(x, 5.18, z, 0.014, 4.0, bronze, 0.014, 6)
    for (let k = 0; k < 8; k++) column(x, y + 0.78 + k * 0.22, z, 0.035, 0.069, gold, 0.016, 6)
    for (let i = 0; i < 6; i++) {
      const a = (i * pi) / 3,
        dx = 0.258 * Math.sin(a),
        dz = 0.258 * Math.cos(a)
      beam([x + dx, y + 0.035, z + dz], [x + dx, y + 0.373, z + dz], 0.027, 0.023, bronze)
      beam([x + dx, y + 0.37, z + dz], [x, y + 0.65, z], 0.017, 0.017, gold)
      column(x + dx, y + 0.397, z + dz, 0.037, 0.186, gold, 0.003, 6)
    }
    column(x, y - 0.073, z, 0.048, 0.215, bronze, 0.28, 12)
    column(x, y - 0.218, z, 0.006, 0.178, gold, 0.091, 8)
    column(x, y + 0.426, z, 0.291, 0.21, bronze, 0.082, 12)
    column(x, y + 0.597, z, 0.038, 0.158, gold, 0.011, 8)
    for (const [rise, r] of [
      [-0.124, 0.113],
      [0.031, 0.277],
      [0.32, 0.278],
      [0.54, 0.08],
    ])
      hoop(x, y + rise, z, r, 0.016, gold)
    fire(x, y + 0.1, z, 2.35)
    light(x, y + 0.2, z, 0xffa758, 1.31, 2.75)
  }

  // The brass inlay and seven-fold seal sit just proud of the polished floor.
  const seal = sigil(rand)
  column(0, 0.005, 0, 2.38, 0.04, 0x211d25, 2.38, 88)
  for (const [r, w, c] of [
    [2.34, 0.04, bronze],
    [2.25, 0.014, gold],
    [2.13, 0.025, bronze],
    [1.68, 0.016, gold],
  ]) {
    hoop(0, 0.026, 0, r, w, c)
  }
  for (let i = 0; i < 80; i++) {
    const a = (pi * i) / 40
    box(2.193 * Math.cos(a), 0.029, 2.193 * Math.sin(a), 0.065, 0.017, i % 5 ? 0.011 : 0.045, gold, [
      0,
      -a,
      0,
    ])
  }
  const glyph = screen(0, 0.047, 0, 4.35, 4.35, seal, [-pi / 2, 0, 0], { blending: T.AdditiveBlending })
  const aura = screen(0, 0.059, 0, 7.4, 7.4, glow, [-pi / 2, 0, 0], {
    blending: T.AdditiveBlending,
    color: 0xff360d,
  })
  light(0, 0.85, 0, 0xff4a29, 1.9, 4)
  for (const s of axes)
    for (const r of axes) {
      const x = 2.46 * s,
        z = 2.02 * r,
        height = r < 0 ? 1.13 : 0.76
      // Graduated fluted candelabra
      shadow(x, z, 2.2, 2.2)
      shadow(x, z, 1.57, 1.57)
      column(x, 0.085, z, 0.34, 0.17, dark, 0.31, 8)
      column(x, 0.2, z, 0.24, 0.14, bronze, 0.14, 8)
      column(x, height * 0.5 + 0.11, z, 0.13, height - 0.21, iron, 0.071, 8)
      for (const y of [0.24, 0.32, height * 0.69, height - 0.08]) {
        column(x, y, z, 0.147, 0.05, gold, 0.129, 8)
      }
      column(x, height, z, 0.12, 0.19, bronze, 0.38)
      hoop(x, height + 0.098, z, 0.366, 0.029, gold)
      votives(x, height + 0.109, z, 5, 0.31)
      candle(x, height + 0.11, z, 0.46)
      votives(x - 0.16 * s, 0.006, z + 0.42 * r, 6, 0.24)
      votives(x + 0.38 * s, 0.006, z - 0.22 * r, 5, 0.24)
      for (let i = 0; i < 4; i++) {
        const a = i / 4 + 0.12
        candle(s * Math.sin(a) * 2.47, 0.007, r * Math.cos(a) * 2.47, 0.095 + rand() * 0.15)
      }
    }
  for (const dir of axes) {
    votives(2.53 * dir, 0.006, 0, 7, 0.25)
    votives(dir * 1.12, 0.006, dir * 2.61, 4, 0.28)
    light(0, 0.41, dir * 2.7, 0xff984d, 0.84, 2.4)
  }

  // Books, brass scales, vials and distillation equipment.
  function bottle(x, y, z, h, c) {
    const r = h * 0.2
    const glass = { color: c, finish: 'VIAL' }
    shadow(x, z, r * 6, r * 6, y + 0.003)
    column(x, y + 0.34 * h, z, r, 0.68 * h, glass, r, 12)
    column(x, y + 0.68 * h, z, r, 0.21 * h, glass, r * 0.42, 12)
    column(x, y + 0.875 * h, z, r * 0.42, 0.23 * h, glass, r * 0.42, 12)
    column(x, y + h, z, r * 0.56, 0.07 * h, gold, r * 0.56, 8)
    column(x, y + 0.35 * h, z, r * 1.01, 0.19 * h, label, r * 1.01, 12)
  }
  function bookcase(x, z, s, books) {
    const dyes = [0x243b52, 0x7d2827, 0x492d25, 0x99512d, 0x194643, 0x382436]
    box(x + 0.33 * s, 1.8, z, 0.19, 3.6, 4.4, iron)
    for (const dz of [-2.2, -0.75, 0.75, 2.2]) {
      box(x, 1.8, z + dz, 0.66, 3.6, 0.126, wood)
      box(x - 0.337 * s, 1.8, z + dz, 0.045, 3.6, 0.048, gold)
    }
    for (let i = 0; i < 6; i++) {
      const y = 0.16 + i * 0.68
      box(x, y, z, 0.64, 0.095, 4.5, wood)
      box(x - 0.33 * s, y, z, 0.04, 0.031, 4.5, bronze)
      if (i === 5) break
      for (let j = 0; j < 3; j++) {
        const row = z + (j - 1) * 1.46
        if (books || rand() < 0.36) {
          for (let k = 0; k < 10; k++) {
            const h = 0.29 + rand() * 0.26,
              z0 = row + (k - 4.5) * 0.126,
              x0 = x - 0.087 * s + rand() * 0.05
            box(x0, y + 0.045 + h * 0.5, z0, 0.37, h, 0.117, {
              color: dyes[Math.floor(rand() * dyes.length)],
              finish: 'LEATHER',
            })
            for (const ratio of [0.19, 0.76])
              put(new T.PlaneGeometry(0.106, 0.017), gold, x0 - 0.188 * s, y + 0.045 + h * ratio, z0, [
                0,
                (-s * pi) / 2,
                0,
              ])
          }
        } else {
          for (let k = 0; k < 5; k++)
            bottle(
              x,
              y + 0.05,
              row + (k - 2) * 0.253,
              0.29 + 0.23 * rand(),
              dyes[Math.floor(rand() * dyes.length)],
            )
        }
      }
    }
  }
  function table(x, z, s) {
    shadow(x, z, 4.5, 6)
    for (const side of axes)
      for (const dir of axes) {
        const xx = x + 0.38 * side,
          zz = z + 1.36 * dir
        column(xx, 0.44, zz, 0.113, 0.88, wood, 0.083, 8)
        shadow(xx, zz, 0.89, 0.89)
        column(xx, 0.18, zz, 0.127, 0.053, gold)
      }
    box(x, 0.85, z, 1.06, 0.22, 3.1, wood)
    box(x, 0.857, z, 1.081, 0.067, 3.12, bronze)
    box(x, 0.99, z, 1.156, 0.062, 3.2, wood)
    for (const dir of axes) {
      box(x - 0.55 * s, 0.952, z + 1.48 * dir, 0.03, 0.13, 0.16, bronze)
      box(x - 0.571 * s, 0.952, z + 1.48 * dir, 0.012, 0.054, 0.054, gold, [pi / 4, 0, 0])
    }
    for (let i = -3; i <= 3; i++) {
      box(x - 0.531 * s, 0.856, z + i * 0.4, 0.043, 0.125, 0.125, bronze, [pi / 4, 0, 0])
      box(x - 0.556 * s, 0.856, z + i * 0.4, 0.021, 0.063, 0.063, gold, [pi / 4, 0, 0])
    }
    shadow(x, z, 1.6, 2.8, 1.024)
    for (const dir of axes) {
      votives(x + 0.24 * s, 1.023, z + 1.29 * dir, 5, 0.22)
    }
  }
  for (const s of axes)
    for (const dir of axes) {
      const x = 8 * s,
        z = dir * 3
      if (s === 1 && dir === -1) {
        // The containment frame is open on the gallery side, for transfers.
        const cz = 0x5cedff
        column(x, 0.037, z, 1.48, 0.074, dark, 1.48, 48)
        hoop(x, 0.088, z, 1.47, 0.033, gold)
        screen(x, 0.089, z, 2.83, 2.83, seal, [-pi / 2, 0, 0], { color: cz, blending: T.AdditiveBlending })
        screen(x, 0.09, z, 3.61, 3.61, glow, [-pi / 2, 0, 0], {
          color: cz,
          opacity: 0.43,
          blending: T.AdditiveBlending,
        })
        for (let i = -5; i <= 5; i++) {
          const a = (i * pi) / 9
          const xx = x + 1.11 * Math.cos(a),
            zz = z + 1.48 * Math.sin(a)
          for (const y of [1.064, 1.2, 2.86, 3.01]) column(xx, y, zz, 0.091, 0.032, bronze)
          column(xx, 0.444, zz, 0.108, 0.05, gold)
          column(xx, 0.54, zz, 0.093, 0.149, bronze, 0.064, 8)
          column(xx, 0.26, zz, 0.093, 0.37, bronze)
          column(xx, 3.22, zz, 0.107, 0.18, gold)
          if (i % 2 !== 0) {
            column(xx, 0.53, zz, 0.065, 1.06, iron, 0.055, 8)
            column(xx, 3.29, zz, 0.066, 0.58, iron, 0.055, 8)
            column(xx, 2.03, zz, 0.067, 1.96, { color: cz, finish: 'CRYSTAL' }, 0.067, 10)
            for (const start of [1.124, 2.935]) {
              column(xx, start, zz, 0.087, 0.1, iron, 0.087, 8)
              column(xx, start, zz, 0.092, 0.03, gold, 0.092, 8)
            }
            billboard(xx - 0.13, 2.03, zz, 0.46, 3.45, cz, 0.29)
          } else column(xx, 1.79, zz, 0.065, 3.58, iron, 0.055, 8)
        }
        hoop(x, 3.56, z, 1.5, 0.11, bronze)
        hoop(x, 3.73, z, 1.5, 0.035, gold)
        light(x - 0.27, 2, z, cz, 9, 4.4)
        continue
      }
      bookcase(8.81 * s, z, s, s === 1)
      table(x, z, s)
      light(x - 0.49 * s, 1.89, z, 0xffc882, 2.1, 4.4)
      if (s === 1) {
        // The grimoire is bound across its spine, with brass covers.
        const text = manuscript(rand)
        for (const r of axes) {
          const rot = [-0.14 * r, 0, 0.24]
          box(x, 1.144, z + 0.218 * r, 0.68, 0.069, 0.444, 0x6a2021, rot)
          box(x, 1.198, z + 0.218 * r, 0.651, 0.044, 0.407, 0xecc17e, rot)
          const page = screen(x, 1.224, z + 0.218 * r, 0.385, 0.627, text, [0, 0, 0])
          page
            .rotateX(rot[0])
            .rotateZ(rot[2])
            .rotateX(-pi / 2)
            .rotateZ(-pi / 2)
        }
        box(x, 1.177, z, 0.69, 0.065, 0.028, gold, [0, 0, 0.24])
        candle(x - 0.18, 1.034, z - 0.72, 0.37)
      } else if (dir === 1) {
        column(x, 1.09, z, 0.289, 0.13, bronze, 0.25, 24)
        hoop(x, 1.037, z, 0.284, 0.012, gold)
        hoop(x, 1.153, z, 0.249, 0.012, gold)
        column(x, 1.201, z, 0.143, 0.098, bronze, 0.069, 16)
        for (const y of [1.255, 1.301, 1.715, 1.761]) column(x, y, z, 0.063, 0.029, gold)
        hoop(x, 1.851, z, 0.139, 0.014, bronze, [0, pi / 2, 0])
        box(x + 0.046, 1.85, z, 0.055, 0.095, 0.095, bronze, [pi / 4, 0, 0])
        box(x + 0.08, 1.85, z, 0.016, 0.06, 0.06, gold, [pi / 4, 0, 0])
        column(x, 1.987, z, 0.042, 0.137, bronze, 0.004, 8)
        column(x, 1.538, z, 0.037, 0.81, gold)
        box(x, 1.85, z, 0.044, 0.047, 1.26, gold, [0.12, 0, 0])
        for (const r of axes) {
          const zz = z + 0.57 * r,
            panY = 1.38 - 0.063 * r
          column(x, panY, zz, 0.13, 0.081, bronze, 0.259)
          hoop(x, panY + 0.041, zz, 0.254, 0.014, gold)
          for (let i = 0; i < 3; i++) {
            const a = (i * pi * 2) / 3
            beam(
              [x + 0.243 * Math.sin(a), panY + 0.041, zz + 0.243 * Math.cos(a)],
              [x, panY + 0.46, zz],
              0.013,
              0.013,
              gold,
            )
          }
        }
        for (let i = 0; i < 5; i++)
          bottle(x + 0.36, 1.026, z - 0.93 + i * 0.44, 0.22 + rand() * 0.17, 0x743312)
      } else {
        const green = 0x51e5b7
        for (const r of axes) {
          for (const y of [1.052, 1.157, 1.236, 1.288]) {
            hoop(x, y, z + r * 0.39, 0.272 - 0.31 * (y - 1.026), 0.012, gold)
          }
          column(x, 1.18, z + r * 0.39, 0.27, 0.25, bronze, 0.193)
          put(
            new T.SphereGeometry(0.237, 16, 10),
            { color: r === 1 ? green : 0xe37c35, finish: 'VIAL' },
            x,
            1.52,
            z + r * 0.39,
            null,
            0.53,
          )
          hoop(x, 1.52, z + r * 0.39, 0.247, 0.018, gold)
          column(x, 1.84, z + r * 0.39, 0.061, 0.17, bronze)
        }
        hoop(x, 1.92, z, 0.39, 0.043, bronze, [0, pi / 2, 0])
        billboard(x + 0.29, 1.52, z + 0.39, 1.89, 1.89, green, 0.39)
        billboard(x + 0.29, 1.52, z - 0.39, 1.89, 1.89, 0xff8426, 0.42)
        light(x + 0.21, 1.54, z + 0.39, green, 2.3, 1.51)
        light(x + 0.21, 1.56, z - 0.39, 0xff941f, 2.15, 1.51)
        for (let i = 0; i < 6; i++)
          bottle(x + 0.33, 1.026, z - 0.94 + i * 0.33, 0.19 + rand() * 0.17, i % 2 ? 0x1d626b : 0x9d3711)
      }
    }
  const shadows = new T.Mesh(
    mergeGeometries(shade),
    new T.MeshBasicMaterial({
      map: glowMap(true),
      color: 0x07040a,
      opacity: 0.84,
      transparent: true,
      depthWrite: false,
    }),
  )
  shadows.renderOrder = -2
  scene.add(shadows)
  stone.finish(glass)
  const ribbons = lightShafts(scene, daylight, slope)

  const dustCount = 670,
    sparkCount = 192
  for (let i = 0; i < dustCount; i++) {
    const s = 0.008 + rand() * 0.038
    billboard(rand() * 15 - 7.5, rand() * 5, rand() * 11 - 5.5, s, s, i % 3 ? 0xffbe78 : 0x98d6ff, 1.28, 2)
  }
  for (let i = 0; i < sparkCount; i++) {
    const a = rand() * 2 * pi,
      r = 0.57 + 1.45 * rand(),
      s = 0.014 + rand() * 0.038
    billboard(r * Math.cos(a), rand(), r * Math.sin(a), s, s * 1.74, 0xff9638, 1.47, 3)
  }
  billboard(0, 0.32, 0, 5.7, 1.39, 0xfb3d1c, 0.195)
  const detail = airDetail(air.finish(), dustCount, sparkCount)

  // Dynamic actors use regular Three.js lighting.
  scene.add(new T.HemisphereLight(0xbde2ff, 0xd66f50, 1.4))
  const rim = new T.DirectionalLight(0x7fdcff, 2.73)
  rim.position.set(1, 4, -4)
  scene.add(rim)
  const key = new T.DirectionalLight(0xffc18c, 1.48)
  key.position.set(-4, 3, 3)
  scene.add(key)
  const pulse = new T.PointLight(0xff5729, 2, 4.6)
  pulse.position.set(0, 0.55, 1.12)
  scene.add(pulse)

  function update(t, dt, strength = 0, day = 0) {
    daylight.value = day
    slope.value.set(0.47 - 0.2 * day, -0.57 - 0.11 * day)
    moonWindow.color.setRGB(0.62 + 1.4 * day, 0.72 + 1.1 * day, 0.84 + 0.68 * day)
    rim.intensity = 2.73 + 1.1 * day
    key.intensity = 1.48 + 0.38 * day
    time.value = t
    magic.value = strength
    const shimmer = Math.sin(2.4 * t) * 0.075
    pulse.intensity = 2.7 + strength * 9 + shimmer
    glyph.material.color.setRGB(1.03 + strength + shimmer, 0.24 + strength * 0.42, 0.08 + strength * 0.15)
    aura.material.opacity = 0.22 + strength * 0.41 + shimmer
  }
  update(0, 0)
  return { update, detail, canWalk, stations, glass, ribbons, slope: slope.value }
}
