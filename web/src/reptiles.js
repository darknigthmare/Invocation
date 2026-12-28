import * as T from 'three'
import { loft, scute } from './morphology.js'

const { cos, sin, PI } = Math
const sides = [-1, 1]

// Shoulder, hip, width and depth of the ribcage, height of the atlas, length
// of the upper jaw, width across the orbits. All saved leg lengths are scaled
// outside the solver, never baked into the genome.
export const reptiles = {
  'REP-101': ['basilisk', 0x328c69, 0x13463d, 0xc0ff59, [0.711, 0.315, 0.337, 0.602, 1.178, 0.34, 0.23]],
  'REP-102': ['monitor', 0x985442, 0x38212a, 0xff6623, [0.61, 0.327, 0.352, 0.683, 0.876, 0.448, 0.221]],
  'REP-104': ['crocodile', 0x55606c, 0x1e1c2a, 0xffaa34, [0.532, 0.352, 0.397, 0.73, 0.695, 0.598, 0.272]],
  'REP-105': ['gecko', 0x524268, 0x211d38, 0xcff4ff, [0.584, 0.261, 0.287, 0.546, 0.891, 0.246, 0.259]],
  'REP-106': ['tortoise', 0x648377, 0x30332b, 0xffcb65, [0.691, 0.358, 0.497, 0.637, 0.911, 0.256, 0.214]],
  'REP-107': ['chameleon', 0x2d8d91, 0x333367, 0xff8eca, [0.664, 0.27, 0.273, 0.542, 1.056, 0.297, 0.226]],
  'REP-108': ['iguana', 0x477f72, 0x592f26, 0xffaf3f, [0.651, 0.314, 0.332, 0.62, 1.016, 0.373, 0.241]],
}

function feet(c) {
  const {
    shape: [height, x0, , depth],
    paws,
    legs,
    body,
    joint,
    kind,
    hide,
    plate,
    bone,
    sweep,
    orb,
  } = c
  const pad = kind === 'gecko',
    opposed = kind === 'chameleon',
    heavy = kind === 'tortoise'
  const muscle = heavy ? 0.143 : pad ? 0.077 : opposed ? 0.085 : 0.108
  for (const sign of sides)
    for (const side of sides) {
      const back = sign < 0
      const x = side * x0,
        z = sign * depth * 0.587,
        toe = z + 0.031
      const limb = joint(body, x, height, z)
      limb.name = 'Leg:' + side + ':' + sign
      const base = joint(limb, -x, -height, -z)
      const knee = [x * (heavy ? 1.13 : 1.55), height * 0.66, z - sign * (heavy ? 0.041 : 0.108)]
      const ankle = [x * 1.319, height * 0.296, z + sign * 0.043]
      const contact = new T.Vector3()
      paws.push(contact)
      legs.set(base, { x, z, knee, ankle, back, toe, contact, length: height / 0.96 })
      const px = x * 1.32
      sweep(
        base,
        hide,
        [[x * 0.78, height + 0.044, z], knee, ankle, [px, 0.101, toe]],
        [muscle * 1.36, muscle * 1.08, muscle * 0.72, 0.055],
      )
      orb(base, hide, ...knee, muscle * 1.12, muscle * 1.19, muscle * 1.038)
      for (let i = 0; i < 3; i++) {
        const ax = T.MathUtils.lerp(knee[0], ankle[0], i * 0.31)
        const ay = T.MathUtils.lerp(knee[1], ankle[1], i * 0.31)
        const az = T.MathUtils.lerp(knee[2], ankle[2], i * 0.31)
        scute(
          c,
          base,
          i === 0 || heavy ? plate : hide,
          [ax, ay + 0.064, az + muscle * 0.83],
          [ax, ay - 0.082, az + muscle * 0.91],
          muscle,
          0.041,
        )
      }
      orb(
        base,
        heavy ? plate : hide,
        px,
        0.071,
        toe + 0.039,
        heavy ? 0.142 : 0.103,
        0.069,
        heavy ? 0.135 : 0.108,
      )
      const digits = opposed ? 2 : heavy ? 4 : 5
      for (let j = 0; j < digits; j++) {
        const f = (2 * j) / (digits - 1) - 1
        const len = (heavy ? 0.146 : pad ? 0.231 : 0.194) - 0.043 * f * f
        const tip = [px + f * (heavy ? 0.115 : opposed ? 0.068 : 0.164), 0.039, toe + len]
        const mid = [px + f * 0.092, 0.055, toe + len * 0.72]
        sweep(
          base,
          hide,
          [[px + 0.052 * f, 0.078, toe + 0.079], mid, tip],
          [opposed ? 0.057 : 0.041, heavy ? 0.044 : 0.024, pad ? 0.023 : 0.017],
        )
        if (pad) orb(base, 0xa696ae, ...tip, 0.042, 0.024, 0.044)
        else if (heavy)
          loft(
            c,
            base,
            bone,
            [
              [tip[2] - 0.079, 0, 0, 0.063, tip[0]],
              [tip[2] - 0.024, 0.036, 0.038, 0.045, tip[0]],
              [tip[2] + 0.025, 0.036, 0.026, 0.031, tip[0]],
              [tip[2] + 0.062, 0.018, 0.01, 0.016, tip[0]],
              [tip[2] + 0.07, 0, 0, 0.012, tip[0]],
            ],
            { columns: 10, power: 0.77, refine: 1 },
          )
        else
          c.spine(
            base,
            bone,
            tip,
            [tip[0], 0.035, tip[2] + 0.03],
            [tip[0] + f * 0.017, 0.011, tip[2] + 0.054],
            opposed ? 0.023 : 0.017,
          )
      }
    }
}

function tail(c) {
  const {
    kind,
    body,
    joint,
    shape: [height, , , depth],
    plate,
    hide,
    brass,
    bone,
    fire,
    anatomy,
    sweep,
    moves,
    pose,
  } = c
  if (anatomy.tail === 'none') return
  const root = joint(body, 0, height - 0.014, -depth * 0.732)
  root.name = kind === 'crocodile' ? 'Barbed tail' : 'Tail:0'
  let path
  if (kind === 'chameleon') {
    // Logarithmic return: the inner turn gradually clears the outer one.
    const rows = [[0, 0.03, 0.067]],
      girth = [0.119]
    for (let i = 0; i <= 28; i++) {
      const a = (i / 28) * 3.56 * PI - 0.71,
        r = 0.421 * Math.exp(-0.164 * (a + 0.71))
      rows.push([0.073 * sin(a * 0.29), 0.199 + r * sin(a), -0.475 + r * cos(a)])
      girth.push(0.104 * (1 - i / 33))
    }
    path = sweep(root, hide, rows, girth)
    for (let i = 0; i < 12; i++) {
      const p = path.getPointAt(0.121 + 0.065 * i),
        r = 0.091 - 0.005 * i
      c.orb(root, i % 3 === 0 ? 0xab596f : plate, p.x, p.y, p.z, r * 1.29, r * 1.18, r * 1.13)
    }
  } else {
    const small = kind === 'tortoise'
    const wide = kind === 'crocodile'
    const gecko = kind === 'gecko'
    const rows = small
      ? [
          [0, 0, 0.085],
          [0.06, -0.071, -0.175],
          [0.154, -0.181, -0.33],
        ]
      : [
          [0, 0, 0.08],
          [0.045, -0.06, -0.263],
          [0.154, -0.138, -0.544],
          [0.413, -0.111, -0.802],
          [0.692, 0.051, -0.859],
          [0.81, 0.139, -0.722],
        ]
    const thickness = small
      ? [0.136, 0.103, 0.001]
      : gecko
        ? [0.113, 0.092, 0.153, 0.144, 0.082, 0.002]
        : wide
          ? [0.25, 0.211, 0.152, 0.093, 0.055, 0.001]
          : [0.176, 0.141, 0.112, 0.076, 0.033, 0.001]
    path = sweep(root, hide, rows, thickness)
    if (!small)
      for (let i = 0; i < 10; i++) {
        const f = (i + 1) / 12,
          p = path.getPointAt(f),
          t = f * (thickness.length - 1)
        const r = T.MathUtils.lerp(thickness[Math.floor(t)], thickness[Math.ceil(t)], t % 1)
        const stripe = kind === 'monitor' && i % 3 === 1
        if (gecko || stripe)
          c.orb(root, stripe ? fire : plate, p.x, p.y, p.z, r, r * 1.1, r * 0.97, 0, stripe)
        if (!gecko || anatomy.tail === 'spined') {
          for (const side of wide ? sides : [0]) {
            const x = p.x + side * r * 0.42
            scute(
              c,
              root,
              kind === 'iguana' ? brass : plate,
              [x, p.y + r * 0.57, p.z + 0.045],
              [x + f * 0.09, p.y + r + (0.121 - 0.065 * f), p.z - 0.086],
              wide ? 0.056 : 0.031,
              r * 0.47,
            )
          }
        }
      }
    if (small && anatomy.tail === 'spined')
      c.spine(root, bone, rows[1], rows[2], [0.213, -0.16, -0.409], 0.071)
  }
  const speed = kind === 'gecko' ? 3.18 : kind === 'monitor' ? 2.51 : kind === 'tortoise' ? 0.74 : 1.58
  moves.push((time, b) => {
    // The big tail is tucked against the haunch inside the short alcove.
    const fold = c.enclosure() === 'hall'
    const niche = c.enclosure() === 'gallery'
    root.scale.set(1, 1, kind === 'crocodile' ? (fold ? 0.818 : 1) : fold ? 0.643 : niche ? 0.852 : 1)
    root.rotation.y =
      (fold ? -0.51 : niche ? -0.298 : 0) +
      (fold ? 0.36 : 1) * (0.179 + pose.playing * 0.36) * sin(time * speed) * (1 - 0.9 * pose.sleeping)
    root.rotation.x = (kind === 'chameleon' ? 0.066 : 0.029) * b + 0.063 * pose.friendly
  })
}

function carapace(c, chest) {
  const { orb, bake, panel, plate, brass, fire, sweep } = c
  orb(chest, plate, 0, 0.041, -0.021, 0.573, 0.462, 0.726)
  orb(chest, 0xcb9759, 0, -0.076, -0.023, 0.558, 0.2, 0.693)
  const back = (x, z, lift = 0) => {
    const r = Math.hypot(x, z),
      f = 1 / Math.max(1, r)
    return [
      0.569 * x * f,
      0.051 + 0.459 * Math.sqrt(1 - 0.985 * Math.min(1, r * r)) + lift,
      0.72 * z * f - 0.021,
    ]
  }
  for (let q = -2; q <= 2; q++)
    for (let r = -2; r <= 2; r++) {
      const x = 0.467 * (q + 0.5 * r),
        z = 0.407 * r
      if (Math.hypot(x, z) > 1.11) continue
      const geo = panel(18, 6, (u, v) => {
        const i = u * 6,
          j = Math.floor(i),
          a = PI * (j / 3 + 1 / 6),
          b = a + PI / 3
        const dx = 0.266 * T.MathUtils.lerp(cos(a), cos(b), i - j),
          dz = 0.266 * T.MathUtils.lerp(sin(a), sin(b), i - j)
        const lift = 0.006 + 0.036 * (1 - v ** 6) + 0.004 * sin(19 * v)
        return back(x + v * dx, z + v * dz, lift)
      })
      bake(chest, geo, (q + r) % 3 === 0 ? 0x74613b : 0x5d5735)
      if (Math.hypot(x, z) > 0.8) continue
      const half = 0.071,
        parity = (q + r) % 2 ? 1 : -1
      const stroke = [
        [x, z - 0.127],
        [x + half, z - 0.044],
        [x, z + 0.039],
        [x - half, z - 0.044],
        [x, z - 0.127],
      ].map(([u, v]) => back(u, v, 0.052))
      sweep(chest, brass, stroke, [0.016, 0.016])
      sweep(
        chest,
        fire,
        [
          [x, z - 0.032],
          [x, z + 0.089],
          [x + parity * 0.062, z + 0.136],
        ].map(([u, v]) => back(u, v, 0.055)),
        [0.009, 0.008, 0.003],
        false,
        true,
      )
    }
  for (let i = 0; i < 24; i++) {
    const a = (PI * i) / 12
    scute(
      c,
      chest,
      i % 3 === 0 ? brass : plate,
      back(0.925 * sin(a), 0.925 * cos(a)),
      [0.587 * sin(a), -0.069, 0.762 * cos(a) - 0.02],
      0.113,
      0.065,
      0.531 * sin(a),
    )
  }
}

function torso(c) {
  const {
    kind,
    shape: [height, , w, d],
    body,
    joint,
    hide,
    plate,
    brass,
    fire,
    bake,
    panel,
    live,
  } = c
  const chest = joint(body, 0, height, 0)
  chest.name = 'Ribcage:' + kind
  const crocodile = kind === 'crocodile',
    upright = kind === 'chameleon'
  const h = upright ? 0.344 : crocodile ? 0.223 : kind === 'gecko' ? 0.205 : 0.256
  loft(
    c,
    chest,
    hide,
    [
      [-d, 0, 0, -0.032],
      [-d * 0.81, w * 0.61, h * 0.71],
      [-d * 0.51, w * 0.901, h * 0.95],
      [-d * 0.071, w, h, -0.024],
      [d * 0.42, w * 0.928, h * 1.05, 0.011],
      [d * 0.722, w * 0.71, h * 0.86, 0.037],
      [d * 0.975, 0, 0, 0.054],
    ],
    {
      columns: 28,
      power: crocodile ? 0.763 : 1,
      emboss: ([x, y, z], a, v) => [x, y + 0.012 * cos(v * PI * 14) * Math.max(0, -cos(a)), z],
    },
  )
  if (kind === 'tortoise') {
    carapace(c, chest)
    return
  }
  live(chest)
  if (upright || kind === 'monitor') {
    for (let i = 0; i < 6; i++)
      for (const side of sides) {
        const t = i / 5,
          z = -d * 0.516 + t * d * 1.01,
          tint = upright ? (i % 2 ? 0x629849 : plate) : 0xcf6836
        const stripe = panel(5, 9, (u, v) => {
          const a = PI * (v * 0.704 + 0.08)
          return [
            side * (w + 0.014) * (0.94 + 0.068 * sin(t * PI)) * sin(a),
            h * cos(a) + 0.002,
            z + 0.126 * (u - 0.5) + 0.058 * sin(PI * v * 2),
          ]
        })
        bake(chest, stripe, tint)
      }
  }
  const count = crocodile ? 7 : kind === 'iguana' ? 15 : 11
  for (let i = 0; i < count; i++) {
    const t = i / count,
      z = d * (0.69 - 1.42 * t),
      top = h * (0.798 + 0.21 * sin(t * PI)) + 0.034 - 0.087 * t
    if (crocodile) {
      for (let j = -2; j <= 2; j++) {
        const x = j * 0.106
        const y = top * (1 - 0.321 * (j / 2) ** 2)
        scute(c, chest, plate, [x, y - 0.025, z + 0.119], [x, y + 0.03, z - 0.114], 0.089, 0.061, -0.19 * j)
        c.spine(chest, hide, [x, y + 0.029, z], [x, y + 0.065, z - 0.029], [x, y + 0.084, z - 0.075], 0.027)
      }
    } else if (kind === 'gecko') {
      const x = sin(i * 1.991) * 0.172
      for (const side of sides) {
        const q = side * Math.abs(x)
        c.orb(chest, i % 4 ? plate : 0xae9568, q, top - 0.24 * Math.abs(q), z, 0.067, 0.041, 0.067)
        scute(
          c,
          chest,
          hide,
          [w * 0.532 * side, 0.027, z + 0.13],
          [(w + 0.105) * side, -0.043, z - 0.141],
          0.085,
          0.024,
          0.48 * side,
        )
      }
    } else {
      const sail = kind === 'basilisk' || kind === 'iguana'
      const length = (sail ? 0.276 : upright ? 0.114 : 0.066) * (1 - 0.59 * t)
      scute(
        c,
        chest,
        kind === 'iguana' ? brass : plate,
        [0, top - 0.044, z + 0.03],
        [0, top + length, z - 0.174],
        0.037,
        0.066,
      )
      if (kind === 'monitor' && i % 2 === 0)
        c.orb(chest, fire, 0, top + 0.018, z, 0.041, 0.014, 0.026, 0, true)
    }
  }
}

function frill(c, head) {
  const {
    kind,
    hide,
    plate,
    brass,
    fire,
    bake,
    sweep,
    joint,
    panel,
    moves,
    pose,
    shape: [, , , , , , w],
  } = c
  if (kind === 'basilisk') {
    const fan = joint(head, 0, 0.068, -0.093)
    fan.name = 'Jade crown'
    const ray = (t, v) => {
      const a = 2.14 * t
      return [
        sin(a) * (0.136 + 0.363 * v),
        cos(a) * (0.102 + 0.376 * v) - 0.052 * v * Math.abs(t),
        -0.263 * v + 0.023 * cos(10 * PI * t) * sin(PI * v),
      ]
    }
    bake(
      fan,
      panel(40, 8, (u, v) => ray(2 * u - 1, v)),
      hide,
    )
    for (let i = -5; i <= 5; i++) {
      const a = i / 5
      c.spine(fan, brass, ray(a, 0), ray(a, 0.69), ray(a, 1.127), 0.024)
      const p = ray(a, 0.815)
      c.orb(fan, plate, ...p, 0.044, 0.052, 0.041)
      c.orb(fan, fire, p[0], p[1], p[2] + 0.036, 0.016, 0.026, 0.014, 0, true)
    }
    moves.push((time, b) => {
      fan.scale.setScalar(1 - 0.325 * pose.sleeping + 0.111 * pose.agitated + 0.024 * b)
      fan.rotation.x = -0.41 * pose.sleeping - 0.054 * b
    })
  } else if (kind === 'chameleon') {
    loft(
      c,
      head,
      plate,
      [
        [0.064, 0.198, 0.167, 0.022],
        [0.178, 0.157, 0.146, -0.012],
        [0.259, 0.088, 0.109, -0.063],
        [0.43, 0.017, 0.024, -0.188],
        [0.447, 0, 0, -0.212],
      ],
      { upright: true, power: 0.78 },
    )
    sweep(
      head,
      0x679671,
      [
        [0, 0.163, 0.157],
        [0, 0.28, 0.044],
        [0, 0.437, -0.2],
      ],
      [0.036, 0.028, 0.005],
    )
  } else if (kind === 'iguana') {
    for (let i = 0; i < 6; i++) {
      const dz = 0.071 - i * 0.054
      c.spine(head, brass, [0, 0.141, dz], [0, 0.288, dz - 0.062], [0, 0.39 - 0.012 * i, dz - 0.173], 0.033)
    }
    for (const side of sides) {
      c.orb(head, 0xa66133, side * w * 0.893, -0.05, -0.012, 0.094, 0.099, 0.098)
      for (let j = 0; j < 4; j++) {
        const a = PI * (0.239 + j * 0.35)
        c.orb(head, hide, side * w, -0.05 + 0.123 * sin(a), -0.012 + 0.128 * cos(a), 0.037, 0.041, 0.034)
      }
    }
  } else if (kind === 'gecko') {
    for (const side of sides)
      for (let k = 0; k < 8; k++) {
        const a = k * 0.314
        const x = side * (w - 0.094 + 0.049 * cos(a))
        c.spine(
          head,
          k % 2 ? hide : plate,
          [x, 0.063, -k * 0.016 + 0.127],
          [x + side * 0.092, 0.129, 0.072 - k * 0.023],
          [x + side * 0.158, 0.174 - 0.011 * k, -k * 0.061 + 0.092],
          0.031,
        )
      }
  } else if (kind === 'monitor') {
    for (const side of sides)
      for (let i = 0; i < 4; i++) {
        const x = side * (0.138 + i * 0.012)
        scute(
          c,
          head,
          plate,
          [x, 0.031, 0.062 - i * 0.052],
          [x * 1.61, 0.118 - i * 0.046, -0.205 - i * 0.039],
          0.041,
          0.042,
          0.39 * side,
        )
      }
  }
}

function orbits(c, head, eyes, height) {
  const {
    kind,
    shape: [, , , , , snout, w],
    joint,
    moves,
    pose,
    orb,
    hide,
    plate,
    brass,
  } = c
  const gecko = kind === 'gecko',
    chameleon = kind === 'chameleon'
  const large = gecko || chameleon
  for (const side of sides) {
    const x = side * w * (large ? 0.813 : 0.734),
      y = height * (large ? 0.59 : kind === 'crocodile' ? 1.13 : 0.652)
    const z = snout * (kind === 'crocodile' ? 0.309 : 0.391)
    const size = gecko ? 0.119 : chameleon ? 0.102 : 0.075
    const base = joint(head, x, y, z)
    base.name = 'Orbit:' + side
    orb(base, hide, 0, -0.013, -0.012, size * 1.377, size * 1.392, size * 1.281)
    if (eyes) {
      if (chameleon) {
        const cuff = new T.TorusGeometry(size * 0.881, 0.024, 6, 18)
          .scale(1.243, 1, 1)
          .translate(0, 0, size * 0.927)
        c.bake(base, cuff, 0x83a44c)
        moves.push((time) => {
          const drift = 0.32 * (1 - pose.sleeping) * (1 - 0.91 * pose.feeding)
          base.rotation.y = side * 0.19 + drift * sin(time * (side === 1 ? 2.15 : 1.565))
          base.rotation.x = drift * cos(time * 1.223 + side * 2)
        })
      }
      c.eye(base, 0, 0, 1.127 * size, size, side * (large ? 0.148 : 0.294))
      c.sweep(
        base,
        kind === 'iguana' ? brass : hide,
        [
          [-size * side, 0.36 * size, 0.99 * size],
          [0, 0.812 * size, 1.038 * size],
          [size * side * 1.239, 0.79 * size, 0.156 * size],
        ],
        [0.011, 0.022, 0.004],
      )
      if (eyes === 6) {
        const places = [
          [x * (chameleon ? 0.426 : 0.594), y + 0.921 * size, z + (chameleon ? 0.093 : 0.029)],
          [x * 0.403, y - 0.005, z + size * 1.578],
        ]
        for (const [a, b, d] of places) {
          orb(head, plate, a, b, d, 0.066, 0.059, 0.055)
          c.eye(head, a, b, d + 0.047, 0.037, side * 0.238)
        }
      }
    } else {
      // The two flanking mouths of a two-eyed triple are guided by smell.
      c.sweep(
        base,
        plate,
        [
          [-size, 0.015, size * 0.627],
          [0, -0.021, size * 1.294],
          [size, 0.011, size * 0.65],
        ],
        [0.009, 0.014, 0.006],
      )
    }
  }
}

function jaw(c, head, size, width, f) {
  const { kind, bone, plate, hide, fire, joint, moves, pose, orb, spine } = c
  const croc = kind === 'crocodile',
    tortoise = kind === 'tortoise'
  const jaw = joint(head, 0, -0.071, 0.009)
  jaw.name = 'Jaw'
  const w = width * 0.913
  loft(
    c,
    jaw,
    hide,
    [
      [-0.115, 0, 0, -0.001],
      [-0.021, w * 0.882, 0.068, -0.042],
      [size * 0.34, w * 0.977, 0.059, -0.039],
      [size * 0.69, w * f * 1.03, 0.043, -0.039],
      [size * 0.927, w * f * 0.814, 0.033, -0.027],
      [size * 0.982, 0, 0, -0.016],
    ],
    { power: croc ? 0.58 : 0.93 },
  )
  orb(jaw, 0x682832, 0, -0.003, 0.459 * size, w * 0.87, 0.021, 0.469 * size)
  if (croc || kind === 'monitor' || kind === 'basilisk') {
    const count = croc ? 12 : 5
    const baseWidth = (t) => width * (0.955 - (1 - f) * t - 0.055 * t * t)
    for (const s of sides) {
      const gums = Array.from({ length: 7 }, (_, i) => {
        const t = i / 6
        return [s * baseWidth(t) * 0.953, -0.023 + 0.008 * sin(i * 1.72), size * (0.292 + 0.646 * t)]
      })
      c.sweep(head, 0x522e2a, gums, [0.034, 0.022, 0.031, 0.023])
      c.sweep(
        jaw,
        0x63302c,
        gums.map(([x, y, z]) => [0.984 * x, y, z - 0.009]),
        [0.022, 0.031, 0.019],
      )
    }
    for (const s of sides)
      for (let i = 0; i < count; i++) {
        const t = i / (count - 1),
          z = size * (0.338 + t * 0.565)
        const x = s * baseWidth(t)
        const length = 0.032 + 0.017 * cos(i * 1.97) + 0.037 * Number(i % 4 === 0)
        spine(
          head,
          bone,
          [x, -0.011, z],
          [x * 1.017, -0.049, z + 0.007 * sin(i * 2.821)],
          [x * 0.959, -0.046 - length, z - 0.014],
          croc ? 0.016 : 0.021,
        )
        if (croc)
          spine(
            jaw,
            bone,
            [x * 0.974, -0.031, z + 0.013],
            [x * 1.027, 0.007, z + 0.017],
            [x * 1.016, 0.016 + 0.019 * (i % 3 === 0) + 0.011 * cos(i * 1.45), z + 0.006],
            0.012,
          )
      }
  }
  if (kind === 'monitor' || kind === 'gecko' || kind === 'chameleon') {
    const tongue = joint(jaw, 0, 0.026, size * 0.426)
    tongue.name = 'Lingua'
    const flick = kind === 'monitor'
    const tip = kind === 'chameleon' ? 0.56 : 0.421
    c.sweep(
      tongue,
      0xcd6b62,
      [
        [0, 0, 0],
        [0, 0.008, 0.156],
        [0, 0.013, 0.306],
        [0, -0.025, tip],
      ],
      [0.053, 0.028, 0.022, 0.019],
    )
    if (flick)
      for (const side of sides)
        spine(
          tongue,
          0xcc6478,
          [0, -0.025, tip],
          [side * 0.041, -0.042, tip + 0.057],
          [side * 0.071, -0.023, tip + 0.096],
          0.017,
        )
    else orb(tongue, 0xa14654, 0, -0.025, tip, 0.05, 0.046, 0.069)
    moves.push((t) => {
      const action = 0.5 + 0.5 * sin(t * (flick ? 8.7 : 5.82))
      tongue.scale.z =
        0.12 +
        (1 - pose.sleeping) *
          (0.835 * pose.feeding + 0.674 * pose.hungry + (flick ? 0.68 : 0.16)) *
          action ** 4
      tongue.rotation.x = 0.064 * sin(19 * t)
    })
  }
  if (kind === 'iguana') {
    const fan = joint(jaw, 0, -0.045, 0.034)
    fan.name = 'Gular flap'
    const point = (u, v) => [
      0.03 * sin(u * PI * 16) * sin(v * PI),
      -0.031 - (0.356 - 0.081 * u) * v * sin(PI * u) ** 0.61,
      -0.217 + 0.433 * u - 0.116 * v,
    ]
    c.bake(fan, c.panel(28, 9, point), 0xb36a38)
    c.sweep(
      fan,
      plate,
      Array.from({ length: 11 }, (_, i) => point(i / 10, 1)),
      [0.014, 0.016, 0.009],
    )
    moves.push((time, b) => {
      fan.scale.y = 0.762 + 0.117 * b - 0.399 * pose.sleeping + 0.271 * pose.agitated
    })
  }
  if (tortoise) {
    loft(
      c,
      head,
      bone,
      [
        [size * 0.63, 0.097, 0.058, 0.022],
        [size * 0.89, 0.106, 0.056, 0.025],
        [size, 0.078, 0.062, -0.017],
        [size * 1.096, 0, 0, -0.091],
      ],
      { power: 0.726 },
    )
  }
  const action = croc ? 2.16 : tortoise ? 1.46 : 4.29
  moves.push((time, b, mood) => {
    jaw.rotation.x =
      0.033 +
      b * 0.024 +
      0.025 * mood +
      (1 - 0.94 * pose.sleeping) *
        (0.061 +
          0.12 * pose.agitated +
          (0.39 * pose.feeding + 0.083 * pose.hungry) * (0.5 + 0.5 * sin(action * time)))
  })
  return joint(jaw, 0, 0.003, size * 0.92)
}

function face(c, i) {
  const {
    heads,
    body,
    joint,
    kind,
    gaze,
    shape: [height, , , depth, atlas, size, w],
    sweep,
    anatomy,
    hide,
    plate,
    orb,
  } = c
  const croc = kind === 'crocodile',
    gecko = kind === 'gecko',
    side = i !== 0
  const spread = heads === 3
  const x = side ? 0.451 * i : 0,
    y = atlas - (side ? 0.051 : 0) + (spread && !side ? 0.117 : 0)
  const z = depth * (croc ? 0.883 : 1.021) - (side ? 0.143 : 0)
  const pivot = joint(body, x, y, z)
  pivot.name = 'Atlas:' + i
  const head = joint(pivot)
  const scale = spread ? (side ? 0.691 : 0.828) : 1
  head.scale.setScalar(scale)
  gaze(head, i * 0.447)
  const eyes = anatomy.eyes ?? (spread ? 6 : 2)
  const active = spread ? (side && eyes === 2 ? 0 : 2) : eyes
  if (side && !active)
    c.moves.push((time) => {
      const sniff = (1 - c.pose.sleeping) * (0.033 + 0.06 * c.pose.hungry) * sin(time * 10 + i)
      head.rotation.x += sniff
      head.rotation.y -= i * c.pose.feeding * 0.117
    })
  const h = croc ? 0.129 : gecko ? 0.202 : 0.181
  const jawWidth = croc ? 0.642 : kind === 'monitor' ? 0.567 : kind === 'tortoise' ? 0.474 : 0.706
  head.userData.crestMount = [0, h * 0.613, -0.054, kind === 'basilisk' ? 0.524 : 0.661]
  const r = (croc ? 0.213 : 0.181) * scale
  sweep(
    body,
    hide,
    [
      [x * 0.171, height, z * 0.381],
      [x * 0.627, height + (y - height) * 0.419, z * 0.687],
      [x * 0.954, y - 0.061, z - 0.124],
      [x, y, z + 0.016],
    ],
    [r * 1.197, r * 1.098, r * 0.884, r * 0.873],
  )
  loft(
    c,
    head,
    hide,
    [
      [-0.202, 0, 0, 0.031],
      [-0.128, w * 0.746, h * 0.907, 0.038],
      [-0.032, w, h, 0.043],
      [size * 0.323, w * 0.985, h * 0.865, 0.028],
      [size * 0.61, w * (jawWidth + 0.128), h * 0.55, 0.014],
      [size * 0.856, w * jawWidth, h * 0.458, 0.016],
      [size * 0.958, w * jawWidth * 0.813, h * 0.401, 0.017],
      [size, 0, 0, 0.002],
    ],
    { power: croc ? 0.59 : kind === 'monitor' ? 0.734 : 0.863, columns: 26 },
  )
  for (const s of sides) {
    const x = s * w * jawWidth * 0.593,
      y = h * 0.337 + 0.01,
      z = size * 0.873
    // Each nostril is recessed under a fleshy crescent on the rostrum.
    // Tilt the socket upward so the two slits read in profile as well.
    const valve = new T.SphereGeometry(1, 12, 8)
      .scale(0.052, 0.031, 0.077)
      .rotateX(0.253)
      .rotateZ(-s * 0.29)
      .translate(x, y, z - 0.012)
    c.bake(head, valve, hide)
    const hollow = new T.SphereGeometry(1, 12, 6)
      .scale(0.012, 0.009, 0.027)
      .rotateY(-0.51 * s)
      .rotateX(0.37)
      .rotateZ(-s * 0.295)
      .translate(x + s * 0.003, y + 0.023, z + 0.007)
    c.bake(head, hollow, c.black)
    c.sweep(
      head,
      hide,
      [
        [x - s * 0.023, y + 0.027, z - 0.019],
        [x - s * 0.011, y + 0.031, z + 0.011],
        [x, y + 0.018, z + 0.033],
      ],
      [0.004, 0.007, 0.002],
    )
    if (croc || kind === 'iguana') {
      for (let j = 0; j < 6; j++) {
        const t = j / 5
        orb(
          head,
          plate,
          s * w * (0.932 - (1 - jawWidth) * t),
          -0.018,
          size * (0.39 + 0.492 * t),
          0.021,
          0.014,
          0.017,
        )
      }
    }
  }
  if (anatomy.head === 'canine')
    for (const s of sides) {
      c.spine(
        head,
        c.bone,
        [s * w * 0.658, -0.022, size * 0.731],
        [s * w * 0.612, -0.139, size * 0.753],
        [s * w * 0.524, -0.197, size * 0.719],
        0.036,
      )
      c.spine(
        head,
        hide,
        [s * w * 0.717, 0.087, -0.071],
        [s * w * 0.969, 0.154, -0.148],
        [s * w * 1.19, 0.259, -0.215],
        0.081,
      )
    }
  frill(c, head)
  orbits(c, head, active, h)
  return jaw(c, head, size, w, jawWidth)
}

export function reptile(c) {
  feet(c)
  torso(c)
  tail(c)
  const mouth = face(c, 0)
  if (c.heads === 3) for (const i of sides) face(c, i)
  return mouth
}
