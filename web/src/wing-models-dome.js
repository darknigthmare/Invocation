import * as T from 'three'
import {
  tau,
  gold,
  bronze,
  ivory,
  stone,
  lacquer,
  lamp,
  crystal,
  leaf,
  glass,
  petal,
} from './wing-models-bench.js'

const { sin, cos, PI } = Math
const teal = 0x16877e,
  mint = 0x61ffcb,
  jade = 0x11493d,
  stem = 0x56b983,
  rose = 0xf619aa

// A Phalaenopsis-inspired corolla. The sepals sweep backwards, the paired
// petals cup forward, and a forked lip and two pollen sacs frame the throat.
// Their ridges are in the surface itself, visible even with power cut.
function blossom(b) {
  function lobe(angle, length, width, bend, color, split = false) {
    b.surface(
      10,
      12,
      (u, v) => {
        const x = u * 2 - 1
        const spread = width * (0.026 + Math.pow(Math.sin(v * PI), 0.64) * (0.58 + 0.65 * v))
        const notch = split ? 0.27 * Math.exp(-19 * x * x) * v * v : 0
        const y = length * v - notch
        const ruffle = 0.043 * cos(11 * x + 2 * v) * v * v
        const z = bend * v * v + 0.119 * sin(PI * v) + 0.104 * x * x * v + ruffle
        return [cos(angle) * x * spread + sin(angle) * y, -sin(angle) * x * spread + cos(angle) * y, z]
      },
      color,
      petal,
    )
  }
  lobe(0.018, 0.804, 0.351, -0.21, 0xc223ac)
  for (const s of [-1, 1]) {
    lobe(2.162 * s, 0.834, 0.315, -0.173, 0x9721c1)
    lobe(1.184 * s, 0.842, 0.444, 0.103, rose)
    lobe(0.728 * s, 0.388, 0.096, 0.144, 0xffbbdc)
    b.rib(
      [
        [s * 0.048, 0.02, 0.196],
        [s * 0.105, 0.139, 0.217],
        [s * 0.072, 0.227, 0.232],
      ],
      0.018,
      gold,
      0,
      6,
    )
    b.gem(s * 0.075, 0.222, 0.234, 0.046, 0.069, ivory, lamp)
  }
  lobe(PI, 0.586, 0.263, 0.335, 0xff73ab, true)
  b.gem(0, -0.077, 0.209, 0.154, 0.162, 0xff9a22, lamp)
  b.gem(0, 0.044, 0.247, 0.086, 0.165, ivory, lamp)
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 0.036
    b.gem(x, -0.176 - 0.056 * cos(i * PI), 0.202, 0.021, 0.033, 0x751059, lacquer)
  }
}

function frond(b, x, y, z, angle, length, width, rise, color) {
  b.surface(
    4,
    8,
    (u, v) => {
      const across = (u * 2 - 1) * width * (0.025 + sin(PI * v))
      const h = rise * v + 0.223 * sin(v * PI) + 0.061 * Math.abs(u * 2 - 1) * sin(v * PI)
      return [
        x + cos(angle) * across + length * v * sin(angle),
        y + h,
        z - sin(angle) * across + length * v * cos(angle),
      ]
    },
    color,
    leaf,
  )
}

// A glazed rotunda. The exposed botanical compartment sits between the
// front ribs, keeping both a newly planted seed and the adult flower visible.
export function conservatory(b) {
  const { group, pillar, ring, gem, rib, add, finish } = b
  pillar(0, 0.135, 0, 1.316, 0.268, 0x243b3d, stone, 1.281, 32)
  pillar(0, 0.307, 0, 1.297, 0.113, jade, lacquer, 1.308, 32)
  pillar(0, 0.376, 0, 1.242, 0.062, 0x221526, stone, 1.198, 32)
  for (const [y, r, w, c, k] of [
    [0.06, 1.318, 0.049, bronze],
    [0.121, 1.311, 0.018, mint, lamp],
    [0.281, 1.313, 0.032, gold],
    [0.381, 1.292, 0.049, bronze],
    [0.414, 1.288, 0.018, ivory],
    [0.629, 1.264, 0.021, gold],
    [0.682, 1.261, 0.013, gold],
  ]) {
    ring(0, y, 0, r, w, c, k, PI / 2, 48)
  }
  for (let i = 0; i < 40; i++) {
    const a = (i * tau) / 40
    gem(1.299 * sin(a), 0.218, 1.299 * cos(a), 0.057, 0.068, i % 2 ? teal : gold, i % 2 ? crystal : 0)
  }
  const ellipsoid = (a, v) => {
    const r = 1.255 * cos(v)
    return [r * sin(a), 0.45 + 1.794 * sin(v), r * cos(a)]
  }
  const divisions = 12
  for (let i = 0; i < divisions; i++) {
    const delta = tau / divisions,
      a = (i + 0.5) * delta
    const x = 1.254 * sin(a),
      z = 1.254 * cos(a)
    for (const [y, r, h, c, k, top] of [
      [0.495, 0.11, 0.162, bronze],
      [0.612, 0.116, 0.067, gold],
      [0.71, 0.077, 0.156, teal, crystal, 0.056],
      [0.815, 0.103, 0.057, gold],
      [0.887, 0.073, 0.107, bronze, 0, 0.033],
    ])
      pillar(x, y, z, r, h, c, k, top, 8)
    // The pair of front ribs form a wide skylight over the specimen.
    if (cos(a) < 0.89) {
      rib(
        Array.from({ length: 10 }, (_, j) => ellipsoid(a, 0.195 + 0.139 * j)),
        0.021,
        bronze,
        0,
        15,
      )
      rib(
        Array.from({ length: 7 }, (_, j) => ellipsoid(a + 0.016, 0.199 + 0.186 * j)),
        0.012,
        gold,
        0,
        12,
      )
      gem(...ellipsoid(a, 0.834), 0.064, 0.091, gold, 0)
    } else {
      const s = sin(a) > 0 ? 1 : -1
      rib(
        [
          [x, 0.774, z],
          [s * 0.487, 0.945, 1.12],
          [s * 0.76, 1.122, 0.832],
          [s * 0.937, 1.381, 0.485],
          [s * 0.82, 1.658, 0.15],
          [s * 0.521, 1.956, -0.32],
          [s * 0.215, 2.184, -0.195],
        ],
        0.025,
        gold,
        0,
        23,
      )
    }
    const arch = Array.from({ length: 10 }, (_, j) => {
      const u = j / 9
      return ellipsoid(a + u * delta, 0.183 + 0.235 * sin(u * PI))
    })
    rib(arch, 0.014, gold, 0, 12)
    if (i % 2 === 0) gem(...arch[4], 0.067, 0.106, mint, lamp)

    const d = 0.77 + 0.153 * cos(i * 7.65)
    const colors = [0x107448, 0x389557, 0x136961, 0x7dba4a]
    for (let j = 0; j < 3; j++) {
      const tilt = (j - 1) * 1.074
      frond(
        b,
        d * sin(a),
        0.4,
        d * cos(a),
        a + tilt,
        0.27 + 0.06 * sin(i + j),
        0.102,
        0.117 + 0.157 * (1 - cos(a)),
        colors[(i + j) % 4],
      )
    }
    if (i % 2) {
      const h = 0.742 - 0.135 * cos(a)
      rib(
        [
          [d * sin(a), 0.411, d * cos(a)],
          [(d + 0.056) * sin(a), h, (d + 0.056) * cos(a)],
        ],
        0.013,
        stem,
        leaf,
        2,
      )
      gem((d + 0.056) * sin(a), h, (d + 0.056) * cos(a), 0.058, 0.114, 0xff9c20, lamp)
    }
  }
  // The brass collar and a small roof ventilator.
  ring(0, 2.171, 0, 0.351, 0.049, gold)
  pillar(0, 2.225, 0, 0.354, 0.112, jade, lacquer, 0.302, 20)
  ring(0, 2.281, 0, 0.297, 0.031, ivory)
  pillar(0, 2.354, 0, 0.261, 0.142, teal, crystal, 0.136, 12)
  gem(0, 2.429, 0, 0.084, 0.162, mint, lamp)
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    gem(0.329 * sin(a), 2.223, 0.329 * cos(a), 0.043, 0.061, gold, 0)
  }
  ring(0, 0.427, 0, 0.512, 0.047, gold)
  ring(0, 0.443, 0, 0.441, 0.019, mint, lamp)
  pillar(0, 0.447, 0, 0.382, 0.048, 0x11342f, stone)
  finish()

  // The panes are one ellipsoid with a thin edge highlight. The forward
  // surface alone contributes to alpha, avoiding stacked grey reflections.
  add(
    new T.SphereGeometry(1, 48, 20, 0, tau, 0, PI / 2).scale(1.256, 1.794, 1.256).translate(0, 0.45, 0),
    0x6eedcd,
    glass,
  )
  finish(group, true)

  const plant = new T.Group()
  plant.visible = false
  plant.position.y = 0.462
  group.add(plant)
  gem(0, 0.236, 0, 0.159, 0.217, 0xce39b4, lamp)
  for (let i = 0; i < 7; i++) {
    const a = i * 2.39
    frond(b, 0, 0.059, 0, a, 0.664, 0.181, 0.07 + 0.121 * (1 - cos(a)), i % 2 ? 0x75d869 : 0x179457)
  }
  const foliage = finish(plant)
  rib(
    [
      [0, 0.062, 0],
      [0.103, 0.312, -0.112],
      [0.032, 0.644, -0.142],
      [-0.062, 0.845, 0.019],
      [0, 0.943, 0.168],
    ],
    0.043,
    0x72aa4b,
    leaf,
    13,
  )
  frond(b, 0.062, 0.386, -0.096, 2.5, 0.447, 0.113, 0.242, 0x43ac69)
  frond(b, 0.062, 0.386, -0.096, -1.34, 0.414, 0.126, 0.174, 0x077353)
  const stalk = finish(plant)
  const head = new T.Group()
  head.position.set(0, 0.943, 0.168)
  head.rotation.x = -0.771
  plant.add(head)
  for (let i = 0; i < 5; i++) {
    const a = (i * tau) / 5
    add(
      new T.SphereGeometry(1, 9, 7)
        .scale(0.116, 0.139, 0.296)
        .rotateX(0.312)
        .translate(0, 0.122, 0.163)
        .rotateZ(a),
      i % 2 ? rose : 0xa43e8d,
      crystal,
    )
  }
  const bud = finish(head)
  blossom(b)
  // Tiny pollen grains, fixed to the corolla until it unfolds.
  for (let i = 0; i < 14; i++) {
    const a = (tau * i) / 14,
      r = 0.762 + 0.089 * sin((tau * i) / 4)
    gem(sin(a) * r, cos(a) * r, 0.18 + 0.093 * cos(i * 4), 0.023, 0.043, i % 2 ? ivory : 0xfe96cf, lamp)
  }
  const flower = finish(head)

  let stage, last
  return (t, wing, motion) => {
    const goal = wing.growth
    plant.visible = goal != null
    if (!plant.visible) {
      stage = undefined
      return
    }
    const dt = t - last
    stage =
      motion && stage !== undefined && dt >= 0 ? T.MathUtils.lerp(stage, goal, 1 - Math.exp(-dt * 6.4)) : goal
    last = t
    const opening = T.MathUtils.smoothstep(stage, 2, 3)
    const height = 0.28 + 0.72 * T.MathUtils.smoothstep(stage, 0, 2)
    foliage.scale.setScalar(0.43 + 0.57 * T.MathUtils.smoothstep(stage, 0, 1.76))
    stalk.visible = stage > 0.03
    stalk.scale.y = height
    head.position.set(0, 0.943 * height, 0.168)
    head.rotation.z = wing.power ? 0.046 * sin(t * 1.03) : 0
    bud.visible = stage > 0.6 && opening < 0.99
    bud.scale.setScalar(Math.max(0.01, (1 - opening) * T.MathUtils.smoothstep(stage, 0.6, 1.85)))
    flower.visible = opening > 0.01
    flower.scale.setScalar(Math.max(0.01, opening))
  }
}
