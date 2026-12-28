import * as T from 'three'
import { loft, scute } from './morphology.js'
import { markMembrane } from './subsurface.js'

const { PI, sin, cos } = Math
const sides = [-1, 1]

function crown(c, head, w) {
  const { kind, hide, plate, fire, brass, bone, joint, moves, sweep, orb, spine, pose, panel, bake } = c
  if (kind === 'gorgon') {
    // No rigid cap. Each lock can seek independently from the temple.
    for (let i = -5; i <= 5; i++) {
      const a = (i / 5) * 1.953
      const start = joint(head, sin(a) * 0.194, cos(a) * 0.17 + 0.046, -0.093)
      start.name = 'Viper:' + i
      const h = 0.318 + 0.114 * sin(i * 1.74)
      const path = [
        [0, 0, 0],
        [0.19 * sin(a) - 0.064, 0.202 * cos(a) + 0.082, -0.194],
        [0.345 * sin(a), h * cos(a) + 0.062, -0.083],
        [0.278 * sin(a) + 0.056, h * cos(a) + 0.073, 0.047],
      ]
      sweep(start, i % 2 ? hide : plate, path, [0.061, 0.052, 0.034, 0.042])
      const [x, y] = path[3]
      loft(
        c,
        start,
        hide,
        [
          [0.012, 0.03, 0.021, y, x],
          [0.065, 0.054, 0.041, y, x],
          [0.112, 0.045, 0.028, y - 0.005, x],
          [0.168, 0.021, 0.017, y - 0.014, x],
          [0.174, 0, 0, y - 0.014, x],
        ],
        { columns: 10, refine: 2, power: 0.73 },
      )
      for (const s of sides) {
        orb(start, fire, x + s * 0.036, y + 0.012, 0.109, 0.011, 0.009, 0.009, 0, true)
        c.spine(
          start,
          bone,
          [x + 0.023 * s, y - 0.013, 0.117],
          [x + 0.021 * s, y - 0.034, 0.114],
          [x + 0.014 * s, y - 0.048, 0.103],
          0.006,
        )
        if (i % 2 === 0)
          c.spine(
            start,
            0x91342e,
            [x, y - 0.025, 0.145],
            [x + s * 0.011, y - 0.029, 0.178],
            [x + s * 0.026, y - 0.044, 0.211],
            0.007,
          )
      }
      moves.push((time, b) => {
        start.rotation.x = 0.14 * sin(time * 2.519 + i * 0.67) + 0.376 * pose.sleeping
        start.rotation.z = 0.116 * sin(time * 1.751 + i) + 0.061 * b
      })
    }
  } else if (kind === 'lagoon' || kind === 'lamia') {
    const disk = joint(head, 0, 0.086, -0.191)
    disk.name = 'Tiara'
    const shell = kind === 'lagoon'
    if (shell) {
      const n = 19
      for (let i = 0; i < n; i++) {
        const a = -1.79 + (i / (n - 1)) * 3.58,
          h = 0.432 + 0.039 * cos(i * 3.1)
        scute(
          c,
          disk,
          i % 2 ? bone : hide,
          [0, -0.076, 0.007],
          [h * sin(a), h * cos(a), -0.14],
          0.087,
          0.059,
          -a,
        )
        if (i % 3 === 0)
          orb(disk, fire, (h - 0.079) * sin(a), (h - 0.079) * cos(a), -0.061, 0.022, 0.021, 0.022, 0, true)
      }
      moves.push((time, b) => {
        disk.rotation.x = -0.114 + 0.111 * b - 0.219 * pose.sleeping
      })
    } else {
      for (let i = -3; i <= 3; i++) {
        const a = i * 0.363,
          h = 0.311 + 0.188 * (1 - Math.abs(i) / 4)
        spine(
          disk,
          brass,
          [0.143 * sin(a), 0.106 * cos(a), 0.162],
          [0.393 * sin(a), 0.257 * cos(a), 0.094],
          [h * sin(a), h * cos(a), -0.059],
          0.059,
        )
      }
    }
    c.jewel(head, brass, 0, 0.18, 0.194, 0.082, 0.133, 0.04)
    c.jewel(head, fire, 0, 0.181, 0.227, 0.039, 0.079, 0.04, true)
  } else if (kind === 'siren' || kind === 'choir') {
    for (const s of sides) {
      const lobe = joint(head, s * w * 0.817, -0.027, -0.03)
      lobe.name = 'Shell:' + s
      if (kind === 'choir') {
        for (let j = 0; j < 4; j++) {
          const a = j * 0.461
          const funnel = panel(14, 9, (u, v) => {
            const r = 0.024 + 0.067 * v ** 2
            return [
              s * (0.314 + 0.211 * cos(a * 1.764)) * v,
              (0.342 * sin(a) - 0.119) * v + r * sin(u * PI * 2),
              -0.231 * v + r * cos(u * PI * 2),
            ]
          })
          bake(lobe, funnel, j % 2 ? plate : brass)
          orb(
            lobe,
            fire,
            s * (0.314 + 0.211 * cos(a * 1.764)),
            0.342 * sin(a) - 0.119,
            -0.221,
            0.033,
            0.039,
            0.037,
            0,
            true,
          )
        }
      } else {
        for (let i = 0; i < 8; i++) {
          const d = 0.086 * i
          const ribbon = (f) => [
            s * (0.072 + 0.239 * f + 0.075 * sin(PI * 2 * f + i * 2)),
            -0.061 + 0.266 * sin(PI * f) - d * f - 0.297 * f * f,
            -0.394 * f,
          ]
          const geo = panel(5, 14, (u, v) => {
            const p = ribbon(v)
            p[0] += (u - 0.5) * 0.136 * sin(v * PI) ** 0.68
            p[2] += 0.039 * sin(u * PI)
            return p
          })
          markMembrane(geo)
          bake(lobe, geo, i % 2 ? plate : hide)
          sweep(
            lobe,
            i % 4 ? hide : brass,
            Array.from({ length: 9 }, (_, j) => ribbon(j / 8)),
            [0.021, 0.014, 0.002],
          )
        }
      }
      moves.push((time, b) => {
        lobe.rotation.z = s * (0.159 * b + 0.131 * pose.feeding + 0.086 * sin(time * 4 + s))
      })
    }
  } else if (kind === 'peat' || kind === 'newt') {
    for (const s of sides) {
      const stem = joint(head, s * w * 0.817, 0.033, -0.027)
      stem.name = 'Gills:' + s
      for (let i = 0; i < 3; i++) {
        const y = 0.381 - i * 0.246
        const p = (t) => [s * t * (0.346 + 0.036 * sin(PI * t)), y * t, -0.127 * t * t]
        const flesh = kind === 'newt' ? 0xd2604a : plate
        sweep(stem, flesh, [p(0), p(0.47), p(1)], [0.044, 0.034, 0.01])
        for (let j = 0; j < 8; j++) {
          const base = p(0.28 + j * 0.091),
            side = 1 - 2 * (j % 2)
          spine(
            stem,
            j % 3 === 0 ? bone : flesh,
            base,
            [base[0] + s * 0.012, base[1] + side * 0.052, base[2]],
            [base[0] + s * 0.042, base[1] + side * 0.101, base[2] - 0.047],
            0.021,
          )
        }
      }
      moves.push((time, b) => {
        stem.rotation.y = s * (0.197 * sin(time * 2.1 + s * 0.473) + 0.161 * b + 0.232 * pose.sleeping)
      })
    }
  } else if (kind === 'reef' || kind === 'mica' || kind === 'relic') {
    for (let j = -4; j <= 4; j++) {
      const a = j * 0.344,
        h = 0.373 + 0.167 * cos(j * 3.25)
      if (kind === 'relic') {
        if (Math.abs(j) !== 4) continue
        const arc = [
          [sin(a) * 0.114, 0.088, 0.017],
          [sin(a) * 0.402, 0.324, 0.083],
          [sin(a) * 0.694, 0.428, 0.14],
        ]
        sweep(head, brass, arc, [0.032, 0.021, 0.005])
      } else if (kind === 'mica') {
        const g = new T.OctahedronGeometry(1, 0)
        // Six cut facets with flat normals, kept in the same indexed batch.
        g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
        g.scale(0.081, 0.199, 0.063)
          .rotateZ(-a)
          .translate(0.272 * sin(a), h * 0.681 * cos(a), -0.032)
        bake(head, g, j % 2 ? plate : 0x93806d)
      } else {
        const p = [h * sin(a), h * cos(a), -0.101]
        sweep(
          head,
          hide,
          [[0.146 * sin(a), 0.094, -0.067], [0.228 * sin(a), 0.227 * cos(a), -0.157], p],
          [0.071, 0.054, 0.03],
        )
        orb(head, bone, ...p, 0.041, 0.046, 0.039)
      }
    }
  } else if (kind === 'medusa') {
    // Fine stinging cilia rise behind the rim to keep the visual axis clear.
    for (let j = -6; j <= 6; j++) {
      const a = (j / 6) * PI
      const rows = [
        [sin(a) * 0.171, 0.051, -0.039],
        [sin(a) * 0.261, 0.286, -0.084],
        [sin(a) * 0.378, 0.36 + 0.11 * cos(a * 3), -0.281],
      ]
      sweep(head, plate, rows, [0.029, 0.014, 0.006])
      orb(head, fire, ...rows[2], 0.013, 0.028, 0.017, 0, true)
    }
  } else if (kind === 'astral' || kind === 'plasma') {
    const orbit = joint(head, 0, 0.094, -0.231)
    orbit.name = 'Orbit'
    for (let k = 0; k < 2; k++) {
      const r = 0.384 + k * 0.074
      const g = new T.TorusGeometry(r, k ? 0.012 : 0.018, 6, 56).rotateX(k ? -0.521 : 0.143)
      bake(orbit, g, k ? brass : plate)
      for (let i = 0; i < 7; i++) {
        const a = (i * PI) / 3.5 + k * 0.24
        orb(
          orbit,
          k ? plate : fire,
          r * cos(a),
          r * sin(a) * cos(k ? -0.521 : 0.143),
          r * sin(a) * sin(k ? -0.521 : 0.143),
          0.023,
          0.024,
          0.021,
          0,
          !k,
        )
      }
    }
    if (kind === 'plasma')
      for (let i = 0; i < 7; i++) {
        const arc = Array.from({ length: 11 }, (_, j) => {
          const a = (PI * i) / 3.5 + 0.039 * cos(14 * j + i),
            r = 0.137 + 0.033 * j
          return [r * cos(a), r * sin(a), 0.061 * sin(17 * j)]
        })
        sweep(orbit, fire, arc, [0.011, 0.008, 0.004], false, true)
      }
    moves.push((time) => {
      orbit.rotation.z = time * (kind === 'astral' ? 0.237 : 0.977)
    })
  } else if (kind === 'hydra' || kind === 'furnace' || kind === 'eel') {
    for (const s of sides)
      for (let k = 0; k < 4; k++) {
        const x = w * s * (0.593 + 0.111 * k),
          y = 0.173 - k * 0.051
        const end = [x * 1.89, y + (kind === 'eel' ? 0.039 : 0.199) - 0.094 * k, -0.412]
        const middle = [x * 1.52, y + 0.041, -0.263]
        spine(head, k === 0 ? bone : plate, [x * 0.943, y, 0.008], middle, end, 0.056)
        if (kind === 'furnace' || kind === 'eel') orb(head, fire, ...middle, 0.031, 0.042, 0.034, 0, true)
      }
  }
}

function mouth(c, head, w, length) {
  const {
    kind,
    shape: { muzzle, beat },
    hide,
    plate,
    fire,
    brass,
    bone,
    joint,
    moves,
    orb,
    spine,
    pose,
    sweep,
  } = c
  const jaw = joint(head, 0, -0.071, 0.013)
  jaw.name = 'Jaw'
  let feed
  if (muzzle === 'mask') {
    loft(
      c,
      jaw,
      hide,
      [
        [-0.227, 0.01, 0.018, 0.129],
        [-0.194, 0.094, 0.076, 0.118],
        [-0.117, 0.171, 0.112, 0.091],
        [-0.044, 0.18, 0.153, 0.032],
        [0.019, 0.096, 0.081, 0.087],
      ],
      { upright: true },
    )
    // A projecting ridge and two cheek planes form the nose of a ritual mask.
    for (const s of sides) {
      scute(
        c,
        head,
        kind === 'lamia' ? brass : plate,
        [s * 0.195, 0.007, 0.117],
        [s * 0.077, -0.108, 0.199],
        0.043,
        0.044,
        s * 0.52,
      )
      c.spine(
        head,
        brass,
        [s * 0.039, 0.188, 0.18],
        [s * 0.077, 0.191, 0.209],
        [s * 0.235, 0.144, 0.171],
        0.016,
      )
    }
    spine(head, hide, [0, 0.134, 0.167], [0, 0.01, 0.234], [0, -0.043, 0.284], 0.042)
    for (const s of sides) {
      sweep(
        head,
        plate,
        [
          [0, -0.083, 0.252],
          [s * 0.022, -0.079, 0.246],
          [s * 0.096, -0.091, 0.191],
        ],
        [0.015, 0.018, 0.007],
      )
      sweep(
        jaw,
        0x793f3f,
        [
          [0, -0.043, 0.234],
          [s * 0.042, -0.039, 0.212],
          [s * 0.091, -0.021, 0.18],
        ],
        [0.019, 0.017, 0.007],
      )
    }
    orb(head, c.black, 0, -0.107, 0.203, 0.091, 0.032, 0.024)
    feed = joint(jaw, 0, -0.024, 0.237)
  } else if (muzzle === 'beak') {
    for (const s of sides) {
      const base = joint(jaw, s * 0.147, -0.012, 0.108)
      base.name = 'Maxilla:' + s
      sweep(
        base,
        brass,
        [
          [0, 0, 0],
          [s * 0.037, -0.044, 0.128],
          [-s * 0.076, 0.012, 0.239],
          [-s * 0.146, 0.022, 0.219],
        ],
        [0.083, 0.077, 0.034, 0.006],
      )
      moves.push((time) => {
        base.rotation.y = s * (0.127 + 0.181 * pose.feeding) * (0.7 + 0.59 * cos(time * 11))
      })
      sweep(
        jaw,
        plate,
        [
          [s * 0.127, 0.067, 0.041],
          [s * 0.176, -0.116, 0.102],
          [s * 0.061, -0.152, 0.221],
        ],
        [0.051, 0.045, 0.009],
      )
    }
    feed = joint(jaw, 0, -0.067, 0.312)
  } else if (muzzle === 'trumpet' || muzzle === 'veil') {
    const bell = joint(jaw, 0, -0.021, 0.082)
    bell.name = 'Resonator'
    const size = muzzle === 'veil' ? 0.143 : 0.264
    loft(
      c,
      bell,
      plate,
      [
        [0.064, 0.097, 0.083],
        [0.129, 0.048, 0.053],
        [size, 0.083, 0.086],
        [size + 0.041, 0.121, 0.121],
        [size + 0.049, 0.089, 0.092],
        [size - 0.016, 0.028, 0.029],
      ],
      { power: 0.894 },
    )
    orb(bell, fire, 0, 0, size - 0.011, 0.038, 0.038, 0.039, 0, true)
    moves.push((time) => {
      bell.scale.setScalar(0.896 + 0.124 * sin(time * 6.184) + 0.147 * pose.feeding)
    })
    feed = joint(bell, 0, 0, size + 0.05)
  } else {
    const tooth = muzzle === 'fangs' || muzzle === 'volt'
    const width = w * (tooth ? 0.671 : 0.84)
    const flat = muzzle === 'toad'
    loft(
      c,
      jaw,
      hide,
      [
        [-0.159, 0, 0],
        [-0.063, w * 0.783, 0.103, -0.041],
        [0.064, w * 0.902, 0.094, -0.077],
        [length * 0.718, width, 0.062, -0.058],
        [length * 0.925, 0.681 * width, 0.037, -0.056],
        [length, 0, 0, -0.033],
      ],
      { power: flat ? 0.92 : 0.772 },
    )
    orb(jaw, 0x481e28, 0, -0.011, length * 0.463, width, 0.024, length * 0.477)
    for (const s of sides) {
      if (tooth) {
        for (let i = 0; i < 5; i++) {
          const a = i / 4,
            z = length * (0.399 + 0.452 * a),
            x = s * w * (0.903 - 0.31 * a)
          spine(
            head,
            bone,
            [x, -0.021, z],
            [x * 0.944, -0.074, z - 0.014],
            [x * 0.833, -0.113 - 0.082 * Number(i === 4), z - 0.041],
            i === 4 ? 0.035 : 0.016,
          )
        }
        const probe = joint(jaw, 0, -0.001, length * 0.709)
        sweep(
          probe,
          kind === 'plasma' ? fire : 0xb94053,
          [
            [0, 0, 0],
            [0, 0.019, 0.106],
            [s * 0.036, 0.013, 0.224],
            [s * 0.093, -0.012, 0.298],
          ],
          [0.026, 0.018, 0.009, 0.002],
        )
        moves.push((time) => {
          probe.scale.z = 0.16 + 0.72 * pose.feeding + 0.477 * (0.5 + 0.5 * cos(time * 7)) ** 6
        })
      }
      if (flat) {
        const throat = joint(jaw, s * w * 0.476, -0.096, 0.089)
        orb(throat, kind === 'newt' ? 0xc8553c : 0x9a853e, 0, -0.041, 0, 0.117, 0.127, 0.144)
        moves.push((time, b) => {
          throat.scale.setScalar(0.871 + 0.162 * b + 0.298 * pose.agitated + 0.157 * pose.friendly)
        })
      }
      if (muzzle === 'stone') {
        scute(c, jaw, bone, [s * 0.094, -0.012, 0.129], [s * 0.218, -0.244, 0.206], 0.071, 0.056, 0.38 * s)
      }
      orb(head, plate, 0.317 * w * s, 0.064, length * 0.887, 0.019, 0.014, 0.026, 0.441 * s)
    }
    feed = joint(jaw, 0, 0.023, length * 0.927)
  }
  const human = muzzle === 'mask'
  moves.push((t, b) => {
    const amount =
      0.086 +
      0.207 * pose.agitated +
      (0.423 * pose.feeding + 0.116 * pose.hungry) * (0.5 + 0.5 * cos(beat * t * 3.097))
    jaw.rotation.x = (human ? 0.41 : 1) * (0.032 * b + amount * (1 - 0.906 * pose.sleeping))
  })
  return feed
}

export function branchialHead(c, thorax, i) {
  const {
    shape: { muzzle, chest, beat },
    kind,
    hide,
    plate,
    bone,
    heads,
    anatomy,
    joint,
    gaze,
    sweep,
    orb,
    moves,
    pose,
    eye,
  } = c
  const side = Boolean(i)
  const scale = heads === 3 ? (side ? 0.734 : 0.913) : 1
  const w = {
    mask: 0.201,
    stone: 0.271,
    toad: 0.304,
    veil: 0.298,
    fangs: 0.241,
    trumpet: 0.204,
    beak: 0.274,
    volt: 0.193,
  }[muzzle]
  const length = {
    mask: 0.222,
    stone: 0.268,
    toad: 0.316,
    veil: 0.173,
    fangs: 0.399,
    trumpet: 0.191,
    beak: 0.217,
    volt: 0.321,
  }[muzzle]
  const centre = [
    i * (0.493 + 0.37 * chest),
    side ? -0.037 : heads === 3 ? 0.147 : 0.02,
    side ? 0.136 : 0.124,
  ]
  const stem = joint(thorax, 0, -0.359, -0.037)
  stem.name = 'Branch:' + i
  const head = joint(stem, centre[0], centre[1] + 0.359, centre[2] + 0.037)
  head.scale.setScalar(scale)
  head.userData.crestMount = [0, muzzle === 'mask' ? 0.143 : 0.086, -0.043, muzzle === 'mask' ? 0.549 : 0.476]
  const r = side ? 0.096 : 0.142
  const neck = [head.position.x, head.position.y, head.position.z]
  sweep(
    stem,
    hide,
    [
      [0, 0, 0],
      [neck[0] * 0.643, neck[1] * 0.408, 0.024],
      [neck[0] * 0.963, neck[1] * 0.689, neck[2] * 0.688],
      neck,
    ],
    [r * 1.35, r * 1.146, r * 0.887, r],
  )
  gaze(head, 0.381 * i)
  if (side)
    moves.push((t, b) => {
      stem.rotation.x = 0.066 * b + 0.162 * sin(t * beat + i * 2.83) * (1 - 0.789 * pose.sleeping)
      stem.rotation.z =
        i * (0.069 * sin(t * beat * 1.716 + i) + 0.091 * pose.friendly - 0.214 * pose.sleeping)
    })
  const seats = anatomy.eyes ?? (heads === 3 ? 4 : 2)
  const eyes = heads === 3 ? (side ? Number(seats === 4) : 2) : seats
  if (muzzle === 'mask') {
    loft(
      c,
      head,
      hide,
      [
        [-0.112, 0.106, 0.106, 0.029],
        [-0.066, 0.163, 0.152, 0.04],
        [0.043, 0.211, 0.218, 0.001],
        [0.192, 0.191, 0.184, -0.011],
        [0.266, 0.128, 0.139, -0.043],
        [0.312, 0, 0, -0.067],
      ],
      { upright: true },
    )
    for (const s of sides) {
      c.spine(
        head,
        hide,
        [s * 0.131, 0.037, -0.022],
        [s * 0.259, 0.063, -0.098],
        [s * 0.352, 0.162, -0.194],
        0.063,
      )
      c.jewel(head, c.brass, s * 0.224, -0.096, 0.01, 0.027, 0.077, 0.13 * s)
    }
  } else {
    const flat = muzzle === 'toad' || muzzle === 'beak'
    const h = muzzle === 'veil' ? 0.271 : flat ? 0.158 : 0.19
    const blunt = flat || muzzle === 'stone'
    loft(
      c,
      head,
      hide,
      [
        [-0.261, 0, 0, 0.029],
        [-0.137, 0.804 * w, 0.907 * h, 0.046],
        [0.017, w, h, 0.051],
        [length * 0.411, w * 0.936, h * 0.794, 0.04],
        [length * 0.799, w * (blunt ? 0.831 : 0.683), h * 0.548, 0.018],
        [length * 0.937, w * (blunt ? 0.529 : 0.456), h * 0.417, 0.017],
        [length, 0, 0, -0.004],
      ],
      { power: kind === 'mica' ? 0.471 : blunt ? 0.748 : 0.922 },
    )
    for (const s of sides) {
      if (muzzle === 'beak' || muzzle === 'veil')
        orb(head, plate, s * 0.179, -0.026, 0.047, 0.142, 0.077, 0.126)
      else if (muzzle === 'stone') c.jewel(head, bone, s * 0.121, -0.057, 0.128, 0.087, 0.113, 0.461 * s)
    }
  }
  const large = muzzle === 'toad' || muzzle === 'veil' || muzzle === 'beak'
  const mask = muzzle === 'mask'
  for (const s of sides) {
    if (eyes === 1 && s === 1) continue
    const x = eyes === 1 ? 0 : s * w * (large ? 0.714 : mask ? 0.469 : 0.613)
    const z = mask ? 0.204 : muzzle === 'veil' ? 0.202 : length * 0.581
    const y = mask ? 0.066 : large ? 0.178 : 0.148
    const size = mask
      ? 0.056
      : muzzle === 'stone'
        ? 0.066
        : muzzle === 'beak'
          ? 0.072
          : muzzle === 'veil'
            ? 0.083
            : large
              ? 0.098
              : kind === 'eel'
                ? 0.061
                : 0.079
    if (muzzle === 'beak')
      sweep(
        head,
        hide,
        [
          [x * 0.573, 0.086, -0.012],
          [x * 0.894, 0.141, 0.04],
          [x, y, z],
        ],
        [0.073, 0.063, 0.071],
      )
    orb(head, mask ? plate : hide, x, y - 0.016, z - 0.033, size * 1.428, size * 1.234, size * 1.195)
    if (eyes) {
      eye(head, x, y, z + size * 0.462, size, s * (mask ? 0.203 : 0.302))
      sweep(
        head,
        mask ? plate : hide,
        [
          [x - s * size, y + size * 0.634, z + size * 0.41],
          [x, y + 0.818 * size, z + size * 0.447],
          [x + s * size * 1.384, y + 0.063, z - 0.041],
        ],
        [0.01, mask ? 0.014 : 0.022, 0.005],
      )
      if (mask) {
        // A lower lid and a fine cheek line contain the reflective socket.
        sweep(
          head,
          hide,
          [
            [x - 0.051, y - 0.019, z + 0.025],
            [x, y - 0.036, z + 0.029],
            [x + 0.055, y - 0.014, z + 0.017],
          ],
          [0.007, 0.014, 0.006],
        )
        c.spine(
          head,
          c.brass,
          [s * 0.136, 0.014, 0.153],
          [s * 0.153, -0.041, 0.168],
          [s * 0.102, -0.101, 0.19],
          0.012,
        )
      }
      if (eyes === 4) {
        const x2 = mask ? 0.057 : x * 0.524,
          y2 = y + size * (mask ? 1.19 : 0.899)
        orb(head, plate, Math.abs(x2) * s, y2, z + 0.004, 0.061, 0.063, 0.054)
        eye(head, Math.abs(x2) * s, y2, z + 0.049, 0.034, s * 0.234)
      }
    } else {
      c.spine(
        head,
        bone,
        [x, y, z],
        [x * 1.329, y + 0.063, z + 0.021],
        [x * 1.662, y + 0.142, z - 0.071],
        0.043,
      )
    }
  }
  if (!side) crown(c, head, w)
  else
    for (const s of sides) {
      c.spine(
        head,
        plate,
        [w * s * 0.671, 0.117, -0.038],
        [w * s * 1.064, 0.211, -0.151],
        [w * s * 1.179, 0.241, -0.321],
        0.074,
      )
    }
  return mouth(c, head, w, length)
}
