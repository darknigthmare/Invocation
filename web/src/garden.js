import * as T from 'three'
import { plantHouse } from './garden-greenery.js'
import { lightGarden } from './garden-light.js'

const pi = Math.PI,
  tau = 2 * pi
const { cos, sin } = Math
const sides = [-1, 1]
const beds = [
  [-3.25, 1.3],
  [3.25, 1.3],
  [0, -4.65],
]

function canWalk(x, z) {
  return (
    Math.abs(x) < 5.35 &&
    z >= -5.35 &&
    z < 8.7 &&
    Math.hypot(x, z + 8.17) > 3.76 &&
    beds.every(([bx, bz]) => Math.hypot(x - bx, z - bz) > 1.15)
  )
}

export function createGarden() {
  const scene = new T.Scene()
  scene.userData.diffusion = {
    lower: [-6.32, 0, -10.7],
    upper: [6.32, 9.89, 10.7],
    open: true,
    wall: [0.168, 0.288, 0.22],
    floor: [0.218, 0.326, 0.32],
    fixtures: [{ x: 0, y: 3.58, z: -7.9, reach2: 57, tint: new T.Color(0.89, 8.72, 7.23) }],
    blocks: beds.map(([x, z]) => [x - 0.58, 0, z - 0.58, x + 0.58, 1.14, z + 0.58]),
  }
  let seed = 87383
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const { time, day, billboard, finish, batch, flush, glow } = lightGarden(scene, rand)
  const stone = 0x505054,
    iron = 0x192827,
    gold = 0xd29352,
    bronze = 0x805436,
    blue = 0x42ebdb
  function mount(g, x, y, z, c, style = 0, power = 1) {
    batch(g.translate(x, y, z), c, style, power)
  }
  function box(x, y, z, w, h, d, c, style = 0, yaw = 0, brightness = 1) {
    mount(new T.BoxGeometry(w, h, d).rotateY(yaw), x, y, z, c, style, brightness)
  }
  function cylinder(x, y, z, r, h, c, top = r, n = 12, style = 0, power = 1) {
    mount(new T.CylinderGeometry(top, r, h, n), x, y, z, c, style, power)
  }
  function ball(x, y, z, w, h, d, c, style = 0, power = 1) {
    mount(
      new T.SphereGeometry(1, w > 0.2 ? 18 : 6, w > 0.2 ? 12 : 4).scale(w, h, d),
      x,
      y,
      z,
      c,
      style,
      power,
    )
  }
  function ring(x, y, z, r, w, c, style = 2, angle = pi / 2, n = 36) {
    mount(new T.TorusGeometry(r, w, 4, n).rotateX(angle), x, y, z, c, style)
  }
  const up = new T.Vector3(0, 1, 0)
  function branch(points, r, top, c, style = 0, n = 5) {
    const len = points.length - 1
    if (len === 1) {
      const a = new T.Vector3(...points[0]),
        b = new T.Vector3(...points[1])
      const ray = b.clone().sub(a)
      const g = new T.CylinderGeometry(top, r, ray.length(), n, 1, true)
      g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up, ray.normalize()))
      mount(g, ...a.lerp(b, 0.5).toArray(), c, style)
      return
    }
    const curve = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    const g = new T.TubeGeometry(curve, len, 1, n)
    const { position, normal } = g.attributes
    for (let i = 0; i < position.count; i++) {
      const radius = T.MathUtils.lerp(r, top, Math.floor(i / (n + 1)) / len)
      position.setXYZ(
        i,
        position.getX(i) + (radius - 1) * normal.getX(i),
        position.getY(i) + (radius - 1) * normal.getY(i),
        position.getZ(i) + (radius - 1) * normal.getZ(i),
      )
    }
    batch(g, c, style)
  }

  // Worn basalt flagstones separated by mortar. The inlaid central path
  // leads directly to the third planter.
  box(0, -0.17, 0, 15, 0.24, 21, 0x151716)
  for (let i = -6; i <= 6; i++) {
    for (let j = -9; j <= 9; j++) {
      box(i * 1.04, -0.061, j * 1.02, 1.03, 0.12, 1.01, stone, 1, 0, 0.52 + 0.36 * rand())
    }
  }
  for (const s of sides) {
    for (const offset of [1.32, 1.39, 4.87]) box(offset * s, 0.004, 0, 0.021, 0.011, 19.5, bronze, 2)
    for (let i = -5; i <= 8; i++) {
      box(1.355 * s, 0.012, i, 0.119, 0.01, 0.119, gold, 2, pi / 4)
    }
  }
  for (const [x, z] of beds) {
    for (const r of [1.03, 1.14, 1.52]) ring(x, 0.004, z, r, 0.016, bronze, 2, pi / 2, 44)
    for (let k = 0; k < 16; k++) {
      const a = (tau * k) / 16
      box(x + 1.329 * sin(a), 0.008, z + 1.329 * cos(a), 0.045, 0.012, 0.17, gold, 2, a)
    }
  }

  function lamp(x, y, z) {
    scene.userData.diffusion.fixtures.push({ x, y, z, reach2: 23, tint: new T.Color(5.4, 2.1, 0.77) })
    cylinder(x, y, z, 0.139, 0.41, 0xff9831, 0.165, 8, 5, 4.18)
    cylinder(x, y + 0.28, z, 0.237, 0.16, bronze, 0.047, 8, 2)
    cylinder(x, y - 0.27, z, 0.087, 0.15, bronze, 0.224, 8, 2)
    for (const offset of [-0.21, 0.21]) cylinder(x, y + offset, z, 0.216, 0.043, gold, 0.216, 8, 2)
    for (let i = 0; i < 6; i++) {
      const a = (i * tau) / 6
      cylinder(x + 0.169 * sin(a), y, z + 0.169 * cos(a), 0.014, 0.413, iron, 0.014, 4)
    }
    ball(x, y - 0.36, z, 0.067, 0.117, 0.067, gold, 2)
    billboard(x, y, z, 3.8, 4.85, 0xff6922, 0.71, 1)
    billboard(x, y, z, 1.41, 2, 0xffca62, 0.93, 1)
  }

  // Arched greenhouse walls with secondary ribs, scallops and a brass
  // service rail. Below the windows a masonry trough carries the greenery.
  for (const s of sides) {
    box(s * 6.37, 0.17, 0, 1.4, 0.34, 20.2, stone)
    box(s * 5.79, 0.335, 0, 0.28, 0.13, 20.2, bronze, 2)
    for (const y of [0.48, 1.2, 4.24, 4.72, 5.25]) box(s * 6.3, y, 0, 0.14, 0.12, 20.6, iron)
    for (let i = 0; i <= 22; i++) {
      box(s * 6.31, 2.77, i * 0.96 - 10.22, 0.058, 5.4, 0.058, iron)
    }
    for (let i = 0; i <= 5; i++) {
      const z = 1.3 + (i - 3) * 4
      if (i > 0) {
        const x = s * 4.65
        lamp(x, 2.52, z)
        cylinder(x, 3.62, z, 0.017, 1.61, bronze, 0.017, 5, 2)
        branch(
          [
            [s * 6.22, 3.35, z],
            [s * 5.9, 3.92, z],
            [s * 5.35, 4.37, z],
            [s * 4.64, 4.42, z],
          ],
          0.068,
          0.043,
          iron,
        )
      }
      cylinder(s * 6.18, 2.54, z, 0.217, 5.08, iron, 0.149, 10)
      for (const y of [0.38, 1.52, 3.57, 4.45, 4.75]) {
        cylinder(s * 6.18, y, z, 0.272, 0.117, bronze, 0.242, 8, 2)
      }
      for (const d of sides) {
        const arc = []
        for (let j = 0; j <= 7; j++) {
          const a = (j * pi) / 14
          arc.push([s * 6.17, 3.11 + 1.49 * sin(a), z + d * (1.97 - 1.97 * cos(a))])
        }
        branch(arc, 0.066, 0.061, iron)
      }
    }
  }
  for (let i = 0; i <= 12; i++) {
    const a = (pi * i) / 12
    box(6.32 * cos(a), 4.71 + 5.25 * sin(a), 0, 0.072, 0.062, 20.6, iron)
  }
  function arch(z, rad, h, r, c, kind) {
    const arc = []
    for (let j = 0; j <= 22; j++) {
      const a = (pi * j) / 22
      arc.push([rad * cos(a), 4.71 + h * sin(a), z])
    }
    branch(arc, r, r, c, kind, 6)
  }
  for (let i = 0; i < 11; i++) {
    const z = -10.7 + 2 * i
    arch(z, 6.32, 5.25, i % 2 ? 0.054 : 0.131, iron, 0)
    if (i % 2) continue
    arch(z, 5.97, 4.81, 0.046, bronze, 2)
    for (let j = 0; j <= 16; j++) {
      const a = (pi * j) / 16
      branch(
        [
          [5.97 * cos(a), 4.71 + 4.81 * sin(a), z],
          [6.32 * cos(a), 4.71 + 5.25 * sin(a), z],
        ],
        0.033,
        0.054,
        bronze,
        2,
      )
    }
  }
  for (const end of [-10.65, 10.05]) {
    arch(end, 6.32, 5.25, 0.126, iron, 0)
    for (let i = -7; i <= 7; i++) {
      const x = i * 0.82
      const h = 4.75 + 5.12 * Math.sqrt(1 - (x / 6.3) ** 2)
      box(x, h / 2, end, 0.078, h, 0.084, iron)
    }
    for (const y of [1.3, 4.71]) box(0, y, end, 12.41, 0.092, 0.084, iron)
    for (const r of [2.91, 3.1, 3.22]) ring(0, 5.25, end, r, 0.045, r === 3.1 ? gold : iron, 2, 0, 72)
    for (let k = 0; k < 14; k++) {
      const a = (tau * k) / 14
      ring(2.46 * cos(a), 5.25 + 2.46 * sin(a), end, 0.51, 0.029, bronze, 2, 0, 12)
    }
  }
  // The door in the south gable.
  box(0, 1.39, 9.89, 2.63, 2.84, 0.12, 0x45231a)
  mount(new T.CylinderGeometry(1.31, 1.31, 0.11, 36).rotateX(pi / 2), 0, 2.75, 9.89, 0x45231a)
  for (const r of [1.32, 1.22, 0.69, 0.54])
    ring(0, 2.75, 9.82, r, r === 1.32 ? 0.074 : 0.036, bronze, 2, 0, 44)
  for (let i = 0; i < 16; i++) {
    const a = (pi * i) / 15
    branch(
      [
        [0.69 * cos(a), 2.75 + 0.69 * sin(a), 9.801],
        [1.22 * cos(a), 2.75 + 1.22 * sin(a), 9.801],
      ],
      0.026,
      0.018,
      gold,
      2,
    )
  }
  ball(0, 2.89, 9.67, 0.24, 0.24, 0.17, blue, 6)
  billboard(0, 2.89, 9.46, 2.2, 2.2, blue, 0.58)
  box(0, 2.69, 9.759, 2.68, 0.125, 0.103, bronze, 2)
  for (let k = -6; k <= 6; k++) box(0.204 * k, 1.4, 9.809, 0.014, 2.77, 0.035, bronze, 2)
  for (const s of sides) {
    box(1.32 * s, 1.36, 9.8, 0.14, 2.76, 0.18, bronze, 2)
    box(3.88 * s, 0.17, 9.96, 4.96, 0.34, 0.87, stone)
    box(3.88 * s, 0.33, 9.59, 4.97, 0.092, 0.13, bronze, 2)
    branch(
      [
        [1.63 * s, 2.59, 9.39],
        [1.63 * s, 2.96, 9.39],
        [1.63 * s, 3.04, 10.05],
      ],
      0.039,
      0.044,
      bronze,
      2,
    )
    for (const y of [0.22, 0.89, 2.48]) box(0.66 * s, y, 9.766, 1.28, 0.074, 0.06, bronze, 2)
    ball(0.19 * s, 1.36, 9.71, 0.074, 0.074, 0.078, gold, 2)
    lamp(1.63 * s, 2.28, 9.39)
  }

  // Cast bronze planters. Luminous soil and a ring of inset cabochons
  // identify the interactive beds even before anything has been planted.
  for (const [x, z] of beds) {
    for (const [y, r, d, h, c] of [
      [0.08, 0.87, 0.85, 0.16, stone],
      [0.196, 0.77, 0.71, 0.085, gold],
      [0.33, 0.68, 0.44, 0.228, iron],
      [0.481, 0.49, 0.5, 0.09, gold],
      [0.598, 0.5, 0.74, 0.15, iron],
      [0.762, 0.746, 0.887, 0.19, bronze],
      [0.886, 0.908, 0.913, 0.062, iron],
      [0.96, 0.956, 0.97, 0.094, gold],
    ])
      cylinder(x, y, z, r, h, c, d, 28, c === gold || c === bronze ? 2 : 0)
    for (const y of [0.313, 0.551, 0.843, 0.914]) ring(x, y, z, y > 0.8 ? 0.895 : 0.578, 0.024, gold)
    for (let j = 0; j < 20; j++) {
      const a = (tau * j) / 20
      const radial = (r, h) => [x + r * sin(a), h, z + r * cos(a)]
      branch([radial(0.467, 0.523), radial(0.81, 0.623), radial(0.94, 0.947)], 0.048, 0.021, gold, 2)
      ball(...radial(0.919, 0.887), 0.037, 0.041, 0.037, blue, 5, 1.51)
    }
    cylinder(x, 1.001, z, 0.819, 0.029, 0x38212a, 0.82, 32, 7)
    for (const r of [0.64, 0.79]) ring(x, 1.019, z, r, 0.009, blue, 5)
    billboard(x, 1.15, z, 2.68, 0.54, blue, 0.36)
  }
  cylinder(0, 0.177, -8.17, 3.48, 0.346, stone, 3.55, 36)
  ring(0, 0.32, -8.17, 3.49, 0.044, gold)
  const orb = [0, 3.84, -7.95]
  ball(...orb, 0.73, 0.73, 0.73, 0x46dfeb, 6, 2.1)
  for (const r of [1.04, 1.58, 1.625]) ring(...orb, r, 0.019, gold, 2, 0, 68)
  for (let j = 0; j < 32; j++) {
    const a = (tau * j) / 32
    const radius = j % 4 === 0 ? 1.31 : 1.467
    branch(
      [
        [1.58 * cos(a), orb[1] + 1.58 * sin(a), orb[2]],
        [radius * cos(a), orb[1] + radius * sin(a), orb[2]],
      ],
      0.025,
      0.007,
      gold,
      2,
    )
  }
  billboard(0, 3.84, -7.24, 8.48, 8.74, 0x35f6ed, 0.65)
  billboard(0, 3.84, -7.15, 5.88, 1.18, 0xc0fff9, 0.41)
  flush()
  const orbits = new T.Group()
  orbits.position.set(...orb)
  scene.add(orbits)
  for (const r of [1.11, 1.26]) {
    ring(0, 0, 0, r, 0.024, gold, 2, r === 1.11 ? 1.13 : -0.95, 52)
    ball(r, 0, 0, 0.081, 0.081, 0.081, 0xffcb70, 5, 2.33)
  }
  flush(orbits)
  const crops = plantHouse({ scene, rand, batch, billboard, glow, flush, ball, branch, cylinder, ring, beds })
  for (let i = 0; i < 412; i++) {
    const size = 0.018 + rand() ** 3 * 0.096
    billboard(rand() * 12 - 6, rand() * 5, rand() * 17 - 8, size, size, i % 3 ? 0xffd892 : 0x81fff9, 1.54, 2)
  }
  finish()
  function update(t, dt, daylight = 0, plots = []) {
    time.value = t
    day.value = daylight
    orbits.rotation.z = 0.19 * t
    orbits.rotation.y = sin(0.22 * t) * 0.38
    crops.forEach((show, i) => show(plots[i], t))
  }
  update(0, 0)
  return { scene, update, beds, canWalk }
}
