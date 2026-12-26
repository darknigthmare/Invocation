import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Brass votive stands, enamel and luminous inlays are modelled in local space.
// A stand stays on the table while its talisman travels with the player's hand.
const { PI, sin, cos } = Math
const tau = PI * 2
const gold = 0xffc672,
  bronze = 0x9a5831,
  base = 0x182338

function ornament() {
  const batches = [[], []]
  function add(shape, color, x, y, z, angle = 0, glow = false) {
    const geo = shape.index ? shape.toNonIndexed() : shape
    geo.rotateZ(angle)
    geo.translate(x, y, z)
    const rgb = new T.Color(color)
    const array = new Float32Array(geo.attributes.position.count * 3)
    for (let i = 0; i < array.length; i += 3) rgb.toArray(array, i)
    geo.setAttribute('color', new T.BufferAttribute(array, 3))
    batches[Number(glow)].push(geo)
  }
  function finish() {
    const group = new T.Group()
    batches.forEach((batch, i) => {
      if (!batch.length) return
      const geometry = mergeGeometries(batch)
      const material = i
        ? new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false })
        : new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.46, roughness: 0.24 })
      group.add(new T.Mesh(geometry, material))
      for (const geo of batch) geo.dispose()
    })
    return group
  }
  return { add, finish }
}

function plinth(color) {
  const { add, finish } = ornament()
  const stack = [
    [0, 0.35, 0.37, 0.055, bronze],
    [0.04, 0.328, 0.36, 0.04, gold],
    [0.075, 0.27, 0.325, 0.055, base],
    [0.12, 0.24, 0.28, 0.05, bronze],
    [0.153, 0.25, 0.25, 0.022, gold],
    [0.19, 0.33, 0.23, 0.068, base],
    [0.23, 0.34, 0.33, 0.024, gold],
    [0.25, 0.31, 0.31, 0.02, base],
  ]
  for (const [y, r, s, h, c] of stack) add(new T.CylinderGeometry(r, s, h, 24), c, 0, y, 0)
  for (const r of [0.22, 0.29])
    add(new T.TorusGeometry(r, 0.006, 5, 40).rotateX(PI / 2), color, 0, 0.264, 0, 0, true)
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * tau
    add(
      new T.OctahedronGeometry(0.021).scale(1, 1.7, 1),
      i % 3 ? gold : color,
      0.29 * cos(a),
      0.19,
      0.29 * sin(a),
      0,
      !(i % 3),
    )
  }
  return finish()
}

function crescent(add, tint) {
  const s = new T.Shape()
  s.absarc(0, 0, 0.188, PI * 0.345, PI * 1.655)
  // Inner arc with the same endpoints as the outer arc.
  const dx = 0.115
  const x = 0.188 * cos(0.345 * PI) - dx,
    y = 0.188 * sin(0.345 * PI)
  const angle = Math.atan2(y, x)
  s.absarc(dx, 0, Math.hypot(x, y), -angle, angle, true)
  const slice = () =>
    new T.ExtrudeGeometry(s, { depth: 0.027, bevelSize: 0.009, bevelThickness: 0.006, bevelSegments: 2 })
  add(slice(), gold, 0, 0, 0, -0.52)
  add(slice().scale(0.89, 0.88, 1), tint, -0.011, 0.008, 0.01, -0.52, true)
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5
    add(
      new T.OctahedronGeometry(0.024).scale(0.6, 1.65, 0.6),
      gold,
      0.048 + 0.048 * sin(a),
      0.012 + 0.048 * cos(a),
      0.028,
      -a,
    )
  }
  add(new T.IcosahedronGeometry(0.028, 1), 0xfff9cd, 0.048, 0.012, 0.037, 0, true)
}
function feather(add, tint) {
  const stem = new T.QuadraticBezierCurve3(
    new T.Vector3(-0.133, -0.218, 0),
    new T.Vector3(0.05, -0.068, 0.048),
    new T.Vector3(0.108, 0.214, 0),
  )
  for (let i = 0; i < 16; i++) {
    const u = i / 16,
      p = stem.getPoint(0.17 + 0.79 * u)
    const breadth = 0.09 * Math.pow(sin(PI * (u * 0.93 + 0.07)), 0.48)
    for (const dir of [-1, 1]) {
      const dx = breadth * (dir - 0.31),
        dy = breadth * (0.69 - dir * 0.45)
      const q = new T.Vector3(p.x + dx, p.y + dy, p.z - 0.026)
      const path = new T.QuadraticBezierCurve3(p, new T.Vector3(q.x, p.y + dy * 0.39, 0.03), q)
      add(new T.TubeGeometry(path, 5, 0.0085, 5), i % 5 ? tint : gold, 0, 0, 0, 0, !!(i % 5))
    }
  }
  add(new T.TubeGeometry(stem, 22, 0.012, 8), gold, 0, 0, 0.012)
  add(new T.OctahedronGeometry(0.027), gold, -0.129, -0.214, 0)
}
function sun(add, tint) {
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16
    const radius = i % 2 ? 0.15 : 0.176
    add(
      new T.OctahedronGeometry(0.035).scale(0.68, i % 2 ? 1.24 : 2.17, 0.65),
      i % 2 ? tint : gold,
      radius * sin(a),
      radius * cos(a),
      0,
      -a,
      !!(i % 2),
    )
  }
  add(new T.TorusGeometry(0.117, 0.017, 7, 40), gold, 0, 0, 0)
  add(new T.IcosahedronGeometry(0.102, 2), tint, 0, 0, 0, 0, true)
  add(new T.TorusGeometry(0.078, 0.005, 5, 40), 0xffe6a3, 0, 0, 0.068, 0, true)
  add(new T.OctahedronGeometry(0.051).scale(0.68, 1.24, 0.47), 0xfff7cc, 0, 0, 0.1, 0, true)
}

export function createCharm(index) {
  const tint = [0x95c6ff, 0x71ffe4, 0xff9a32][index]
  const { add, finish } = ornament()
  const rim = (r, w, material, lit) => add(new T.TorusGeometry(r, w, 7, 64), material, 0, 0, -0.026, 0, lit)
  rim(0.289, 0.011, bronze)
  rim(0.283, 0.004, tint, true)
  rim(0.259, 0.005, gold)
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24
    add(
      new T.OctahedronGeometry(i % 6 ? 0.011 : 0.022).scale(1, 1.65, 1),
      i % 3 ? gold : tint,
      0.279 * sin(a),
      0.279 * cos(a),
      -0.02,
      -a,
      !(i % 3),
    )
  }
  ;[crescent, feather, sun][index](add, tint)
  return { seal: finish(), base: plinth(tint), tint }
}
