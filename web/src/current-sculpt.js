// A transported cross section keeps the fine ribbons from twisting at
// vertical tangents. Coordinates are local. The face looks towards +Z.
const { sin, cos, PI, hypot, abs } = Math
const TAU = 2 * PI
const add = (a, b, k = 1) => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]]
const unit = (a) => {
  const length = hypot(...a) || 1
  return a.map((x) => x / length)
}
const cross = ([x, y, z], [a, b, c]) => [y * c - z * b, z * a - x * c, x * b - y * a]
const taper = (t) => Math.max(0.001, Math.min(1, 6 * t, 6 * (1 - t)))
const bell = (s) => Math.max(0.0008, sin(PI * s)) ** 0.589

function mesh() {
  const pos = [],
    signals = [],
    index = [],
    uv = [],
    seams = []
  function net(rows, cols, kind, point, offset = 0, reverse = false) {
    const start = pos.length / 3,
      step = cols + 1
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= cols; j++) {
        const u = i / rows,
          v = j / cols
        const [p, weight = 0, phase = 0, salt = 0] = point(u, v, i, j)
        if (j === cols) {
          const k = start + i * step
          if (hypot(pos[3 * k] - p[0], pos[3 * k + 1] - p[1], pos[3 * k + 2] - p[2]) < 1e-6)
            seams.push(k, k + cols)
        }
        pos.push(...p)
        uv.push(u, v)
        signals.push(kind, weight, phase + offset, salt)
        if (i && j) {
          const k = start + i * step + j
          if (reverse) index.push(k - step - 1, k, k - step, k - step - 1, k - 1, k)
          else index.push(k - step - 1, k - step, k, k - step - 1, k, k - 1)
        }
      }
  }
  function ball(center, r, kind, detail = 6, height = 1, weight = 0, phase = 0) {
    net(
      detail,
      detail * 2,
      kind,
      (u, v) => {
        const a = TAU * v,
          b = (u - 0.5) * (PI - 0.002)
        return [add(center, [r * cos(a) * cos(b), height * r * sin(b), r * sin(a) * cos(b)]), weight, phase]
      },
      0,
      true,
    )
  }
  function strand(n, cols, kind, line, width, depth, weight, phase = 0) {
    let lateral
    const frame = Array.from({ length: n + 1 }, (_, i) => {
      const u = i / n,
        c = line(u)
      const t = unit(add(line(Math.min(1, u + 0.0003)), line(Math.max(0, u - 0.0003)), -1))
      const normal = unit(cross(t, lateral ?? (abs(t[0]) < 0.9 ? [1, 0, 0] : [0, 0, 1])))
      lateral = unit(cross(normal, t))
      return { u, c, normal, lateral }
    })
    net(n, cols, kind, (u, v, i) => {
      const { c, normal, lateral } = frame[i]
      const a = TAU * v,
        w = width(u)
      const p = add(add(c, lateral, cos(a) * w), normal, sin(a) * depth * w)
      return [p, weight(u), phase - 3.1 * u]
    })
  }
  return {
    net,
    ball,
    strand,
    data: () => ({
      seams: new Uint16Array(seams),
      pos: new Float32Array(pos),
      signals: new Float32Array(signals),
      index: new Uint16Array(index),
      uv: new Float32Array(uv),
    }),
  }
}

export function ocular(side, warm) {
  const x = warm ? 0.427 : 0.478
  return {
    x: x * side,
    y: warm ? 0.518 : 0.506,
    z: warm ? 0.825 : 0.839,
    angle: side * 0.421,
    r: warm ? 0.2 : 0.184,
  }
}
export function sculpture(warm, small = false) {
  const skin = mesh(),
    film = mesh(),
    gold = mesh()
  const res = (n) => (small ? Math.max(4, Math.round(n * 0.61)) : n)
  const w = warm ? 0.982 : 1.074
  skin.net(res(34), res(68), 0, (u, v) => {
    const a = TAU * v,
      b = (u - 0.5) * (PI - 0.002)
    const s = cos(b) * (1 + 0.172 * sin(b))
    const ribs = 1 + 0.026 * cos(8 * a) * Math.max(0, u - 0.31)
    return [
      [w * sin(a) * s * ribs, 0.765 + sin(b) * 0.951, 0.079 + 0.91 * cos(a) * s - 0.195 * sin(b)],
      0.012 * s * u,
      2 * a,
      1,
    ]
  })
  for (let k = 1; k < 10; k++) {
    const a = ((k + 1) * TAU) / 12
    const spine = (t) => {
      const b = -0.29 + t * 1.84,
        s = cos(b) * (1 + 0.172 * sin(b))
      const q = a + 0.08 * sin(4 * t),
        ribs = 1 + 0.026 * cos(8 * q) * Math.max(0, b / PI + 0.19)
      return [
        1.006 * w * sin(q) * s * ribs,
        0.765 + sin(b) * 0.951,
        0.079 + 0.924 * cos(q) * s - 0.195 * sin(b),
      ]
    }
    gold.strand(
      res(18),
      4,
      5,
      spine,
      (t) => 0.009 * bell(t),
      0.723,
      (t) => 0.008 * bell(t),
      a,
    )
  }
  for (const side of [-1, 1]) {
    const { x, y, z, r } = ocular(side, warm)
    skin.ball([x - 0.036 * side, y + 0.005, z - 0.095], r * 1.333, 0, res(15), 1.042)
    const rim = (t) => [
      x + side * 0.942 * r * cos(t * TAU) + side * 0.039,
      y + 1.073 * r * sin(t * TAU),
      z + 0.083 - 0.46 * r * cos(t * TAU) + 0.037 * sin(t * TAU),
    ]
    gold.strand(
      res(39),
      5,
      5,
      rim,
      (t) => 0.014 + 0.007 * sin(t * TAU),
      0.895,
      () => 0,
      0,
    )
    for (let ridge = 0; ridge < 3; ridge++) {
      for (let j = 0; j < 10; j++) {
        const a = side * (0.21 + 0.116 * j + ridge * 0.057)
        const b = 0.068 + 0.113 * ridge + 0.139 * sin(3.12 * a) + 0.043 * sin(17 * j * side)
        const f = cos(b) * (1 + 0.172 * sin(b))
        const p = [
          w * sin(a) * f * 1.011,
          0.765 + sin(b) * 0.951,
          0.079 + 0.923 * cos(a) * f - 0.195 * sin(b),
        ]
        gold.ball(p, 0.013 + 0.011 * (1 - j / 12) * (0.58 + 0.42 * cos(3 * j)), 6, small ? 3 : 4, 1.08)
      }
    }
    for (let i = 0; i < (warm ? 2 : 3); i++) {
      const path = (t) => [
        side * (0.137 + 0.123 * i + (0.421 + i * 0.193) * t * t - 0.085 * sin(PI * t * 2)),
        1.353 + (0.945 - 0.142 * i) * sin(t * 1.95) + 0.11 * t,
        0.517 - 0.355 * t + 0.161 * i * t + 0.154 * sin(4 * t + i * 0.672),
      ]
      const phase = side * 0.47 + i * 1.2
      const amount = (t) => 0.127 * t * t
      gold.strand(res(22), res(7), 5, path, (t) => 0.033 * (1 - 0.677 * t), 0.793, amount, phase)
      for (let j = 0; j < 7; j++) {
        const t = 0.28 + j * 0.12
        gold.ball(path(t), j === 6 ? 0.049 : 0.022, 6, res(6), 1.11, amount(t), phase - 3.1 * t)
      }
    }
    // A fin and both golden rails share a hinge and the same motion field.
    for (let j = 0; j < (warm ? 2 : 3); j++) {
      const ph = side * 0.847 + j * 1.466
      const foil = (s, t) => {
        const lift = 0.431 - 0.308 * j
        const flare = bell(s) * (0.553 - 0.051 * j) * (2 * t - 1)
        const edge = sin(21 * s + ph + 1.178 * t)
        const fan = (0.764 * s + 0.236 * s ** 1.37) * (warm ? 1.105 : 1.706)
        return [
          side *
            (0.441 + fan * (1 + 0.045 * cos(s * 10 + ph)) - 0.394 * flare + 0.064 * s * sin(t * 7.19 + ph)),
          0.968 +
            (0.163 - 0.302 * j) +
            fan * lift +
            flare * (1 + 0.134 * edge) +
            0.252 * sin(6.41 * s + 0.33 * j + 1.12 * side) * s +
            0.192 * sin(10.3 * s - 0.691 * j + ph) * bell(s),
          -0.063 -
            0.916 * s -
            0.352 * j * s +
            0.284 * flare +
            0.144 * edge * bell(s) +
            0.093 * cos(6 * t + ph) * bell(s) +
            0.038 * sin(33 * t + s * 4.5) * s,
        ]
      }
      film.net(res(37), res(16), 1, (u, v) => [foil(u, v), 0.266 * u * u, ph - 3.1 * u, j])
      for (const edge of [0, 1]) {
        gold.strand(
          res(37),
          4,
          5,
          (s) => foil(s, edge),
          (s) => 0.016 * taper(s),
          0.88,
          (s) => 0.266 * s * s,
          ph,
        )
      }
    }
  }
  film.net(res(13), res(88), 2, (u, v) => {
    const a = TAU * v
    const amp = 0.064 * cos(13 * a + 0.512 * u)
    const r = 0.684 + 0.236 * u + amp * u
    const p = [r * sin(a), 0.281 - 0.607 * u + 0.093 * u * cos(7 * a), r * cos(a) - 0.084]
    return [p, 0.102 * u, 2 * a - 2 * u]
  })
  const n = warm ? 10 : 13
  for (let i = 0; i < n; i++) {
    const a = (TAU * i) / n
    const long = 0.982 + 0.409 * cos(3 * a + 1) ** 2 + 0.368 * Number(i % 4 === 0)
    const curl = i % 2 ? 1 : -1
    const path = (s) => {
      const angle = a + 0.763 * curl * s + 0.204 * sin(s * 7 + a) * s
      const r = 0.548 + 0.33 * s + 0.167 * cos(s * 7 - 1) * s
      return [
        r * sin(angle) + 0.086 * cos(4 * s + a),
        0.206 - long * s - 0.142 * bell(s),
        r * cos(angle) - 0.173 - 0.416 * s,
      ]
    }
    const phase = TAU * (i / n)
    const amount = (t) => 0.208 * t * t
    const width = (t) => 0.097 * (1 - t ** 1.44) + 0.005
    skin.strand(res(31), res(7), 3, path, width, 0.7, amount, phase)
    if (!(i % 3)) {
      gold.ball(path(1), 0.033, 6, res(5), 1.19, amount(1), phase - 3.1)
    }
  }
  for (const side of [-1, 1]) {
    const path = (s) => [
      side * (0.405 + 0.745 * s + 0.325 * sin(s * 6.83 + side * 0.39)),
      0.206 - (2.303 + 0.172 * side) * sin(s * (1.97 + 0.19 * side)),
      0.262 - 0.538 * s + 0.448 * sin(5 * s + 0.8),
    ]
    const amount = (t) => 0.277 * t * t
    film.strand(
      res(47),
      res(9),
      4,
      path,
      (t) => 0.003 + 0.118 * bell(t) * (1 - 0.59 * t) * (1 + 0.238 * sin(18 * t)),
      0.361,
      amount,
      side * 0.754,
    )
    gold.strand(res(47), 4, 5, path, (t) => 0.014 * taper(t), 0.893, amount, side * 0.754)
  }
  return [skin.data(), film.data(), gold.data()]
}
export function positionOf(warm, solo) {
  if (solo) return { x: 0, y: -0.09, z: 0.16, scale: warm ? 0.968 : 0.82, yaw: 0 }
  return warm
    ? { x: -1.742, y: -0.482, z: 0.281, scale: 0.416, yaw: 0.327 }
    : { x: 1.212, y: 0.267, z: 0.186, scale: 0.526, yaw: -0.346 }
}
export function pulsePose(warm, t, response = 0) {
  const phase = t + (warm ? 1.472 : 0)
  const call = sin(PI * response)
  return {
    phase,
    call,
    blink: Math.exp(-((sin(phase * 0.949) * 14) ** 2)),
    rz: 0.047 * cos(phase * 1.83) + call * (warm ? -0.097 : 0.113),
    rx: (warm ? -0.145 : 0.079) + 0.023 * cos(phase * 2.7),
    y: 0.097 * sin(phase * 1.526) + 0.102 * call,
    sx: 1 + 0.012 * sin(phase * 2.475),
    sy: 1 + 0.041 * cos(phase * 2.475),
  }
}
export function eyeSurface(warm, side, small) {
  const g = mesh()
  const { x, y, z, r } = ocular(side, warm)
  g.ball([x, y, z], r, 7, small ? 12 : 20)
  return g.data()
}
