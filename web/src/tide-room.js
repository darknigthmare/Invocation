import * as T from 'three'
import { stonework, pi, tau, sides, gold, brass, iron, slate, ink } from './crucible-art-stone.js'
import { noiseMap } from './rift-sky.js'
import {
  reefVertex,
  reefFragment,
  tideWall,
  colony,
  shoalVertex,
  shoalFragment,
  particlesVertex,
  particlesFragment,
} from './tide-material.js'

const { sin, cos } = Math
const depth = -1.79
const sun = 0xffbb60,
  frost = 0x9ffff7,
  lapis = 0x1678a3
const samples = (n, point) => Array.from({ length: n + 1 }, (_, i) => point(i / n))
const along = (x, y, r, a, z) => [x + r * sin(a), y + r * cos(a), z]

// A pointed arch made of two quarter-ellipses with displaced centres.
function portal({ column, curve, ring, gem, box, put }) {
  const apex = 1.48
  for (const s of sides) {
    const edge = (t, r = 0, z = 0) => [
      s * ((4.03 + r) * cos(1.34 * t) - 0.92),
      apex + (2.694 + r) * sin(1.34 * t),
      depth + z,
    ]
    for (const [r, w, d, c] of [
      [0, 0.221, 0, slate],
      [-0.231, 0.038, 0.06, brass],
      [-0.132, 0.047, 0.177, iron],
      [-0.083, 0.019, 0.212, gold],
      [0.109, 0.011, 0.197, gold],
      [0.256, 0.089, -0.046, ink],
      [0.28, 0.018, 0.056, gold],
      [-0.395, 0.015, -0.026, gold],
    ])
      curve(
        samples(37, (t) => edge(t, r, d)),
        w,
        c,
        undefined,
        44,
      )
    for (let i = 0; i < 13; i++) {
      const t = (i + 0.5) / 13
      const x = (u, r, z) => edge((i + u) / 13, r, z)
      curve(
        samples(8, (u) => x(u, -0.161 - 0.399 * Math.pow(sin(pi * u), 0.8), 0.05)),
        0.016,
        brass,
        1,
        13,
      )
      curve(
        samples(8, (u) => x(u, -0.206 - 0.307 * sin(pi * u), 0.059)),
        0.008,
        gold,
        1,
        11,
      )
      curve(
        samples(7, (u) => x(u, 0.289 + 0.266 * sin(pi * u), 0.031)),
        0.022,
        brass,
        1,
        11,
      )
      gem(...edge(t, -0.497, 0.093), 0.028, 0.051, frost, 3)
      gem(...edge(t, 0.424, 0.011), 0.034, 0.07, lapis, 3)
      const [a, b] = edge(t)
      const theta = Math.atan2(s * 4.03 * sin(1.34 * t), 2.694 * cos(1.34 * t))
      for (const [r, w, z, c] of [
        [0.06, 0.032, 0.159, brass],
        [0.051, 0.016, 0.196, gold],
      ]) {
        const g = new T.BoxGeometry(0.35, w, 0.093).rotateZ(theta)
        put(g, a + s * r * cos(theta), b + r * sin(theta), depth + z, c)
      }
    }
    const x = 3.116 * s
    for (const [y, r, h, c, top] of [
      [0.91, 0.282, 1.66, slate, 0.24],
      [0.14, 0.47, 0.29, ink],
      [0.305, 0.43, 0.042, gold],
      [0.4, 0.41, 0.17, slate, 0.325],
      [0.498, 0.334, 0.032, brass],
      [1.41, 0.27, 0.189, brass, 0.376],
      [1.525, 0.393, 0.04, gold],
      [1.606, 0.395, 0.12, slate],
      [1.676, 0.411, 0.026, brass],
    ])
      column(x, y, depth, r, h, c, top)
    for (let i = 0; i < 16; i++) {
      const a = (i * tau) / 16
      const shift = (r, y) => [x + r * sin(a), y, depth + r * cos(a)]
      column(...shift(0.27, 0.91), 0.046, 0.978, iron, 0.033)
      gem(...shift(0.32, 1.39), 0.035, 0.13, i % 2 ? gold : brass)
    }
    // Side lancets rise behind the central bay.
    for (const dir of sides) {
      for (const [r, w, c] of [
        [0, 0.126, slate],
        [0.137, 0.018, gold],
        [-0.159, 0.022, brass],
        [-0.247, 0.01, gold],
      ]) {
        curve(
          samples(18, (t) => [
            s * 4.54 + dir * ((1.73 + r) * cos(t * 1.352) - 0.372),
            1.18 + (2.12 + r) * sin(t * 1.352),
            depth - 0.19,
          ]),
          w,
          c,
          undefined,
          23,
        )
      }
    }
    for (const y of [2.41, 2.77]) {
      const r = y === 2.41 ? 0.342 : 0.21
      const xx = s * (y === 2.41 ? 4.56 : 4.97)
      ring(xx, y, depth - 0.152, r, 0.016, brass)
      for (let i = 0; i < 5; i++) {
        const [u, v] = along(xx, y, 0.641 * r, (i * tau) / 5, 0)
        ring(u, v, depth - 0.125, r * 0.358, 0.009, gold, false, 1, 16)
      }
      gem(xx, y, depth - 0.12, 0.039, 0.096, frost, 3)
    }
    // A rib vault closes the upper corners beyond each side lancet.
    for (const [w, r, c] of [
      [0.218, 0, slate],
      [0.034, 0.185, brass],
      [0.017, -0.221, gold],
    ]) {
      curve(
        samples(22, (t) => [s * (5.94 - 3.49 * t), 3.49 + r + 2.036 * Math.sin(t * 1.41), depth + 1.93 * t]),
        w,
        c,
        undefined,
        24,
      )
      curve(
        samples(22, (t) => [s * (1.71 + 3.45 * t), 3.515 + r + 1.74 * Math.sin(t * 1.29), depth + 1.75 * t]),
        w,
        c,
        undefined,
        24,
      )
    }
    for (let i = 0; i < 4; i++) {
      const tx = s * (3.65 + i * 0.31),
        y = 3.73 + 0.26 * cos(i * 0.76)
      column(tx, y + 0.942, depth + 0.53, 0.006, 1.89, brass, undefined, 1, 6)
      gem(tx, y, depth + 0.53, 0.034, 0.099, i % 2 ? frost : sun, 3)
    }
    // Suspended pearl inside a gold cage.
    const z = depth + 0.515,
      y = 2.24
    column(x, y + 1.9, z, 0.012, 3.66, brass)
    for (const d of sides) {
      for (const w of [0.203, 0.123]) {
        curve(
          [
            [x, y + 0.379, z],
            [x + d * 0.081, y + 0.228, z],
            [x + d * w, y - 0.007, z],
            [x + d * 0.109, y - 0.201, z],
            [x, y - 0.358, z],
          ],
          0.014,
          gold,
          1,
          17,
        )
      }
    }
    for (const h of [-0.339, -0.196, 0.19, 0.346])
      ring(x, y + h, z, Math.abs(h) > 0.3 ? 0.052 : 0.132, 0.014, brass, true)
    put(new T.IcosahedronGeometry(0.116, 1).scale(0.82, 1.46, 0.82), x, y, z, sun, 3)
    gem(x, y - 0.399, z, 0.048, 0.122, frost, 3)
    for (const d of [-1, 1]) {
      const p = [x + d * 0.302, y + 0.282, z - 0.06]
      curve([[x, y + 0.396, z], p, [x + d * 0.205, y, z], [x, y - 0.366, z]], 0.009, brass, 1, 12)
      gem(...p, 0.042, 0.082, gold)
    }
    for (let i = 0; i < 5; i++) {
      const [a, b] = edge(0.31 + i * 0.053, -0.383)
      const end = b - 0.148 - 0.256 * sin(i * 0.77)
      column(a, (b + end) * 0.5, depth, 0.006, b - end, brass, undefined, 1, 5)
      gem(a, end, depth, 0.023, 0.072, i % 2 ? sun : frost, 3)
    }
    box(s * 4.426, 0.136, depth, 2.63, 0.32, 0.6, ink)
    box(s * 4.426, 0.306, depth, 2.63, 0.031, 0.61, brass)
  }
  for (const [r, w, c] of [
    [0.39, 0.047, ink],
    [0.36, 0.015, gold],
    [0.32, 0.009, brass],
    [0.122, 0.023, brass],
  ]) {
    ring(0, 3.951, depth + 0.222, r, w, c)
  }
  for (let i = 0; i < 8; i++) {
    const [x, y, z] = along(0, 3.951, 0.23, (i * tau) / 8, depth + 0.234)
    ring(x, y, z, 0.089, 0.009, gold, false, 1, 15)
    gem(x, y, z, 0.027, 0.049, i % 2 ? frost : sun, 3)
  }
  gem(0, 3.951, depth + 0.234, 0.088, 0.17, frost, 3)
  for (const s of sides) {
    curve(
      [
        [0, 3.59, depth + 0.22],
        [0.523 * s, 3.728, depth + 0.15],
        [1.064 * s, 3.781, depth + 0.12],
        [1.52 * s, 3.479, depth + 0.08],
        [1.798 * s, 3.508, depth + 0.031],
      ],
      0.013,
      gold,
      1,
      27,
    )
  }
}

function ruins({ put, column, curve, gem }, rand) {
  for (const s of sides) {
    for (let i = 0; i < 17; i++) {
      const x = (2.18 + rand() * 9) * s,
        z = -5.15 - rand() * 11
      const y = -1.44 + rand() * 4.57
      const r = 0.26 + rand() * 0.63
      column(x, y - 3, z, r * 1.15, 6, ink, r, 7, 8)
      column(x, y + 0.114, z, r * 1.31, 0.242, ink, r * 1.31, 7, 8)
      for (let j = 0; j < 5; j++) {
        const a = (tau * j) / 5
        gem(x + r * 0.96 * sin(a), y + 0.12, z + r * 0.96 * cos(a), r * 0.292, r * (0.66 + rand()), ink, 7)
      }
      if (i % 3 === 0) column(x, y + 0.97, z, r, 1.93, ink, 0.02, 7, 8)
    }
    for (let i = 0; i < 24; i++) {
      const h = 0.45 + 0.16 * cos(i * 1.42),
        x = (0.167 + i * 0.268) * s
      column(x, -0.56, -2.39, 0.141, h * 2.39, slate, 0.113, 7)
      gem(x, -0.56 + h * 1.47, -2.39, 0.139, 0.387, slate, 7)
    }
    for (let i = 0; i < 4; i++) {
      const x = s * (0.953 + i * 1.02),
        y = (i % 2 ? 0.9 : 0.7) + 0.21 * i,
        z = -6.66
      column(x, y - 1.6, z, 0.13, 3.21, ink, 0.104, 7)
      curve(
        samples(14, (t) => [x + s * (0.51 - 0.51 * cos(t * pi)), y + 0.88 * sin(t * pi) + 0.218 * t, z]),
        0.099,
        ink,
        7,
        16,
      )
    }
    for (let i = 0; i < 80; i++) {
      const x = s * (0.37 + rand() * 8.69),
        y = -1.92 + Math.abs(x) * 0.23 + rand(),
        z = -2.83 - rand() * 5
      const g = new T.IcosahedronGeometry(0.52 + rand() * 0.463, 0).scale(0.73, 0.44 + rand(), 1.42)
      put(g, x, y, z, ink, 7)
    }
  }
}

// Sweep tapered tubes into a single indexed buffer. Thousands of polyps
// can share one material and one sway function, even across colour changes.
function reef(root, material, rand, tools) {
  const pos = [],
    normal = [],
    finish = [],
    index = []
  const xAxis = new T.Vector3(1, 0, 0),
    zAxis = new T.Vector3(0, 0, 1)
  function branch(rows, c, k = 5, n = 5) {
    const base = pos.length / 3,
      rgb = new T.Color(c)
    const v = rows.map(([x, y, z]) => new T.Vector3(x, y, z))
    const A = new T.Vector3(),
      B = new T.Vector3(),
      axis = new T.Vector3()
    for (let i = 0; i < rows.length; i++) {
      const [x, y, z, r, light = 1] = rows[i]
      axis.subVectors(v[Math.min(i + 1, v.length - 1)], v[Math.max(0, i - 1)]).normalize()
      if (!i) A.copy(Math.abs(axis.z) > 0.94 ? xAxis : zAxis)
      B.crossVectors(axis, A).normalize()
      A.crossVectors(B, axis)
      for (let j = 0; j < n; j++) {
        const a = (tau * j) / n,
          u = cos(a),
          w = sin(a)
        const nx = A.x * u + B.x * w,
          ny = A.y * u + B.y * w,
          nz = A.z * u + B.z * w
        pos.push(x + r * nx, y + r * ny, z + r * nz)
        normal.push(nx, ny, nz)
        finish.push(rgb.r * light, rgb.g * light, rgb.b * light, k)
        if (i) {
          const l = base + (i - 1) * n + j,
            h = base + (i - 1) * n + ((j + 1) % n)
          index.push(l, h, h + n, l, h + n, l + n)
        }
      }
    }
  }
  function fan(x, y, z, size, c) {
    // The stalks of a sea fan lie in a common plane turned into the current.
    const slope = rand() - 0.5
    function fork(x, y, z, t, r, len, depth) {
      const a = t + 0.38 * (rand() - 0.5)
      const fx = x + len * sin(a),
        fy = y + len * cos(a),
        fz = z + (fx - x) * slope + len * (rand() - 0.5) * 0.51
      branch(
        [
          [x, y, z, r, 0.87],
          [fx, fy, fz, r * 0.74, 1.3],
        ],
        c,
        5,
        4,
      )
      if (!depth) {
        branch(
          [
            [fx, fy, fz, r * 1.35],
            [fx + r * sin(a), fy + r * cos(a), fz, r * 1.72],
            [fx + 0.017 * sin(a), fy + 0.017 * cos(a), fz, 0.001],
          ],
          0xffb079,
          6,
          4,
        )
        return
      }
      const d = 0.34 + rand() * 0.28
      for (const s of sides)
        fork(fx, fy, fz, a * 0.78 + s * d, r * 0.79, len * (0.68 + rand() * 0.21), depth - 1)
    }
    for (const s of sides) fork(x, y, z, 0.49 * s, 0.032 * size, 0.296 * size, 5)
  }
  function bloom(x, y, z, size, c, warm) {
    const n = 27
    for (let i = 0; i < n; i++) {
      const a = i * 2.399,
        j = Math.sqrt((i + 0.5) / n)
      const r = size * j * (0.68 + rand() * 0.22)
      const height = (0.54 + rand() * 0.43) * size * (1.14 - 0.41 * j)
      const bend = (rand() - 0.5) * 0.83
      const endpoint = (t, w, l) => {
        const d = r * (0.18 + 0.82 * t * t)
        const theta = a + bend * sin(pi * t)
        return [
          x + cos(theta) * d,
          y + height * (t * 0.93 + 0.17 * sin(2.84 * t)),
          z + sin(theta) * d,
          w * size,
          l,
        ]
      }
      branch(
        [
          endpoint(0, 0.098, 0.41),
          endpoint(0.36, 0.082, 0.86),
          endpoint(0.68, 0.048, 1.29),
          endpoint(0.95, 0.031, 2.1),
        ],
        c,
      )
      branch([endpoint(0.95, 0.033), endpoint(1, 0.052), endpoint(1.09, 0.002)], warm ? 0xffab7b : frost, 6)
    }
  }
  function frond(x, y, z, h, c) {
    const a = rand() * tau,
      dir = rand() - 0.5
    const spine = (t) => [
      x + h * (dir * t + 0.14 * sin(5 * t + a) - 0.14 * sin(a)),
      y + h * t,
      z + 0.18 * cos(t * 4 + a),
    ]
    branch(
      samples(9, (t) => [...spine(t), 0.023 * (1 - t) + 0.002]),
      c,
    )
    for (let i = 0; i < 14; i++) {
      const t = i / 17,
        r = 0.33 * h * (1 - t * 0.58)
      const [x0, y0, z0] = spine(t)
      const angle = a + i * 2.7
      branch(
        samples(4, (s) => {
          const w = s * (0.88 + 0.12 * sin(s * 9)) * r
          return [
            x0 + w * cos(angle),
            y0 + w * (0.23 + s * 0.52),
            z0 + w * sin(angle),
            0.003 + r * 0.139 * sin(pi * s),
            0.49 + s * 0.86,
          ]
        }),
        c,
        5,
        4,
      )
    }
  }
  function sponges(x, y, z, r) {
    for (let i = 0; i < 13; i++) {
      const a = i * 2.399,
        w = r * (0.11 + rand() * 0.11),
        h = r * (0.22 + rand() * 0.91)
      const u = x + r * cos(a) * 0.59,
        v = z + r * sin(a) * 0.59
      const point = (t, k, b) => [u + w * 1.346 * cos(a) * t, y + h * t, v + w * 1.346 * sin(a) * t, k * w, b]
      branch(
        [
          point(0, 0.96, 0.5),
          point(0.74, 0.864, 1.1),
          point(0.99, 1, 1.32),
          point(1.08, 0.87, 2),
          point(1, 0.61, 0.39),
          point(0.51, 0.21, 0.08),
        ],
        i % 3 ? 0xb47cde : 0xd19bf6,
        5,
        8,
      )
    }
  }
  for (const s of sides) {
    for (let i = 0; i < 70; i++) {
      const d = rand(),
        r = 0.11 + rand() ** 2 * 0.46,
        z = rand() * 4.1 - 1.82
      const x = 2.237 + 1.79 * d - 0.22 * z
      const lift = 0.085 + 0.861 * d * d
      const g = new T.IcosahedronGeometry(r, 1).scale(1.28, 0.71 + rand() * 0.27, 1.123).rotateY(rand() * tau)
      tools.put(g, x * s, lift - r * 0.44, z, i % 3 ? 0x28455a : 0x225d65, 0)
    }
    for (let i = 0; i < 20; i++) {
      const x = 2.47 + rand() * 1.94,
        z = -2.24 + rand() * 1.46
      frond(x * s, 0.027, z, 0.64 + rand() * 1.29, i % 2 ? 0x16bfb0 : 0x0d875b)
    }
    for (let i = 0; i < 8; i++) {
      frond(
        (3.42 + rand() * 0.47) * s,
        0.42,
        rand() * 0.63,
        1.26 + rand() * 1.16,
        i % 2 ? 0x58ab75 : 0x158687,
      )
    }
    const fanX = s * (3.28 + rand() * 0.124)
    tools.put(new T.IcosahedronGeometry(0.398, 1).scale(1.05, 1.24, 1.12), fanX, 0.112, 0.19, 0x26374d)
    tools.put(new T.IcosahedronGeometry(0.296, 1), 2.621 * s, 0.02, -0.58, 0x244350)
    fan(fanX, 0.34, 0.19, 1.34 + rand() * 0.37, 0xf33054)
    fan(2.621 * s, 0.058, -0.58, 0.963, 0xff653b)
    fan(2.348 * s, 0.089, 1.56, 0.496, 0xff6d21)
    sponges(3.08 * s, 0.2, 0.804, 0.377)
    sponges(2.22 * s, 0.039, -0.37, 0.269)
    bloom(2.71 * s, 0.18, 0.561, 0.48, 0xfd2878, true)
    bloom(2.707 * s, 0.147, 1.407, 0.39, 0x236dd8, false)
    bloom(2.234 * s, 0.076, 0.24, 0.253, 0x21c8b3, false)
    bloom(2.143 * s, 0.08, 2.18, 0.44, 0xd73087, true)
    bloom(3.022 * s, 0.355, -1.057, 0.412, 0xf57716, true)
    for (let i = 0; i < 97; i++) {
      const a = rand() * tau,
        r = 0.011 + rand() * 0.029
      const u = (2.18 + rand() * 1.61) * s,
        v = rand() * 2.2 - 1.06,
        h = 0.12 + 0.28 * (Math.abs(u) - 2.18)
      const len = r * 3
      branch(
        [
          [u, h - 0.059, v, r],
          [u + len * cos(a), h + r * 2, v + len * sin(a), 0.002],
        ],
        i % 2 ? 0xff8d77 : 0x71e0bc,
        6,
        4,
      )
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('normal', new T.Float32BufferAttribute(normal, 3))
  geo.setAttribute('finish', new T.Float32BufferAttribute(finish, 4))
  geo.setIndex(index)
  root.add(new T.Mesh(geo, material))
}

// A handful of triangles define a narrow-bodied swimmer and forked tail.
// Each member has a distinct stroke. Cycle horizontally behind the arch.
function shoal(root, uniforms, rand) {
  const id = [],
    pos = [],
    swim = []
  const fish = [
    [0.66, 0],
    [0.29, 0.17],
    [0, 0.186],
    [-0.44, 0.029],
    [-0.44, -0.027],
    [0.12, -0.151],
    [0.331, -0.12],
    [-0.673, 0.213],
    [-0.568, 0.0],
    [-0.68, -0.188],
    [-0.241, 0.301],
    [-0.151, 0.053],
    [-0.267, -0.216],
    [-0.091, -0.064],
  ]
  for (let j = 0; j < 4; j++) {
    const x = [-2.53, 2.33, -7.72, 7.36][j],
      y = [2.318, 3.223, 3.47, 1.687][j]
    for (let i = 0; i < 27; i++) {
      const a = rand() * tau,
        d = Math.sqrt(rand())
      const dx = x + d * 1.745 * cos(a),
        dy = y + 0.36 * d * sin(a) + 0.21 * cos(dx * 1.49)
      const scale = (0.078 + 0.126 * rand()) * (j % 2 ? -1 : 1)
      const base = pos.length / 3,
        shift = rand() * 67
      for (const [u, v] of fish) {
        pos.push(u, v, 0)
        swim.push(dx, dy, scale, shift)
      }
      for (const n of [
        0, 1, 6, 6, 1, 2, 2, 5, 6, 2, 3, 5, 5, 3, 4, 3, 7, 8, 3, 8, 4, 4, 8, 9, 2, 10, 11, 4, 12, 13,
      ])
        id.push(n + base)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('swim', new T.Float32BufferAttribute(swim, 4))
  geo.setIndex(id)
  const fishSchool = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms,
      vertexShader: shoalVertex,
      fragmentShader: shoalFragment,
      side: T.DoubleSide,
    }),
  )
  fishSchool.frustumCulled = false
  root.add(fishSchool)
}

function bubbles(root, uniforms, rand) {
  const pos = [],
    bubble = []
  for (let i = 0; i < 793; i++) {
    const side = i % 2 ? 1 : -1
    const spout = i < 175
    const x = spout ? side * (2.643 + 0.218 * rand()) : 5 - rand() * 10
    const z = spout ? -0.772 + rand() * 0.571 : rand() * 8 - 6
    pos.push(x, rand() * 7, z)
    const size = spout ? 5 + rand() ** 3 * 12 : 1.55 + rand() ** 4 * 2.85
    bubble.push(0.07 + 0.023 * size + rand() * 0.136, size)
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('bubble', new T.Float32BufferAttribute(bubble, 2))
  root.add(
    new T.Points(
      geo,
      new T.ShaderMaterial({
        uniforms,
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        vertexShader: particlesVertex,
        fragmentShader: particlesFragment,
      }),
    ),
  )
}

export function tideRoom() {
  const root = new T.Group()
  let seed = 81259
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const uniforms = { time: { value: 0 }, clouds: { value: noiseMap(rand) } }
  const wall = new T.Mesh(
    new T.PlaneGeometry(155, 155),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: tideWall,
    }),
  )
  wall.position.set(0, 0, -23)
  wall.renderOrder = 10
  root.add(wall)
  const tools = stonework(uniforms)
  const fixed = new T.Group()
  tools.put(new T.PlaneGeometry(28, 12).rotateX(-pi / 2), 0, -0.013, 3.84, ink, 4)
  ruins(tools, rand)
  portal(tools)
  tools.finish(fixed)
  const material = fixed.children[0].material
  material.side = T.DoubleSide
  material.fragmentShader = reefFragment
  material.vertexShader = reefVertex
  root.add(fixed)
  const coral = new T.ShaderMaterial({
    uniforms,
    vertexShader: reefVertex,
    fragmentShader: colony,
    side: T.DoubleSide,
  })
  reef(root, coral, rand, tools)
  shoal(root, uniforms, rand)
  bubbles(root, uniforms, rand)
  tools.finish(root)

  root.userData.update = (time, reduced) => {
    uniforms.time.value = reduced ? 0 : time
  }
  root.userData.dispose = () => {
    root.removeFromParent()
    const assets = new Set([uniforms.clouds.value])
    root.traverse((node) => {
      if (node.material) assets.add(node.material)
      if (node.geometry) assets.add(node.geometry)
    })
    for (const asset of assets) asset.dispose()
  }
  return root
}
