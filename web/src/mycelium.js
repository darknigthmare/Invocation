import * as T from 'three'
import { leaf, fungus, lichen } from './botany.js'
import { bristles } from './bristles.js'
import { loft } from './morphology.js'
const { cos, sin, PI } = Math

function shower(c, g, height = 0.173) {
  const { orb, fire, joint, moves, pose } = c
  const specks = joint(g, 0, height, -0.228)
  specks.name = 'Spores'
  for (let i = 0; i < 69; i++) {
    const a = 2.39996 * i
    const r = 0.461 + 0.489 * c.random()
    const s = 0.008 + 0.019 * c.random()
    orb(
      specks,
      i % 5 ? fire : 0xebc99e,
      r * cos(a),
      0.943 * c.random() - 0.043,
      r * sin(a) * 0.352,
      s,
      s * (1 + 0.55 * c.random()),
      s,
      0,
      true,
    )
  }
  for (let i = 0; i < 2; i++)
    c.flex(
      specks,
      'Wind' + i,
      (p) => {
        const a = 3.12 * p.x + p.z * 1.758 + i * PI * 0.5
        p.x += 0.107 * cos(a)
        p.y += 0.141 * sin(a)
        p.z += 0.076 * cos(a)
      },
      (t) => sin(t * 1.501 + i * PI * 0.5),
    )
  moves.push((t, b) => {
    specks.rotation.y = 0.17 * sin(t * 0.617)
    specks.position.y = height + 0.049 * b + 0.136 * pose.playing - 0.065 * pose.sleeping
  })
}

function polypore(c, g, green) {
  const {
    plate,
    hide,
    fire,
    joint,
    moves,
    orb,
    shape: { width, depth },
  } = c
  for (let j = 0; j < 13; j++) {
    const a = (2 * PI * j) / 13
    const l = 0.5 + c.random() * 0.359
    const p = (u, v) => [width * sin(a) * u, v, depth * cos(a) * u]
    const b = joint(g, ...p(0.837, 0.053))
    b.name = 'Bracket:' + j
    if (cos(a) > 0.846) {
      b.scale.y = 0.35
      b.position.y = -0.173
    }
    b.rotation.y = a
    const knob = loft(
      c,
      b,
      j % 2 ? hide : plate,
      [
        [-0.349, 0, 0, 0.104],
        [-0.149, 0.173, 0.153, 0.097],
        [0.031, 0.176, 0.198, 0.087],
        [l * 0.377, 0.157, 0.144, 0.069],
        [l * 0.683, 0.107, 0.116, 0.11],
        [l * 0.761, 0, 0, 0.128],
      ],
      { power: 0.561, upright: true, columns: 12, refine: 2, lane: lichen },
    )
    if (green) {
      bristles(c, b, knob, {
        count: 71,
        length: 0.115,
        breadth: 0.011,
        color: j % 2 ? 0x8c9951 : 0x49713d,
        flow: [0.211, 1, -0.116],
        filter: (p) => p.y > -0.036,
      })
      for (let i = 0; i < 3; i++) {
        const xyz = [0.123 * (i - 1), 0.403 + c.random() * 0.307, 0.084]
        c.spine(b, plate, [0, 0.191, 0.119], [xyz[0], 0.384, 0.068], xyz, 0.016)
        orb(b, i % 2 ? fire : 0xab8137, ...xyz, 0.023, 0.057, 0.024, 0.094, i === 1)
      }
    } else {
      for (let i = 0; i < 3; i++) {
        const xyz = [0.047 * cos(a + i), 0.041 + 0.113 * i, 0.277 - 0.027 * i]
        fungus(c, b, xyz, 0.158 - i * 0.022, 0.069, 0x939958, 0.279 * sin(i + j), 0, true)
      }
    }
    moves.push((t, breathe) => {
      b.rotation.x = -0.113 * breathe + 0.074 * cos(1.833 * t + j)
    })
  }
}

export function mycelium(c, g, head) {
  const {
    kind,
    bone,
    plate,
    hide,
    fire,
    joint,
    orb,
    sweep,
    moves,
    pose,
    shape: { chin },
  } = c
  if (kind === 'lichen' || kind === 'moss') {
    polypore(c, g, kind === 'moss')
    for (const s of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        const a = 0.317 * j
        leaf(
          c,
          head,
          j % 2 ? hide : plate,
          [s * 0.077, 0.128, -0.046],
          [s * (0.138 + 0.264 * sin(a)), 0.3 + 0.272 * cos(a), -0.069 - 0.03 * j],
          0.068,
          s * 0.126,
          true,
        )
      }
    }
  } else if (kind === 'swarm') {
    shower(c, g)
    for (let i = 0; i < 13; i++) {
      const a = i * 2.39996
      const bud = joint(g)
      bud.name = 'Drifter:' + i
      const r = 0.073 + 0.107 * c.random(),
        radius = 0.519 + 0.328 * c.random()
      const h = 0.149 + 0.797 * c.random()
      orb(bud, plate, 0, 0, 0, r, r * 0.936, r)
      fungus(c, bud, [0, r * 0.327, 0], r * 1.173, r, hide, 0.294 * cos(i), 0, true)
      const core = [0, -0.139, 0]
      orb(bud, fire, 0, -r * 0.713, 0, r * 0.774, r * 0.497, r * 0.76, 0, true)
      for (let j = -1; j < 2; j++)
        sweep(
          bud,
          hide,
          [
            [r * j * 0.473, -r * 0.26, 0],
            core,
            [0.026 * j, -0.238, -0.016],
            [j * 0.076, -0.318 - 0.098 * sin(i), 0.047],
          ],
          [0.018, 0.012, 0.007, 0.002],
        )
      moves.push((time, b) => {
        const t = a + 0.187 * time + 0.06 * b
        // Keep the entire front arc open, including the tentacles.
        bud.position.set(radius * cos(t), h + 0.084 * cos(1.47 * time + a), -0.261 + radius * 0.386 * sin(t))
        bud.rotation.z = 0.221 * sin(t * 4.3)
      })
    }
  } else if (kind === 'cobalt') {
    for (let j = 0; j < 27; j++) {
      const a = (PI * j) / 13.5
      const reach = 0.536 + 0.276 * c.random()
      const h = 0.48 + 0.453 * c.random()
      const n = (v, u) => [reach * v * sin(a), h * u, reach * v * cos(a) * 0.56 - 0.228]
      const tip = n(1, 1)
      const branch = [n(0.431, 0.051), n(0.694, 0.502), n(0.903, 0.711), tip]
      sweep(g, plate, branch, [0.054, 0.031, 0.023, 0.013])
      sweep(
        g,
        fire,
        branch.map(([x, y, z]) => [x, y, z + 0.016]),
        [0.022, 0.008, 0.006, 0.003],
        false,
        true,
      )
      fungus(c, g, tip, 0.11, 0.134, j % 3 ? hide : 0x2744a1, 0.208 * cos(a), 0, true)
      orb(g, fire, ...tip, 0.076, 0.031, 0.073, 0, true)
    }
    c.flex(
      g,
      'Hyphae',
      (p) => {
        const k = T.MathUtils.smoothstep(p.y, 0.529, 1.019)
        p.x += 0.112 * k * cos(p.z * 3.1)
        p.z += 0.083 * k * sin(3.14 * p.x)
      },
      (t, b) => 0.657 * sin(2.119 * t) + b * 0.291,
    )
  } else if (kind === 'colony') {
    for (let j = 0; j < 16; j++) {
      const a = j * 2.4,
        r = 0.181 + 0.104 * c.random()
      const x = 0.587 * cos(a),
        z = 0.416 * sin(a) - 0.192
      const h = 0.254 + 0.533 * c.random()
      sweep(
        g,
        j % 2 ? plate : bone,
        [
          [x * 0.241, 0, z * 0.463],
          [x * 0.806, h * 0.523, z * 0.926],
          [x, h, z],
        ],
        [0.066, 0.042, 0.063],
      )
      fungus(c, g, [x, h, z], r, 0.163, j % 3 ? hide : 0xc88165, 0.276 * cos(a), 6, true)
      for (let i = 0; i < 2; i++) {
        const base = [x * 0.241, 0.103, z * 0.463]
        const tip = [x, 0.449, z]
        sweep(
          g,
          fire,
          [base, [x * 0.732 + 0.041 * i, 0.269, z * 0.946 - 0.041 * i], tip],
          [0.007, 0.004, 0.002],
          false,
          true,
        )
      }
    }
    shower(c, g, 0.1)
  } else {
    const red = kind === 'toadstool',
      shepherd = kind === 'shepherd'
    const tint = red ? 0xb63026 : shepherd ? 0xb59467 : 0x8c4333
    const cap = joint(head, 0, chin * 0.911, -0.114)
    cap.name = 'Pileus'
    cap.rotation.x = -0.214
    fungus(
      c,
      cap,
      [0, 0, 0],
      red ? 0.632 : shepherd ? 0.537 : 0.721,
      red ? 0.449 : shepherd ? 0.541 : 0.356,
      tint,
      0,
      red ? 74 : shepherd ? 3 : 12,
    )
    c.flex(
      cap,
      'Expansion',
      (p) => {
        p.y += 0.043 * cos(4.217 * p.z) * sin(p.x * 7.26)
        p.x += 0.033 * p.x
      },
      (t, b) => 0.392 * sin(t * 2.78) + 0.569 * b,
    )
    moves.push((time, b) => {
      cap.rotation.z = 0.062 * b + 0.076 * pose.agitated * sin(time * 4.7)
    })
    if (red) {
      for (const s of [-1, 1]) {
        for (let j = 0; j < 3; j++) {
          const x = s * (0.316 + 0.163 * j),
            h = 0.262 + 0.146 * j,
            z = -0.093 - j * 0.056
          sweep(
            g,
            bone,
            [
              [x * 0.278, 0, 0.026],
              [x * 0.821, 0.216, z],
              [x, h, z],
            ],
            [0.061, 0.039, 0.037],
          )
          fungus(c, g, [x, h, z], 0.179, 0.197, tint, -s * 0.476, 11, true)
        }
      }
      shower(c, g, 0.243)
    } else if (shepherd) {
      const hook = joint(g, 0.318, -0.038, 0.016)
      hook.name = 'Crozier'
      const path = [
        [0.017, -0.539, 0],
        [0.158, -0.037, 0.129],
        [0.263, 0.684, 0.169],
        [0.357, 1.202, 0.113],
        [0.63, 1.238, 0.119],
        [0.727, 1.07, 0.116],
        [0.668, 0.907, 0.116],
        [0.536, 0.969, 0.12],
      ]
      sweep(hook, plate, path, [0.034, 0.047, 0.021, 0.054, 0.03, 0.021])
      orb(hook, fire, 0.537, 0.881, 0.123, 0.068, 0.094, 0.069, 0, true)
      for (let j = 0; j < 5; j++)
        leaf(
          c,
          hook,
          j % 2 ? plate : hide,
          [0.243, 0.653, 0.128],
          [0.373 + 0.03 * j, 0.547 + j * 0.117, 0.213],
          0.057,
          j * 0.236,
        )
      moves.push((t, b) => {
        hook.rotation.z = 0.062 * b + 0.083 * sin(1.341 * t)
      })
      shower(c, g)
    } else {
      for (let j = 0; j < 17; j++) {
        const a = (j * PI * 2) / 17
        leaf(
          c,
          g,
          bone,
          [0.176 * sin(a), 0.267, 0.186 * cos(a)],
          [0.441 * sin(a), -0.182, 0.438 * cos(a)],
          0.116,
          a * 0.566,
        )
      }
    }
  }
}
