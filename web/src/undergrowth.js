import * as T from 'three'
import { loft } from './morphology.js'
import { bark, skin, leaf, lichen } from './botany.js'
import { canopy } from './grove.js'
import { mycelium } from './mycelium.js'
const { sin, cos, PI } = Math
const halves = [-1, 1]
const stem = (width, depth, neck, chin, reach, grip, roots, finish) => ({
  width,
  depth,
  neck,
  chin,
  reach,
  grip,
  roots,
  finish,
  botanical: true,
})

export const wilds = {
  'FON-1': [
    'colony',
    0x875482,
    0x443253,
    0xf1c6ff,
    stem(0.392, 0.316, 0.291, 0.221, 0.742, 'wick', 19, skin),
  ],
  'FON-2': ['bolete', 0xbc6844, 0x533537, 0xfbe185, stem(0.267, 0.293, 0.516, 0.293, 0.788, 'club', 9, skin)],
  'VEG-1': [
    'willow',
    0x736246,
    0x303923,
    0xdafb8c,
    stem(0.316, 0.267, 0.494, 0.238, 0.857, 'twig', 13, bark),
  ],
  'VEG-2': [
    'flytrap',
    0x579248,
    0x47202c,
    0xfea845,
    stem(0.273, 0.271, 0.566, 0.317, 0.764, 'tooth', 11, skin),
  ],
  'FON-101': [
    'shepherd',
    0xa58063,
    0x423243,
    0xffdca1,
    stem(0.292, 0.261, 0.581, 0.218, 0.863, 'wick', 15, bark),
  ],
  'FON-102': [
    'cobalt',
    0x307b9a,
    0x212444,
    0x75fff1,
    stem(0.416, 0.286, 0.368, 0.273, 0.741, 'thread', 17, skin),
  ],
  'FON-103': [
    'lichen',
    0x858246,
    0x433e31,
    0xc0fa6d,
    stem(0.576, 0.431, 0.365, 0.309, 0.663, 'club', 10, lichen),
  ],
  'FON-104': [
    'moss',
    0x527046,
    0x2d3527,
    0xfde485,
    stem(0.479, 0.394, 0.387, 0.26, 0.731, 'twig', 8, lichen),
  ],
  'FON-105': [
    'toadstool',
    0x9c312e,
    0x4c2633,
    0xffd695,
    stem(0.263, 0.267, 0.539, 0.282, 0.711, 'thread', 14, skin),
  ],
  'FON-106': [
    'swarm',
    0x3e766a,
    0x282b48,
    0xb7ecf6,
    stem(0.223, 0.231, 0.261, 0.194, 0.692, 'wick', 23, skin),
  ],
  'VEG-101': [
    'briar',
    0x845341,
    0x402a31,
    0xff872a,
    stem(0.384, 0.281, 0.37, 0.242, 0.844, 'thorn', 13, bark),
  ],
  'VEG-103': [
    'mangrove',
    0x69634d,
    0x363233,
    0x73edce,
    stem(0.267, 0.291, 0.619, 0.228, 0.769, 'twig', 10, bark),
  ],
  'VEG-104': ['ivy', 0x50854b, 0x263936, 0x9affe5, stem(0.277, 0.225, 0.407, 0.209, 0.791, 'leaf', 19, bark)],
  'VEG-105': [
    'root',
    0x845d39,
    0x42352b,
    0xffb443,
    stem(0.539, 0.407, 0.426, 0.322, 0.813, 'club', 11, bark),
  ],
  'VEG-106': [
    'nectar',
    0x618753,
    0x493227,
    0xffbf57,
    stem(0.219, 0.237, 0.542, 0.213, 0.691, 'leaf', 14, skin),
  ],
}

function rhizomes(c, g) {
  const {
    kind,
    hide,
    plate,
    fire,
    sweep,
    orb,
    shape: { roots: n, width: w },
    joint,
    moves,
    pose,
  } = c
  const aerial = ['mangrove', 'root', 'moss', 'willow'].includes(kind)
  const fine = ['swarm', 'ivy', 'toadstool', 'cobalt', 'colony'].includes(kind)
  const braid = joint(g, 0, -0.071, 0)
  braid.name = 'Rhizomes'
  for (let j = 0; j < n; j++) {
    const a = (2 * PI * j) / n
    const radius = (aerial ? 0.736 : fine ? 0.479 : 0.602) * (0.758 + 0.297 * c.random())
    const l = 0.589 + 0.217 * c.random()
    const size = aerial ? 0.133 : fine ? 0.043 : 0.079
    const point = (level, y, turn = 0) => [radius * level * sin(a + turn), y, radius * level * cos(a + turn)]
    const tip = point(1.13, -l + 0.109, 0.241)
    const spine = [
      point((w * 0.333) / radius, 0.183),
      point(0.558, -0.074, 0.133),
      point(0.881, -l * 0.591, -0.097),
      point(0.951, -l, -0.037),
      tip,
    ]
    sweep(braid, j % 3 ? hide : plate, spine, [size, size * 1.173, size * 0.644, size * 0.339, 0.003])
    if (aerial || j % 3 === 0) {
      const end = point(1.138, -l + 0.193, -0.394)
      sweep(
        braid,
        plate,
        [spine[2], point(0.813, -l + 0.043, -0.196), end],
        [size * 0.587, size * 0.243, 0.004],
      )
      if (aerial) leaf(c, braid, j % 2 ? hide : plate, end, point(1.311, -l + 0.372, -0.417), 0.052, a * 0.14)
    }
    if (fine && j % 2) orb(braid, fire, ...spine[2], 0.019, 0.051, 0.021, a * 0.156, true)
  }
  c.flex(
    braid,
    'Current',
    (p) => {
      const x = p.x,
        f = T.MathUtils.smoothstep(-p.y, 0.116, 0.717)
      p.x += 0.103 * f * cos(p.z * 3.1)
      p.z += 0.104 * f * sin(x * 3.6)
    },
    (t, b) => 0.65 * sin(t * 1.857) + 0.212 * b,
  )
  moves.push((time, b) => {
    braid.rotation.y = 0.097 * b + 0.182 * pose.playing * sin(time * 2.7)
    braid.scale.y = 1 + 0.016 * b - 0.182 * pose.sleeping
  })
}

function tendril(c, g) {
  if (c.anatomy.tail !== 'tendril') return
  const {
    joint,
    hide,
    plate,
    fire,
    sweep,
    moves,
    pose,
    shape: { depth: d },
  } = c
  let last = g
  for (let j = 0; j < 4; j++) {
    const part = j === 0 ? joint(g, 0, 0.026, -d * 0.872) : joint(last, 0, 0, -0.166)
    part.name = 'Tail:' + j
    const r = 0.079 - j * 0.012
    sweep(
      part,
      j % 2 ? plate : hide,
      [
        [0, 0, 0.073],
        [0, 0.008, -0.028],
        [0, 0, -0.188],
      ],
      [r * 0.667, r, r * 0.796],
    )
    if (j === 3) c.orb(part, fire, 0, 0, -0.183, 0.031, 0.034, 0.054, 0, true)
    else leaf(c, part, hide, [0, 0, -0.116], [0.097, 0.209, -0.163], 0.081, j * 0.956)
    moves.push((t, b) => {
      part.rotation.y = 0.381 + 0.236 * sin(t * 1.766 - j * 0.571)
      part.rotation.x =
        (j ? 0.403 : -0.571) + 0.219 * cos(t * 2.19 - j * 0.623) + b * 0.077 + 0.092 * pose.agitated
    })
    last = part
  }
}

function branch(c, g, s, index) {
  const {
    shape: { width, reach, grip },
    joint,
    hide,
    plate,
    fire,
    bone,
    sweep,
    orb,
    moves,
    pose,
  } = c
  const arm = joint(g, s * width * 0.791, 0.136 - index * 0.216, 0.038 - index * 0.119)
  arm.name = 'Arm:' + s + ':' + index
  const len = reach * (index ? 0.82 : 1)
  const r = grip === 'club' ? 0.161 : grip === 'thread' ? 0.063 : 0.088
  const end = [s * len * 0.429, -0.247, len * 0.123]
  const fore = [[0, 0, 0], [s * len * 0.214, -0.036, 0], [s * len * 0.373, -0.116, 0.02], end]
  sweep(arm, hide, fore, [r * 1.092, r * 0.771, r * 0.637, r * 0.717])
  const wrist = joint(arm, ...end)
  const tip = [s * len * 0.17, -0.119, len * 0.408]
  sweep(
    wrist,
    plate,
    [[0, 0.054, 0], [s * len * 0.167, -0.106, 0.084], tip],
    [r * 0.78, r * 0.631, r * 0.554],
  )
  if (grip === 'club') {
    orb(wrist, hide, ...tip, 0.194, 0.164, 0.203)
    for (let j = 0; j < 7; j++) {
      const a = (PI * j) / 3.5
      const root = [tip[0] + 0.13 * sin(a), tip[1] + 0.131 * cos(a), tip[2] + 0.047]
      c.spine(
        wrist,
        plate,
        root,
        [root[0] * 1.17, root[1], root[2] + 0.117],
        [root[0] * 1.264, root[1], root[2] + 0.206],
        0.071,
      )
    }
  } else if (grip === 'leaf' || grip === 'tooth') {
    for (let j = -2; j <= 2; j++) {
      const target = [s * (len * 0.389 + j * 0.092), tip[1] + 0.161 + 0.079 * j, tip[2] + 0.217]
      leaf(c, wrist, j % 2 ? hide : plate, tip, target, 0.072, j * 0.317, grip === 'tooth')
      if (grip === 'tooth')
        c.spine(
          wrist,
          bone,
          [target[0] * 0.91, target[1] - 0.051, target[2] - 0.139],
          [target[0] * 0.966, target[1], target[2] - 0.085],
          target,
          0.023,
        )
    }
  } else {
    const n = grip === 'thread' ? 8 : 4
    for (let j = 0; j < n; j++) {
      const u = (j + 0.5) / n - 0.5
      const root = [tip[0] + s * (0.116 + 0.167 * u), tip[1] + 0.044 - 0.193 * u, tip[2] + 0.091]
      const end = [root[0] + s * 0.077, root[1] + 0.146, root[2] + 0.166 + 0.061 * cos(j)]
      const q = grip === 'thread' ? 0.017 : 0.033
      sweep(wrist, j % 2 ? hide : plate, [tip, root, end], [q, q * 0.67, 0.004])
      if (grip === 'wick' || grip === 'thread') orb(wrist, fire, ...end, 0.027, 0.039, 0.024, 0, true)
      if (grip === 'twig')
        leaf(c, wrist, hide, root, [root[0] + s * 0.222, root[1] - 0.074, root[2] + 0.144], 0.062, j * 0.632)
      if (grip === 'thorn')
        c.spine(
          wrist,
          bone,
          root,
          [root[0], root[1] - 0.11, root[2] + 0.013],
          [root[0], root[1] - 0.209, root[2] - 0.081],
          0.028,
        )
    }
  }
  moves.push((time, b) => {
    arm.rotation.z =
      s *
      (-index * 0.357 +
        0.113 * b +
        0.109 * cos(time * 1.98 + index * 0.547) +
        pose.playing * 0.276 * sin(time * 3.4 + s))
    arm.rotation.y = -s * (0.166 + 0.39 * pose.feeding - 0.216 * pose.sleeping)
    wrist.rotation.x = -0.14 * b - 0.266 * pose.feeding + 0.568 * pose.sleeping
    wrist.rotation.y = -s * (0.235 * pose.friendly + 0.19 * pose.feeding) + 0.136 * sin(time * 2.731 + index)
  })
}

function bud(c, g) {
  const {
    anatomy,
    kind,
    hide,
    plate,
    fire,
    bone,
    black,
    shape: { neck, depth, chin: w, finish },
    joint,
    gaze,
    eye,
    orb,
    sweep,
    moves,
    pose,
  } = c
  const head = joint(g, 0, neck, depth * 0.694)
  const hidden = anatomy.head === 'none'
  const h = w * (kind === 'nectar' ? 1.26 : hidden ? 0.851 : 1.027)
  const d = 0.221
  head.userData.crestMount = [0, h * 0.712 - 0.749, 0.006, 0.492]
  gaze(head)
  loft(
    c,
    head,
    hide,
    [
      [-d, 0.026, 0.057, -0.061],
      [-d * 0.526, w * 0.83, h * 0.839],
      [0.015, w, h],
      [0.143, w * 0.956, h * 0.821],
      [0.215, w * 0.471, h * 0.511, -0.028],
      [0.242, 0, 0.002, -0.027],
    ],
    { lane: finish, power: kind === 'lichen' ? 0.613 : 0.928, columns: 24 },
  )
  const eyes = anatomy.eyes ?? (kind === 'colony' || kind === 'swarm' ? 6 : 2)
  for (const s of halves) {
    if (!eyes) {
      const brow = [
        [s * 0.017, h * 0.398, d * 0.939],
        [s * w * 0.553, h * 0.19, d * 0.92],
        [s * w * 0.887, -h * 0.017, 0.131],
      ]
      sweep(head, plate, brow, [0.016, 0.031, 0.011])
      leaf(c, head, plate, brow[0], brow[2], 0.067, s * 0.312, false, -s * 0.057)
    } else {
      for (let j = 0; j < eyes / 2; j++) {
        const row = eyes === 2 ? 0 : j - 1
        const x = s * w * (0.432 + 0.116 * row)
        const y = h * (0.127 + 0.309 * row)
        const z = 0.236 - 0.011 * row * row
        const r = w * (eyes === 2 ? 0.324 : 0.211)
        orb(head, plate, x, y, z - 0.048, r * 1.41, r * 0.963, r * 0.981, s * 0.16)
        eye(head, x, y, z, r, s * (kind === 'flytrap' ? 0.213 : 0.121))
      }
    }
    const root = [s * w * 0.831, 0.016, 0.096]
    const end = [s * w * 1.278, h * 0.416, -0.167]
    if (finish === bark) {
      sweep(head, plate, [root, [s * w * 1.129, h * 0.227, 0], end], [0.049, 0.029, 0.008])
      leaf(c, head, hide, root, [s * w * 1.526, h * 0.278, 0.056], 0.074, s * 0.482, true)
    } else {
      for (let i = 0; i < 4; i++) {
        const a = h * (0.41 - i * 0.233)
        sweep(
          head,
          i % 2 ? hide : plate,
          [
            [s * w * 0.774, a, 0.092],
            [s * w * 1.041, a - 0.071, 0.036],
            [s * w * 0.979, a - 0.158, 0.005],
          ],
          [0.018, 0.027, 0.006],
        )
      }
    }
  }
  const predator = kind === 'flytrap'
  const tube = ['swarm', 'cobalt', 'colony', 'nectar'].includes(kind)
  const jaws = ['root', 'briar', 'lichen', 'moss'].includes(kind)
  const split = ['mangrove', 'willow', 'ivy'].includes(kind)
  const jaw = joint(head, 0, -h * (predator ? 0.904 : tube ? 0.832 : 0.748), 0.194)
  jaw.name = 'Corolla'
  const size = w * (predator ? 0.932 : tube ? 0.33 : jaws ? 0.68 : 0.482)
  orb(head, hide, 0, -h * (predator ? 0.764 : 0.53), 0.151, size * 0.986, predator ? 0.155 : 0.097, 0.091)
  orb(jaw, black, 0, 0, 0.032, size, predator ? 0.139 : 0.058, predator ? 0.153 : 0.071)
  for (const s of halves) {
    const lip = joint(jaw)
    lip.name = 'Mouth lobe:' + s
    const length = predator ? 0.196 : tube ? 0.054 : jaws ? 0.094 : 0.061
    for (let i = -1; i <= 1; i++) {
      const a = 0.431 * i
      sweep(
        lip,
        predator ? 0x9b443d : i === 1 ? hide : plate,
        [
          [-size, 0.002, 0],
          [-size * 0.513, s * length * 0.587, 0.06 + a * 0.073],
          [0, s * length * 0.633, 0.091 + a * 0.073],
          [size * 0.513, s * length * 0.587, 0.06 + a * 0.073],
          [size, 0.002, 0],
        ],
        [0.009, 0.021, tube ? 0.021 : 0.026, 0.021, 0.009],
      )
    }
    if (tube) {
      for (let j = 0; j < 4; j++) {
        const a = s * (0.25 + 0.213 * j)
        const base = [size * a, s * length * 0.447, 0.051]
        const p = [a * (size + 0.051), s * length * 0.686, 0.151]
        sweep(
          lip,
          j % 2 ? hide : plate,
          [base, p, [p[0] * 1.18, p[1] * 0.521, 0.207 - 0.012 * j]],
          [0.015, 0.009, 0.002],
        )
      }
    } else if (jaws) {
      for (let j = -4; j <= 4; j++) {
        const x = (size * j) / 5
        const l = 0.049 - 0.014 * Math.abs(j / 4)
        c.spine(
          lip,
          j % 3 ? bone : hide,
          [x, s * l, 0.117],
          [x * 0.962, s * l * 0.413, 0.147],
          [x * 0.91 + 0.008 * s, -s * 0.011, 0.156],
          0.013,
        )
      }
    } else if (!predator) {
      for (let j = 0; j < 3; j++) {
        const off = size * (0.35 + 0.281 * j)
        const base = [s * off, -0.027, 0.073]
        const tip = [s * (off + 0.083), -0.147 - 0.128 * cos(j), -0.081]
        if (split) leaf(c, lip, j === 1 ? 0x748147 : plate, base, tip, 0.041, s * 0.273)
        else
          sweep(
            lip,
            j === 1 ? bone : hide,
            [base, [s * (off + 0.047), -0.132, 0.067], tip],
            [0.024, 0.018, 0.003],
          )
      }
    }
    if (predator)
      for (let j = -6; j <= 6; j++) {
        const k = j / 7
        const x = size * k
        const y = s * (0.133 - 0.057 * k * k)
        c.spine(lip, bone, [x, y, 0.097], [x, y * 0.574, 0.167], [x + s * 0.011, y * 0.109, 0.166], 0.019)
      }
    moves.push((time, b) => {
      const open = (1 + sin(time * 7.451)) * 0.347 * pose.feeding + 0.216 * pose.agitated
      lip.rotation.x = -s * (0.074 * b + open * (tube && s > 0 ? 0.53 : 1))
      lip.position.y = s * 0.023 * open
    })
  }
  return { head, mouth: joint(jaw, 0, 0, predator ? 0.161 : jaws || tube ? 0.148 : 0.101) }
}

export function plant(c) {
  const {
    family,
    shape: { neck: h, width: w, depth: d, finish },
    kind,
    hide,
    plate,
    pose,
    anatomy,
    joint,
    sweep,
    moves,
  } = c
  const g = joint(c.body, 0, 1.065, 0)
  g.name = 'Trunk:' + kind
  const arbor = finish === bark
  loft(
    c,
    g,
    hide,
    [
      [-0.299, 0, 0, 0.013],
      [-0.213, w * 0.676, d * 0.694],
      [-0.086, w, d * 0.977],
      [0.097, w * 0.98, d],
      [0.226, w * 0.761, d * 0.703, 0.066, 0.028],
      [0.193 + h * 0.441, w * 0.468, d * 0.652, d * 0.244, 0.062],
      [h + 0.028, w * 0.341, d * 0.517, d * 0.527],
      [h + 0.096, 0, 0, d * 0.547],
    ],
    {
      upright: true,
      power: arbor ? 0.678 : 0.931,
      lane: finish,
      columns: 24,
      emboss: ([x, y, z], a, v) => {
        const rib = (arbor ? 0.089 : 0.043) * cos(8 * a + v * 4.738)
        return [x * (1 + rib), y, z * (1 + rib)]
      },
    },
  )
  for (let i = 0; i < 9; i++) {
    const a = (2 * PI * i) / 9
    const knot = (t, u, y) => [t * w * sin(a + u), y, t * d * cos(a + u)]
    sweep(
      g,
      i % 2 ? plate : hide,
      [
        knot(0.644, 0, -0.214),
        knot(0.983, 0.17, -0.017),
        knot(0.858, 0.316, 0.144),
        knot(0.427, 0.499, 0.235),
      ],
      [0.051, 0.044, 0.019, 0.003],
    )
  }
  rhizomes(c, g)
  tendril(c, g)
  for (const s of halves) for (let i = 0; i < (anatomy.arms ?? 2) / 2; i++) branch(c, g, s, i)
  const { head, mouth } = bud(c, g)
  if (family.startsWith('FON-')) mycelium(c, g, head)
  else canopy(c, g, head)
  moves.push((time, b) => {
    g.rotation.x = 0.066 * b + 0.149 * pose.feeding - 0.076 * pose.agitated
    g.rotation.z = 0.047 * sin(time * 1.337) + 0.167 * pose.sleeping
    g.scale.y = 1 + 0.039 * b + 0.088 * pose.playing - 0.114 * pose.sleeping
  })
  return mouth
}
