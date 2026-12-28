import * as T from 'three'
import { loft, scute } from './morphology.js'
import { markMembrane } from './subsurface.js'
import { carapace } from './elytra.js'

const { PI, sin, cos, abs } = Math
const sides = [-1, 1]
const { lerp } = T.MathUtils
// Hip level, stance half width, knee height, abdomen half width and half
// length, neck elevation, feeding appendage and texture of the tibia.
const plan = (hip, width, knee, girth, length, neck, hand, limb) => ({
  hip,
  width,
  knee,
  girth,
  length,
  neck,
  hand,
  limb,
})
export const weavers = {
  'INS-101': [
    'mantis',
    0x69ab8d,
    0x23505b,
    0xcdff7c,
    plan(0.82, 1.097, 1.48, 0.303, 0.694, 0.764, 'sickle', 'glass'),
  ],
  'INS-102': [
    'scarab',
    0x337984,
    0x252641,
    0xffd165,
    plan(0.746, 1.32, 1.204, 0.578, 0.664, 0.236, 'palp', 'gold'),
  ],
  'INS-104': [
    'titan',
    0x925941,
    0x342936,
    0xff863b,
    plan(0.997, 1.359, 1.652, 0.625, 0.573, 0.381, 'mace', 'bone'),
  ],
  'INS-106': [
    'mason',
    0x944739,
    0x402130,
    0xffc749,
    plan(0.711, 1.229, 1.422, 0.41, 0.601, 0.233, 'tongs', 'joint'),
  ],
  'INS-108': [
    'twig',
    0x8c8754,
    0x454632,
    0xebd995,
    plan(1.047, 1.397, 1.786, 0.148, 0.783, 0.488, 'whip', 'leaf'),
  ],
  'INS-109': [
    'cicada',
    0x527a52,
    0x263336,
    0xffab33,
    plan(0.873, 1.247, 1.39, 0.384, 0.624, 0.261, 'palp', 'glass'),
  ],
  'INS-110': [
    'sphinx',
    0x93654d,
    0x392239,
    0xfa7ae3,
    plan(0.932, 1.229, 1.537, 0.494, 0.687, 0.391, 'claw', 'gold'),
  ],
  'ARA-102': [
    'basalt',
    0x564856,
    0x231e32,
    0xff6631,
    plan(0.603, 1.228, 1.049, 0.417, 0.591, 0.184, 'pincer', 'rock'),
  ],
  'ARA-103': [
    'horologist',
    0x91684b,
    0x443329,
    0x8cf5ff,
    plan(0.919, 1.264, 1.804, 0.531, 0.629, 0.192, 'tongs', 'joint'),
  ],
  'ARA-104': [
    'watcher',
    0x555778,
    0x242139,
    0xa0e8ff,
    plan(1.059, 1.422, 1.809, 0.581, 0.553, 0.286, 'mace', 'gold'),
  ],
  'ARA-105': [
    'spindle',
    0x719fba,
    0x324164,
    0xc3fffd,
    plan(0.896, 1.344, 1.699, 0.399, 0.652, 0.294, 'whip', 'glass'),
  ],
  'ARA-106': [
    'tarantula',
    0x64527a,
    0x272038,
    0xa1ffe6,
    plan(0.699, 1.297, 1.376, 0.642, 0.68, 0.193, 'claw', 'hair'),
  ],
  'ARA-107': [
    'sibyl',
    0x7164a0,
    0x302438,
    0xf3b5ff,
    plan(1.031, 1.297, 1.822, 0.441, 0.636, 0.336, 'palp', 'thread'),
  ],
  'ARA-108': [
    'solifuge',
    0xae754a,
    0x392631,
    0xffc38e,
    plan(0.621, 1.262, 1.112, 0.377, 0.61, 0.173, 'sickle', 'hair'),
  ],
  'ARA-109': [
    'mite',
    0x856255,
    0x432331,
    0xee5332,
    plan(0.836, 1.156, 1.316, 0.784, 0.733, 0.119, 'palp', 'bone'),
  ],
  'ARA-110': [
    'warden',
    0x33756a,
    0x183342,
    0x87edb2,
    plan(0.761, 1.197, 1.346, 0.465, 0.576, 0.187, 'pincer', 'bone'),
  ],
  'MIN-103': [
    'fluorite',
    0x8e66c1,
    0x353363,
    0x76ffbb,
    plan(0.86, 1.284, 1.62, 0.531, 0.588, 0.219, 'claw', 'rock'),
  ],
}

function legsFor(c) {
  const {
    kind,
    body,
    joint,
    sweep,
    orb,
    spine,
    stilt,
    hide,
    plate,
    brass,
    bone,
    fire,
    bake,
    shape: { hip, width, knee, limb, girth },
  } = c
  const muscle = {
    rock: 0.097,
    hair: 0.116,
    bone: 0.126,
    gold: 0.092,
    glass: 0.061,
    thread: 0.048,
    leaf: 0.039,
    joint: 0.083,
  }[limb]
  const fine = limb === 'leaf' || limb === 'thread' || kind === 'mantis'
  for (const s of sides)
    for (let i = 0; i < 4; i++) {
      const u = i / 3,
        forward = 1 - 2 * u
      const front = 0.374 * forward
      const reach = width * (0.986 - 0.137 * forward * forward)
      const origin = [s * Math.min(0.255, girth * 0.66), hip + 0.034 * cos(i), front]
      const bend = [s * reach * 0.716, knee + 0.116 * cos(i + 1), 0.719 * forward]
      const foot = [s * reach, 0.019, forward * (fine ? 0.996 : 0.946) + 0.032 * sin(i * 3)]
      const leg = joint(body)
      joint(leg, ...origin).name = 'Leg:' + s + ':' + i
      stilt(leg, { origin, knee: bend, tip: foot, offset: (i % 2 ^ (s < 0 ? 1 : 0)) * PI + 0.144 * i })
      const part = (p, q, t) => p.map((v, k) => lerp(v, q[k], t))
      const thigh = [origin, part(origin, bend, 0.266), part(origin, bend, 0.768), bend]
      thigh[1][0] += s * 0.067
      thigh[2][1] += 0.083
      const shin = [bend, part(bend, foot, 0.273), part(bend, foot, 0.763), foot]
      shin[2][0] += s * 0.064
      // Two tangent curves share a hard patella. A separate terminal pad is
      // weighted to the ankle, keeping the claws off the stone in mid-stride.
      const femur = sweep(leg, hide, thigh, [muscle * 1.204, muscle * 1.109, muscle * 0.846, muscle * 0.882])
      const tibia = sweep(leg, plate, shin, [muscle * 0.868, muscle * 0.794, muscle * 0.471, 0.009])
      orb(leg, hide, ...bend, muscle * 1.27, muscle * 1.217, muscle * 1.307)
      orb(leg, plate, ...foot, 0.034, 0.017, 0.041)
      for (const delta of [-1, 1]) {
        const x = foot[0] + s * 0.026,
          z = foot[2] + delta * 0.033
        spine(leg, bone, foot, [x, 0.036, z], [x + 0.014 * s, 0.011, z + 0.021 * delta], 0.012)
      }
      const cuff = (path, u, r, color) => {
        const p = path.getPointAt(u),
          a = path.getTangentAt(u)
        const g = new T.TorusGeometry(r, r * 0.218, 5, 14)
        g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), a))
        bake(leg, g.translate(p.x, p.y, p.z), color)
      }
      if (limb === 'gold' || limb === 'joint') {
        for (const d of [0.317, 0.753]) cuff(femur, d, muscle * (1.131 - 0.277 * d), brass)
        for (const d of [0.126, 0.197, 0.543, 0.821]) cuff(tibia, d, muscle * (0.986 - 0.673 * d), brass)
        orb(leg, brass, bend[0] + muscle * s, bend[1], bend[2], 0.046, 0.072, 0.076)
        // Emissive studs ride the exact same knee bone used by the skin.
        orb(leg, fire, bend[0] + muscle * s * 1.41, bend[1], bend[2], 0.024, 0.036, 0.034, 0, true)
      } else if (limb === 'hair') {
        for (const [path, count] of [
          [femur, 41],
          [tibia, 62],
        ]) {
          for (let j = 0; j < count; j++) {
            const t = 0.112 + (0.806 * j) / count
            const a = j * 2.39996 + i
            const p = path.getPointAt(t),
              r = muscle * (path === tibia ? 1 - 0.734 * t : 1)
            const x = cos(a) * r,
              z = sin(a) * r
            const length = (kind === 'tarantula' ? 0.121 : 0.083) * (0.6 + c.random() * 0.457)
            const brush = c.panel(2, 3, (u, v) => [
              p.x + x + length * cos(a) * v + (u - 0.5) * 0.043 * (1 - v),
              p.y + v * length * (path === tibia ? -0.741 : 0.643),
              p.z + z + length * sin(a) * v,
            ])
            bake(leg, brush, j % 3 === 0 ? 0xad7c62 : hide)
          }
        }
        cuff(tibia, 0.211, muscle * 0.797, bone)
      } else if (limb === 'glass' || limb === 'leaf') {
        for (let j = 0; j < 3; j++) {
          const p = tibia.getPointAt(0.119 + j * 0.183)
          const leaf = c.panel(5, 9, (u, v) => [
            p.x + s * (0.137 + 0.059 * j) * v,
            p.y - 0.311 * v + 0.092 * sin(PI * v) * (2 * u - 1),
            p.z + 0.093 * v + 0.182 * (u - 0.5) * sin(PI * v),
          ])
          markMembrane(leaf)
          bake(leg, leaf, j === 2 ? plate : hide)
          spine(
            leg,
            kind === 'twig' ? 0xab9c63 : bone,
            p.toArray(),
            [p.x + s * 0.098, p.y - 0.133, p.z + 0.033],
            [p.x + s * (0.137 + 0.059 * j), p.y - 0.311, p.z + 0.093],
            0.014,
          )
        }
      } else if (limb === 'thread') {
        for (let j = 0; j < 5; j++)
          cuff(tibia, 0.1 + 0.134 * j, muscle * (1 - 0.101 * j), j % 2 ? hide : brass)
        spine(
          leg,
          bone,
          bend,
          [bend[0] + s * 0.033, bend[1] + 0.171, bend[2]],
          [bend[0] + s * 0.157, bend[1] + 0.266, bend[2] - 0.083],
          0.041,
        )
      } else {
        for (let j = 0; j < 5; j++) {
          const p = tibia.getPointAt(0.083 + j * 0.131)
          const tip = [p.x + s * (0.147 - 0.012 * j), p.y + 0.112 - 0.041 * j, p.z + 0.041]
          if (limb === 'rock') scute(c, leg, j % 2 ? hide : plate, p.toArray(), tip, 0.071, 0.091, s * 0.916)
          else
            spine(
              leg,
              kind === 'titan' ? bone : hide,
              p.toArray(),
              [p.x + s * 0.068, p.y + 0.043, p.z],
              tip,
              0.041,
            )
        }
      }
    }
}

function pedipalp(c, thorax, s) {
  const {
    shape: { hand },
    kind,
    hide,
    plate,
    brass,
    bone,
    orb,
    sweep,
    spine,
    joint,
    moves,
    pose,
  } = c
  const reach = hand === 'pincer' || hand === 'mace'
  const shoulder = joint(thorax, s * 0.244, -0.033, 0.286)
  shoulder.name = 'Arm:' + s
  const r = reach ? 0.102 : 0.066
  const elbow = joint(shoulder, s * 0.341, hand === 'sickle' ? 0.196 : -0.191, 0.264)
  elbow.name = 'Cubit:' + s
  const wrist = joint(elbow, s * 0.114, 0.041, 0.271)
  wrist.name = 'Wrist:' + s
  sweep(
    shoulder,
    hide,
    [[0, 0, 0], [0.184 * s, -0.022, 0.119], elbow.position.toArray()],
    [r * 1.269, r * 1.131, r],
  )
  orb(elbow, plate, 0, 0, 0, r * 1.167, r * 1.287, r * 1.201)
  sweep(
    elbow,
    hide,
    [[0, 0, 0], [0.092 * s, -0.044, 0.13], wrist.position.toArray()],
    [r * 0.824, r * 1.1, r * 0.761],
  )
  if (hand === 'pincer' || hand === 'tongs') {
    const movable = joint(wrist)
    movable.name = 'Finger:' + s
    sweep(
      wrist,
      hide,
      [
        [0, 0, 0],
        [s * 0.131, 0.046, 0.128],
        [s * 0.148, 0.065, 0.336],
        [s * 0.084, 0.077, 0.467],
        [0, 0.089, 0.492],
      ],
      [r, 1.39 * r, 0.828 * r, 0.037, 0.006],
    )
    sweep(
      movable,
      plate,
      [
        [0, 0, 0],
        [-s * 0.044, 0.043, 0.144],
        [-s * 0.074, 0.076, 0.336],
        [0, 0.083, 0.46],
      ],
      [0.938 * r, r, 0.634 * r, 0.006],
    )
    for (let j = 0; j < 6; j++) {
      const z = 0.134 + 0.041 * j
      spine(wrist, bone, [s * 0.114, 0.051, z], [s * 0.067, 0.049, z], [s * 0.042, 0.058, z + 0.026], 0.017)
      spine(movable, bone, [-s * 0.048, 0.054, z], [0, 0.051, z], [s * 0.029, 0.061, z - 0.013], 0.016)
    }
    if (kind === 'warden')
      for (let j = 0; j < 4; j++)
        spine(
          wrist,
          brass,
          [s * 0.157, 0.063, 0.133 + j * 0.063],
          [s * 0.246, 0.089, 0.161 + j * 0.063],
          [s * 0.287, 0.094, 0.136 + j * 0.061],
          0.044,
        )
    moves.push((time) => {
      movable.rotation.y = -s * (0.203 + (0.121 + 0.136 * pose.feeding) * sin(4.81 * time + s * 0.411))
    })
  } else if (hand === 'sickle') {
    const blade = joint(wrist)
    blade.name = 'Sickle:' + s
    const edge = (u, v) => {
      const x = 0.223 * sin(PI * v) - 0.269 * v,
        y = 0.244 * sin(PI * v) - 0.281 * v * v
      return [s * (x + 0.021 * sin(u * PI) * sin(PI * v)), y - 0.168 * u * sin(v * PI) ** 0.816, 0.293 * v]
    }
    const g = c.panel(6, 23, edge)
    markMembrane(g)
    c.bake(blade, g, hide)
    sweep(
      blade,
      kind === 'mantis' ? bone : brass,
      Array.from({ length: 10 }, (_, i) => edge(0, i / 9)),
      [0.032, 0.023, 0.002],
    )
    for (let i = 0; i < 8; i++) {
      const p = edge(1, 0.129 + i * 0.096)
      spine(
        blade,
        bone,
        p,
        [p[0] - 0.038 * s, p[1] - 0.06, p[2]],
        [p[0] - 0.062 * s, p[1] - 0.127, p[2] - 0.02],
        0.023,
      )
    }
    moves.push((t) => {
      blade.rotation.x = 0.866 * pose.feeding + 0.157 * sin(t * 4 + s)
    })
  } else if (hand === 'mace') {
    orb(wrist, plate, 0, 0, 0.123, 0.192, 0.197, 0.221)
    for (let i = 0; i < 10; i++) {
      const a = (i / 5) * PI,
        x = cos(a),
        y = sin(a)
      spine(
        wrist,
        i % 3 ? hide : bone,
        [x * 0.102, y * 0.102, 0.159],
        [x * 0.175, y * 0.175, 0.241],
        [x * 0.203, y * 0.203, 0.396],
        0.043,
      )
    }
  } else {
    const count = hand === 'whip' ? 4 : hand === 'claw' ? 3 : 2
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1) - 0.5
      const end = [s * (-0.111 + u * 0.161), u * 0.227, hand === 'whip' ? 0.457 : 0.31 - u * u * 0.149]
      sweep(
        wrist,
        i % 2 ? plate : hide,
        [
          [0, 0, 0],
          [s * (0.058 + u * 0.104), 0.04 + u * 0.139, 0.138],
          [s * u * 0.181, 0.009 + u * 0.22, 0.219],
          end,
        ],
        [0.05, 0.037, 0.023, 0.004],
      )
      if (hand === 'palp') orb(wrist, brass, ...end, 0.032, 0.029, 0.041)
    }
  }
  moves.push((time, b) => {
    const a = time * 2.132 + s * 0.853
    shoulder.rotation.x = 0.076 * b - 0.116 * sin(a) - 0.116 * pose.feeding + 0.173 * pose.sleeping
    shoulder.rotation.y = s * (0.243 + 0.101 * sin(a) - 0.301 * pose.feeding + 0.133 * pose.agitated)
    elbow.rotation.x = -0.167 - 0.132 * cos(a) + 0.21 * pose.sleeping
    wrist.rotation.z = s * (0.257 * b + 0.46 * pose.friendly)
  })
}

function sting(c, base) {
  const {
    kind,
    anatomy,
    shape: { girth, length },
    plate,
    hide,
    fire,
    bone,
    brass,
    joint,
    moves,
    pose,
    sweep,
    orb,
  } = c
  if ((anatomy.tail ?? (kind === 'basalt' ? 'stinger' : 'none')) === 'none') return
  const scorpion = kind === 'basalt'
  const size = scorpion ? 1.196 : 0.841
  let parent = base
  // Successive joints bend forwards. The tip is carried over the carapace
  // by the same chain rather than tracing a second, disconnected orbit.
  for (let i = 0; i < 6; i++) {
    const h = (0.291 - 0.011 * i) * size
    const r = (0.139 - 0.013 * i) * size
    const segment = joint(parent, 0, i ? h + 0.011 * size : 0.114, i ? 0 : -length * 0.627)
    segment.name = 'Tail:' + i
    const cap = kind === 'fluorite' ? 0x7561c0 : i % 2 ? plate : hide
    orb(segment, cap, 0, h * 0.419, 0, r, h * 0.716, r * 0.996)
    c.spine(
      segment,
      bone,
      [0, h * 0.332, -r * 0.73],
      [0, h * 0.741, -r * 1.167],
      [0, h * 0.922, -r * 1.55],
      r * 0.209,
    )
    if (i === 5) {
      sweep(
        segment,
        brass,
        [
          [0, h * 0.48, 0],
          [0, h * 1.241, 0.047],
          [0, h * 1.413, 0.181],
          [0, h * 1.287, 0.351],
        ],
        [r, 0.069, 0.044, 0.001],
      )
      orb(segment, fire, 0, h * 1.016, 0.083, 0.045, 0.054, 0.04, 0, true)
    }
    moves.push((time, b) => {
      segment.rotation.x =
        (i === 0 ? -0.395 : 0.448) +
        0.04 * b +
        0.049 * cos(time * 2.381 - i * 0.43) +
        0.176 * pose.agitated -
        0.092 * pose.sleeping
      segment.rotation.z = 0.092 * sin(time * 1.701 - i * 0.35)
      if (!i) segment.scale.setScalar(c.enclosure() === 'hall' ? 0.763 : 1)
    })
    parent = segment
  }
}

function face(c, thorax) {
  const {
    shape: { neck, girth, limb },
    kind,
    hide,
    plate,
    brass,
    bone,
    fire,
    joint,
    moves,
    pose,
    orb,
    spine,
    sweep,
    eye,
    gaze,
    anatomy,
  } = c
  const thin = kind === 'twig' || kind === 'mantis'
  const flat = kind === 'mite' || kind === 'basalt'
  const w = thin ? (kind === 'mantis' ? 0.337 : 0.177) : Math.min(0.421, 0.179 + 0.378 * girth)
  const d = flat ? 0.27 : kind === 'solifuge' ? 0.278 : thin ? 0.241 : 0.334
  const neckStem = joint(thorax, 0, 0, 0.19)
  sweep(
    neckStem,
    hide,
    [
      [0, 0, 0],
      [0, neck * 0.433, 0.097],
      [0, neck, 0.236],
    ],
    [thin ? 0.137 : 0.226, thin ? 0.097 : 0.217, thin ? 0.119 : 0.198],
  )
  const head = joint(neckStem, 0, neck, 0.237)
  head.userData.crestMount = [0, -0.583, 0.166, 0.527]
  gaze(head)
  if (thin)
    moves.push((time, b) => {
      neckStem.rotation.z = 0.223 * sin(time * 1.487) + 0.137 * pose.friendly
      neckStem.rotation.x = 0.066 * b + 0.276 * pose.feeding
    })
  const h = flat ? 0.204 : thin ? 0.21 : 0.256
  loft(
    c,
    head,
    hide,
    [
      [-d * 0.684, 0, 0, 0.036],
      [-0.091, w * 0.854, h * 0.783],
      [0, w, h],
      [d * 0.546, w * 0.934, h * 0.947],
      [d * 0.878, w * 0.626, h * 0.533, -0.024],
      [d, 0.011, 0.014, -0.044],
    ],
    {
      power: limb === 'rock' ? 0.617 : 0.872,
      emboss: ([x, y, z]) => [x * (kind === 'mantis' ? 1 + (0.416 * y) / h : 1), y, z],
    },
  )
  const eyes = anatomy.eyes ?? (kind === 'cicada' || thin ? 2 : 8)
  for (const s of sides) {
    const count = eyes / 2
    for (let i = 0; i < count; i++) {
      const big = eyes === 2 && kind === 'mantis'
      const x = s * w * (count === 1 ? (big ? 0.854 : 0.534) : [0.356, 0.722, 0.305, 0.766][i])
      const y = h * [0.177, 0.286, 0.731, 0.813][i]
      const r =
        (count === 1 ? (big ? 0.133 : 0.092) : i === 0 ? 0.077 : i < 3 ? 0.054 : 0.041) *
        Math.min(1, w / 0.292)
      const z = d * [0.959, 0.719, 0.713, 0.472][i]
      orb(head, i % 2 ? hide : plate, x, y, z - 0.049, r * 1.433, r * 1.396, r * 1.179)
      eye(head, x, y, z + r * 0.368, r, s * (i === 0 ? 0.176 : 0.429))
      if (i === 0 || count === 1)
        sweep(
          head,
          anatomy.head === 'masked' ? brass : hide,
          [
            [x - s * r * 0.91, y + r * 0.681, z - 0.011],
            [x, y + r * 0.947, z + 0.012],
            [x + s * r * 1.263, y + r * 0.611, z - 0.071],
          ],
          [0.018, 0.027, 0.009],
        )
    }
    const jaw = joint(head, s * w * 0.377, -0.066, d * 0.57)
    jaw.name = 'Chelicera:' + s
    const bulk = kind === 'solifuge' || kind === 'mason' || kind === 'titan'
    const path = [
      [0, 0, 0],
      [s * 0.079, -0.102, 0.112],
      [s * 0.061, -0.237, 0.159],
      [-s * 0.044, -0.319, 0.193],
    ]
    if (kind === 'mite' || kind === 'cicada') {
      sweep(
        jaw,
        brass,
        [
          [0, 0, 0],
          [-s * 0.069, -0.138, 0.19],
          [-s * 0.105, -0.321, 0.291],
        ],
        [0.052, 0.031, 0.003],
      )
    } else {
      sweep(jaw, bulk ? plate : hide, path, [
        bulk ? 0.116 : 0.086,
        bulk ? 0.138 : 0.079,
        bulk ? 0.069 : 0.056,
        0.018,
      ])
      const end = path.at(-1)
      spine(
        jaw,
        kind === 'tarantula' ? 0xc06943 : bone,
        path[2],
        end,
        [end[0] - 0.102 * s, end[1] - 0.041, end[2] + 0.051],
        0.046,
      )
      for (let j = 0; j < (bulk ? 5 : 3); j++) {
        const y = -0.072 - j * 0.033,
          z = 0.139 + 0.012 * j
        spine(
          jaw,
          plate,
          [s * 0.042, y, z],
          [0, y - 0.017, z + 0.033],
          [-s * 0.07, y - 0.029, z + 0.059],
          0.022,
        )
      }
    }
    moves.push((time, b) => {
      jaw.rotation.x = -0.106 + 0.103 * b + 0.199 * pose.feeding * sin(time * 12)
      jaw.rotation.z = s * (0.198 + 0.116 * cos(time * 3.419) + 0.267 * pose.agitated - 0.237 * pose.feeding)
    })
    if (kind === 'twig' || kind === 'cicada' || kind === 'mantis' || kind === 'mason') {
      const antenna = joint(head, s * w * 0.52, h * 0.761, -0.011)
      antenna.name = 'Antenna:' + s
      const last = [s * 0.612, 0.626, 0.311]
      sweep(
        antenna,
        plate,
        [[0, 0, 0], [s * 0.114, 0.303, 0.054], [s * 0.361, 0.531, 0.119], last],
        [0.029, 0.023, 0.013, 0.004],
      )
      if (kind === 'mason') orb(antenna, brass, ...last, 0.026, 0.057, 0.032, -s * 0.938)
      moves.push((time) => {
        antenna.rotation.x = 0.248 * sin(time * 2.438 + s * 0.473) + 0.511 * pose.sleeping
        antenna.rotation.z = s * (0.139 + 0.103 * cos(time * 1.819 + s))
      })
    } else if (anatomy.head === 'masked' || limb === 'gold') {
      for (let j = 0; j < 4; j++)
        scute(
          c,
          head,
          j % 2 ? brass : plate,
          [s * w * 0.611, h * 0.169 - j * 0.066, 0.017],
          [s * w * 1.273, h * 0.622 - j * 0.141, -0.179],
          0.047,
          0.062,
          s * 0.519,
        )
    }
  }
  if (kind === 'scarab' || kind === 'watcher' || kind === 'titan') {
    sweep(
      head,
      kind === 'titan' ? bone : brass,
      [
        [0, 0.041, d * 0.841],
        [0, 0.192, d * 0.882],
        [0, 0.329, 0.297],
        [0, 0.511, 0.376],
      ],
      [0.051, 0.041, 0.023, 0.003],
    )
  } else if (kind === 'sibyl' || kind === 'spindle')
    c.jewel(head, fire, 0, h * 0.879, 0.131, 0.044, 0.105, 0, true)
  return joint(head, 0, -0.144, d + 0.033)
}

export function weaver(c) {
  const {
    body,
    shape: { hip, girth, length },
    anatomy,
    kind,
    hide,
    plate,
    joint,
    orb,
    moves,
    pose,
  } = c
  legsFor(c)
  const thorax = joint(body, 0, hip, 0.127)
  thorax.name = 'Thorax:' + kind
  const w = Math.min(0.413, 0.176 + girth * 0.463)
  orb(thorax, hide, 0, 0, 0, w, 0.274, 0.464)
  for (const s of sides)
    for (let i = 0; i < 4; i++) {
      const z = 0.24 - i * 0.249
      scute(
        c,
        thorax,
        plate,
        [s * w * 0.158, 0.146, z + 0.178],
        [s * w * 1.103, 0.198, z - 0.046],
        0.106,
        0.094,
        s * 0.431,
      )
    }
  if (anatomy.arms ?? 2) for (const s of sides) pedipalp(c, thorax, s)
  const base = joint(body, 0, hip + 0.164, -0.451)
  base.name = 'Abdomen:' + kind
  carapace(c, base)
  sting(c, base)
  moves.push((time, b) => {
    base.rotation.x = 0.17 + 0.143 * b - 0.119 * pose.sleeping + 0.111 * pose.agitated
    base.rotation.y = 0.097 * sin(time * 1.837) + 0.089 * pose.playing * sin(time * 4)
    base.scale.set(1 + 0.037 * b, 1 + 0.067 * b, 1)
    thorax.rotation.x = 0.026 * b + 0.149 * pose.feeding
  })
  return face(c, thorax)
}
