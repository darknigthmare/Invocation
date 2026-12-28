import * as T from 'three'
import { loft } from './morphology.js'
import { pinions, hub, box, helix } from './clockwork.js'
import { wax, paper, enamel, glass, fabric, copper } from './effigy-finish.js'
import { engine } from './mechanisms.js'
import { relic } from './relic-shell.js'

const { PI, sin, cos } = Math
const halves = [-1, 1]
const plan = (radius, depth, rise, shoulder, cowl, grip, lane, weight = 1) => ({
  radius,
  depth,
  rise,
  shoulder,
  cowl,
  grip,
  lane,
  weight,
})
export const effigies = {
  'BIO-1': [
    'systole',
    0xa84739,
    0x2d2330,
    0xffa151,
    plan(0.384, 0.302, 0.543, 0.209, 'vessel', 'nerve', copper),
  ],
  'BIO-2': [
    'prisoner',
    0x776698,
    0x211c33,
    0x91ffc4,
    plan(0.352, 0.351, 0.641, 0.246, 'cage', 'finger', copper, 0.617),
  ],
  'BIO-3': [
    'golem',
    0x527879,
    0x211b28,
    0xff6836,
    plan(0.548, 0.352, 0.653, 0.372, 'tusk', 'mace', enamel, 0.493),
  ],
  'BIO-101': [
    'pulse',
    0xa9414a,
    0x321f2d,
    0xffb46a,
    plan(0.413, 0.268, 0.613, 0.348, 'guard', 'needle', copper, 0.736),
  ],
  'BIO-102': [
    'kettle',
    0xbc6844,
    0x203e43,
    0x9bfefa,
    plan(0.517, 0.398, 0.424, 0.234, 'gauge', 'pincer', copper),
  ],
  'BIO-103': [
    'pump',
    0x4c7571,
    0x252632,
    0xebfc6f,
    plan(0.523, 0.406, 0.236, 0.127, 'valve', 'pincer', copper, 0.583),
  ],
  'BIO-104': [
    'wheel',
    0xa97042,
    0x39303e,
    0xff9b54,
    plan(0.532, 0.384, 0.554, 0.408, 'shutter', 'mace', copper, 0.387),
  ],
  'BIO-105': [
    'optic',
    0x385b83,
    0x1e1e32,
    0x90eeff,
    plan(0.324, 0.27, 0.603, 0.187, 'crystal', 'nerve', glass, 0.879),
  ],
  'BIO-106': [
    'urn',
    0xd1c2a8,
    0x303b5b,
    0xedc374,
    plan(0.451, 0.395, 0.621, 0.293, 'porcelain', 'finger', enamel),
  ],
  'ART-102': [
    'fold',
    0xe8cda3,
    0x563c37,
    0xff9b66,
    plan(0.39, 0.293, 0.578, 0.284, 'paper', 'finger', paper, 0.258),
  ],
  'ART-103': [
    'husk',
    0x747787,
    0x28252f,
    0xf2da9b,
    plan(0.478, 0.354, 0.661, 0.414, 'guard', 'needle', copper, 0.574),
  ],
  'ART-104': [
    'spring',
    0x9f4f42,
    0x32232c,
    0xfea75c,
    plan(0.321, 0.252, 0.382, 0.154, 'mask', 'pincer', copper, 0.937),
  ],
  'ART-105': [
    'tallow',
    0xd5ad6a,
    0x5d3538,
    0xffbb4b,
    plan(0.469, 0.335, 0.566, 0.291, 'wax', 'mace', wax, 0.851),
  ],
  'ART-106': [
    'rose',
    0x3f689c,
    0x1f243e,
    0xfac775,
    plan(0.394, 0.228, 0.583, 0.318, 'crystal', 'needle', glass, 0.577),
  ],
  'ART-107': [
    'doll',
    0xcebab0,
    0x582738,
    0xc3ebff,
    plan(0.317, 0.274, 0.669, 0.347, 'porcelain', 'finger', enamel),
  ],
  'ART-108': [
    'reel',
    0x5a4b83,
    0x26202e,
    0xe39cfd,
    plan(0.451, 0.237, 0.477, 0.237, 'shutter', 'nerve', copper, 0.34),
  ],
  'ART-109': [
    'stitch',
    0x917156,
    0x3a2531,
    0xf9bd57,
    plan(0.569, 0.406, 0.546, 0.323, 'cloth', 'mace', fabric, 0.683),
  ],
  'ART-110': [
    'pipes',
    0x934635,
    0x392435,
    0xffbd66,
    plan(0.374, 0.322, 0.592, 0.273, 'cage', 'finger', copper, 0.775),
  ],
}

function cable(c, base) {
  const { anatomy, plate, brass, fire, sweep, orb, joint, pose, moves } = c
  if (anatomy.tail !== 'cable') return
  let from = base
  for (let j = 0; j < 5; j++) {
    const part = j === 0 ? joint(base, 0, 0.056, -c.shape.depth * 0.784) : joint(from, 0, 0, -0.139)
    part.name = 'Tail:' + j
    orb(part, brass, 0, 0, 0, 0.06, 0.053, 0.064)
    sweep(
      part,
      plate,
      [
        [0, 0, 0],
        [0, 0, -0.067],
        [0, 0, -0.156],
      ],
      [0.053, 0.043, 0.046],
    )
    if (j === 4) {
      orb(part, brass, 0, 0, -0.139, 0.083, 0.073, 0.098)
      orb(part, fire, 0, 0, -0.216, 0.056, 0.046, 0.054, 0, true)
    }
    moves.push((time, b) => {
      part.rotation.x =
        (j === 0 ? -0.981 : 0.418) + 0.082 * sin(time * 2.35 - 0.46 * j) + 0.117 * pose.agitated
      part.rotation.y = 0.351 + 0.111 * cos(time * 1.76 - 0.621 * j) + b * 0.074
    })
    from = part
  }
}

function handle(c, parent, s) {
  const {
    kind,
    shape: { radius, grip, shoulder },
    plate,
    hide,
    fire,
    brass,
    bone,
    joint,
    moves,
    sweep,
    orb,
    pose,
  } = c
  const base = joint(parent, s * radius * 0.912, shoulder, 0)
  base.name = 'Arm:' + s
  const fine = grip === 'finger' || grip === 'needle'
  const thick = grip === 'mace'
  const shoulderR = thick ? 0.191 : fine ? 0.112 : 0.138
  orb(base, hide, 0, 0, 0, shoulderR)
  hub(c, base, brass, [0, 0, 0.053], shoulderR * 0.721, 0.157)
  orb(base, fire, 0, 0, 0.138, 0.044, 0.041, 0.03, 0, true)
  const w = thick ? 0.236 : 0.189
  const d = thick ? 0.257 : 0.324
  const span = [
    [0, 0, 0],
    [s * w, -d * 0.343, 0],
    [s * w, -d, 0.082],
  ]
  sweep(base, brass, span, [shoulderR * 0.723, shoulderR * 0.583, 0.078])
  for (const z of [-1, 1]) {
    sweep(
      base,
      plate,
      [
        [0, 0, z * 0.061],
        [s * (w + 0.068), -0.128, z * 0.097],
        [s * w, -d, z * 0.079 + 0.073],
      ],
      [0.02, 0.024, 0.021],
    )
  }
  if (thick) box(c, base, plate, [s * w * 0.884, -d * 0.51, 0.018], [0.263, 0.29, 0.293], s * 0.431)
  const elbow = joint(base, ...span[2])
  elbow.name = 'Wrist:' + s
  hub(c, elbow, brass, [0, 0, 0], 0.09, 0.206)
  const length = thick ? 0.264 : 0.317
  if (kind === 'spring') helix(c, elbow, brass, [0, -length, 0], 0.081, length, 6)
  else
    sweep(
      elbow,
      hide,
      [
        [0, 0, 0],
        [0, -length * 0.48, 0],
        [0, -length, 0],
      ],
      [0.071, thick ? 0.141 : fine ? 0.045 : 0.079, 0.062],
    )
  const hand = joint(elbow, 0, -length, 0)
  hub(c, hand, brass, [0, 0, 0], 0.097, 0.071, 0)
  if (grip === 'nerve') {
    for (let j = -2; j <= 2; j++) {
      const x = 0.081 * j
      sweep(
        hand,
        j % 2 ? hide : brass,
        [
          [0, 0, 0],
          [x * 0.481, -0.133, 0.06],
          [x, -0.179, 0.227],
          [x * 0.79, -0.063, 0.341],
        ],
        [0.021, 0.014, 0.014, 0.009],
      )
      orb(hand, fire, x * 0.79, -0.063, 0.341, 0.017, 0.024, 0.017, 0, true)
    }
  } else if (grip === 'needle') {
    c.spine(hand, bone, [0, 0, 0], [0, -0.076, 0.224], [s * 0.017, -0.048, 0.622], 0.077)
    hub(c, hand, brass, [0, -0.059, 0.178], 0.149, 0.048)
  } else if (thick) {
    orb(hand, plate, 0, -0.071, 0.029, 0.212, 0.226, 0.199)
    for (let j = 0; j < 10; j++) {
      const a = j * PI * 0.2
      c.jewel(hand, hide, 0.191 * sin(a), -0.061 + 0.191 * cos(a), 0.021, 0.064, 0.125, -a)
    }
    hub(c, hand, brass, [0, -0.063, 0.211], 0.114, 0.038)
    c.jewel(hand, fire, 0, -0.063, 0.227, 0.051, 0.075, 0, true)
  } else {
    const grouped = grip === 'pincer'
    orb(hand, plate, 0, -0.081, 0, 0.112, 0.128, 0.077)
    for (let j = 0; j < (grouped ? 2 : 4); j++) {
      const digit = joint(hand, (j - (grouped ? 0.5 : 1.5)) * (grouped ? 0.151 : 0.049), -0.127, 0.023)
      const w = grouped ? (j ? 1 : -1) * 0.067 : 0.014 * s
      const l = grouped ? 0.21 : 0.12 + 0.026 * sin(j * 1.147)
      sweep(
        digit,
        grouped ? brass : hide,
        [
          [0, 0, 0],
          [w, -l * 0.526, 0.007],
          [w, -l, 0.094],
          [0, -l * 0.934, 0.171],
        ],
        [grouped ? 0.059 : 0.027, grouped ? 0.044 : 0.021, grouped ? 0.034 : 0.02, 0.004],
      )
      moves.push((time, b) => {
        digit.rotation.x = -0.221 * b - 0.73 * pose.feeding - 0.311 * pose.friendly
        digit.rotation.z = grouped ? (j ? 1 : -1) * (0.179 - 0.46 * pose.feeding + 0.16 * sin(time * 3.1)) : 0
      })
    }
  }
  moves.push((time, b) => {
    base.rotation.z = s * (0.084 * b + 0.451 * pose.agitated + 0.453 * pose.playing * sin(time * 3.17 + s))
    base.rotation.x = -0.164 - 0.363 * pose.feeding - 0.234 * pose.playing
    elbow.rotation.x =
      -0.412 - 0.149 * b - 0.749 * pose.feeding + 0.311 * pose.sleeping - 0.407 * pose.friendly
    elbow.rotation.z = s * (-0.074 + 0.318 * pose.playing)
    hand.rotation.y = -s * (0.113 + 0.348 * pose.feeding)
  })
}

function visor(c, parent) {
  const {
    anatomy,
    kind,
    shape: { rise, cowl, lane, depth },
    hide,
    plate,
    black,
    brass,
    bone,
    fire,
    orb,
    eye,
    ring,
    spine,
    pose,
    joint,
    moves,
    sweep,
  } = c
  const orbHead = anatomy.head === 'orb'
  const hood = anatomy.head === 'none'
  const angular = anatomy.head === 'mask' || cowl === 'guard' || cowl === 'paper'
  const round = kind === 'doll' || cowl === 'mask'
  const pointed = cowl === 'tusk' || cowl === 'paper' || cowl === 'crystal'
  const w = hood ? 0.239 : round ? 0.345 : pointed ? 0.306 : orbHead ? 0.293 : 0.271
  const h = hood ? 0.194 : round ? 0.373 : pointed ? 0.324 : 0.276
  const depthFace = hood ? 0.187 : round ? 0.268 : 0.223
  const mask = joint(parent, 0, rise, depth * 0.863 + 0.068)
  c.gaze(mask)
  mask.userData.crestMount = [0, h * 0.73 - 0.792, 0.017, 0.521]
  const finish = cowl === 'paper' ? paper : cowl === 'mask' ? enamel : lane
  const power = orbHead ? 0.973 : angular ? 0.552 : hood ? 0.356 : 0.827
  const k = angular ? 0.652 : round ? 0.884 : 0.793
  loft(
    c,
    mask,
    hide,
    [
      [-h * 1.01, 0, 0, 0.028],
      [-h * 0.768, w * (pointed ? 0.313 : 0.661), depthFace * 0.698, 0.021],
      [-h * 0.097, w * 0.981, depthFace * 0.972, 0.012],
      [h * 0.447, w, depthFace * 0.937, -0.006],
      [h * 0.823, w * k, depthFace * 0.657, -0.012],
      [h, 0, 0, -0.013],
    ],
    { upright: true, power, lane: finish, columns: 24 },
  )
  const y = h * 0.069
  const z = depthFace + 0.023
  if ((anatomy.eyes ?? 2) === 0) {
    hub(c, mask, brass, [0, y, z - 0.021], w * 0.458, 0.042)
    hub(c, mask, plate, [0, y, z], w * 0.388, 0.062)
    c.brooch(mask, 0, y, z + 0.035, w * 0.194)
  } else {
    for (const s of halves) {
      const x = s * w * 0.416
      const r = w * (round ? 0.313 : 0.26)
      orb(mask, plate, x, y, z - 0.041, r * 1.45, r * 1.41, 0.054)
      ring(mask, brass, x, y, z - 0.004, r * 1.142, 0.012)
      eye(mask, x, y, z, r, s * (cowl === 'porcelain' ? -0.143 : 0.108))
    }
  }
  for (const s of halves) {
    const x = s * w
    if (angular || cowl === 'valve' || cowl === 'shutter') {
      for (let j = 0; j < 3; j++)
        box(
          c,
          mask,
          j % 2 ? plate : brass,
          [s * (0.124 + j * 0.013), h * (0.491 + j * 0.149), depthFace * (0.803 - j * 0.143)],
          [w * 0.918, 0.037, 0.048],
          s * (0.103 + j * 0.04),
        )
    } else if (cowl === 'porcelain' || round) {
      sweep(
        mask,
        brass,
        [
          [x * 0.098, h * 0.391, z - 0.023],
          [x * 0.451, h * 0.574, z - 0.089],
          [x * 0.924, h * 0.471, 0.087],
        ],
        [0.004, 0.012, 0.002],
      )
      orb(mask, plate, x * 0.546, -h * 0.286, depthFace * 0.896, 0.018, 0.012, 0.014)
    } else if (cowl === 'tusk') {
      spine(mask, bone, [x * 0.581, -0.199, 0.128], [x, -0.102, 0.242], [x * 1.246, 0.068, 0.258], 0.056)
    } else if (cowl === 'cage' || cowl === 'vessel') {
      sweep(
        mask,
        cowl === 'cage' ? brass : plate,
        [
          [x * 0.57, -h * 0.495, 0.115],
          [x * 1.133, -h * 0.123, 0.065],
          [x * 1.151, h * 0.449, -0.013],
          [x * 0.516, h * 0.831, -0.036],
        ],
        [0.026, 0.03, 0.021, 0.017],
      )
    }
    if (cowl === 'gauge' || cowl === 'valve' || orbHead)
      hub(c, mask, brass, [x * 0.931, 0, 0.043], 0.092, 0.133)
    if (cowl === 'cloth')
      for (let j = 0; j < 5; j++)
        box(
          c,
          mask,
          bone,
          [x * 0.647, -0.14 + j * 0.077, 0.196],
          [0.091, 0.015, 0.013],
          s * (j % 2 ? 0.32 : -0.32),
        )
    if (cowl === 'crystal' || cowl === 'paper')
      c.jewel(mask, cowl === 'paper' ? bone : hide, x * 0.91, h * 0.591, 0, 0.113, 0.296, -s * 0.687)
  }
  const jaw = joint(mask, 0, -h * 0.477, depthFace * 0.887)
  jaw.name = 'Reed'
  orb(jaw, black, 0, 0, 0, w * 0.397, h * 0.157, 0.066)
  for (let j = -2; j <= 2; j++) {
    const x = j * w * 0.139
    box(c, jaw, brass, [x, 0, 0.059], [0.013, h * (0.293 - 0.052 * Math.abs(j)), 0.017])
  }
  if (cowl === 'vessel' || cowl === 'valve')
    for (const s of halves) {
      sweep(
        mask,
        plate,
        [
          [s * 0.113, -0.137, 0.181],
          [s * 0.257, -0.271, 0.164],
          [s * 0.341, -0.284, -0.085],
          [s * 0.181, -0.168, -0.183],
        ],
        [0.04, 0.046, 0.03, 0.042],
      )
    }
  moves.push((time, b) => {
    jaw.position.y = -h * 0.477 - 0.043 * pose.feeding * (1 + sin(time * 8.15)) - 0.027 * pose.agitated
    jaw.rotation.x = -0.114 * b - 0.296 * pose.feeding
  })
  return joint(jaw, 0, 0, 0.073)
}

export function effigy(c) {
  const {
    family,
    anatomy,
    body,
    kind,
    shape: { radius: r, depth: d, rise: h, lane, weight },
    black,
    plate,
    hide,
    brass,
    pose,
    moves,
    joint,
    orb,
  } = c
  const base = joint(body, 0, 1.05, 0)
  base.name = 'Chassis:' + kind
  // This bearing has a fixed axle at every leg root. The upper housing
  // leans about it. Breathing never stretches a gear or a hinge.
  hub(c, body, plate, [0, 0.991, 0], 0.46, 0.176, 0)
  hub(c, body, brass, [0, 0.918, 0], 0.465, 0.041, 0)
  pinions(c)
  loft(
    c,
    base,
    hide,
    [
      [-0.346, 0, 0],
      [-0.239, r * 0.72, d * 0.767],
      [-0.101, r * 0.978, d * 0.912],
      [h * 0.423, r, d],
      [h * 0.752, r * 0.739, d * 0.769],
      [h * 0.96, r * 0.481, d * 0.582, d * 0.245],
      [h + 0.037, 0, 0, d * 0.414],
    ],
    { upright: true, power: weight, lane, columns: 24 },
  )
  orb(base, black, 0, h * 0.771, d * 0.589, 0.194, 0.162, 0.214)
  if ((anatomy.arms ?? 2) > 0) for (const side of halves) handle(c, base, side)
  cable(c, base)
  if (family.startsWith('BIO-')) engine(c, base)
  else relic(c, base)
  moves.push((time, b) => {
    base.rotation.x = 0.066 * b + 0.154 * pose.feeding - 0.059 * pose.playing + 0.084 * pose.sleeping
    base.rotation.y = 0.076 * sin(time * 0.89) + 0.169 * pose.patrolling * sin(time * 2.132)
    base.rotation.z = 0.047 * sin(time * 1.78) + 0.103 * pose.friendly
  })
  return visor(c, base)
}
