import * as T from 'three'
import { loft } from './morphology.js'
import { leaf, bark } from './botany.js'
import { markMembrane } from './subsurface.js'

const { PI, sin, cos } = Math
const halves = [-1, 1]

function crown(c, g, head) {
  const {
    kind,
    bone,
    plate,
    hide,
    fire,
    joint,
    moves,
    sweep,
    orb,
    pose,
    shape: { width, depth, neck },
  } = c
  const willow = kind === 'willow'
  const huge = kind === 'root'
  for (const s of halves) {
    const tree = joint(g, s * width * 0.286, 0.131, -depth * 0.557)
    tree.name = 'Crown:' + s
    const l = huge ? 0.547 : 0.628
    const tip = [s * l, neck + 0.329, -0.078]
    sweep(
      tree,
      plate,
      [[0, 0, 0], [0.174 * s, 0.282, 0.076], [0.286 * s, 0.578, 0.017], tip],
      [0.176, 0.121, 0.092, 0.032],
    )
    for (let i = 0; i < 5; i++) {
      const y = 0.188 + 0.117 * i
      const x = l * (0.457 + 0.099 * i)
      const end = [s * (x + 0.322 - 0.041 * i), y + 0.243 - 0.035 * i, -0.041 - 0.068 * cos(i)]
      const hook = [s * (x + 0.15), y + 0.011, -0.069]
      const from = [s * 0.358 * y, y * 0.947, 0.03]
      const fork = [from, hook, end]
      sweep(tree, hide, fork, [huge ? 0.123 : 0.081, 0.039, 0.011])
      const side = [end[0] + s * (0.146 - 0.084 * cos(i)), end[1] + 0.146, end[2] + 0.171]
      sweep(tree, plate, [hook, [end[0], end[1] - 0.079, end[2] + 0.063], side], [0.046, 0.021, 0.005])
      if (willow) {
        const down = 0.376 + 0.327 * sin(i * 1.133)
        const line = [
          side,
          [side[0] + s * 0.081, side[1] - 0.187, side[2] + 0.114],
          [side[0] + s * 0.016, side[1] - down, side[2] + 0.177],
        ]
        const path = sweep(tree, plate, line, [0.013, 0.009, 0.003])
        for (let j = 0; j < 7; j++) {
          const p = path.getPointAt(j / 7)
          const end = [p.x + s * (j % 2 ? 0.108 : -0.107), p.y - 0.155, p.z + 0.084 * sin(j)]
          leaf(c, tree, j % 2 ? 0x606a31 : 0x758542, p.toArray(), end, 0.033, j * 0.569)
        }
        orb(tree, fire, ...line[2], 0.013, 0.031, 0.013, 0, true)
      } else {
        for (let j = 0; j < 4; j++) {
          const base = j % 2 ? end : side
          const a = j * 1.634 + i
          const tip = [base[0] + 0.188 * cos(a), base[1] + 0.113 + 0.184 * sin(a), base[2] + 0.113 * cos(a)]
          if (huge) c.spine(tree, j % 2 ? bone : hide, base, [base[0], base[1] + 0.077, base[2]], tip, 0.044)
          else leaf(c, tree, j % 2 ? 0x727d38 : 0x426546, base, tip, 0.084, j * 0.923, true)
        }
      }
    }
    c.flex(
      tree,
      'Gust',
      (p) => {
        const f = T.MathUtils.smoothstep(Math.abs(p.x), 0.396, 0.959)
        p.x += 0.057 * f * sin(p.y * 6.37)
        p.z += 0.17 * f * cos(p.y * 3.761)
      },
      (t, b) => 0.639 * sin(1.634 * t + s) + 0.321 * b,
    )
    moves.push((time, b) => {
      tree.rotation.z = s * (-0.074 * b - 0.118 * pose.sleeping + 0.147 * pose.agitated)
    })
    if (huge) {
      for (let j = 0; j < 5; j++) {
        const base = [s * 0.123, 0.117, 0.034]
        const tip = [s * (0.139 + 0.083 * j), -0.459 + j * 0.017, 0.094 * sin(j)]
        sweep(head, j % 2 ? hide : plate, [base, [s * 0.332, -0.094, 0.06], tip], [0.053, 0.032, 0.011])
      }
    }
  }
  if (!willow && !huge) {
    for (let j = 0; j < 7; j++) {
      const a = (j * 2 * PI) / 7
      const p = (u, y, v) => [u * sin(a + v), y, u * cos(a + v)]
      const path = [
        p(0.159, 0.321, 0.117),
        p(0.419, 0.039, -0.126),
        p(0.612, -0.263, 0.113),
        p(0.69, -0.804, 0.041),
      ]
      sweep(g, j % 2 ? plate : hide, path, [0.099, 0.089, 0.057, 0.032])
      sweep(g, plate, [path[2], p(0.789, -0.462, 0.167), p(0.968, -0.722, 0.361)], [0.047, 0.031, 0.009])
      for (let i = 0; i < 3; i++) orb(g, bone, ...p(0.713, -0.632 + 0.069 * i, 0.038), 0.036, 0.051, 0.041)
    }
  }
}

export function canopy(c, g, head) {
  const { kind } = c
  if (kind === 'briar' || kind === 'ivy') basket(c, g, head)
  else if (kind === 'flytrap' || kind === 'nectar') bloom(c, g, head)
  else crown(c, g, head)
}

function basket(c, g, head) {
  const { kind, hide, plate, fire, brass, bone, joint, moves, sweep, orb, pose } = c
  const thorn = kind === 'briar'
  for (let j = 0; j < 7; j++) {
    const a = (PI * 2 * j) / 7
    const cane = joint(g, 0, 0.013, -0.106)
    cane.name = 'Climber:' + j
    const loop = (t) => {
      const q = t * 2 * PI
      const x = sin(a) * 0.268
      return [x + 0.599 * sin(q + a), 0.183 - 0.716 * cos(q + a), -0.114 + 0.317 * cos(a + q * 1.467)]
    }
    const p = Array.from({ length: 15 }, (_, i) => loop(i / 14))
    sweep(cane, j % 2 ? hide : plate, p, [0.073, 0.046, 0.023, 0.02])
    sweep(cane, plate, [p[0], [p[0][0] * 0.482, p[0][1] * 0.464, 0], [0, 0, 0]], [0.03, 0.024, 0.044])
    for (let i = 0; i < 17; i++) {
      const t = i / 17
      const u = t * 2 * PI + a
      const root = loop(t)
      const end = [root[0] + sin(u) * 0.218, root[1] - 0.212 * cos(u), root[2] + 0.086 * sin(t * 16)]
      if (thorn)
        c.spine(
          cane,
          i % 2 ? plate : bone,
          root,
          [root[0] + sin(u) * 0.112, root[1] - 0.093 * cos(u), root[2] + 0.054],
          end,
          0.032,
        )
      else leaf(c, cane, i % 2 ? hide : 0x426644, root, end, 0.077, i * 0.542, true)
      if (i % 5 === 0) orb(cane, i % 10 ? fire : 0x862633, ...root, 0.051, 0.056, 0.049, 0, !(i % 10))
    }
    moves.push((time, b) => {
      cane.rotation.z = 0.116 * sin(time * 1.237 + a) + 0.218 * pose.playing * sin(time * 2.844)
      cane.scale.y = 1 + 0.129 * b - 0.074 * pose.sleeping
    })
  }
  for (const s of halves) {
    const base = [s * 0.121, 0.091, 0.012]
    if (thorn) c.spine(head, brass, base, [s * 0.267, 0.294, -0.017], [s * 0.131, 0.536, -0.143], 0.058)
    else leaf(c, head, hide, base, [s * 0.412, 0.369, -0.088], 0.136, s * 0.198, true)
  }
}

function bloom(c, g, head) {
  const {
    kind,
    hide,
    plate,
    fire,
    joint,
    moves,
    orb,
    sweep,
    pose,
    shape: { chin },
  } = c
  const hunter = kind === 'flytrap'
  for (let j = 0; j < (hunter ? 11 : 16); j++) {
    const a = (j * PI * 2) / (hunter ? 11 : 16)
    const petal = joint(head, chin * 0.716 * sin(a), chin * 0.691 * cos(a), -0.063)
    petal.name = 'Petal:' + j
    petal.rotation.order = 'ZXY'
    petal.rotation.z = -a
    const l = hunter ? 0.483 : 0.537
    const w = hunter ? 0.194 : 0.146
    const fold = c.panel(10, 14, (u, v) => {
      const x = (u - 0.5) * 2
      const k = sin(v * PI) ** 0.691
      return [
        x * w * k,
        v * (l + 0.077 * sin(j)),
        -0.061 * v + 0.103 * k * (x * x - 0.38) + 0.031 * sin(v * 15 + x * 3.911),
      ]
    })
    markMembrane(fold)
    c.bake(petal, fold, j % 2 ? hide : hunter ? 0x9d3542 : 0xb56636)
    const y = l + 0.077 * sin(j)
    sweep(
      petal,
      hunter ? plate : 0xf5c679,
      [
        [0, 0.013, 0],
        [0, y * 0.531, -0.081],
        [0, y, -0.066],
      ],
      [0.019, 0.011, 0.003],
    )
    moves.push((time, b) => {
      petal.rotation.x =
        -0.493 +
        0.121 * b +
        0.066 * sin(time * 2.49 - j * 0.432) +
        0.367 * pose.agitated -
        0.496 * pose.sleeping
    })
  }
  for (const s of halves)
    for (let j = 0; j < 3; j++) {
      const x = (0.383 + j * 0.117) * s
      const tip = [x, 0.226 * sin(j * 3.62) + 0.092, -0.041 - 0.068 * j]
      const path = [[s * 0.096, -0.171, -0.046], [x * 0.798, -0.264, 0.011], tip]
      sweep(g, plate, path, [0.064, 0.041, 0.039])
      if (hunter) {
        const trap = joint(g, ...tip)
        for (const k of halves) {
          const half = joint(trap)
          leaf(c, half, hide, [0, 0, 0], [0.143 * s, 0.286, 0], 0.124, k * 0.521, true)
          for (let q = -2; q <= 2; q++)
            c.spine(
              half,
              c.bone,
              [0.098 * s, 0.197 + q * 0.029, 0.032],
              [0.149 * s, 0.251 + q * 0.032, 0.046],
              [0.197 * s, 0.238 + q * 0.046, 0.037],
              0.014,
            )
          moves.push((time, b) => {
            half.rotation.x = k * (0.331 + 0.126 * b - 0.286 * pose.feeding)
          })
        }
      } else {
        const bead = joint(g, ...tip)
        loft(
          c,
          bead,
          0xd58432,
          [
            [-0.123, 0, 0],
            [-0.098, 0.041, 0.048],
            [-0.039, 0.061, 0.061],
            [0.073, 0.021, 0.022],
            [0.093, 0, 0],
          ],
          { upright: true, columns: 11, refine: 2 },
        )
        orb(bead, fire, 0.022, -0.067, 0.049, 0.017, 0.041, 0.021, -0.228, true)
        leaf(c, g, hide, tip, [x + 0.162 * s, tip[1] + 0.248, tip[2] - 0.107], 0.102, s * 0.314)
        moves.push((time, b) => {
          bead.scale.y = 1 + 0.157 * b + 0.11 * sin(time * 2.88 + j)
        })
      }
    }
}
