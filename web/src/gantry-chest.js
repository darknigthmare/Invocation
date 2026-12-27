import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { carved } from './engraving.js'
import { polish } from './polish.js'

const { PI, sin, cos } = Math
const TAU = 2 * PI,
  sides = [-1, 1]
const walnut = 0xa36339,
  leather = 0x5c3122,
  iron = 0x29354a,
  gold = 0xffd778,
  bronze = 0xad7949,
  ink = 0x0d1524,
  jade = 0x17646e

function workshop(target, surfaces) {
  const batches = new Map()
  const tint = new T.Color()
  function add(g, m, c, x, y, z, rx = 0, ry = 0, rz = 0) {
    if (g.index) {
      const old = g
      g = old.toNonIndexed()
      old.dispose()
    }
    g.rotateZ(rz).rotateY(ry).rotateX(rx).translate(x, y, z)
    tint.setHex(c)
    const rgb = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    for (let i = 0; i < rgb.count; i++) rgb.setXYZ(i, tint.r, tint.g, tint.b)
    g.setAttribute('color', rgb)
    if (!batches.has(m)) batches.set(m, [])
    batches.get(m).push(g)
  }
  function box(m, c, x, y, z, w, h, d, r = 0, rx = 0, ry = 0, rz = 0) {
    add(r ? new RoundedBoxGeometry(w, h, d, 1, r) : new T.BoxGeometry(w, h, d), m, c, x, y, z, rx, ry, rz)
  }
  function cap(c, x, y, z, s, rx = 0) {
    add(new T.CylinderGeometry(s * 0.76, s, 0.006, 8), 1, c, x, y, z, rx)
  }
  function ring(m, c, x, y, z, r, wire, rx = PI / 2) {
    add(new T.TorusGeometry(r, wire, 5, 32), m, c, x, y, z, rx)
  }
  function finish() {
    for (const [m, source] of batches) {
      const geometry = mergeGeometries(source)
      const mesh = new T.Mesh(geometry, surfaces[m])
      mesh.castShadow = mesh.receiveShadow = m !== 3
      target.add(mesh)
      source.forEach((o) => o.dispose())
    }
  }
  return { add, box, cap, ring, finish }
}

function trunk(casework, surfaces) {
  const { add, box, cap, finish } = workshop(casework, surfaces)
  box(0, leather, 0, 0.033, 0, 0.661, 0.037, 0.41, 0.009)
  box(2, ink, 0, 0.069, 0, 0.627, 0.027, 0.384, 0.007)
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const y = 0.079 + 0.072 * i
      box(0, i === 1 ? walnut : 0x8e4828, 0, y, s * 0.198, 0.635, 0.071, 0.034, 0.003)
      box(0, walnut, s * 0.321, y, 0, 0.031, 0.071, 0.398, 0.004)
    }
    for (const y of [0.042, 0.256]) {
      box(1, gold, 0, y, s * 0.215, 0.683, 0.026, 0.014, 0.003)
      box(1, bronze, s * 0.336, y, 0, 0.022, 0.026, 0.433, 0.004)
    }
    for (const t of sides) {
      const x = s * 0.316,
        z = t * 0.202
      box(2, iron, x, 0.142, z, 0.051, 0.267, 0.042, 0.006)
      box(1, gold, x, 0.038, z, 0.073, 0.06, 0.062, 0.007)
      box(1, bronze, x, 0.235, z, 0.074, 0.061, 0.061, 0.005)
      box(2, leather, s * 0.225, 0.152, t * 0.218, 0.048, 0.224, 0.013, 0.004)
      box(1, bronze, s * 0.225, 0.15, t * 0.227, 0.023, 0.24, 0.009)
      for (const y of [0.062, 0.146, 0.221]) {
        cap(gold, s * 0.225, y, t * 0.233, 0.006, (t * PI) / 2)
        cap(gold, x, y, t * 0.228, 0.007, (t * PI) / 2)
      }
    }
    // A real bar leaves a finger's breadth of clearance from the sidewall.
    for (const t of sides) {
      box(1, gold, s * 0.352, 0.174, t * 0.079, 0.062, 0.034, 0.036, 0.007)
      box(2, ink, s * 0.354, 0.174, t * 0.079, 0.066, 0.016, 0.018, 0.004)
    }
    add(new T.CylinderGeometry(0.013, 0.013, 0.161, 10), 1, gold, s * 0.379, 0.174, 0, PI / 2)
    add(new T.CylinderGeometry(0.014, 0.014, 0.117, 10), 0, leather, s * 0.379, 0.174, 0, PI / 2)
    box(1, bronze, 0, 0.206, s * 0.225, 0.127, 0.092, 0.016, 0.008)
    box(2, ink, 0, 0.208, s * 0.237, 0.103, 0.071, 0.018, 0.008)
    add(new T.OctahedronGeometry(0.034).scale(0.82, 1, 0.4), 3, 0x55ffdb, 0, 0.211, s * 0.246)
    for (const t of sides) cap(gold, t * 0.049, 0.213, s * 0.249, 0.006, (s * PI) / 2)
  }
  finish()
}

function cover(lid, surfaces) {
  const { box, add, ring, cap, finish } = workshop(lid, surfaces)
  const z = 0.219
  box(0, walnut, 0, 0.024, z, 0.665, 0.047, 0.426, 0.009)
  box(2, leather, 0, 0.053, z, 0.598, 0.021, 0.378, 0.009)
  box(2, jade, 0, 0.064, z, 0.361, 0.013, 0.34, 0.005)
  box(2, ink, 0, -0.002, z, 0.597, 0.009, 0.367, 0.004)
  for (const s of sides) {
    box(1, gold, 0, 0.041, z + s * 0.209, 0.681, 0.033, 0.021, 0.004)
    box(1, gold, s * 0.331, 0.041, z, 0.021, 0.033, 0.433, 0.004)
    box(2, iron, s * 0.225, 0.064, z, 0.054, 0.021, 0.431, 0.004)
    box(1, bronze, s * 0.225, 0.076, z, 0.037, 0.011, 0.438, 0.005)
    add(new T.CylinderGeometry(0.015, 0.015, 0.086, 10), 1, gold, s * 0.225, 0.009, 0, 0, 0, PI / 2)
    for (let i = 0; i < 7; i++) cap(gold, s * 0.225, 0.084, 0.035 + i * 0.061, 0.006)
    for (const t of sides) {
      box(1, gold, s * 0.289, 0.063, z + t * 0.165, 0.048, 0.013, 0.046, 0.006, 0, PI / 4)
      cap(ink, s * 0.289, 0.071, z + t * 0.165, 0.009)
      box(1, gold, s * 0.168, 0.068, z + t * 0.15, 0.021, 0.006, 0.064, 0, 0, t * s * 0.78)
    }
  }
  for (const r of [0.151, 0.125, 0.083, 0.061]) ring(1, gold, 0, 0.077, z, r, 0.004)
  add(new T.CylinderGeometry(0.124, 0.124, 0.014, 40), 2, ink, 0, 0.074, z)
  for (let i = 0; i < 32; i++) {
    const a = (TAU * i) / 32
    box(
      1,
      i % 4 ? bronze : gold,
      0.137 * sin(a),
      0.079,
      z + 0.137 * cos(a),
      0.004,
      0.003,
      i % 4 ? 0.01 : 0.022,
      0,
      0,
      a,
    )
    if (i % 4 === 0) {
      add(
        new T.OctahedronGeometry(1).scale(0.012, 0.006, 0.046),
        1,
        gold,
        0.058 * sin(a),
        0.085,
        z + 0.058 * cos(a),
        0,
        a,
      )
      cap(0xffffaf, 0.111 * sin(a), 0.084, z + 0.111 * cos(a), 0.003)
    }
  }
  box(1, gold, 0, 0.034, 0.438, 0.089, 0.056, 0.017, 0.007)
  finish()
}

// Sewn gauntlets. The fingertips curve over the two load-bearing bars.
// The sleeve ends behind the near plane at a normal carrying distance.
function gloves(hands, surfaces) {
  const { add, ring, finish } = workshop(hands, surfaces)
  function tube(c, points, width, segments = 12, m = 0) {
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    add(new T.TubeGeometry(curve, segments, width, 8), m, c, 0, 0, 0)
  }
  for (const s of sides) {
    const glove = 0x5b3931
    const base = s * 0.42
    add(
      new T.SphereGeometry(1, 12, 9).scale(0.047, 0.075, 0.103),
      0,
      glove,
      base,
      0.142,
      0,
      0.074,
      0,
      -s * 0.226,
    )
    for (let i = 0; i < 4; i++) {
      const z = -0.052 + 0.034 * i
      const r = 0.014 + (i < 2 ? 0.0017 : 0)
      tube(
        i % 2 ? 0x50342b : glove,
        [
          [s * 0.434, 0.138, z],
          [s * 0.414, 0.177, z],
          [s * 0.391, 0.198, z],
          [s * 0.36, 0.191, z],
          [s * 0.358, 0.161, z],
        ],
        r,
      )
      add(new T.SphereGeometry(r, 8, 6), 0, glove, s * 0.358, 0.16, z)
      tube(
        0xddb46f,
        [
          [s * 0.415, 0.198, z - 0.011],
          [s * 0.423, 0.19, z],
          [s * 0.419, 0.19, z + 0.012],
        ],
        0.0018,
        4,
        1,
      )
    }
    tube(
      glove,
      [
        [s * 0.434, 0.134, 0.08],
        [s * 0.421, 0.188, 0.071],
        [s * 0.394, 0.207, 0.061],
        [s * 0.373, 0.211, 0.038],
      ],
      0.0225,
    )
    add(new T.SphereGeometry(0.0223, 8, 6), 0, glove, s * 0.373, 0.211, 0.038)
    tube(
      0x1e1e32,
      [
        [base, 0.116, 0.063],
        [s * 0.437, 0.109, 0.138],
        [s * 0.459, 0.081, 0.224],
        [s * 0.551, 0.013, 0.567],
        [s * 0.613, -0.084, 1.15],
      ],
      0.07,
    )
    for (let i = 0; i < 4; i++) {
      const t = i * 0.025
      const a = s * (0.437 + t * 0.22),
        b = 0.109 - t * 0.31
      ring(1, i === 0 || i === 3 ? gold : bronze, a, b, 0.141 + t, 0.079, 0.011, 0)
    }
    ring(0, leather, s * 0.482, 0.061, 0.32, 0.073, 0.014, 0)
    add(new T.OctahedronGeometry(0.034).scale(0.844, 0.537, 1.463), 1, gold, s * 0.441, 0.188, 0.179)
  }
  finish()
}

function provisions(interior, surfaces, count) {
  const { add, box, cap, finish } = workshop(interior, surfaces)
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) * 0.5) * 0.198
    box(2, leather, x, 0.156, 0, 0.178, 0.137, 0.367, 0.012)
    for (const s of sides) {
      const z = 0.086 * s
      add(new T.CylinderGeometry(0.069, 0.067, 0.042, 12), 2, iron, x, 0.222, z)
      add(new T.CylinderGeometry(0.058, 0.058, 0.013, 12), 1, gold, x, 0.243, z)
      add(new T.CylinderGeometry(0.052, 0.052, 0.016, 12), 2, ink, x, 0.251, z)
      add(
        new T.OctahedronGeometry(1).scale(0.03, 0.012, 0.03),
        3,
        [0x42c7e4, 0xfc914c, 0x985aff][i],
        x,
        0.263,
        z,
      )
      for (let j = 0; j <= i; j++) cap(gold, x + (j - i * 0.5) * 0.027, 0.262, z + 0.036, 0.005)
    }
  }
  finish()
}

export function cargoModel(root, count) {
  const frame = new T.Group(),
    lid = new T.Group(),
    hands = new T.Group(),
    goods = new T.Group()
  frame.name = 'Travel case'
  hands.name = 'Gauntlets'
  lid.name = 'Hinged cover'
  const wood = carved('walnut', 827)
  const goldLeaf = carved('brass', 1127)
  wood.normalScale.set(0.66, 0.66)
  goldLeaf.normalScale.set(0.394, 0.394)
  const metal = new T.MeshStandardMaterial({ roughness: 0.375, metalness: 0.341 })
  metal.onBeforeCompile = polish
  const glow = new T.MeshBasicMaterial({ color: new T.Color(1.13, 1.74, 2.1) })
  const surfaces = [wood, goldLeaf, metal, glow]
  for (const mat of surfaces) mat.vertexColors = true
  root.add(frame)
  frame.add(lid, hands, goods)
  lid.position.set(0, 0.27, -0.219)
  trunk(frame, surfaces)
  cover(lid, surfaces)
  gloves(hands, surfaces)
  provisions(goods, surfaces, count)
  const dial = new T.Group()
  dial.name = 'Needle'
  dial.position.set(0, 0.091, 0.219)
  lid.add(dial)
  const compass = workshop(dial, surfaces)
  for (const s of sides) {
    compass.add(
      new T.OctahedronGeometry(1).scale(0.018, 0.007, 0.063),
      s === 1 ? 1 : 3,
      s === 1 ? gold : 0x61ffff,
      0,
      0,
      s * 0.057,
    )
  }
  compass.cap(gold, 0, 0.008, 0, 0.021)
  compass.finish()
  function update(body, t, held, open, bearing, sway = 0) {
    frame.position.set(body.x, body.y, body.z)
    frame.rotation.set(0.014 * sway * sin(t * 7.9), body.yaw, 0.018 * sway * cos(t * 4.3), 'YXZ')
    hands.visible = held
    lid.rotation.x = -1.876 * open
    dial.rotation.y = bearing - body.yaw
    goods.visible = open > 0.01
  }
  function dispose() {
    frame.removeFromParent()
    frame.traverse((o) => o.geometry?.dispose())
    for (const m of surfaces) m.dispose()
    frame.clear()
  }
  return { frame, update, dispose }
}
