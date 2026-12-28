import * as T from 'three'
import { loft, scute } from './morphology.js'
import { markMembrane } from './subsurface.js'

const { PI, cos, sin, abs } = Math
const sides = [-1, 1]

function elytron(c, base, s, h) {
  const {
    kind,
    hide,
    plate,
    brass,
    bone,
    fire,
    bake,
    panel,
    joint,
    moves,
    pose,
    sweep,
    orb,
    shape: { girth: w, length: d },
  } = c
  const wing = joint(base, 0, 0.048, 0.367 * d)
  wing.name = 'Cover:' + s
  const veil = kind === 'cicada' || kind === 'mantis'
  const opening = (u, v) => {
    const a = PI * (0.009 + 0.487 * u),
      z = 0.193 - v * (kind === 'mantis' ? 1.61 : 1.381) * d
    const r = 0.123 + sin(PI * v ** 0.897) ** 0.539
    const delta = veil ? 0.021 * sin(PI * 12 * u) * v : 0.02 * sin(u * 12 * PI)
    return [s * w * r * sin(a), h * r * cos(a) + delta + 0.201 * v, z]
  }
  const g = panel(18, 23, opening)
  if (veil) markMembrane(g)
  bake(wing, g, kind === 'scarab' ? 0x26767b : kind === 'sphinx' ? 0x785140 : hide)
  for (let j = 0; j <= 7; j++) {
    const u = j / 7
    const path = Array.from({ length: 10 }, (_, i) => opening(u, i / 9))
    sweep(wing, !j || j === 7 ? brass : plate, path, [0.014, 0.009, 0.006])
    if (veil && j < 7)
      for (let k = 0; k < 4; k++) {
        const t = 0.187 + k * 0.166 + 0.07 * sin(j)
        sweep(
          wing,
          plate,
          [opening(u, t), opening(u + 0.091, t + 0.058), opening(u + 0.143, t + 0.064)],
          [0.006, 0.005, 0.003],
        )
      }
  }
  if (kind === 'scarab') {
    for (let i = 0; i < 5; i++) {
      const v = 0.226 + i * 0.127
      const points = [
        [0.18, v],
        [0.32, v - 0.043],
        [0.517, v + 0.031],
        [0.641, v - 0.02],
        [0.857, v + 0.051],
      ]
      sweep(
        wing,
        brass,
        points.map(([a, b]) => opening(a, b)),
        [0.014, 0.023, 0.015],
      )
      orb(wing, fire, ...opening(0.517, v + 0.031), 0.031, 0.031, 0.034, 0, true)
    }
  } else if (kind === 'sphinx') {
    for (let j = 0; j < 13; j++) {
      const u = (j + 0.5) / 13
      const base = opening(u, 0.19),
        tip = opening(u, 0.91 - 0.208 * u)
      scute(
        c,
        wing,
        j % 2 ? hide : brass,
        base,
        [tip[0] * 1.19, tip[1] + 0.104, tip[2] - 0.262],
        0.052,
        0.083,
        -s * u,
      )
    }
    const p = opening(0.519, 0.508)
    orb(wing, plate, ...p, 0.147, 0.113, 0.211)
    orb(wing, bone, p[0] + s * 0.054, p[1] + 0.057, p[2], 0.109, 0.097, 0.152)
    orb(wing, fire, p[0] + s * 0.117, p[1] + 0.103, p[2], 0.046, 0.059, 0.071, 0, true)
  }
  moves.push((time, b) => {
    const spread =
      0.083 * b + (veil ? 0.341 : 0.194) * pose.playing + 0.297 * pose.agitated - 0.076 * pose.sleeping
    wing.rotation.z = s * (0.098 + spread)
    wing.rotation.y = -s * ((veil ? 0.228 : 0.067) + 0.641 * spread)
    wing.rotation.x = 0.114 + 0.126 * spread + (veil ? 0.034 * sin(18.64 * time) : 0)
  })
}

function clock(c, base, h) {
  const { joint, bake, plate, hide, brass, bone, fire, orb, spine, moves } = c
  const frame = joint(base, 0, h * 0.584, 0.186)
  frame.name = 'Dial'
  frame.rotation.x = -0.643
  orb(frame, plate, 0, 0, 0, 0.484, 0.483, 0.121)
  const rim = new T.TorusGeometry(0.421, 0.031, 7, 48).translate(0, 0, 0.063)
  bake(frame, rim, brass)
  for (let i = 0; i < 24; i++) {
    const a = (PI / 12) * i
    const p = (r) => [sin(a) * r, cos(a) * r, 0.108]
    spine(frame, i % 2 ? bone : brass, p(0.41), p(0.371), p(i % 2 ? 0.34 : 0.296), i % 2 ? 0.012 : 0.021)
  }
  for (let i = 0; i < 3; i++) {
    const gear = joint(frame, 0.174 * cos(i * 2.094), 0.174 * sin(i * 2.094), 0.121)
    const r = i === 2 ? 0.139 : 0.123
    gear.name = 'Escapement:' + i
    bake(gear, new T.TorusGeometry(r, 0.018, 6, 24), i === 2 ? hide : brass)
    orb(gear, fire, 0, 0, 0, 0.028, 0.028, 0.026, 0, true)
    for (let j = 0; j < 15; j++) {
      const a = (j * PI * 2) / 15
      const b = new T.BoxGeometry(0.029, 0.033, 0.024).translate(0, r + 0.01, 0).rotateZ(a)
      bake(gear, b, brass)
      if (j % 3 === 0)
        spine(gear, brass, [0, 0, 0], [0.056 * sin(a), 0.056 * cos(a), 0], [r * sin(a), r * cos(a), 0], 0.021)
    }
    moves.push((t) => {
      gear.rotation.z = (i === 1 ? -1 : 1) * t * 2.031
    })
  }
  for (let i = 0; i < 2; i++) {
    const arm = joint(frame, 0, 0, 0.179 + 0.021 * i)
    spine(arm, i ? bone : hide, [0, -0.061, 0], [0, 0.152, 0], [0, i ? 0.274 : 0.381, 0], 0.024)
    moves.push((time) => {
      arm.rotation.z = -(i ? time * 0.204 : Math.floor(time * 5) * 0.167)
    })
  }
}

function silk(c, base, h) {
  const { kind, joint, sweep, orb, hide, plate, bone, brass, fire, moves, pose } = c
  const silk = joint(base, 0, h * 0.243, 0)
  silk.name = 'Loom'
  const crystal = kind === 'spindle'
  const radial = (a, r) => [sin(a) * r, 0.429 + cos(a) * r, -0.139 - 0.127 * r + 0.043 * sin(a * 12)]
  for (let i = 0; i < 12; i++) {
    const a = (PI / 6) * i
    const n = radial(a, 0.786)
    c.spine(silk, crystal ? hide : brass, [0, 0.081, 0], radial(a, 0.49), n, 0.028)
    orb(silk, i % 3 ? bone : fire, ...n, 0.031, 0.047, 0.03, -a, !(i % 3))
    for (let k = 0; k < 3; k++) {
      const r = 0.261 + 0.211 * k
      const m = radial(a + PI / 12, r * 0.862)
      sweep(silk, crystal ? bone : plate, [radial(a, r), m, radial(a + PI / 6, r)], [0.007, 0.004, 0.007])
      if (crystal && k === 2) c.jewel(silk, fire, ...m, 0.031, 0.071, -a, true)
    }
  }
  if (!crystal) {
    for (let i = -3; i <= 3; i++) {
      const x = 0.081 * i
      sweep(
        silk,
        bone,
        [
          [x, 0.28, -0.022],
          [x * 0.214, 0.839, -0.059],
          [x * 0.739, 1.063, -0.103],
        ],
        [0.018, 0.011, 0.003],
      )
    }
    c.jewel(silk, fire, 0, 0.726, 0.021, 0.124, 0.234, 0, true)
  }
  moves.push((time, b) => {
    silk.rotation.z = 0.137 * b + 0.131 * sin(time * 1.14)
    silk.rotation.x = -0.301 - 0.417 * pose.sleeping + 0.111 * pose.agitated
  })
}

export function carapace(c, base) {
  const {
    kind,
    shape: { girth: w, length: d },
    orb,
    hide,
    plate,
    bone,
    brass,
    fire,
    sweep,
    bake,
    panel,
  } = c
  const h = w * (kind === 'mite' ? 1.017 : 0.892)
  const shell = ['scarab', 'sphinx', 'cicada', 'mantis'].includes(kind)
  const solid = ['titan', 'watcher', 'warden', 'basalt', 'fluorite'].includes(kind)
  loft(
    c,
    base,
    shell ? plate : hide,
    [
      [-d, 0, 0, 0.117],
      [-0.836 * d, 0.524 * w, 0.61 * h, 0.087],
      [-0.431 * d, 0.913 * w, 0.92 * h, 0.033],
      [-0.042 * d, w, h],
      [0.438 * d, 0.81 * w, 0.87 * h, -0.013],
      [0.819 * d, 0.491 * w, 0.569 * h, -0.029],
      [d, 0, 0, -0.046],
    ],
    {
      power: solid ? 0.68 : 0.936,
      columns: 24,
      refine: 4,
      emboss: ([x, y, z], a, v) => {
        const ridge = kind === 'mite' ? 0.034 * cos(38 * v) : 0.009 * cos(16 * v) * sin(11 * a)
        return [x, y + ridge, z]
      },
    },
  )
  if (shell) {
    for (const s of sides) elytron(c, base, s, h)
  } else if (kind === 'horologist') clock(c, base, h)
  else if (kind === 'spindle' || kind === 'sibyl') silk(c, base, h)
  else if (solid) {
    const mineral = kind === 'fluorite',
      barb = kind === 'basalt'
    for (let j = -3; j <= 3; j++)
      for (let i = 0; i < 5; i++) {
        const a = j * 0.413,
          z = d * (0.719 - 0.308 * i),
          r = 0.89 + 0.154 * sin(i * 0.766)
        const p = [w * sin(a) * r, h * cos(a) * r, z]
        if (mineral) {
          const length = 0.304 + 0.411 * c.random()
          const g = new T.CylinderGeometry(0.021, 0.116, length, 6)
            .translate(0, length * 0.393, 0)
            .rotateZ(-a)
            .rotateX(-0.451)
            .translate(...p)
          bake(base, g, i % 3 ? (j % 2 ? 0x4cbdab : 0x857cc7) : 0x8c4c88)
        } else {
          const scale = kind === 'titan' ? 0.369 : kind === 'warden' ? 0.209 : barb ? 0.119 : 0.153
          const x = sin(a) * (w + scale),
            y = cos(a) * (h + scale)
          scute(
            c,
            base,
            j % 2 ? plate : hide,
            [p[0] * 0.811, p[1] * 0.792, z + 0.121],
            [x, y, z - 0.147],
            w * 0.298,
            0.109,
            -a,
          )
          if (!barb && i % 2 === 0)
            c.spine(
              base,
              kind === 'titan' ? bone : brass,
              p,
              [x * 0.918, y * 0.918, z - 0.089],
              [x * 1.136, y * 1.163, z - 0.281],
              0.041,
            )
        }
      }
    if (kind === 'watcher' || kind === 'warden') {
      const crest = kind === 'watcher'
      for (const s of sides) {
        const horn = [
          [s * 0.223, h * 0.441, 0],
          [s * 0.46, h + 0.125, 0.057],
          [s * (crest ? 0.483 : 0.811), h + 0.524, -0.109],
          [s * (crest ? 0.188 : 0.96), h + 0.719, -0.237],
        ]
        sweep(base, brass, horn, [0.093, 0.082, 0.041, 0.002])
        if (crest) orb(base, fire, s * 0.443, h + 0.263, 0.031, 0.036, 0.047, 0.054, 0, true)
      }
    }
  } else if (kind === 'tarantula' || kind === 'solifuge') {
    for (let j = 0; j < 12; j++) {
      const z = d * (0.84 - j * 0.15),
        r = Math.sqrt(1 - (z / d) ** 2)
      for (let i = 0; i < 37; i++) {
        const a = (i / 37) * PI * 1.391 - 2.14 + j * 0.041
        const len = 0.096 + 0.124 * c.random()
        const hair = panel(2, 4, (u, v) => {
          const t = a + (u - 0.5) * 0.133 * (1 - v)
          return [sin(t) * (w * r + v * len), cos(t) * (h * r + v * len), z - 0.188 * v * v]
        })
        bake(base, hair, i % 5 === 0 ? 0xc28762 : j % 2 ? plate : hide)
      }
    }
  } else if (kind === 'twig') {
    for (const s of sides)
      for (let i = 0; i < 7; i++) {
        const z = d * (0.761 - i * 0.226)
        const g = panel(6, 14, (u, v) => [
          s * (w * 0.633 + 0.411 * v + 0.071 * sin(v * PI)),
          0.119 * v + 0.051 * sin(u * PI),
          z - 0.326 * v + 0.217 * (2 * u - 1) * sin(PI * v),
        ])
        markMembrane(g)
        bake(base, g, i % 2 ? 0x677340 : hide)
        c.spine(
          base,
          brass,
          [s * w * 0.611, 0, z],
          [s * 0.3, 0.144, z - 0.181],
          [s * 0.503, 0.164, z - 0.326],
          0.014,
        )
      }
  } else if (kind === 'mason' || kind === 'mite') {
    for (let i = 0; i < 6; i++) {
      const z = d * (0.637 - 0.261 * i),
        r = Math.sqrt(1 - (z / d) ** 2)
      const g = new T.TorusGeometry(1, 0.038, 6, 36).scale(r * w, r * h, 0.42).translate(0, 0.022, z)
      bake(base, g, kind === 'mason' ? brass : plate)
    }
    if (kind === 'mite')
      for (let i = 0; i < 39; i++) {
        const a = 2.39996 * i,
          z = d * (0.791 - (1.6 * i) / 39),
          r = Math.sqrt(1 - (z / d) ** 2)
        orb(base, i % 4 ? plate : 0xce6146, r * w * cos(a), h * r * sin(a), z, 0.072, 0.077, 0.081)
      }
  }
}
