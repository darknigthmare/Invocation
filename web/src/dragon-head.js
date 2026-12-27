import * as T from 'three'
import { markMembrane } from './subsurface.js'

const { sin, cos, PI } = Math

// Continuous muzzle sections, from the occiput to the tip of the nose.
// Each section describes width, height, centre Y and depth in skull space.
function muzzle(panel, sections) {
  const centre = new T.CatmullRomCurve3(
    sections.map(([, , y, z]) => new T.Vector3(0, y, z)),
    false,
    'catmullrom',
  )
  const shape = new T.CatmullRomCurve3(
    sections.map(([w, h]) => new T.Vector3(w, h, 0)),
    false,
    'catmullrom',
  )
  return panel(32, 32, (u, v) => {
    const a = 2 * PI * (u - 0.5)
    const radius = shape.getPoint(v)
    const p = centre.getPoint(v)
    return [-radius.x * sin(a), p.y + radius.y * cos(a), p.z]
  })
}

function crown(ctx, head, s) {
  const { quill, anatomy, skin, dark, ivory, gold, fire, jewel } = ctx
  const fork = anatomy.head === 'horned'
  const length = anatomy.head === 'smooth' ? 0.64 : fork ? 1 : 0.86
  const curl = [
    [0.131, 0.105, -0.074],
    [0.204, 0.197, -0.143],
    [0.326, 0.286, -0.164],
    [0.394, 0.391, -0.105],
    [0.384, 0.513, 0.012],
    [0.326, 0.618, 0.061],
  ].map(([x, y, z]) => [x * s, (y - 0.105) * length + 0.105, z])
  const horn = new T.CatmullRomCurve3(curl.map((p) => new T.Vector3(...p)))
  const frame = horn.computeFrenetFrames(46, false)
  const p = new T.Vector3()
  const geo = ctx.panel(18, 46, (u, v) => {
    const a = 2 * PI * u
    const r = (0.112 - 0.091 * v - 0.021 * v * v) * (1 + 0.058 * sin(21 * v * PI) + 0.061 * cos(6 * a))
    const i = Math.round(v * 46)
    p.copy(horn.getPointAt(v))
      .addScaledVector(frame.normals[i], r * cos(a))
      .addScaledVector(frame.binormals[i], r * sin(a))
    return p.toArray()
  })
  const tint = new T.Color(),
    root = new T.Color(dark),
    tip = new T.Color(ivory),
    band = new T.Color(gold)
  ctx.paint(head, geo, (u, v) => {
    const c = tint.copy(root).lerp(tip, v ** 1.85)
    if ((v > 0.235 && v < 0.305) || (v > 0.33 && v < 0.36)) c.copy(band)
    return c.multiplyScalar(0.83 + 0.17 * sin(21 * v * PI) + 0.055 * cos(10 * u * PI))
  })
  if (fork) {
    quill(
      head,
      skin,
      [
        [s * 0.116, 0.138, -0.011],
        [s * 0.158, 0.286, -0.021],
        [s * 0.116, 0.427, -0.092],
        [s * 0.087, 0.483, -0.14],
      ],
      [0.071, 0.054, 0.021, 0],
      16,
      8,
    )
    quill(
      head,
      gold,
      [
        [s * 0.122, 0.19, 0.035],
        [s * 0.154, 0.291, 0.031],
        [s * 0.139, 0.364, -0.026],
      ],
      [0.007, 0.014, 0],
      8,
    )
    jewel(head, fire, s * 0.148, 0.238, 0.047, 0.016, 0.034, -s * 0.2, true)
  }
  const temple = [
    [s * 0.176, 0.073, 0.128],
    [s * 0.285, 0.123, 0.039],
    [s * 0.461, 0.236, -0.127],
    [s * 0.562, 0.271, -0.238],
  ]
  // Blade-like ears unfold along the sides, leaving both horns visible.
  quill(head, skin, temple, [0.093, 0.079, 0.031, 0], 16, 9)
  quill(
    head,
    gold,
    [
      [s * 0.223, 0.114, 0.166],
      [s * 0.343, 0.177, 0.054],
      [s * 0.487, 0.236, -0.118],
    ],
    [0.009, 0.013, 0],
    10,
  )
  const tips = [
    [s * 0.547, 0.255, -0.196],
    [s * 0.625, 0.091, -0.214],
    [s * 0.556, -0.099, -0.187],
    [s * 0.42, -0.22, -0.12],
  ]
  const base = [s * 0.181, 0.009, 0.029]
  for (let i = 0; i < tips.length; i++) {
    const end = tips[i]
    if (i) {
      const prev = tips[i - 1]
      const sheet = ctx.panel(9, 8, (u, v) => {
        const cusp = sin(PI * u)
        return base.map(
          (k, j) =>
            k +
            (T.MathUtils.lerp(prev[j], end[j], u) - k) * v -
            (j === 0 ? s * 0.105 * cusp * v ** 3 : j === 2 ? 0.046 * cusp * v : 0),
        )
      })
      markMembrane(sheet)
      ctx.bake(head, sheet, ctx.sail)
    }
    const mid = [s * (0.365 - i * 0.023), 0.021 + (end[1] - 0.02) * 0.72, -0.021]
    quill(head, dark, [base, mid, end], [0.061, 0.043, 0], 10, 7)
    quill(
      head,
      gold,
      [[s * 0.195, 0.015, 0.086], [mid[0], mid[1], mid[2] + 0.038], end],
      [0.018, 0.006, 0],
      10,
    )
  }
  for (let i = 0; i < 4; i++) {
    const y = 0.033 - i * 0.057
    quill(
      head,
      skin,
      [
        [s * 0.144, y, 0.155],
        [s * (0.283 - 0.011 * i), y - 0.029, 0.118],
        [s * (0.424 - 0.028 * i), y - 0.021 - i * 0.027, 0.013],
      ],
      [0.069, 0.061, 0],
      10,
      7,
    )
    jewel(
      head,
      i === 1 ? fire : gold,
      s * (0.291 - 0.014 * i),
      y - 0.014,
      0.176,
      0.015,
      0.04,
      -s * (1.16 + i * 0.18),
      i === 1,
    )
  }
}

export function makeHead(ctx, head) {
  const {
    quill,
    joint,
    orb,
    jewel,
    scaled,
    panel,
    glint,
    eye,
    brooch,
    moves,
    pose,
    anatomy,
    skin,
    dark,
    ivory,
    gold,
    light,
    fire,
  } = ctx
  const shadow = 0x100e19
  const main = muzzle(panel, [
    [0, 0, 0.02, -0.209],
    [0.195, 0.172, 0.028, -0.151],
    [0.264, 0.238, 0.021, -0.035],
    [0.243, 0.198, 0.034, 0.148],
    [0.139, 0.119, -0.024, 0.269],
    [0.13, 0.089, -0.05, 0.404],
    [0.155, 0.072, -0.063, 0.501],
    [0.113, 0.059, -0.069, 0.565],
    [0, 0, -0.071, 0.584],
  ])
  scaled(head, main, skin)
  orb(head, skin, 0, -0.073, 0.541, 0.139, 0.058, 0.056)
  orb(head, dark, 0, -0.102, 0.484, 0.148, 0.045, 0.099)
  orb(head, skin, 0, -0.019, 0.447, 0.051, 0.056, 0.084)
  const jaw = joint(head, 0, -0.126, 0.048)
  jaw.name = 'Jaw'
  scaled(
    jaw,
    muzzle(panel, [
      [0, 0, 0.024, -0.139],
      [0.204, 0.113, -0.018, 0.061],
      [0.153, 0.059, -0.053, 0.211],
      [0.125, 0.055, -0.059, 0.364],
      [0.121, 0.054, -0.055, 0.457],
      [0, 0, -0.038, 0.508],
    ]),
    dark,
  )
  orb(jaw, shadow, 0, -0.018, 0.25, 0.147, 0.049, 0.22)
  orb(jaw, 0x752039, 0, 0.007, 0.333, 0.077, 0.029, 0.135)
  orb(jaw, fire, 0, 0.034, 0.317, 0.057, 0.007, 0.078, 0, true)
  orb(jaw, skin, 0, -0.067, 0.463, 0.086, 0.051, 0.042)
  jewel(jaw, gold, 0, -0.082, 0.503, 0.023, 0.039)
  for (const s of [-1, 1]) {
    crown(ctx, head, s)
    // Sloping orbital ridges and sockets. The smaller eyes retain their
    // own apertures on four-eyed variants.
    eye(head, s * 0.173, 0.043, 0.239, 0.088, s * 0.304)
    if (anatomy.eyes === 4) {
      orb(head, dark, s * 0.229, 0.123, 0.143, 0.066, 0.045, 0.049, s * 0.48)
      eye(head, s * 0.237, 0.131, 0.185, 0.047, s * 0.472)
      quill(
        head,
        dark,
        [
          [s * 0.167, 0.147, 0.203],
          [s * 0.237, 0.174, 0.183],
          [s * 0.294, 0.21, 0.057],
        ],
        [0.025, 0.028, 0],
        12,
      )
    }
    quill(
      head,
      dark,
      [
        [s * 0.047, 0.064, 0.24],
        [s * 0.131, 0.112, 0.227],
        [s * 0.227, 0.177, 0.109],
        [s * 0.294, 0.19, 0.044],
      ],
      [0.052, 0.043, 0.039, 0],
      14,
      8,
    )
    quill(
      head,
      gold,
      [
        [s * 0.038, 0.067, 0.284],
        [s * 0.137, 0.117, 0.263],
        [s * 0.196, 0.15, 0.204],
        [s * 0.303, 0.197, 0.028],
      ],
      [0.014, 0.014, 0.009, 0],
      15,
    )
    quill(
      head,
      light,
      [
        [s * 0.086, 0.01, 0.244],
        [s * 0.162, -0.012, 0.238],
        [s * 0.235, 0.016, 0.204],
        [s * 0.278, 0.047, 0.144],
      ],
      [0.019, 0.013, 0.012, 0],
      13,
    )
    for (let i = 0; i < 4; i++)
      jewel(
        head,
        i === 3 ? gold : skin,
        s * (0.091 + 0.032 * i),
        0.128 + i * 0.017,
        0.218 - 0.017 * i,
        0.024,
        0.046,
        -s * 0.45,
      )
    // The nostrils are nested in raised nasal scales.
    orb(head, skin, s * 0.09, -0.028, 0.493, 0.068, 0.051, 0.078, -s * 0.243)
    orb(head, shadow, s * 0.098, -0.019, 0.551, 0.036, 0.023, 0.022, -s * 0.462)
    quill(
      head,
      light,
      [
        [s * 0.057, -0.003, 0.552],
        [s * 0.091, 0.002, 0.557],
        [s * 0.136, -0.009, 0.544],
        [s * 0.141, -0.051, 0.537],
      ],
      [0.004, 0.012, 0.008, 0],
      10,
    )
    quill(
      head,
      light,
      [
        [s * 0.119, -0.102, 0.311],
        [s * 0.143, -0.105, 0.457],
        [s * 0.104, -0.121, 0.548],
        [0, -0.129, 0.584],
      ],
      [0.004, 0.009, 0.012, 0.009],
      13,
    )
    for (let i = 0; i < 3; i++) {
      const x = s * (0.018 + i * 0.034),
        z = 0.58 - 0.008 * i * i
      quill(
        head,
        ivory,
        [
          [x, -0.124, z],
          [x, -0.145, z + 0.004],
          [x * 0.94, -0.166 - i * 0.008, z - 0.003],
        ],
        [0.015, 0.009, 0],
        5,
        7,
      )
    }
    for (let i = 0; i < 7; i++) {
      const z = 0.256 + i * 0.051
      const x = s * [0.126, 0.126, 0.118, 0.113, 0.126, 0.109, 0.071][i]
      const y = -0.102
      const size = i === 1 ? 0.101 : i === 5 ? 0.127 : 0.062
      quill(
        head,
        ivory,
        [
          [x, y, z],
          [x * 1.07, y - 0.046, z + 0.008],
          [x * 0.91, y - size, z - 0.004],
        ],
        [i === 1 || i === 5 ? 0.024 : 0.016, 0.012, 0],
        7,
        7,
      )
      if (i < 5)
        quill(
          jaw,
          ivory,
          [
            [x * 0.86, -0.036, z - 0.076],
            [x * 0.89, -0.007, z - 0.065],
            [x * 0.88, 0.018, z - 0.076],
          ],
          [0.009, 0.007, 0],
          6,
          6,
        )
    }
    // Horned jaw guard. The two barbels follow the mandible.
    quill(
      jaw,
      skin,
      [
        [s * 0.092, -0.103, 0.381],
        [s * 0.147, -0.082, 0.27],
        [s * 0.201, -0.066, 0.093],
        [s * 0.218, -0.148, -0.072],
      ],
      [0.016, 0.032, 0.066, 0],
      14,
      7,
    )
    quill(
      jaw,
      gold,
      [
        [s * 0.076, -0.084, 0.481],
        [s * 0.126, -0.094, 0.343],
        [s * 0.176, -0.116, 0.157],
      ],
      [0.004, 0.011, 0.005],
      10,
    )
    quill(
      jaw,
      ivory,
      [
        [s * 0.068, -0.063, 0.421],
        [s * 0.086, -0.153, 0.385],
        [s * 0.145, -0.218, 0.249],
      ],
      [0.029, 0.019, 0],
      12,
      7,
    )
    // Braided gold down the bridge.
    for (let i = 0; i < 5; i++) {
      const z = 0.278 + i * 0.039
      const y = [0.088, 0.062, 0.046, 0.039, 0.028][i]
      jewel(head, gold, s * 0.036, y, z, 0.014, 0.026, s * 0.606)
    }
  }
  // The face crest follows the forehead right up to the horn roots.
  for (let i = 0; i < 4; i++) {
    const y = 0.128 + i * 0.042,
      z = 0.182 - 0.044 * i
    quill(
      head,
      dark,
      [
        [0, y, z],
        [0, y + 0.085, z - 0.089],
        [0, y + 0.113, z - 0.193],
      ],
      [0.053, 0.032, 0],
      10,
    )
  }
  quill(
    head,
    skin,
    [
      [0, 0.124, 0.168],
      [0, 0.094, 0.255],
      [0, 0.047, 0.364],
      [0, 0.019, 0.491],
    ],
    [0.049, 0.032, 0.022, 0],
    15,
    8,
  )
  brooch(head, 0, 0.155, 0.252, 0.058)
  glint(head, 0, 0.155, 0.311, 0.15)
  if (anatomy.head === 'avian') {
    quill(
      head,
      ivory,
      [
        [0, -0.022, 0.484],
        [0, -0.078, 0.578],
        [0, -0.159, 0.552],
      ],
      [0.07, 0.041, 0],
      13,
      8,
    )
  } else {
    quill(
      head,
      ivory,
      [
        [0, 0.014, 0.431],
        [0, 0.065, 0.445],
        [0, 0.099, 0.411],
      ],
      [0.031, 0.02, 0],
      9,
      7,
    )
  }
  quill(
    jaw,
    light,
    [
      [0, -0.062, 0.416],
      [0, -0.134, 0.383],
      [0, -0.227, 0.285],
    ],
    [0.056, 0.044, 0],
    11,
    7,
  )
  moves.push((t, b) => {
    const agitated = pose.agitated * (0.32 + 0.142 * sin(t * 9)),
      feed = pose.feeding * (0.157 + 0.143 * sin(t * 9))
    jaw.rotation.x =
      (0.086 + 0.026 * b + 0.036 * pose.friendly + 0.08 * pose.playing + agitated + feed) *
      (1 - pose.sleeping)
  })
}
