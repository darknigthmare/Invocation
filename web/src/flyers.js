import * as T from 'three'
import { loft, scute } from './morphology.js'
import { wings, feather } from './flight-feathers.js'
import { choroid } from './plumage.js'
import { markMembrane } from './subsurface.js'

const { PI, sin, cos, abs } = Math
const sides = [-1, 1]

export const flights = {
  'DLC05-A1': [
    'fallen',
    0x594749,
    0x211c28,
    0xff8844,
    { wing: 'feathers', rate: 3.164, width: 0.298, altitude: 1.524 },
  ],
  'DLC05-A6': [
    'cinder',
    0xab4e34,
    0x37232b,
    0xff611e,
    { wing: 'skin', rate: 4.381, width: 0.318, altitude: 1.352 },
  ],
  'DLC07-A5': [
    'seraph',
    0xc6ac83,
    0x614937,
    0xb7f8ff,
    { wing: 'feathers', rate: 3.677, width: 0.251, altitude: 1.568 },
  ],
  'DLC07-A6': [
    'fiend',
    0x71354d,
    0x271624,
    0xff5843,
    { wing: 'skin', rate: 4.725, width: 0.338, altitude: 1.511 },
  ],
  'INS-103': [
    'wasp',
    0x995135,
    0x30222b,
    0xffb345,
    { wing: 'gauze', rate: 14.71, width: 0.174, altitude: 1.469 },
  ],
  'INS-107': [
    'lantern',
    0x32776d,
    0x12283c,
    0x78ffd3,
    { wing: 'gauze', rate: 10.47, width: 0.194, altitude: 1.524 },
  ],
  'ONI-102': [
    'nightmare',
    0x6a4269,
    0x221b36,
    0xf5c772,
    { wing: 'gauze', rate: 4.97, width: 0.188, altitude: 1.607 },
  ],
}

function mantle(c, root) {
  const {
    kind,
    bone,
    plate,
    hide,
    fire,
    brass,
    shape: { width, wing },
    orb,
    spine,
    sweep,
    joint,
    moves,
    pose,
  } = c
  if (wing === 'feathers') {
    const relic = kind === 'fallen'
    loft(
      c,
      root,
      hide,
      [
        [-0.566, 0, 0, -0.077],
        [-0.482, 0.218, 0.14, -0.014],
        [-0.318, 0.177, 0.146],
        [-0.151, 0.184, 0.146],
        [0.048, width * 0.947, 0.211, 0.018],
        [0.165, width, 0.193],
        [0.23, 0.131, 0.117],
        [0.342, 0.114, 0.101, 0.041],
      ],
      { upright: true, power: 0.854 },
    )
    for (const s of sides) {
      for (let i = 0; i < 6; i++) {
        const y = 0.188 - i * 0.085,
          w = width * (0.922 - i * 0.042)
        scute(
          c,
          root,
          i % 3 ? plate : brass,
          [0.023 * s, y, 0.159],
          [w * s, y + 0.076, 0.013],
          0.095,
          0.071,
          s * 0.6,
        )
        sweep(
          root,
          brass,
          [
            [0, y - 0.137, 0.209 - i * 0.011],
            [s * w * 0.611, y - 0.063, 0.194 - i * 0.009],
            [s * w, y, 0.047],
          ],
          [0.018, 0.011, 0.014],
        )
      }
      for (let i = 0; i < 5; i++) {
        const x = s * (0.129 + 0.039 * i)
        feather(
          c,
          root,
          i % 2 ? plate : hide,
          [x * 0.31, 0.201, 0.102],
          [x * 1.527, 0.412 - 0.039 * i, 0.022 - i * 0.021],
          0.064,
          0.047 * s,
        )
      }
    }
    const cassock = c.panel(48, 14, (u, v) => {
      const a = PI * u * 2,
        r = 0.193 + 0.199 * v + 0.047 * sin(12 * a) * v
      return [
        r * cos(a),
        -0.314 - v * (0.63 - 0.162 * sin(a) + 0.082 * cos(a * 7)),
        0.814 * r * sin(a) - 0.209 * v * v,
      ]
    })
    c.bake(root, cassock, plate)
    for (let i = 0; i < 12; i++) {
      const a = (i / 6) * PI
      const strip = joint(root, 0.181 * cos(a), -0.321, 0.13 * sin(a))
      strip.name = 'Train:' + i
      const length = (relic ? 0.761 : 0.677) - 0.136 * sin(a) + 0.143 * cos(7 * a)
      const fabric = c.panel(8, 16, (u, v) => {
        const angle = a + 0.596 * (u - 0.5) * (1 + 0.641 * v)
        const r = 0.173 * v + v * 0.046 * cos(PI * u * 3)
        return [
          r * cos(a) + 0.182 * (cos(angle) - cos(a)),
          -length * v + 0.077 * v * v * cos(PI * 3 * u + i),
          r * sin(a) - 0.28 * v * v + 0.13 * (sin(angle) - sin(a)),
        ]
      })
      markMembrane(fabric)
      c.bake(strip, fabric, i % 3 === 0 ? plate : hide)
      const hem = (v) => [
        cos(a) * v * 0.138,
        -length * v + 0.077 * v * v * cos(i),
        sin(a) * v * 0.156 - 0.28 * v * v,
      ]
      sweep(
        strip,
        i % 3 === 0 ? brass : plate,
        [hem(0), hem(0.31), hem(0.671), hem(0.989)],
        [0.016, 0.008, 0.003],
      )
      moves.push((time, b) => {
        strip.rotation.x = 0.129 * sin(time * 2.52 + a) + 0.117 * b + 0.192 * pose.playing
        strip.rotation.z = 0.091 * cos(time * 1.609 + a) + 0.141 * pose.agitated
      })
    }
    c.jewel(root, brass, 0, 0.057, 0.206, 0.089, 0.144)
    c.jewel(root, fire, 0, 0.061, 0.24, 0.046, 0.09, 0.024, true)
  } else if (wing === 'skin') {
    const cinder = kind === 'cinder'
    const rows = cinder
      ? [
          [-0.684, 0, 0, -0.134],
          [-0.509, 0.174, 0.146, -0.076],
          [-0.187, 0.276, 0.218],
          [0.174, 0.332, 0.284, 0.047],
          [0.412, 0.261, 0.238, 0.042],
          [0.572, 0.105, 0.115, 0.134],
        ]
      : [
          [-0.639, 0.056, 0.071, -0.116],
          [-0.437, 0.211, 0.168],
          [-0.207, 0.182, 0.146],
          [0.044, 0.306, 0.23],
          [0.191, 0.352, 0.211, -0.009],
          [0.321, 0.127, 0.123, 0.064],
        ]
    loft(c, root, hide, rows, { upright: !cinder, power: 0.937 })
    if (cinder) {
      for (let i = 0; i < 11; i++) {
        const t = i / 10,
          z = 0.43 - 0.921 * t,
          y = 0.119 + 0.199 * sin(PI * (0.178 + 0.831 * t))
        spine(
          root,
          i % 3 ? plate : bone,
          [0, y - 0.103, z],
          [0, y + 0.031, z - 0.046],
          [0, y + 0.201 - 0.114 * t, z - 0.191],
          0.061,
        )
        for (const s of sides)
          scute(
            c,
            root,
            plate,
            [s * 0.116, y - 0.091, z + 0.136],
            [s * 0.243, y - 0.157, z - 0.119],
            0.078,
            0.076,
            s * -0.851,
          )
      }
    } else {
      for (let i = 0; i < 7; i++) {
        const y = 0.19 - 0.102 * i
        scute(
          c,
          root,
          i % 2 ? plate : hide,
          [0, y + 0.075, 0.159],
          [0, y - 0.166, 0.207 - 0.012 * i],
          0.221 - 0.014 * i,
          0.063,
        )
        orb(root, fire, 0, y, 0.225 - i * 0.008, 0.028, 0.041, 0.016, 0, true)
        for (const s of sides) {
          const x = s * (width - i * 0.02)
          scute(c, root, plate, [s * 0.061, y, 0.144], [x, y + 0.131, 0.026], 0.095, 0.08, s * 0.719)
          spine(
            root,
            i % 2 ? bone : plate,
            [x * 0.679, y, -0.021],
            [x, y + 0.036, -0.104],
            [x * 1.407, y + 0.113, -0.241],
            0.052,
          )
        }
      }
    }
    const last = cinder ? [0, 0.354, 0.731] : [0, 0.396, 0.211]
    sweep(
      root,
      hide,
      cinder ? [[0, 0, 0.261], [0, 0.099, 0.472], last] : [[0, 0, 0], [0, 0.217, 0.024], last],
      [0.232, 0.177, 0.119],
    )
  } else {
    const moth = kind === 'nightmare'
    loft(
      c,
      root,
      plate,
      [
        [-0.321, 0, 0, -0.127],
        [-0.204, 0.107, 0.116, -0.073],
        [0.003, width, 0.209],
        [0.128, width * 0.88, 0.183, 0.068],
        [0.243, 0.121, 0.136, 0.083],
        [0.278, 0, 0, 0.119],
      ],
      { upright: true },
    )
    for (let i = 0; i < 7; i++) {
      const y = 0.147 - 0.049 * i
      scute(
        c,
        root,
        i === 3 ? brass : hide,
        [0, y + 0.079, 0.151],
        [0, y - 0.064, 0.215 - i * 0.009],
        0.177 - 0.008 * i,
        0.036,
      )
    }
    if (moth) {
      // Soft collar of tapered hairs, grown in several opposing rings.
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 34; i++) {
          const a = (i / 17) * PI + j * 0.104,
            r = 0.139 + 0.013 * j,
            h = 0.105 + 0.078 * c.random()
          const spike = (v) => [
            (r + h * v) * cos(a),
            0.221 - 0.051 * j + 0.129 * v * (1 - j * 0.609),
            0.052 + (r + h * v) * sin(a),
          ]
          const g = c.panel(2, 4, (u, v) => {
            const p = spike(v)
            p[0] += (u - 0.5) * 0.064 * (1 - v)
            p[2] += 0.017 * cos(PI * (u - 0.5)) * (1 - v)
            return p
          })
          c.bake(root, g, j % 2 ? 0xa57468 : hide)
        }
    }
    if (kind === 'wasp')
      for (const s of sides) {
        for (let i = 0; i < 3; i++)
          scute(
            c,
            root,
            i % 2 ? brass : hide,
            [s * 0.061, 0.183, 0.087],
            [s * (0.263 - i * 0.019), 0.249 - i * 0.117, -0.201],
            0.068,
            0.053,
            s * 0.764,
          )
      }
  }
}

function tail(c, root) {
  const {
    kind,
    anatomy,
    shape: { wing, rate },
    pose,
    plate,
    hide,
    fire,
    bone,
    brass,
    joint,
    moves,
    orb,
    sweep,
    spine,
  } = c
  const insect = wing === 'gauze',
    angel = wing === 'feathers',
    wasp = kind === 'wasp'
  const tail = joint(
    root,
    0,
    angel ? -0.358 : kind === 'cinder' ? -0.057 : -0.223,
    kind === 'cinder' ? -0.431 : -0.117,
  )
  tail.name = 'Tail:0'
  if (insect) {
    const lantern = kind === 'lantern',
      moth = kind === 'nightmare'
    const w = wasp ? 0.163 : lantern ? 0.218 : 0.098
    const l = wasp ? 0.849 : lantern ? 0.714 : 0.597
    const centre = (t) => -0.366 * t + 0.161 * sin(PI * t * 1.54)
    loft(
      c,
      tail,
      plate,
      [
        [-l, 0, 0, centre(1)],
        [-0.866 * l, w * 0.632, w * 0.663, centre(0.866)],
        [-0.64 * l, w, w * 0.96, centre(0.64)],
        [-0.43 * l, w * 0.939, w * 0.889, centre(0.43)],
        [-0.214 * l, w * 0.517, w * 0.527, centre(0.214)],
        [-0.064 * l, 0.043, 0.041, centre(0.064)],
        [0.042, 0.059, 0.067, 0],
      ],
      { upright: true },
    )
    for (let i = 0; i < 8; i++) {
      const t = 0.278 + i * 0.079,
        r = (0.633 + 0.376 * sin(PI * (t - 0.217) * 1.327)) * w
      const band = c.panel(20, 6, (u, v) => {
        const h = t + 0.069 * v,
          a = u * 2 * PI
        const reach = r * (1 + 0.064 * sin(v * PI))
        return [cos(a) * reach, -h * l, centre(h) + reach * sin(a)]
      })
      const lit = lantern && i > 2 && i < 7
      c.bake(tail, band, lit ? fire : wasp && i % 2 === 0 ? brass : moth && i % 2 ? hide : plate, lit)
    }
    if (wasp)
      spine(
        tail,
        bone,
        [0, -0.899 * l, centre(0.9)],
        [0, -l - 0.061, centre(1)],
        [0, -l - 0.248, centre(1) + 0.161],
        0.034,
      )
    if (lantern)
      for (const s of sides)
        for (let i = 0; i < 6; i++) {
          const t = 0.276 + 0.089 * i
          orb(tail, plate, s * 0.162, -l * t, centre(t), 0.042, 0.049, 0.097)
        }
    moves.push((t) => {
      tail.rotation.x =
        -0.816 + 0.23 * sin(t * rate * 0.376) + 0.257 * pose.sleeping + (wasp ? -0.392 * pose.agitated : 0)
      tail.rotation.z = 0.123 * sin(t * 2.67) + 0.163 * pose.playing
    })
  } else {
    const arc = angel
      ? [
          [0, 0, 0],
          [0.016, -0.182, -0.104],
          [0.036, -0.381, -0.2],
        ]
      : [
          [0, 0.014, 0.026],
          [0.144, -0.256, -0.241],
          [0.332, -0.511, -0.48],
          [0.594, -0.728, -0.394],
          [0.783, -0.867, -0.053],
          [0.66, -0.934, 0.323],
        ]
    const path = sweep(
      tail,
      hide,
      arc,
      angel ? [0.078, 0.066, 0.032] : [0.168, 0.148, 0.098, 0.073, 0.043, 0.009],
    )
    if (!angel)
      for (let i = 0; i < 10; i++) {
        const p = path.getPointAt(0.08 + i * 0.087),
          r = 0.143 - i * 0.011
        spine(
          tail,
          plate,
          [p.x, p.y + r * 0.49, p.z],
          [p.x + 0.046, p.y + r * 0.926, p.z - 0.061],
          [p.x + 0.125, p.y + r * 1.42, p.z - 0.119],
          r * 0.528,
        )
        if (kind === 'cinder') orb(tail, fire, p.x, p.y + r, p.z, r * 0.244, 0.021, 0.022, 0, true)
      }
    moves.push((time, b) => {
      tail.rotation.y = 0.266 * sin(time * 1.785) + 0.167 * pose.playing
      tail.rotation.x = (angel ? 0 : -0.289) + 0.117 * b
      tail.scale.setScalar(!angel && c.enclosure() === 'hall' ? 0.697 : 1)
    })
  }
  const quills = anatomy.tail === 'feathered' || (angel && anatomy.tail !== 'spined')
  const foot = insect ? [0, -0.476, -0.331] : angel ? [0, -0.301, -0.18] : [0.663, -0.918, 0.223]
  const n = quills ? 4 : 1
  for (let i = -n; i <= n; i++) {
    const [x, y, z] = foot
    if (quills)
      feather(
        c,
        tail,
        i % 3 ? hide : bone,
        foot,
        [x + i * 0.084, y - (insect || angel ? 0.317 : 0.182) + 0.084 * cos(i * 3), z - 0.149],
        0.062,
        i * 0.014,
      )
    else
      spine(
        tail,
        brass,
        foot,
        [x + i * 0.047, y - 0.072, z + 0.044],
        [x + i * 0.091, y - 0.146, z + 0.125],
        0.024,
      )
  }
}

function limb(c, root, s, arm) {
  const {
    kind,
    shape: { wing, width, rate },
    pose,
    plate,
    hide,
    bone,
    brass,
    joint,
    moves,
    sweep,
    orb,
    spine,
  } = c
  const insect = wing === 'gauze',
    long = wing === 'feathers',
    wyrm = kind === 'cinder'
  const hip = joint(
    root,
    s * width * (arm ? 0.878 : 0.507),
    arm ? 0.127 : insect ? -0.151 : wyrm ? -0.097 : -0.371,
    arm ? (wyrm ? 0.287 : 0.051) : wyrm ? -0.291 : 0,
  )
  hip.name = (arm ? 'Arm:' : 'Leg:') + s
  const r = insect ? 0.032 : long ? 0.071 : arm ? 0.088 : 0.114
  const knee = [s * (arm ? 0.196 : 0.107), arm ? -0.29 : long ? -0.34 : -0.214, arm ? -0.041 : 0.174]
  const elbow = joint(hip, ...knee)
  elbow.name = (arm ? 'Elbow:' : 'Ankle:') + s
  const distal = [
    s * (arm ? 0.091 : 0.035),
    arm ? -0.191 : insect ? -0.294 : long ? -0.319 : -0.187,
    arm ? 0.243 : -0.111,
  ]
  const claw = joint(elbow, ...distal)
  claw.name = (arm ? 'Hand:' : 'Foot:') + s
  orb(hip, hide, 0, 0, 0, r * 1.371, r * 1.229, r * 1.489)
  sweep(
    hip,
    hide,
    [[0, 0, 0], [knee[0] * 0.71, knee[1] * 0.476, knee[2] * 0.631], knee],
    [r * 1.273, r * 1.095, r * 0.829],
  )
  orb(elbow, plate, 0, 0, 0, r * 1.165, r * 1.116, r * 1.218)
  sweep(
    elbow,
    plate,
    [[0, 0, 0], [distal[0], distal[1] * 0.357, distal[2] * 0.26], distal],
    [r * 0.899, r * 0.966, r * 0.589],
  )
  if (insect) {
    spine(elbow, brass, [0, 0, 0], [s * 0.071, 0.011, -0.053], [s * 0.127, -0.039, -0.149], 0.026)
    for (let j = 0; j < 4; j++) {
      const x = distal[0],
        y = (distal[1] * j) / 4,
        z = (distal[2] * j) / 4
      spine(
        elbow,
        plate,
        [x * 0.668, y, z],
        [x + 0.017 * s, y - 0.017, z + 0.012],
        [x + 0.047 * s, y - 0.043, z + 0.044],
        0.013,
      )
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const y = distal[1] * i * 0.231,
        z = distal[2] * i * 0.277
      scute(
        c,
        elbow,
        i % 2 ? hide : brass,
        [0, y + 0.024, z + 0.034],
        [s * 0.094, y - 0.144, z + 0.107],
        r * 0.888,
        r * 0.46,
        s * 0.43,
      )
    }
    if (arm) {
      for (let i = 0; i <= 4; i++)
        scute(
          c,
          hip,
          i % 2 ? plate : hide,
          [s * 0.011, 0.072, 0.089],
          [s * (0.164 + i * 0.033), 0.159 - 0.071 * i, -0.041],
          0.094,
          0.069,
          s * 0.84,
        )
    }
  }
  const fingers = insect ? 2 : long && arm ? 5 : 3
  const span = insect ? 0.052 : 0.097
  orb(claw, hide, 0, -0.041, 0.041, r * 1.139, r * 0.973, r * 1.117)
  for (let j = 0; j < fingers; j++) {
    const a = (2 * j) / (fingers - 1) - 1
    const x = a * span
    const points = [
      [x * 0.5, -0.039, 0.061],
      [x, -0.09, 0.131 - 0.038 * a * a],
      [x * 0.816, -0.148, 0.152 - 0.026 * a * a],
    ]
    sweep(claw, long ? brass : hide, points, [insect ? 0.013 : 0.027, insect ? 0.011 : 0.021, 0.009])
    const [u, v, w] = points[2]
    spine(
      claw,
      insect ? plate : bone,
      [u, v + 0.031, w],
      [u, v - 0.011, w + 0.021],
      [u * 0.821, v - 0.071, w - 0.006],
      insect ? 0.01 : 0.018,
    )
  }
  if (!arm && !insect) spine(claw, bone, [0, -0.041, 0.008], [0, -0.085, -0.094], [0, -0.167, -0.136], 0.026)
  moves.push((t, b) => {
    const cycle = t * rate * (insect ? 0.262 : 0.448) + s
    hip.rotation.x =
      (arm ? -0.281 : 0.346) + 0.163 * sin(cycle) + (arm ? -0.381 * pose.feeding : 0.347 * pose.sleeping)
    hip.rotation.z =
      s * ((arm ? 0.283 : 0.071) + 0.087 * b + (arm ? 0.326 * pose.playing : 0.148 * cos(cycle)))
    elbow.rotation.x = (arm ? (long ? -0.271 : -0.539) : 0.317) + 0.189 * cos(cycle) - 0.228 * pose.friendly
    claw.rotation.x = 0.187 * sin(cycle + 0.278) + 0.291 * pose.agitated
    claw.rotation.z = s * (0.096 + 0.196 * pose.playing)
  })
}

function mask(c, head) {
  const { kind, plate, hide, brass, bone, joint, moves, pose, sweep, spine, orb } = c
  const ivory = kind === 'seraph'
  loft(
    c,
    head,
    ivory ? bone : plate,
    [
      [-0.282, 0, 0, 0.147],
      [-0.194, 0.118, 0.089, 0.127],
      [-0.118, 0.169, 0.162, 0.061],
      [0.027, 0.212, 0.211, 0.014],
      [0.167, 0.183, 0.192, -0.008],
      [0.226, 0.114, 0.131, -0.029],
      [0.277, 0, 0, -0.063],
    ],
    {
      upright: true,
      power: 0.782,
      emboss: ([x, y, z]) => [x, y, z + 0.019 * sin(x * 69) * sin(y * 11) * Math.max(0, z)],
    },
  )
  const halo = joint(head, 0, 0.095, -0.287)
  halo.name = 'Aureole'
  for (let i = 0; i < 13; i++) {
    const a = (i / 6.5) * PI
    if (ivory || i % 4 !== 1) {
      const g = new T.TorusGeometry(0.426, 0.016, 7, 9, PI * 0.138).rotateZ(a)
      c.bake(halo, g, i % 3 === 0 ? bone : brass)
      const dir = (r) => [r * cos(a), r * sin(a), 0.024 * sin(i * 7)]
      c.spine(halo, brass, dir(0.368), dir(0.436), dir(0.484 + 0.072 * cos(i * 17)), 0.024)
    }
  }
  moves.push((time, b) => {
    halo.rotation.z = 0.127 * b + (ivory ? 0.099 : -0.134) * time
    halo.rotation.x = -0.174 + 0.078 * cos(time * 1.181)
  })
  for (const s of sides) {
    for (let i = 0; i < 5; i++) {
      const y = 0.141 - i * 0.047
      const x = 0.174
      feather(
        c,
        head,
        ivory ? hide : plate,
        [s * x, y, 0.023],
        [s * (0.289 + i * 0.036), y + 0.114 - i * 0.104, -0.158],
        0.052,
        -s * 0.039,
        !ivory,
      )
    }
    sweep(
      head,
      brass,
      [
        [0, 0.101, 0.207],
        [0.11 * s, 0.14, 0.202],
        [s * 0.206, 0.174, 0.071],
      ],
      [0.018, 0.021, 0.006],
    )
    scute(
      c,
      head,
      ivory ? brass : hide,
      [s * 0.176, -0.053, 0.154],
      [s * 0.041, -0.261, 0.197],
      0.046,
      0.044,
      s * 0.27,
    )
    for (let k = 0; k < 3; k++) {
      const y = -0.096 - 0.035 * k
      sweep(
        head,
        ivory ? plate : brass,
        [
          [s * 0.113, y, 0.172],
          [s * 0.077, y - 0.011, 0.216],
          [s * 0.043, y - 0.016, 0.232],
        ],
        [0.008, 0.009, 0.006],
      )
    }
    if (!ivory)
      for (let k = 0; k < 6; k++) {
        const a = 0.331 + k * 0.45
        const x = s * 0.127 + sin(a) * 0.081
        sweep(
          head,
          plate,
          [
            [x, 0.122, -0.09],
            [s * 0.23 + 0.094 * sin(a), -0.19, -0.156],
            [s * 0.18 + 0.144 * sin(a), -0.623 + 0.144 * sin(3 * a), -0.21],
          ],
          [0.039, 0.041, 0.002],
        )
      }
  }
  spine(head, brass, [0, 0.191, 0.144], [0, 0.042, 0.212], [0, -0.134, 0.289], 0.034)
}
function insectHead(c, head, w) {
  const { kind, moves, pose, plate, hide, bone, brass, sweep, spine, orb, joint } = c
  const moth = kind === 'nightmare'
  orb(head, hide, 0, 0.016, 0.009, w, 0.18, 0.19)
  for (const s of sides) {
    const feeler = joint(head, 0.079 * s, 0.136, 0.021)
    feeler.name = 'Antenna:' + s
    const points = [
      [0, 0, 0],
      [s * 0.069, 0.129, 0.054],
      [s * 0.264, 0.282, 0.129],
      [s * 0.426, 0.229, 0.173],
    ]
    sweep(feeler, plate, points, [0.027, 0.023, 0.013, 0.008])
    if (moth) {
      for (let j = 0; j < 17; j++) {
        const f = j / 16
        const base = [s * (0.066 + 0.292 * f), 0.132 + 0.132 * sin(f * 2.174), 0.059 + 0.102 * f]
        for (const d of sides)
          spine(
            feeler,
            j % 3 ? hide : bone,
            base,
            [base[0] + s * 0.03, base[1] + d * 0.043, base[2]],
            [base[0] + s * 0.085, base[1] + d * 0.084, base[2] - 0.019],
            0.01,
          )
      }
    } else
      orb(
        feeler,
        kind === 'wasp' ? brass : c.fire,
        ...points[3],
        0.019,
        0.032,
        0.02,
        s * 0.261,
        kind === 'lantern',
      )
    moves.push((t) => {
      feeler.rotation.z = s * (0.167 * sin(t * 3.145 + s) - 0.633 * pose.sleeping)
      feeler.rotation.y = s * (0.173 + 0.248 * cos(t * 2.217 + s))
    })
    // Tiled facets surround the one working cornea on each compound eye.
    const g = new T.SphereGeometry(1, 18, 14)
      .scale(0.114, 0.162, 0.131)
      .rotateZ(-s * 0.41)
      .translate(s * 0.144, 0.039, 0.092)
    c.bake(head, g, plate, false, choroid)
    scute(c, head, brass, [0, 0.062, 0.141], [s * 0.114, -0.142, 0.159], 0.047, 0.048, 0.613 * s)
  }
}
function dragonHead(c, head, w) {
  const { kind, plate, hide, bone, brass, fire, orb, spine, sweep } = c
  const devil = kind === 'fiend'
  loft(
    c,
    head,
    hide,
    [
      [-0.212, 0, 0],
      [-0.149, w * 0.702, 0.157, 0.041],
      [0, w, 0.186, 0.061],
      [0.203, 0.867 * w, 0.142, 0.043],
      [0.361, 0.136, 0.082, 0.026],
      [0.471, 0.11, 0.061, 0.009],
      [0.521, 0, 0, -0.014],
    ],
    { power: devil ? 0.681 : 0.761 },
  )
  for (const s of sides) {
    for (let i = 0; i < 5; i++) {
      const x = s * (0.111 + i * 0.029)
      const last = [s * (devil ? 0.596 : 0.416), 0.619 - i * 0.169, -0.208 - i * 0.113]
      sweep(
        head,
        i === 0 ? bone : i % 2 ? plate : hide,
        [
          [x, 0.167 - i * 0.023, -0.067],
          [s * (0.314 + 0.016 * i), 0.247 - i * 0.121, -0.298],
          [s * (0.457 + 0.013 * i), 0.436 - i * 0.162, -0.39],
          last,
        ],
        [0.084, 0.057, 0.024, 0.002],
      )
      scute(
        c,
        head,
        i % 3 ? plate : brass,
        [s * 0.113, 0.117 - i * 0.041, 0.031],
        [s * 0.352, 0.196 - i * 0.076, -0.206],
        0.071,
        0.058,
        s * 0.847,
      )
    }
    for (let i = 0; i < 7; i++) {
      const z = 0.207 + i * 0.038,
        x = (0.182 - 0.011 * i) * s
      spine(
        head,
        bone,
        [x, -0.011, z],
        [x, -0.058, z],
        [0.877 * x, -0.112 - 0.058 * (i % 4 === 0), z - 0.027],
        0.017,
      )
    }
    orb(head, plate, s * 0.064, 0.051, 0.435, 0.024, 0.019, 0.035, -s * 0.61)
    if (!devil) orb(head, fire, s * 0.067, 0.057, 0.452, 0.011, 0.014, 0.014, 0, true)
  }
}

function face(c, root) {
  const {
    kind,
    anatomy,
    shape: { wing },
    hide,
    plate,
    bone,
    brass,
    gaze,
    eye,
    orb,
    joint,
    sweep,
    spine,
    pose,
    moves,
  } = c
  const angel = wing === 'feathers',
    insect = wing === 'gauze',
    dragon = wing === 'skin'
  const cinder = kind === 'cinder'
  const head = joint(
    root,
    0,
    cinder ? 0.354 : dragon ? 0.396 : angel ? 0.454 : 0.246,
    cinder ? 0.731 : dragon ? 0.211 : angel ? 0.083 : 0.191,
  )
  head.userData.crestMount = [0, 0.111, -0.037, angel ? 0.472 : 0.644]
  gaze(head)
  const w = dragon ? 0.239 : angel ? 0.208 : 0.173
  if (angel) mask(c, head)
  if (insect) insectHead(c, head, w)
  if (dragon) dragonHead(c, head, w)
  for (const s of sides) {
    const x = (angel ? 0.094 : dragon ? 0.157 : 0.148) * s,
      y = angel ? 0.061 : dragon ? 0.154 : 0.057,
      z = angel ? 0.214 : dragon ? 0.226 : 0.219
    const size = angel ? 0.059 : dragon ? 0.082 : 0.073
    if (dragon) orb(head, hide, x, y - 0.021, z - 0.034, 0.102, 0.097, 0.097)
    eye(head, x, y, z + size * 0.341, size, s * (angel ? 0.119 : 0.327))
    sweep(
      head,
      angel ? brass : plate,
      [
        [x - 0.904 * size, y + 0.027, z],
        [x, y + size * 0.819, z + 0.021],
        [x + size * 0.953, y + 0.034, z],
      ],
      [0.018, 0.021, 0.01],
    )
    if (anatomy.eyes === 4) {
      const ax = s * (angel ? 0.057 : 0.077),
        ay = y + size * 1.053
      orb(head, plate, ax, ay, z - 0.014, 0.052, 0.054, 0.047)
      eye(head, ax, ay, z + 0.021, 0.032, s * 0.239)
    }
    if (anatomy.head === 'horned')
      spine(
        head,
        bone,
        [s * 0.114, 0.142, -0.043],
        [s * 0.166, 0.328, -0.173],
        [s * 0.292, 0.473, -0.129],
        0.059,
      )
  }
  const jaw = joint(head, 0, angel ? -0.157 : -0.074, 0.039)
  jaw.name = 'Jaw'
  const beak = anatomy.head === 'avian'
  if (beak || angel) {
    loft(
      c,
      head,
      angel ? brass : bone,
      [
        [0.114, 0.072, 0.077, -0.061],
        [0.231, 0.082, 0.051, -0.017],
        [0.321, 0.042, 0.054, -0.032],
        [0.346, 0, 0, -0.139],
      ],
      { power: 0.71 },
    )
    sweep(
      jaw,
      plate,
      [
        [0, 0, 0.053],
        [0, -0.023, 0.166],
        [0, -0.013, 0.29],
      ],
      [0.081, 0.059, 0.011],
    )
  } else if (dragon) {
    loft(c, jaw, hide, [
      [-0.093, 0, 0],
      [-0.037, 0.183, 0.091, -0.057],
      [0.166, 0.164, 0.079, -0.054],
      [0.361, 0.115, 0.041, -0.044],
      [0.435, 0.071, 0.036, -0.02],
      [0.467, 0, 0, -0.009],
    ])
    orb(jaw, 0x772638, 0, 0.006, 0.234, 0.129, 0.03, 0.203)
  } else if (kind === 'nightmare') {
    const path = []
    for (let j = 0; j <= 32; j++) {
      const a = j * 0.324,
        r = 0.139 - 0.0034 * j
      path.push([0.073 * sin(a * 0.33), -0.172 + r * cos(a), 0.21 + r * sin(a)])
    }
    sweep(jaw, brass, path, [0.022, 0.016, 0.009])
  } else
    for (const s of sides) {
      sweep(
        jaw,
        kind === 'wasp' ? plate : brass,
        [
          [s * 0.069, 0, 0.056],
          [s * 0.136, -0.066, 0.173],
          [s * 0.093, -0.141, 0.249],
          [0, -0.136, 0.273],
        ],
        [0.051, 0.042, 0.031, 0.004],
      )
    }
  moves.push((time, b) => {
    jaw.rotation.x =
      0.066 + 0.022 * b + (0.394 * pose.feeding + 0.132 * pose.agitated) * (0.53 + 0.47 * sin(8.13 * time))
  })
  return joint(jaw, 0, -0.034, beak || angel ? 0.26 : dragon ? 0.437 : 0.217)
}
export function flyer(c) {
  const {
    body,
    shape: { rate, altitude },
    joint,
    moves,
    anatomy,
    pose,
  } = c
  const root = joint(body, 0, altitude, 0)
  root.name = 'Flight:' + c.kind
  mantle(c, root)
  tail(c, root)
  for (const s of sides) {
    if (anatomy.arms !== 0) limb(c, root, s, true)
    if (anatomy.legs !== 0) limb(c, root, s, false)
    wings(c, root, s)
    if ((anatomy.wings ?? (c.kind === 'nightmare' || c.kind === 'wasp' ? 4 : 2)) === 4)
      wings(c, root, s, true)
  }
  moves.push((t, b) => {
    const pulse = sin(t * rate - 0.53)
    root.position.y = altitude - 0.052 * pulse * (1 - 0.79 * pose.sleeping) + 0.039 * b
    root.rotation.x = 0.024 * pulse + 0.107 * pose.feeding - 0.116 * pose.friendly
    root.rotation.z = 0.074 * sin(t * 1.123) + 0.137 * pose.playing * cos(t * 2.774)
  })
  return face(c, root)
}
