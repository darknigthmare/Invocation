import * as T from 'three'
import {
  bench,
  tau,
  gold,
  bronze,
  ivory,
  iron,
  stone,
  lacquer,
  lamp,
  elixir,
  tile,
  wood,
} from './wing-models-bench.js'
import { conservatory } from './wing-models-dome.js'

const sides = [-1, 1]
const blue = 0x103375,
  sky = 0x3679ff,
  ice = 0x4ab3ff,
  slate = 0x2d314f
const garnet = 0x85202e,
  cherry = 0x642a24,
  amber = 0xff841e

// A recessed pair of shutters framed by two slate turrets. The entire
// tympanum leans back, keeping the lancet legible from the board camera.
function sallyPort(b) {
  const { add, pillar, box, gem, ring, rib, finish } = b
  box(0, 0.1, -0.28, 2.51, 0.2, 1.05, slate, stone)
  box(0, 0.2, -0.28, 2.52, 0.04, 1.07, bronze)
  for (let i = 0; i < 5; i++) {
    const z = 1.18 - i * 0.234,
      w = 1.43 - i * 0.046,
      y = 0.064 + i * 0.061
    box(0, y - 0.031, z, w, 0.062, 0.238, i % 2 ? 0x4c5476 : 0x626e92, stone)
    box(0, y + 0.004, z, 0.77, 0.016, 0.241, blue, lacquer)
    box(0, y - 0.013, z + 0.119, w, 0.026, 0.016, bronze)
    for (const s of sides) {
      box(s * 0.337, y + 0.014, z, 0.024, 0.009, 0.239, gold)
      box(s * 0.259, y + 0.014, z, 0.011, 0.009, 0.239, bronze)
      for (let j = -1; j <= 1; j++) gem(s * 0.299, y + 0.016, z + 0.068 * j, 0.018, 0.009, gold, 0, 0.029)
    }
    if (i < 3) gem(0, y + 0.016, z, 0.062, 0.015, 0x346cc4, lacquer, 0.086)
  }
  for (const s of sides) {
    const x = s * 0.975,
      z = -0.34
    const base = (y, r, h, c, k, top = r) => pillar(x, y, z, r, h, c, k, top, 8)
    base(0.173, 0.444, 0.344, slate, stone, 0.412)
    base(0.353, 0.425, 0.046, gold)
    base(0.925, 0.37, 1.1, iron, stone, 0.305)
    for (let i = 0; i < 8; i++) {
      const a = (i * tau) / 8,
        dx = Math.sin(a),
        dz = Math.cos(a)
      const xx = x + dx * 0.317,
        zz = z + dz * 0.317
      box(xx, 0.942, zz, 0.128, 0.86, 0.074, 0x151d3d, stone, a)
      box(xx, 1.019, zz, 0.058, 0.562, 0.082, sky, lamp, a)
      gem(xx + dx * 0.045, 1.289, zz + dz * 0.045, 0.062, 0.139, gold, 0)
      gem(xx + dx * 0.045, 0.742, zz + dz * 0.045, 0.058, 0.136, gold, 0)
      const corner = a + tau / 16
      pillar(
        x + Math.sin(corner) * 0.365,
        0.958,
        z + Math.cos(corner) * 0.365,
        0.038,
        0.99,
        bronze,
        0,
        0.032,
        5,
      )
    }
    for (const [y, r, h, c] of [
      [0.454, 0.403, 0.087, bronze],
      [0.526, 0.392, 0.042, gold],
      [1.402, 0.371, 0.05, gold],
      [1.488, 0.422, 0.128, bronze],
      [1.56, 0.43, 0.031, ivory],
    ])
      base(y, r, h, c)
    for (let i = 0; i < 4; i++) {
      const r = 0.423 - i * 0.081
      base(1.642 + i * 0.163, r, 0.187, i % 2 ? 0x15356b : blue, tile, r - 0.115)
      base(1.557 + i * 0.163, r + 0.005, 0.022, i === 0 ? ivory : gold)
    }
    base(2.279, 0.13, 0.237, gold, 0, 0.025)
    gem(x, 2.417, z, 0.08, 0.157, sky, lamp)

    const u = s * 0.803,
      v = 0.65
    baseRail(s, u, v)
    pillar(u, 0.26, v, 0.141, 0.515, slate, stone)
    for (const y of [0.1, 0.45, 0.531]) pillar(u, y, v, 0.156, 0.044, gold)
    pillar(u, 0.648, v, 0.101, 0.224, ice, lamp, 0.082, 8)
    pillar(u, 0.823, v, 0.143, 0.162, gold, 0, 0.028, 8)
    gem(u, 0.922, v, 0.041, 0.08, gold, 0)
  }
  function baseRail(s, x, z) {
    rib(
      [
        [x, 0.44, z],
        [x, 0.52, 0.34],
        [s * 0.91, 0.711, 0.024],
      ],
      0.046,
      gold,
    )
    for (let i = 0; i < 3; i++)
      pillar(s * (0.801 + i * 0.035), 0.277, 0.476 - i * 0.165, 0.027, 0.41 + i * 0.067, bronze, 0, 0.027, 6)
  }

  // Clockwork rose in the landing, directly in front of the doors.
  pillar(0, 0.32, 0.182, 0.542, 0.084, 0x101936, lacquer, 0.526, 32)
  ring(0, 0.363, 0.182, 0.499, 0.024, gold)
  ring(0, 0.366, 0.182, 0.408, 0.013, sky, lamp)
  finish()

  // The pointed lintel is profiled in several layers with a clerestory
  // at its centre. Ribs are modelled separately from the blue panels.
  const path = new T.Shape()
  path.moveTo(-0.64, 0)
  path.lineTo(-0.64, 0.85)
  path.bezierCurveTo(-0.64, 1.29, -0.27, 1.54, 0, 1.724)
  path.bezierCurveTo(0.27, 1.54, 0.64, 1.29, 0.64, 0.85)
  path.lineTo(0.64, 0)
  path.closePath()
  add(
    new T.ExtrudeGeometry(path, {
      depth: 0.15,
      bevelSegments: 1,
      bevelThickness: 0.028,
      bevelSize: 0.034,
      curveSegments: 12,
    }),
    0x112450,
    lacquer,
  )
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const d = 0.083 * i,
        r = 0.57 + d
      rib(
        [
          [s * r, 0, 0.2],
          [s * r, 0.89, 0.2],
          [s * r * 0.88, 1.19 + 0.44 * d, 0.2],
          [s * 0.307, 1.416 + d, 0.2],
          [0, 1.651 + d, 0.2],
        ],
        [0.029, 0.085, 0.029][i],
        [ice, iron, gold][i],
        i === 0 ? lamp : 0,
        26,
      )
    }
    for (let i = 0; i < 3; i++) {
      const xx = s * (0.129 + 0.153 * i)
      box(xx, 0.423, 0.177, 0.139, 0.814, 0.042, i % 2 ? blue : 0x193873, lacquer)
      box(xx, 0.422, 0.206, 0.014, 0.779, 0.012, bronze)
    }
    for (const y of [0.116, 0.64]) {
      box(s * 0.283, y, 0.231, 0.536, 0.04, 0.034, gold)
      gem(s * 0.205, y, 0.25, 0.079, 0.055, bronze, 0)
    }
    box(0.051 * s, 0.45, 0.238, 0.024, 0.85, 0.063, gold)
    ring(s * 0.128, 0.464, 0.281, 0.054, 0.013, ivory, 0, 0, 13)
    for (let i = 0; i < 6; i++) {
      const a = i * 0.24
      gem(s * 0.617 * Math.cos(a), 0.907 + 0.72 * Math.sin(a), 0.291, 0.047, 0.048, gold, 0)
    }
  }
  for (const s of sides) {
    for (let i = 0; i < 4; i++) {
      const y = 0.161 + i * 0.125
      gem(s * 0.416, y, 0.236, 0.05, 0.061, bronze, 0, 0.026)
    }
    rib(
      [
        [s * 0.074, 0.171, 0.245],
        [s * 0.222, 0.266, 0.245],
        [s * 0.328, 0.493, 0.245],
        [s * 0.469, 0.523, 0.245],
      ],
      0.013,
      gold,
      0,
      9,
    )
    for (let j = 0; j < 4; j++) gem(s * (0.139 + j * 0.086), 0.644, 0.254, 0.027, 0.037, gold, 0)
  }
  box(0, 0.465, 0.215, 0.026, 0.926, 0.032, sky, lamp)
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    add(
      new T.OctahedronGeometry()
        .scale(0.089, 0.145, 0.044)
        .translate(0, 0.276, 0.206)
        .rotateZ(a)
        .translate(0, 1.121, 0),
      i % 2 ? 0x063976 : 0x088bb8,
      elixir,
    )
  }
  for (const r of [0.427, 0.344, 0.19])
    ring(0, 1.121, 0.236, r, 0.024, r === 0.344 ? sky : gold, r === 0.344 ? lamp : 0, 0)
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    add(
      new T.TorusGeometry(0.111, 0.016, 4, 14)
        .scale(0.57, 1.48, 1)
        .translate(0, 0.26, 0.267)
        .rotateZ(a)
        .translate(0, 1.121, 0),
      gold,
    )
  }
  gem(0, 1.121, 0.291, 0.158, 0.22, gold, 0)
  gem(0, 1.121, 0.357, 0.122, 0.17, ice, lamp)
  gem(0, 1.746, 0.272, 0.106, 0.302, gold, 0)
  gem(0, 1.742, 0.34, 0.071, 0.104, sky, lamp)
  const doors = finish()
  doors.position.set(0, 0.34, -0.324)
  doors.rotation.x = -0.29

  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    add(
      new T.OctahedronGeometry()
        .scale(0.074, 0.022, i % 2 ? 0.128 : 0.198)
        .translate(0, 0, 0.233)
        .rotateY(a),
      i % 2 ? gold : ice,
      i % 2 ? 0 : lamp,
    )
  }
  ring(0, 0, 0, 0.112, 0.019, gold)
  const rose = finish()
  rose.position.set(0, 0.389, 0.182)
  return (t, wing) => {
    rose.rotation.y = wing.power ? t * 0.18 : 0
  }
}

// The apothecary is cut open like a cabinet in a doll's house. Its tallest
// object is a blown-glass still, with a condenser returning into a receiver.
function apothecary(b) {
  const { add, pillar, lathe, box, gem, ring, rib, finish } = b
  const bottles = [0xda2552, 0x32b2ac, 0xe68c24, 0x8048c9, 0x259477]
  function vial(x, y, z, r, h, color) {
    lathe(
      x,
      y,
      z,
      [
        [0, 0],
        [0.8 * r, 0],
        [r, h * 0.105],
        [r, h * 0.56],
        [0.46 * r, h * 0.71],
        [0.46 * r, h * 0.91],
        [0, h * 0.91],
      ],
      color,
      elixir,
      9,
    )
    pillar(x, y + h * 0.924, z, r * 0.55, h * 0.164, gold, 0, r * 0.56, 8)
    pillar(x, y + h * 0.398, z, r * 1.019, h * 0.184, ivory, 0, r * 1.019, 9)
  }
  box(0, 0.108, -0.128, 2.575, 0.21, 1.85, cherry, wood)
  box(0, 0.208, -0.128, 2.605, 0.039, 1.876, gold)
  box(0, 0.238, -0.126, 2.565, 0.029, 1.843, 0x4e2321, wood)
  for (let i = -5; i <= 5; i++)
    box(0.221 * i, 0.261, 0.146, 0.204, 0.014, 1.21, i % 2 ? 0x873f22 : 0x6a2c1e, wood)
  // Two angled shelf wings and two fluted lamp standards.
  for (const s of sides) {
    const x = s * 0.817
    box(x, 1.019, -0.918, 0.922, 1.54, 0.138, cherry, wood)
    box(x, 1.133, -0.84, 0.851, 1.074, 0.039, 0x311320, stone)
    box(x, 1.806, -0.748, 0.98, 0.131, 0.515, garnet, lacquer)
    box(x, 1.879, -0.74, 0.989, 0.032, 0.529, bronze)
    box(x, 1.903, -0.74, 0.908, 0.021, 0.452, garnet, lacquer)
    for (let j = -2; j <= 2; j++) {
      const u = x + j * 0.153
      gem(u, 1.928, -0.641, 0.063, 0.029, j === 0 ? amber : gold, j === 0 ? lamp : 0, 0.076)
    }
    for (let i = 0; i < 5; i++) {
      const u = x + (i - 2) * 0.188
      gem(u, 1.805, -0.478, 0.041, 0.055, ivory, 0)
      pillar(u, 1.947, -0.889, 0.057, 0.127, bronze, 0, 0.009, 6)
    }
    for (let i = 0; i < 3; i++) {
      const y = 0.454 + i * 0.427
      box(x, y, -0.675, 0.917, 0.074, 0.444, 0x85401d, wood)
      box(x, y, -0.445, 0.934, 0.027, 0.026, gold)
      box(x, y + 0.24, -0.806, 0.77, 0.29, 0.031, 0x63230f, lamp)
      for (let j = 0; j < 4; j++) {
        const c = bottles[(j + i * 3 + (s > 0 ? 2 : 0)) % 5]
        vial(
          x + (j - 1.5) * 0.181,
          y + 0.042,
          -0.605,
          0.069 + (j % 2) * 0.014,
          0.226 + ((j * 5 + i) % 3) * 0.056,
          c,
        )
      }
    }
    for (const xx of [s * 1.23, s * 0.438]) {
      pillar(xx, 1.053, -0.482, 0.059, 1.56, bronze)
      for (const y of [0.43, 0.52, 1.676, 1.747]) pillar(xx, y, -0.482, 0.077, 0.034, gold)
    }
    pillar(s * 1.172, 0.557, 0.131, 0.164, 0.583, garnet, lacquer)
    for (const y of [0.35, 0.811, 0.882]) pillar(s * 1.172, y, 0.131, 0.193, 0.041, gold)
    pillar(s * 1.172, 1.011, 0.131, 0.14, 0.234, 0xffac47, lamp)
    pillar(s * 1.172, 1.217, 0.131, 0.187, 0.219, gold, 0, 0.021)
    for (let i = 0; i < 5; i++) {
      const a = (i * tau) / 5
      pillar(
        s * 1.172 + 0.137 * Math.sin(a),
        1.011,
        0.131 + 0.137 * Math.cos(a),
        0.016,
        0.26,
        bronze,
        0,
        0.016,
        5,
      )
    }
    rib(
      [
        [s * 1.235, 1.814, -0.753],
        [s * 0.62, 1.91, -0.803],
        [s * 0.33, 2.134, -0.775],
        [0, 2.388, -0.769],
      ],
      0.048,
      gold,
    )
  }
  box(0, 1.066, -0.92, 0.893, 1.635, 0.12, garnet, lacquer)
  gem(0, 1.817, -0.875, 0.52, 0.577, garnet, lacquer, 0.059)
  ring(0, 1.891, -0.724, 0.304, 0.032, gold, 0, 0)
  ring(0, 1.891, -0.733, 0.251, 0.018, amber, lamp, 0)
  gem(0, 2.38, -0.769, 0.095, 0.173, gold, 0)
  gem(0, 2.364, -0.689, 0.059, 0.089, amber, lamp)
  // Copper boiler, a broad amber reservoir and a return coil.
  lathe(
    0,
    0.27,
    -0.015,
    [
      [0.5, 0],
      [0.494, 0.084],
      [0.358, 0.127],
      [0.293, 0.445],
      [0.503, 0.523],
      [0.503, 0.605],
      [0, 0.605],
    ],
    bronze,
  )
  for (const [y, r, w, c, k] of [
    [0.32, 0.483, 0.024, gold],
    [0.527, 0.337, 0.036, amber, lamp],
    [0.854, 0.484, 0.038, gold],
    [1.232, 0.482, 0.021, ivory],
    [1.493, 0.361, 0.034, gold],
    [1.775, 0.214, 0.043, gold],
  ]) {
    ring(0, y, -0.015, r, w, c, k)
  }
  lathe(
    0,
    0.87,
    -0.015,
    [
      [0, 0],
      [0.33, 0.012],
      [0.451, 0.119],
      [0.477, 0.315],
      [0.436, 0.49],
      [0.295, 0.63],
      [0.169, 0.705],
      [0.169, 0.927],
      [0, 0.927],
    ],
    0xff5704,
    elixir,
    28,
  )
  pillar(0, 1.926, -0.015, 0.255, 0.249, bronze, 0, 0.15)
  pillar(0, 2.044, -0.015, 0.188, 0.052, gold)
  gem(0, 2.156, -0.015, 0.118, 0.185, 0xff2951, lamp)
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8,
      path = [
        [0.443, 0.894],
        [0.493, 1.235],
        [0.422, 1.425],
        [0.218, 1.692],
        [0.188, 1.816],
      ]
    rib(
      path.map(([r, y]) => [r * Math.sin(a), y, r * Math.cos(a) - 0.015]),
      0.022,
      gold,
      0,
      11,
    )
    gem(0.486 * Math.sin(a), 1.237, 0.488 * Math.cos(a) - 0.015, 0.049, 0.097, 0xffe6b1, lamp)
  }
  rib(
    [
      [0.074, 1.907, -0.014],
      [0.392, 2.106, 0.037],
      [0.697, 2.04, 0.12],
      [0.836, 1.625, 0.197],
    ],
    0.064,
    bronze,
  )
  rib(
    Array.from({ length: 44 }, (_, i) => {
      const a = (i * 3 * tau) / 43
      return [0.719 + 0.116 * Math.cos(a), 1.627 - i * 0.013, 0.195 + 0.116 * Math.sin(a)]
    }),
    0.033,
    gold,
    0,
    43,
  )
  vial(0.829, 0.269, 0.18, 0.196, 0.785, 0x0db594)
  for (let i = 0; i < 4; i++) {
    const w = 0.41 + (i % 2) * 0.087
    box(-0.781, 0.343 + i * 0.147, 0.19, w, 0.141, 0.381, i % 2 ? garnet : 0x12475a, lacquer, 0.13 * i)
    box(-0.781, 0.343 + i * 0.147, 0.199, w - 0.041, 0.09, 0.397, ivory, 0, 0.13 * i)
  }
  vial(-0.781, 0.868, 0.19, 0.132, 0.484, 0xb453e9)
  // The front desk has bevelled brass pulls and a crimson padded top.
  box(0, 0.277, 0.89, 1.642, 0.53, 0.369, cherry, wood)
  box(0, 0.568, 0.89, 1.717, 0.101, 0.51, gold)
  box(0, 0.634, 0.89, 1.695, 0.055, 0.497, garnet, lacquer)
  for (const x of [-0.61, -0.204, 0.204, 0.61]) {
    for (const y of [0.16, 0.382]) {
      box(x, y, 1.088, 0.369, 0.18, 0.043, 0x943921, wood)
      gem(x, y, 1.132, 0.069, 0.056, gold, 0)
    }
  }
  for (const x of [-0.78, -0.322, 0.322, 0.78]) {
    gem(x, 0.666, 0.722, 0.047, 0.016, gold, 0)
    gem(x, 0.666, 1.075, 0.047, 0.016, gold, 0)
  }
  for (const s of sides) {
    add(
      new T.BoxGeometry(0.257, 0.041, 0.334).rotateZ(0.148 * s).translate(0.131 * s, 0.716, 0.901),
      ivory,
      0,
    )
    for (let j = 0; j < 4; j++) box(0.131 * s, 0.747, 0.835 + 0.049 * j, 0.117, 0.012, 0.014, cherry, wood)
  }
  for (const x of [-0.642, -0.445, 0.512, 0.692])
    vial(x, 0.66, 0.877, 0.086, x > 0.55 ? 0.364 : 0.267, x > 0 ? 0xea2854 : 0x199ecd)
  finish()

  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    add(new T.OctahedronGeometry().scale(0.041, 0.135, 0.021).translate(0, 0.149, 0).rotateZ(a), ivory, 0)
  }
  const rotor = finish()
  rotor.position.set(0, 1.891, -0.691)
  return (t, wing) => {
    rotor.rotation.z = wing.power ? t * 0.36 : 0
  }
}

// Ruby and turquoise alembics connected to the three-petalled tide lens.
function laboratory({ pillar, ring, gem, rib, finish }) {
  pillar(0, 0.1, 0, 1.31, 0.2, slate, stone, 1.25, 24)
  for (const r of [1.23, 1, 0.62]) ring(0, 0.23, 0, r, 0.032, gold, 0)
  pillar(0, 0.29, 0, 0.6, 0.11, blue, lacquer, 0.55, 24)
  pillar(0, 0.36, 0, 0.51, 0.04, 0x4df2dd, lamp, 0.51, 32)
  for (const side of sides) {
    const x = 0.87 * side
    const dye = side < 0 ? 0xf7422c : 0x43f9e3
    pillar(x, 0.39, 0, 0.28, 0.33, bronze, 0, 0.21)
    pillar(x, 0.86, 0, 0.24, 0.63, dye, elixir, 0.19, 20)
    for (const y of [0.57, 1.18]) ring(x, y, 0, 0.23, 0.041, gold, 0)
    pillar(x, 1.28, 0, 0.23, 0.19, bronze, 0, 0.078)
    rib(
      [
        [x, 1.35, 0],
        [x, 1.86, 0],
        [side * 0.61, 1.88, 0.11],
        [side * 0.33, 0.79, 0.22],
      ],
      0.045,
      gold,
      0,
    )
    gem(side * 0.33, 0.62, 0.22, 0.069, 0.118, dye, lamp)
  }
  pillar(0, 1.22, -0.63, 0.127, 2.14, bronze, 0, 0.063)
  for (const r of [0.69, 0.77]) ring(0, 1.68, -0.52, r, 0.032, gold, 0, 0.19, 48)
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24
    gem(
      0.731 * Math.sin(a),
      1.68 + 0.72 * Math.cos(a),
      -0.52 + 0.14 * Math.cos(a),
      0.039,
      0.061,
      i % 3 ? ivory : 0x6eedff,
      lamp,
    )
  }
  gem(0, 2.62, -0.52, 0.092, 0.17, gold, 0)
  finish()
  for (let i = 0; i < 3; i++) {
    const a = (tau * i) / 3
    ring(0.32 * Math.sin(a), 0.32 * Math.cos(a), 0, 0.278, 0.043, i === 0 ? amber : 0x34dbc1, lamp, 0)
  }
  gem(0, 0, 0.045, 0.112, 0.129, ivory, lamp)
  const dial = finish()
  dial.position.set(0, 1.68, -0.48)
  dial.rotation.x = 0.19
  return (time, wing) => {
    dial.rotation.z = wing.power ? time * 0.39 : 0
  }
}

const factories = { lab: laboratory, gate: sallyPort, store: apothecary, dome: conservatory }

export function createWingModel(id) {
  const b = bench(id)
  const animate = factories[id](b)
  b.group.name = 'Wing:' + id
  return {
    group: b.group,
    update(t, motion, wing) {
      const time = motion ? t : 0
      b.uniforms.time.value = wing.power ? time : 0
      b.uniforms.power.value = wing.power ? 1 : 0
      animate(time, wing, motion)
    },
    dispose: b.dispose,
  }
}
