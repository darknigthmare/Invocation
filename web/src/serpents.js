import * as T from 'three'
import { loft, scute } from './morphology.js'
import { markMembrane } from './subsurface.js'
import { branchialHead } from './branchial-head.js'

const { PI, sin, cos, abs } = Math
const sides = [-1, 1]
const { lerp, smoothstep } = T.MathUtils

// Head height and shoulder width are independent. In particular a hermit
// crustacean can carry a massive cuirass on a tightly curled abdomen.
const bodyPlan = (atlas, chest, tail, limb, muzzle, beat, scales = false) => ({
  atlas,
  chest,
  tail,
  limb,
  muzzle,
  beat,
  scales,
})
export const swimmers = {
  'DLC02-A6': [
    'gorgon',
    0x5b826b,
    0x243b2c,
    0xccfc66,
    bodyPlan(1.953, 0.306, 'coil', 'claw', 'mask', 1.31, true),
  ],
  'DLC07-A1': [
    'lamia',
    0x966455,
    0x402537,
    0xff945f,
    bodyPlan(1.876, 0.323, 'rattle', 'hand', 'mask', 1.65, true),
  ],
  'AQU-101': ['siren', 0x35616b, 0x102536, 0x84eaf2, bodyPlan(1.827, 0.268, 'fluke', 'hand', 'mask', 1.92)],
  'AQU-102': ['reef', 0xca684e, 0x632638, 0xffc798, bodyPlan(1.668, 0.446, 'reef', 'maul', 'stone', 0.916)],
  'AQU-103': ['peat', 0x6d7546, 0x292f24, 0xe9f876, bodyPlan(1.586, 0.354, 'mud', 'web', 'toad', 1.09)],
  'AQU-104': ['medusa', 0x8770a9, 0x322c4b, 0xffbdec, bodyPlan(1.557, 0.335, 'jelly', 'whip', 'veil', 1.545)],
  'AQU-106': ['lagoon', 0x5eada5, 0x285e63, 0xffe6af, bodyPlan(1.924, 0.283, 'lyre', 'hand', 'mask', 1.112)],
  'AQU-107': ['eel', 0x326795, 0x191e42, 0x54f7f8, bodyPlan(1.741, 0.177, 'eel', 'fin', 'fangs', 2.76)],
  'AQU-108': [
    'relic',
    0xa35441,
    0x4a2d23,
    0xffb72b,
    bodyPlan(1.293, 0.521, 'shrimp', 'pincer', 'beak', 1.07),
  ],
  'AQU-109': ['newt', 0x459175, 0x233d44, 0xff876a, bodyPlan(1.675, 0.358, 'paddle', 'web', 'toad', 1.721)],
  'AQU-110': ['choir', 0x82649c, 0x3a3149, 0xffbf89, bodyPlan(1.824, 0.296, 'fan', 'fin', 'trumpet', 2.17)],
  'REP-103': [
    'astral',
    0x625294,
    0x201c46,
    0xcae1ff,
    bodyPlan(1.921, 0.234, 'coil', 'claw', 'fangs', 1.39, true),
  ],
  'REP-109': [
    'hydra',
    0x4d755d,
    0x15382d,
    0xe1ff86,
    bodyPlan(1.826, 0.318, 'mud', 'claw', 'fangs', 1.819, true),
  ],
  'ELE-109': ['plasma', 0x6b4691, 0x291946, 0xdf78ff, bodyPlan(2.013, 0.219, 'spark', 'whip', 'volt', 3.718)],
  'MIN-107': ['mica', 0x4c707d, 0x282f40, 0xffc887, bodyPlan(1.829, 0.244, 'slate', 'maul', 'stone', 0.69)],
  'DLC05-B5': [
    'furnace',
    0xae4934,
    0x372328,
    0xff5b18,
    bodyPlan(1.774, 0.286, 'slag', 'claw', 'fangs', 2.16, true),
  ],
}

export function fin(c, parent, color, width, height, profile) {
  const geo = c.panel(width, height, profile)
  markMembrane(geo)
  c.bake(parent, geo, color)
}

function spiral(c) {
  const {
    kind,
    body,
    joint,
    shape: { tail, chest, beat },
    hide,
    plate,
    fire,
    brass,
    bone,
    anatomy,
    sweep,
    bake,
    orb,
    flex,
    pose,
  } = c
  const trunk = joint(body)
  trunk.name = 'Coils:' + kind
  const fish = ['fluke', 'fan', 'lyre', 'eel', 'paddle'].includes(tail)
  const short = ['reef', 'shrimp', 'jelly'].includes(tail)
  const high = tail === 'spark' || tail === 'jelly'
  const centre = short ? 0.627 : 0.874,
    turn = short ? 1.062 : fish ? 0.851 : 1.381
  const start = tail === 'eel' ? 0.64 : fish ? 0.187 : short ? -0.429 : -0.461
  const r = short ? 0.727 : fish ? 0.862 : 1.017
  // The actual insertion is above the floor, just inside the soft belt.
  joint(trunk, 0, centre, -0.059).name = 'Caudal:0'
  const first = start - 2 * PI * turn
  const control = [
    [0, centre + 0.061, -0.053],
    [0, centre - 0.062, -0.064],
    [
      0.239 * r * cos(first - 0.71),
      lerp(centre, 0.38 + (high ? 0.195 : 0), 0.683),
      -0.239 * r * sin(first - 0.71),
    ],
  ]
  for (let i = 0; i <= 36; i++) {
    const u = i / 36,
      a = start + PI * 2 * (u - 1) * turn
    const radius = r * (0.398 + 0.602 * u)
    control.push([
      radius * cos(a),
      0.218 + 0.162 * (1 - u) ** 1.39 + (high ? 0.195 : 0) + 0.111 * u ** 7,
      -radius * sin(a),
    ])
  }
  const curve = new T.CatmullRomCurve3(control.map((p) => new T.Vector3(...p)))
  const steps = 112
  const basis = curve.computeFrenetFrames(steps, false)
  const barrel = short ? 0.209 : tail === 'eel' ? 0.129 : tail === 'slate' ? 0.161 : 0.179
  const girth = (t) =>
    lerp(Math.min(0.258, chest * 0.71), barrel, smoothstep(t, 0, 0.233)) *
    (1 - 0.982 * smoothstep(t, 0.602, 1)) *
    (0.306 + 0.694 * smoothstep(t, 0, 0.026))
  const sample = (t, phi, shift = 0) => {
    const i = Math.round(t * steps),
      r = girth(t) + shift
    return curve
      .getPointAt(t)
      .addScaledVector(basis.normals[i], sin(phi) * r)
      .addScaledVector(basis.binormals[i], cos(phi) * r)
  }
  // Repeat the scale chart by distance without leaking into the fin
  // tile. Coincident rings share the exact same moving silhouette.
  const courses = short ? 4 : 7
  for (let k = 0; k < courses; k++) {
    const skin = c.panel(18, steps / courses, (u, v) => {
      const t = (k + v) / courses
      const cut =
        (kind === 'relic' || kind === 'mica' ? -0.011 * cos(t * PI * 32) : 0.004 * cos(t * PI * 52)) *
        (1 - smoothstep(t, 0.89, 1))
      return sample(t, 2 * PI * u, cut).toArray()
    })
    bake(trunk, skin, hide)
  }
  const belt = Math.min(0.268, chest * 0.734)
  orb(trunk, hide, 0, centre - 0.067, -0.059, belt, 0.167, belt * 0.976)
  for (let i = 0; i < 11; i++) {
    const a = (PI * 2 * i) / 11
    const x = sin(a) * belt,
      z = cos(a) * belt
    scute(
      c,
      trunk,
      i % 2 ? hide : plate,
      [x * 0.797, centre + 0.073, z * 0.78 - 0.059],
      [x * 1.103, centre - 0.161, z * 1.082 - 0.059],
      belt * 0.407,
      0.033,
      -0.473 * sin(a),
    )
  }
  // The two orthogonal shape keys produce a travelling wave. The root
  // remains fixed and the wave never penetrates the bottom of the pool.
  for (let k = 0; k < 2; k++) {
    flex(
      trunk,
      k ? 'Surge' : 'Undertow',
      (p) => {
        const strength = smoothstep(Math.hypot(p.x, p.z), 0.14, 1.116)
        const phase = k * PI * 0.5 + Math.atan2(p.z, p.x) * 2.0 + p.y * 1.08
        const x = p.x
        p.x += 0.096 * strength * (p.z * cos(phase) + sin(phase) * 0.48)
        p.z -= 0.107 * strength * x * cos(phase)
        p.y += smoothstep(p.y, 0.018, 0.24) * 0.069 * strength * cos(phase - 0.69)
      },
      (time) => (0.609 + 0.291 * pose.playing - 0.434 * pose.sleeping) * sin(time * beat + k * PI * 0.5),
    )
  }
  if (fish) {
    // Flexible median fin, with a second web on the underside near the tip.
    const sail = (u, v) => {
      const t = 0.148 + 0.849 * u
      const p = curve.getPointAt(t)
      const w = sin(PI * u) ** 0.52
      const h = tail === 'eel' ? 0.139 : tail === 'paddle' ? 0.246 : 0.088
      return [p.x + 0.027 * sin(u * PI * 18) * v, p.y + girth(t) * 0.899 + v * h * w, p.z + 0.085 * v]
    }
    fin(c, trunk, plate, 64, 5, sail)
    for (let i = 0; i < 18; i++) {
      const u = (i + 1) / 19
      c.spine(trunk, hide, sail(u, 0), sail(u, 0.47), sail(u, 1.09), 0.014)
    }
    const end = curve.getPointAt(0.892)
    if (tail !== 'eel')
      for (const s of sides) {
        const longer = tail === 'lyre' || tail === 'fluke'
        const edge = (u, v) => {
          const scallop = 0.061 * sin(PI * u * 6) * u
          const length = (longer ? 0.441 : 0.301) - 0.073 * s + scallop
          return [
            end.x + 0.119 * v + 0.026 * sin(14 * u) * v,
            end.y + v * length * (1.139 - 0.669 * u),
            end.z + v * (u - 0.14) * s * 0.381,
          ]
        }
        fin(c, trunk, hide, 18, 8, edge)
        for (let i = 0; i <= 6; i++) {
          const u = i / 6
          c.spine(trunk, longer && i === 0 ? brass : plate, edge(u, 0), edge(u, 0.66), edge(u, 1.13), 0.017)
        }
      }
  } else if (tail === 'rattle') {
    for (let i = 0; i < 8; i++) {
      const p = curve.getPointAt(0.901 + 0.014 * i)
      orb(trunk, i % 2 ? brass : bone, p.x, p.y, p.z, 0.053, 0.069 - 0.004 * i, 0.066)
    }
  } else if (tail === 'jelly') {
    for (let i = 0; i < 12; i++) {
      const a = (i / 6) * PI,
        x = sin(a) * 0.444,
        z = cos(a) * 0.408
      const line = [
        [x * 0.6, 1.217, z * 0.57],
        [x, 0.756, z],
        [x + 0.117 * cos(a), 0.421, z + 0.127],
        [x + 0.235 * cos(a * 3), 0.119 + abs(sin(a)) * 0.163, z + 0.189],
      ]
      sweep(trunk, i % 2 ? plate : hide, line, [0.044, 0.039, 0.017, 0.007])
      orb(trunk, fire, ...line[3], 0.021, 0.038, 0.023, 0, true)
    }
  } else if (tail === 'spark') {
    for (const s of sides) {
      const track = (v) => sample(v, 2 * PI * v * 5 + s * 1.55, 0.019 + 0.036 * sin(58 * v)).toArray()
      sweep(
        trunk,
        fire,
        Array.from({ length: 64 }, (_, i) => track(i / 63)),
        [0.006, 0.013, 0.008],
        false,
        true,
      )
    }
  }
  const n = tail === 'slate' ? 28 : tail === 'shrimp' ? 14 : 22
  for (let i = 0; i < n; i++) {
    const t = 0.147 + (0.779 * i) / n,
      p = curve.getPointAt(t),
      a = girth(t)
    if (tail === 'shrimp' || tail === 'slate' || tail === 'slag') {
      const q = curve.getPointAt(t + 0.046)
      scute(
        c,
        trunk,
        i % 3 ? plate : brass,
        [p.x, p.y + a * 0.73, p.z],
        [q.x, q.y + a * 1.13, q.z],
        a * 1.18,
        a * 0.53,
      )
      if (tail === 'shrimp') orb(trunk, plate, p.x, p.y, p.z, a * 1.14, a * 1.028, a * 1.069)
    }
    if ((anatomy.tail === 'spined' || tail === 'mud' || tail === 'slag') && i % 2 === 0) {
      const h = 0.083 + 0.062 * sin(t * 4)
      c.spine(
        trunk,
        plate,
        [p.x, p.y + a * 0.73, p.z],
        [p.x, p.y + a + h * 0.54, p.z - 0.061],
        [p.x, p.y + a + h, p.z - 0.107],
        0.045,
      )
    }
    if (tail === 'eel' || tail === 'slag' || tail === 'spark' || tail === 'coil' || tail === 'lyre') {
      const v = sample(t, 0.32, a * 0.03)
      const d = tail === 'eel' ? 0.033 : 0.022
      orb(trunk, fire, v.x, v.y, v.z, d, d, d, 0, true)
    }
  }
  if (tail === 'reef') {
    for (let i = 0; i < 8; i++) {
      const p = curve.getPointAt(0.32 + 0.073 * i)
      reef(c, trunk, p.x, p.y + 0.121, p.z, i * 0.79, 0.39)
    }
  }
  if (kind === 'peat')
    for (let i = 0; i < 21; i++) {
      const p = curve.getPointAt(0.127 + i * 0.034)
      orb(trunk, i % 3 ? hide : plate, p.x, p.y + 0.116, p.z, 0.081, 0.087, 0.089)
    }
  return centre
}

function reef(c, mount, x, y, z, a, h) {
  const { cos, sin } = Math
  const twig = (f, t) => [
    x + cos(a) * (f * h * 0.42 + t * 0.134),
    y + f * h,
    z + sin(a) * (f * h * 0.42 + t * 0.134),
  ]
  c.sweep(
    mount,
    c.hide,
    [twig(0, 0), twig(0.49, -0.41), twig(0.76, 0.11), twig(1, 0)],
    [0.065, 0.044, 0.035, 0.021],
    true,
  )
  for (const s of [-1, 0, 1]) {
    const last = twig(1 - s * s * 0.102, s)
    if (s) c.sweep(mount, c.hide, [twig(0.27, -0.32), twig(0.57, s), last], [0.048, 0.033, 0.021])
    c.orb(mount, s ? c.bone : c.fire, ...last, 0.025, 0.026, 0.023, 0, !s)
  }
}

function shoulderArm(c, root, s) {
  const {
    kind,
    shape: { limb, chest: w, beat },
    joint,
    hide,
    plate,
    brass,
    bone,
    fire,
    orb,
    spine,
    sweep,
    moves,
    pose,
  } = c
  const arm = joint(root, w * 0.828 * s, -0.337, 0.014)
  arm.name = 'Arm:' + s
  const heavy = limb === 'maul' || limb === 'pincer'
  const r = heavy ? 0.146 : 0.083
  const elbow = joint(arm, s * (heavy ? 0.248 : 0.196), -0.262, 0.077)
  elbow.name = 'Elbow:' + s
  const wrist = joint(elbow, 0.016 * s, -0.172, 0.233)
  wrist.name = 'Wrist:' + s
  sweep(
    arm,
    hide,
    [[0, 0, 0], [0.117 * s, -0.133, 0.063], elbow.position.toArray()],
    [r * 1.221, r * 1.091, r * 0.938],
  )
  orb(arm, plate, 0, 0, 0, r * 1.24, r * 1.367, r * 1.332)
  orb(elbow, hide, 0, 0, 0, r, r, r)
  sweep(
    elbow,
    hide,
    [[0, 0, 0], [0.056 * s, -0.113, 0.081], wrist.position.toArray()],
    [r * 0.881, r * 1.148, r * 0.692],
  )
  if (heavy) {
    for (let j = 0; j < 4; j++) {
      const a = j / 3
      scute(
        c,
        arm,
        j % 2 ? plate : hide,
        [s * (0.053 + 0.091 * a), -0.046 - 0.097 * a, 0.079],
        [s * (0.268 + 0.121 * a), -0.183 * a, -0.089],
        0.074,
        0.108,
        0.61 * s,
      )
      scute(
        c,
        elbow,
        kind === 'mica' ? 0x618b92 : plate,
        [s * 0.058, -0.104 * a, 0.051 + 0.122 * a],
        [s * 0.227, -0.163 * a, 0.024 + 0.106 * a],
        0.076,
        0.05,
        s * 1.16,
      )
    }
  }
  if (limb === 'pincer') {
    const tooth = joint(wrist)
    tooth.name = 'Dactyl:' + s
    sweep(
      wrist,
      hide,
      [
        [0, 0, 0],
        [s * 0.076, 0.02, 0.107],
        [s * 0.083, 0.111, 0.227],
        [s * 0.037, 0.159, 0.349],
        [0, 0.138, 0.371],
      ],
      [0.118, 0.119, 0.086, 0.036, 0.004],
    )
    sweep(
      tooth,
      plate,
      [
        [0, 0, 0],
        [-s * 0.076, 0.014, 0.14],
        [-s * 0.081, 0.083, 0.301],
        [0, 0.128, 0.372],
      ],
      [0.099, 0.091, 0.053, 0.004],
    )
    for (let i = 0; i < 4; i++) {
      const z = 0.126 + i * 0.05,
        y = 0.017 + 0.024 * i
      spine(tooth, bone, [-s * 0.056, y, z], [-s * 0.006, y, z], [s * 0.026, y, z], 0.024)
    }
    moves.push((time) => {
      tooth.rotation.y = -s * (0.167 + 0.142 * sin(time * 4 + s) + 0.153 * pose.agitated)
    })
  } else if (limb === 'maul') {
    orb(wrist, plate, 0, 0, 0, 0.142, 0.159, 0.151)
    if (kind === 'reef') reef(c, wrist, s * 0.119, -0.012, 0, s * 0.276, 0.274)
    for (let i = -1; i <= 1; i++)
      scute(
        c,
        wrist,
        kind === 'mica' ? 0x98bcb6 : hide,
        [0.069 * i, 0.106, 0.066],
        [0.091 * i, -0.093, 0.218],
        0.069,
        0.054,
        0.33 * i,
      )
  } else if (limb === 'whip') {
    for (let i = -1; i <= 1; i++) {
      const z = 0.336 + 0.103 * cos(i * 4)
      sweep(
        wrist,
        i ? plate : hide,
        [
          [0, 0, 0],
          [s * 0.075, 0.093 * i, 0.09],
          [s * 0.226, 0.058 + 0.138 * i, 0.226],
          [s * 0.31, 0.104 + 0.183 * i, z],
        ],
        [0.046, 0.032, 0.018, 0.006],
      )
      orb(wrist, fire, s * 0.311, 0.106 + 0.183 * i, z, 0.014, 0.017, 0.013, 0, true)
    }
  } else {
    const paddle = limb === 'fin'
    const web = limb === 'web'
    const claw = limb === 'claw'
    orb(wrist, hide, 0, 0, 0.041, 0.092, 0.057, 0.091)
    const profile = (u, v) => {
      const j = u * 2 - 1,
        r = (paddle ? 0.412 : web ? 0.254 : 0.211) - j * j * 0.071
      return [
        s * j * (0.031 + (paddle ? 0.231 : 0.138) * v),
        -0.059 * v + 0.039 * sin(PI * v) + 0.023 * j,
        r * v + 0.045,
      ]
    }
    if (web || paddle) fin(c, wrist, web ? 0xcc8d65 : hide, 16, 6, profile)
    for (let i = 0; i <= 4; i++) {
      const u = i / 4,
        p = profile(u, 1)
      sweep(wrist, paddle ? plate : hide, [profile(u, 0), profile(u, 0.55), p], [0.032, 0.021, 0.014])
      if (web) orb(wrist, fire, ...p, 0.021, 0.015, 0.022)
      if (claw || limb === 'hand')
        spine(
          wrist,
          claw ? bone : brass,
          p,
          [p[0], p[1] - 0.016, p[2] + 0.021],
          [p[0], p[1] - 0.051, p[2] + 0.029],
          0.015,
        )
    }
  }
  moves.push((t, b) => {
    const cycle = t * beat + s * 0.96
    arm.rotation.z =
      s *
      (0.143 + 0.073 * b + 0.049 * cos(cycle) + pose.playing * 0.179 - (heavy ? 0.32 : 0.13) * pose.sleeping)
    arm.rotation.y = -s * (0.182 + 0.138 * sin(cycle) + 0.176 * pose.feeding)
    elbow.rotation.x = -0.267 - 0.402 * pose.feeding + 0.26 * pose.sleeping + 0.153 * cos(cycle + 0.85)
    wrist.rotation.z = s * (0.144 + 0.223 * sin(cycle + 1.6) + 0.4 * pose.friendly)
  })
}

function mantle(c, root, base) {
  const {
    shape: { atlas, chest: w, tail, beat, muzzle },
    kind,
    hide,
    plate,
    fire,
    brass,
    bone,
    joint,
    moves,
    pose,
    orb,
    spine,
    sweep,
    anatomy,
  } = c
  const depth = kind === 'relic' ? 0.356 : kind === 'eel' ? 0.164 : w * 0.729
  const humanoid = muzzle === 'mask'
  const low = base - atlas
  const apron = humanoid || kind === 'choir' || kind === 'newt'
  const tight = kind === 'eel' || kind === 'plasma' || kind === 'astral'
  const shoulder = atlas - base < 0.721 ? -0.246 : -0.352
  const waist = tight ? 0.81 : 0.613
  const shell = kind === 'relic' || kind === 'reef' || kind === 'medusa'
  loft(
    c,
    root,
    shell ? plate : hide,
    [
      [low - 0.218, 0, 0, -0.076],
      [low - 0.101, w * waist, depth * 0.76, -0.065],
      [low + 0.037, w * waist, depth * 0.844, -0.061],
      [lerp(low, shoulder, 0.516), w * (shell ? 0.91 : 0.759), depth * 0.917, -0.021, 0.031],
      [shoulder, w, depth, 0.006],
      [shoulder + 0.111, w * 0.936, depth * 0.862, 0.005],
      [-0.117, w * (shell ? 0.662 : 0.492), depth * 0.629, 0.04],
      [-0.016, w * 0.417, depth * 0.465, 0.082],
      [0.047, 0, 0, 0.09],
    ],
    { upright: true, power: kind === 'mica' ? 0.517 : 0.94, columns: 26 },
  )
  if (apron) {
    // Flexible lamellar bib. The doubled row at the collar is a real return
    // along the back of the pauldrons.
    for (let i = 0; i < 6; i++) {
      const a = i / 6,
        y = lerp(-0.216, low + 0.09, a)
      const reach = w * (0.987 - a * 0.441)
      for (const s of sides) {
        scute(
          c,
          root,
          i === 0 ? brass : i % 2 ? hide : plate,
          [0, y + 0.031, depth * 0.655],
          [s * reach, y - 0.11, depth * 0.151],
          0.102,
          0.067,
          s * 0.712,
        )
        sweep(
          root,
          i % 2 ? plate : brass,
          [
            [0, y - 0.089, depth * 1.047],
            [s * reach * 0.677, y - 0.041, depth * 0.766],
            [s * reach, y + 0.014, depth * 0.196],
          ],
          [0.012, 0.024, 0.009],
        )
      }
    }
    c.jewel(root, fire, 0, -0.354, depth + 0.029, 0.062, 0.107, 0, true)
  } else if (kind === 'relic') {
    // An open nautilus reliquary, contrasting with its jointed abdomen.
    const path = []
    for (let i = 0; i <= 44; i++) {
      const a = (i * PI) / 10,
        r = 0.041 + (0.297 * i) / 44
      path.push([cos(a) * r, -0.369 + sin(a) * r, depth * (1.013 - (0.31 * i) / 44)])
    }
    sweep(root, brass, path, [0.022, 0.052, 0.04])
    orb(root, fire, 0, -0.369, depth + 0.02, 0.076, 0.071, 0.074, 0, true)
    for (const s of sides)
      for (let i = 0; i < 5; i++) {
        const y = -0.119 - 0.123 * i
        scute(
          c,
          root,
          i % 2 ? hide : plate,
          [s * w * 0.429, y, 0.086],
          [s * (w + 0.184), y + 0.136 - 0.062 * i, -0.194],
          0.134,
          0.136,
          s * 0.918,
        )
      }
  } else if (kind === 'medusa') {
    const bell = joint(root, 0, -0.079, -0.04)
    bell.name = 'Swim bell'
    const edge = (u, v) => {
      const a = u * 2 * PI,
        r = 0.58 * sin(PI * 0.485 * v) * (1 + 0.081 * cos(a * 12) * v)
      return [r * cos(a), 0.289 - 0.802 * v + 0.057 * cos(12 * a) * v ** 3, r * sin(a) * 0.798]
    }
    // Only the back of the bell is opaque above the jaw.
    const startAt = (u) => 0.706 * smoothstep(sin(u * 2 * PI), 0.099, 0.58)
    fin(c, bell, plate, 60, 14, (u, v) => edge(u, lerp(startAt(u), 1, v)))
    for (let j = 0; j < 24; j++) {
      const u = j / 24
      const a = lerp(startAt(u), 1, 0.281)
      const b = lerp(startAt(u), 1, 0.781)
      const m = lerp(startAt(u), 1, 0.559)
      sweep(bell, j % 2 ? 0xa385a2 : brass, [edge(u, a), edge(u, m), edge(u, b)], [0.009, 0.026, 0.004])
    }
    for (let i = 0; i < 12; i++) {
      const u = i / 12
      const start = startAt(u)
      sweep(
        bell,
        hide,
        [edge(u, start), edge(u, 0.74), edge(u, 0.91), edge(u, 1)],
        [0.044, 0.048, 0.041, 0.022],
      )
      orb(bell, fire, ...edge(u, 1), 0.023, 0.042, 0.016, 0, true)
    }
    moves.push((time, b) => {
      bell.scale.set(1 + 0.113 * b, 1 - 0.131 * b, 1 + 0.113 * b)
    })
  } else if (kind === 'reef') {
    // Concentric living colonies in the empty cuirass. Each calice has a
    // serrated wall, a recessed bed and a separate ring of pale septa.
    for (let i = 0; i < 19; i++) {
      const a = i * 2.39996,
        r = Math.sqrt(i / 19),
        x = cos(a) * r * 0.321,
        y = -0.54 + r * 0.339 * sin(a)
      const z = depth * (0.98 - 0.279 * r * r) + 0.031
      const w = i === 0 ? 0.104 : 0.056 + 0.017 * sin(17 * i)
      const tube = c.panel(20, 6, (u, v) => {
        const phi = u * PI * 2
        const radius =
          w * (0.911 + 0.086 * cos(10 * phi) + 0.147 * sin(PI * v) - 0.409 * smoothstep(v, 0.67, 1))
        return [x + radius * cos(phi), y + radius * sin(phi), z - 0.082 + 0.148 * sin(0.77 * PI * v)]
      })
      c.bake(root, tube, i % 3 ? hide : 0xbe7e60)
      orb(root, plate, x, y, z + 0.016, w * 0.71, w * 0.71, 0.029)
      if (i % 3 === 0) orb(root, fire, x, y, z + 0.051, w * 0.249, w * 0.249, 0.022, 0, true)
    }
    for (const s of sides)
      for (let i = 0; i < 4; i++)
        reef(
          c,
          root,
          s * w * (0.727 + 0.136 * cos(i)),
          shoulder - 0.083 * i,
          -0.011 - 0.084 * i,
          (s === 1 ? 0 : PI) + i * 0.286,
          0.49 - 0.027 * i,
        )
  } else if (kind === 'peat') {
    for (let j = 0; j < 7; j++) {
      const y = -0.27 - 0.072 * j
      orb(root, j % 2 ? hide : 0x9a8b55, 0, y, depth * 0.61, 0.247 - j * 0.014, 0.094, 0.131 - j * 0.009)
      for (const s of sides) {
        const x = s * (0.158 - j * 0.011)
        scute(
          c,
          root,
          plate,
          [x * 0.94, y + 0.054, 0.128],
          [x * 1.688, y - 0.119, 0.18],
          0.046,
          0.058,
          s * 0.441,
        )
      }
    }
    for (const s of sides)
      for (let i = 0; i < 14; i++) {
        const a = i * 0.492,
          x = s * w * (0.718 + 0.17 * cos(a)),
          z = 0.186 * sin(a)
        const p = [x + s * 0.119, low + 0.159 * cos(a * 2), z + 0.118 * cos(a * 3)]
        sweep(
          root,
          i % 3 ? plate : hide,
          [[x, -0.289, z], [x + s * 0.108, -0.527, z + 0.061], p],
          [0.038, 0.022, 0.006],
        )
        if (i % 5 === 0) orb(root, fire, ...p, 0.021, 0.032, 0.022, 0, true)
      }
  } else {
    const jewel = tail === 'spark'
    for (let i = 0; i < 10; i++) {
      const t = i / 10,
        y = lerp(-0.162, low, t)
      const width = w * (0.748 - 0.144 * t)
      scute(
        c,
        root,
        tail === 'slate' ? 0x86a8b7 : i % 3 === 0 ? plate : hide,
        [0, y + 0.091, depth * 0.75],
        [0, y - 0.174, depth * (1.069 - 0.367 * t)],
        width,
        0.051,
      )
      if (jewel || tail === 'eel' || kind === 'furnace')
        for (const s of sides) {
          const x = s * width * 0.816
          orb(root, fire, x, y, depth * 0.831, 0.016, 0.026, 0.021, 0, true)
        }
    }
  }
  if (anatomy.head === 'hooded' || kind === 'lamia' || kind === 'astral' || kind === 'furnace')
    for (const s of sides) {
      const cowl = joint(root, 0, -0.057, -0.098)
      cowl.name = 'Hood:' + s
      const edge = (u, v) => {
        const r = (0.213 + 0.454 * sin(PI * u) ** 0.726) * v
        return [s * r, 0.353 - u * 0.96 - 0.047 * v, -0.121 * v + 0.044 * cos(PI * u * 16) * sin(v * PI)]
      }
      fin(c, cowl, kind === 'furnace' ? 0xb4452a : hide, 24, 7, edge)
      for (let i = 0; i <= 8; i++) {
        const u = i / 8
        spine(cowl, i % 2 ? plate : brass, edge(u, 0), edge(u, 0.622), edge(u, 1.083), 0.028)
      }
      if (kind === 'astral')
        for (let i = 0; i < 4; i++)
          orb(cowl, fire, ...edge(0.207 + 0.152 * i, 0.887), 0.018, 0.021, 0.02, 0, true)
      moves.push((time, b) => {
        cowl.rotation.y = s * (0.321 + 0.475 * pose.sleeping - 0.276 * pose.agitated + 0.067 * b)
      })
    }
  if (anatomy.arms ?? (tight ? 0 : 2)) for (const s of sides) shoulderArm(c, root, s)
  // Light passes through the thin fins without requiring a second draw.
  for (const s of sides)
    if (tight || kind === 'furnace' || kind === 'hydra') {
      const flap = joint(root, s * w * 0.68, -0.336, -0.048)
      const wing = (u, v) => [
        s * (u * v * 0.268 + 0.178 * v),
        0.178 - 0.637 * u - 0.067 * v,
        -0.208 * v + 0.028 * cos(PI * 8 * u) * v,
      ]
      fin(c, flap, plate, 16, 6, wing)
      for (let i = 0; i <= 6; i++)
        spine(flap, i % 3 ? hide : bone, wing(i / 6, 0), wing(i / 6, 0.53), wing(i / 6, 1.029), 0.019)
      moves.push((time) => {
        flap.rotation.z = s * (0.063 + 0.22 * sin(time * beat + s * 0.46) - 0.42 * pose.sleeping)
      })
    }
}

export function swimmer(c) {
  const base = spiral(c)
  const {
    body,
    shape: { atlas, beat },
    joint,
    moves,
    pose,
    heads,
  } = c
  const root = joint(body, 0, atlas, 0)
  root.name = 'Thorax:' + c.kind
  mantle(c, root, base)
  const mouth = branchialHead(c, root, 0)
  if (heads === 3) for (const s of sides) branchialHead(c, root, s)
  moves.push((time, b) => {
    // The sway pivots around the insertion on the first caudal ring.
    const f = time * beat,
      awake = 1 - 0.694 * pose.sleeping
    const x = (0.067 + 0.112 * pose.playing) * sin(f) * awake
    const z = 0.035 * b + 0.113 * pose.friendly + 0.157 * pose.feeding
    root.position.set(x, atlas - 0.041 * pose.sleeping, z)
    root.rotation.z = -Math.atan2(x, atlas - base)
    root.rotation.x = Math.atan2(z, atlas - base)
  })
  return mouth
}
