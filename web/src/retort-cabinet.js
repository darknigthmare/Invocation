import * as T from 'three'
import { casting } from './metalwork.js'
import { carved } from './engraving.js'
import { polish } from './polish.js'

const { PI, cos, sin } = Math
const silk = (color, metalness, roughness) => {
  const m = new T.MeshStandardMaterial({ color, metalness, roughness })
  m.onBeforeCompile = polish
  return m
}
export function furnishings() {
  const stone = carved('basalt', 167)
  stone.color.setHex(0x655767)
  stone.roughness = 0.784
  return {
    brass: carved('brass', 683),
    oak: carved('walnut', 943),
    stone,
    gold: silk(0xffcc79, 0.86, 0.216),
    copper: silk(0xd8744d, 0.89, 0.217),
    steel: silk(0x41586e, 0.83, 0.278),
    blue: silk(0x102035, 0.27, 0.249),
    ivory: silk(0xffda99, 0.21, 0.521),
    wire: new T.MeshStandardMaterial({ color: 0xb8601f, emissive: 0xff9745, emissiveIntensity: 2.39 }),
  }
}
export function attach(root, m, geometry, x, y, z, rx = 0, ry = 0, rz = 0) {
  const piece = new T.Mesh(geometry, m)
  piece.position.set(x, y, z)
  piece.rotation.set(rx, ry, rz)
  piece.castShadow = piece.receiveShadow = !!m.isMeshStandardMaterial
  root.add(piece)
  return piece
}
export function cable(points, thickness = 0.05, n = 28) {
  return new T.TubeGeometry(
    new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z))),
    n,
    thickness,
    10,
    false,
  )
}
const cup = () =>
  new T.LatheGeometry(
    [
      [0.95, -0.5],
      [1, -0.465],
      [1, -0.3],
      [0.96, -0.24],
      [0.85, -0.137],
      [0.72, -0.038],
      [0.6, 0.201],
      [0.41, 0.295],
      [0.39, 0.42],
      [0.4, 0.5],
    ].map(([x, y]) => new T.Vector2(x, y)),
    48,
  )
const round = () => new T.CylinderGeometry(0.5, 0.5, 1, 64)
const fillet = () => new T.TorusGeometry(1, 0.047, 8, 56)
const rivet = () => new T.SphereGeometry(0.5, 10, 7)
export const die = { round, cup, fillet, rivet }
export const conduit = (side) => [
  [2.211 * side, 1.015, 0],
  [1.764 * side, 1.015, 0],
  [1.492 * side, 1.214, 0],
  [1.401 * side, 2.214, 0],
  [1.196 * side, 2.339, 0],
  [0.887 * side, 2.339, 0],
]
export const outlet = [
  [0, 0.89, 0.253],
  [0, 0.891, 1.14],
  [0, 0.916, 1.305],
  [0, 0.827, 1.429],
  [0, 0.677, 1.429],
]
export function cabinet(root, m) {
  const { brass, gold, copper, steel, stone, oak, blue, ivory, wire } = m
  const { put, finish } = casting(root, die)
  const band = (x, y, z, r, h, mat) => put('round', mat, x, y, z, r * 2, h, r * 2)
  const seam = (x, y, z, r, mat) => put('circ', mat, x, y, z, r, r, r, PI / 2)
  put('box', oak, 0, -0.331, 0.19, 11.43, 0.548, 6.434)
  put('box', gold, 0, -0.076, 0.19, 11.45, 0.054, 6.45)
  put('box', blue, 0, -0.12, 0.19, 11.44, 0.037, 6.44)
  put('box', stone, 0, -0.028, 0.19, 11.48, 0.055, 6.471)
  for (const z of [1.907, 2.245, 2.291, 2.703, 2.882, 2.953]) {
    put('box', brass, 0, 0.001, z, 11.46, 0.006, 0.02)
  }
  for (let i = -26; i <= 26; i++) {
    const x = i * 0.213
    put('box', gold, x, 0.006, 2.08, 0.14, 0.006, 0.14, 0, PI / 4)
    if (i % 2 === 0) put('pin', steel, x, 0.006, 2.08, 0.13, 0.017, 0.13)
  }
  for (const s of [-1, 1]) {
    const x = s * 2.211
    for (const [h, r, t, material] of [
      [0.091, 0.817, 0.183, steel],
      [0.175, 0.795, 0.039, gold],
      [0.214, 0.743, 0.073, brass],
      [0.292, 0.689, 0.084, blue],
      [0.351, 0.679, 0.035, copper],
      [0.464, 0.633, 0.185, steel],
      [0.628, 0.588, 0.145, brass],
      [0.925, 0.471, 0.551, blue],
      [1.19, 0.573, 0.097, brass],
      [1.275, 0.603, 0.077, steel],
      [1.336, 0.561, 0.051, gold],
      [3.768, 0.586, 0.071, gold],
      [3.839, 0.615, 0.101, steel],
      [3.955, 0.468, 0.334, brass],
      [4.347, 0.244, 0.092, brass],
      [4.434, 0.196, 0.073, blue],
      [4.479, 0.214, 0.027, gold],
    ]) {
      band(x, h, 0, r, t, material)
    }
    put('cup', copper, x, 4.087, 0, 0.588, 0.437, 0.588)
    put('rivet', wire, x, 4.57, 0, 0.23, 0.234, 0.23)
    for (const h of [0.275, 0.449, 0.558, 0.703, 1.292, 3.862, 3.969])
      seam(x, h, 0, h < 0.6 ? 0.66 : 0.598, gold)
    for (let i = 0; i < 20; i++) {
      const a = (i * PI) / 10
      const u = sin(a),
        v = cos(a)
      put('pin', i % 5 === 0 ? wire : gold, x + 0.607 * u, 0.655, 0.607 * v, 0.082, 0.14, 0.092, 0, a)
      put('rib', steel, x + 0.518 * u, 4.024, 0.518 * v, 0.024, 0.319, 0.025, -0.666, a)
      if (i % 2 === 0) put('pin', gold, x + 0.556 * u, 3.76, 0.556 * v, 0.119, 0.182, 0.047, 0, a)
    }
    for (const d of [-1, 1]) {
      const arm = x + d * 0.514
      put('rib', brass, arm, 2.566, 0.179, 0.046, 2.45, 0.046)
      put('rib', copper, arm, 2.566, -0.18, 0.065, 2.5, 0.065)
      for (const h of [1.47, 2.009, 3.12, 3.64]) {
        put('rib', gold, arm, h, 0.179, 0.073, 0.076, 0.073)
        put('pin', gold, arm, h, 0.216, 0.072, 0.191, 0.043)
      }
    }
    // Reading edge on the front wall, every fifth division is longer.
    for (let j = 0; j <= 20; j++) {
      const major = j % 5 === 0
      const y = 1.415 + (2.285 * j) / 20
      put(
        'box',
        ivory,
        x + s * (major ? 0.22 : 0.266),
        y,
        0.464,
        major ? 0.221 : 0.128,
        0.01,
        0.012,
        0,
        s * 0.508,
      )
      if (major) put('pin', gold, x + 0.345 * s, y, 0.376, 0.052, 0.061, 0.053)
    }
    attach(root, copper, cable(conduit(s), 0.078), 0, 0, 0)
    // The outlet spine is visible from the back and through the curved glass.
    const spine = [
      [x, 4.332, -0.119],
      [x + s * 0.768, 4.365, -0.152],
      [x + s * 1.03, 4.021, -0.228],
      [x + s * 1.03, 1.542, -0.226],
      [x + s * 0.841, 1.182, -0.185],
      [x + 0.381 * s, 1.061, -0.12],
    ]
    attach(root, brass, cable(spine, 0.089, 42), 0, 0, 0)
    for (let i = 0; i < 8; i++) {
      put('rib', gold, x + s * 1.023, 1.65 + 0.316 * i, -0.229, 0.219, 0.045, 0.219)
      if (i % 3 === 0) put('rib', brass, 1.45 * s, 1.409 + i * 0.097, 0, 0.215, 0.073, 0.216)
    }
    // Shaded enamel back plates sit behind the transparent chambers.
    put('baluster', brass, x, 2.524, -0.61, 0.704, 2.57, 0.156)
    put('rib', gold, x, 2.49, -0.64, 0.177, 2.68, 0.161)
  }
  const mainZ = 0.156
  for (const [y, r, h, material] of [
    [0.119, 1.293, 0.219, steel],
    [0.238, 1.238, 0.073, gold],
    [0.31, 1.185, 0.08, blue],
    [0.452, 1.178, 0.208, brass],
    [0.615, 1.056, 0.184, steel],
    [0.732, 1.153, 0.079, gold],
    [0.806, 1.045, 0.076, blue],
    [0.88, 1.089, 0.082, brass],
    [2.251, 1.073, 0.092, brass],
    [2.34, 1.123, 0.106, steel],
    [2.411, 1.142, 0.048, gold],
  ]) {
    band(0, y, mainZ, r, h, material)
  }
  put('cup', brass, 0, 2.511, mainZ, 1.09, 0.232, 1.09)
  for (const s of [-1, 1]) {
    const x = s * 0.712
    put('rib', brass, x, 1.55, mainZ + 0.723, 0.043, 1.59, 0.043)
    for (const h of [1.006, 2.131]) put('pin', gold, x, h, mainZ + 0.736, 0.125, 0.318, 0.083)
    put('baluster', steel, s * 1.088, 1.654, mainZ - 0.154, 0.264, 1.452, 0.198)
    put('rib', brass, s * 1.094, 3.395, -0.293, 0.113, 2.389, 0.113)
  }
  for (let i = 0; i < 48; i++) {
    const a = (PI * i) / 24,
      u = sin(a),
      v = cos(a)
    for (const [r, h] of [
      [1.168, 0.443],
      [1.108, 2.35],
    ]) {
      put('pin', i % 2 === 0 ? gold : steel, u * r, h, mainZ + v * r, 0.095, 0.145, 0.066, 0, a)
    }
    if (i % 3 === 0) put('rivet', gold, 1.143 * u, 0.736, mainZ + 1.143 * v, 0.073, 0.074, 0.071)
  }
  // The receiving flask is independent of the reaction column.
  attach(root, brass, cable(outlet, 0.056), 0, 0, 0)
  for (const [r, y, h] of [
    [0.346, 0.058, 0.103],
    [0.304, 0.106, 0.048],
    [0.291, 0.625, 0.041],
    [0.168, 0.672, 0.057],
  ]) {
    band(0, y, 1.429, r, h, gold)
  }
  put('cup', steel, 0, 0.646, 1.429, 0.278, 0.043, 0.278)
  put('rib', steel, 0.46, 0.88, 1.13, 0.14, 0.627, 0.144, 0, 0, PI / 2)
  for (const s of [-1, 1]) {
    put('rib', steel, 2.211 * s, 0.983, 0.411, 0.235, 0.698, 0.235, PI / 2)
    put('round', brass, 2.211 * s, 0.983, 0.57, 0.831, 0.104, 0.831, PI / 2)
  }
  finish()
}
