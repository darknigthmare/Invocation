import * as T from 'three'
import { loft } from './morphology.js'
import { hub, box, helix, wheel } from './clockwork.js'
import { paper, wax, enamel, fabric, glass } from './effigy-finish.js'
const { sin, cos, PI } = Math
const halves = [-1, 1]

function chapel(c, g) {
  const { black, brass, bake, panel, moves, pose } = c
  const rose = c.joint(g, 0, 0.334, -0.296)
  rose.name = 'Rosette'
  const colors = [0xbf4044, 0x297681, 0x3f4ea3, 0xdc993a, 0x895881]
  for (let j = 0; j < 20; j++) {
    const a = (PI * j) / 10
    const l = 0.811 + (j % 2 ? 0.103 : 0)
    const petal = (u, v) => {
      const t = a + PI * (u - 0.5) * 0.094 * sin(v * PI) ** 0.391
      const r = 0.248 + v * (l - 0.248)
      return [r * sin(t), r * cos(t), 0.047 * sin(PI * u) * sin(PI * v)]
    }
    const shard = panel(6, 10, petal)
    bake(rose, shard, colors[(j * 3) % 5], false, glass)
    for (const k of [0, 1]) {
      const seam = Array.from({ length: 7 }, (_, i) => new T.Vector3(...petal(k, i / 6)))
      bake(rose, new T.TubeGeometry(new T.CatmullRomCurve3(seam), 8, 0.012, 5), black)
    }
    const pin = new T.TorusGeometry(0.051, 0.012, 4, 11).translate(0.741 * sin(a), 0.741 * cos(a), 0.019)
    bake(rose, pin, brass)
  }
  for (const r of [0.254, 0.962]) bake(rose, new T.TorusGeometry(r, 0.025, 6, 64), brass)
  for (let j = 0; j < 20; j++) {
    const a = (PI * j) / 10
    c.spine(
      rose,
      brass,
      [0.961 * sin(a), 0.961 * cos(a), 0],
      [0.873 * sin(a), 0.874 * cos(a), 0],
      [0.736 * sin(a), 0.736 * cos(a), 0],
      0.024,
    )
  }
  moves.push((time, b) => {
    rose.rotation.z = 0.137 * b + 0.364 * pose.agitated * sin(time * 2.7) + 0.143 * pose.friendly
  })
}

function candles(c, g) {
  const {
    brass,
    black,
    hide,
    fire,
    joint,
    orb,
    sweep,
    moves,
    pose,
    shape: { depth: d, radius: r },
  } = c
  for (let i = 0; i < 17; i++) {
    const a = (i * PI * 2) / 17,
      l = 0.126 + c.random() * 0.403
    const p = (u, v) => [r * u * sin(a), v, d * u * cos(a)]
    sweep(
      g,
      i % 2 ? hide : 0xc9a16d,
      [p(0.895, 0.217), p(1.038, 0.018), p(1.033, -l * 0.647), p(0.964, -l)],
      [0.083, 0.053, 0.027, 0.014],
    )
    orb(g, hide, ...p(0.964, -l), 0.033, 0.061, 0.041)
  }
  for (const s of halves)
    for (let j = 0; j < 3; j++) {
      const x = (0.383 + j * 0.148) * s,
        z = -0.213 + 0.121 * j
      const point = [x, 0.431 - 0.196 * j, z]
      const stem = joint(g, ...point)
      sweep(
        g,
        brass,
        [[x * 0.281, -0.149, 0.021], [x * 0.857, -0.107, z], [x, 0.147 - j * 0.179, z], point],
        [0.056, 0.036, 0.027, 0.034],
      )
      const h = 0.269 + 0.153 * c.random()
      hub(c, stem, brass, [0, -0.013, 0], 0.128, 0.074, 0)
      hub(c, stem, 0xdbc38a, [0, h * 0.5, 0], 0.081, h, 0, wax)
      for (let i = 0; i < 6; i++) {
        const a = (i * PI) / 3
        orb(stem, hide, 0.076 * cos(a), h - 0.058, 0.076 * sin(a), 0.019, 0.094 + 0.04 * sin(a + j), 0.016)
      }
      orb(stem, black, 0, h + 0.016, 0, 0.018, 0.062, 0.019)
      const flame = joint(stem, 0, h + 0.034, 0)
      flame.name = 'Wick:' + s + ':' + j
      loft(
        c,
        flame,
        fire,
        [
          [0, 0.013, 0.012],
          [0.057, 0.042, 0.044],
          [0.139, 0.021, 0.023],
          [0.228, 0, 0, -0.015, 0.034],
        ],
        { glow: true, upright: true, columns: 9, refine: 2 },
      )
      moves.push((t, b) => {
        flame.rotation.z = 0.17 * sin(t * 9.38 + j) + 0.451 * s * pose.agitated + 0.093 * b
        flame.scale.y = 0.847 + 0.158 * cos(t * 11.37 + s + j) + 0.204 * pose.agitated - 0.33 * pose.sleeping
      })
    }
}

export function relic(c, g) {
  const {
    kind,
    bone,
    plate,
    black,
    hide,
    fire,
    brass,
    bake,
    joint,
    orb,
    sweep,
    moves,
    pose,
    shape: { depth: d, radius: r, rise: h },
  } = c
  if (kind === 'rose') chapel(c, g)
  else if (kind === 'tallow') candles(c, g)
  else if (kind === 'fold') {
    for (const s of halves) {
      const fan = joint(g, s * 0.254, 0.086, -0.113)
      fan.name = 'Bellow:' + s
      for (let j = 0; j < 11; j++) {
        const a = j * 0.136
        const length = 0.494 + 0.364 * sin((PI * j) / 11)
        const page = c.panel(4, 8, (u, v) => {
          const p = a + 0.101 * u + 0.047 * v * v
          const k = 0.127 + (0.796 + 0.204 * (1 - Math.abs(2 * u - 1))) * length * v
          return [s * k * sin(p), k * cos(p), -0.118 * v * v + 0.069 * v * sin(PI * u)]
        })
        bake(fan, page, j % 2 ? hide : bone, false, paper)
        const p = (u) => [s * u * sin(a), u * cos(a), -0.11 * u]
        sweep(
          fan,
          plate,
          [p(0.121), p(0.281 + 0.226 * length), p(0.129 + 0.798 * length)],
          [0.005, 0.006, 0.003],
        )
      }
      hub(c, fan, brass, [0, 0, 0], 0.166, 0.074)
      moves.push((time, b) => {
        fan.rotation.z =
          -s * (0.038 + 0.126 * b - 0.246 * pose.agitated + 0.19 * pose.playing * sin(time * 3.411))
        fan.rotation.y = -s * (0.279 + 0.48 * pose.sleeping)
      })
    }
    for (let i = 0; i < 7; i++)
      box(
        c,
        g,
        i % 2 ? bone : hide,
        [0, -0.071 * i + 0.21, d - 0.038 * i],
        [0.766 - 0.069 * i, 0.119, 0.039],
        0,
        -0.42,
        0,
        paper,
      )
  } else if (kind === 'husk') {
    for (const s of halves) {
      for (let i = 0; i < 4; i++) {
        const g0 = joint(g, s * (0.41 + 0.034 * i), 0.448 - 0.107 * i, -0.041)
        g0.rotation.z = -s * (0.034 + i * 0.093)
        loft(
          c,
          g0,
          i % 2 ? plate : hide,
          [
            [-0.128, 0.237, 0.299],
            [-0.103, 0.28, 0.331],
            [0, 0.273, 0.352],
            [0.114, 0.193, 0.294],
            [0.147, 0.026, 0.13],
          ],
          { upright: true, power: 0.547, columns: 16, refine: 2 },
        )
        for (let j = -1; j < 2; j++) orb(g0, brass, 0.112 * j, -0.097, 0.332, 0.023)
        if (!i)
          c.spine(
            g0,
            bone,
            [s * 0.113, 0.046, 0],
            [s * 0.247, 0.163, -0.139],
            [s * 0.381, 0.541, -0.232],
            0.107,
          )
        moves.push((t, b) => {
          g0.rotation.x = 0.066 * b + 0.361 * pose.agitated + 0.134 * pose.feeding * sin(t * 4.137)
        })
      }
      sweep(
        g,
        brass,
        [
          [s * 0.217, 0.391, 0.282],
          [s * 0.347, 0.241, 0.287],
          [s * 0.144, 0.091, 0.388],
          [0, -0.196, 0.336],
        ],
        [0.071, 0.056, 0.031, 0.011],
      )
      for (let i = 0; i < 4; i++)
        c.scaleBlade(
          g,
          i % 2 ? hide : plate,
          [s * (0.214 + i * 0.042), 0, 0.211 - 0.062 * i],
          [s * (0.314 + 0.081 * i), -0.558 + 0.032 * i, 0.37 - i * 0.05],
          0.107,
          0.046,
        )
    }
    c.brooch(g, 0, 0.117, d, 0.109)
  } else if (kind === 'spring') {
    const stage = joint(g, 0, 0.164, -0.113)
    stage.name = 'Release'
    for (const s of halves)
      for (let j = 0; j < 3; j++) {
        const turn = joint(stage, s * (0.209 + j * 0.113), 0.007, -0.021)
        turn.rotation.z = -s * (0.364 + 0.374 * j)
        helix(c, turn, j % 2 ? plate : brass, [0, 0, 0], 0.086, 0.686, 10)
        orb(turn, hide, 0, 0.692, 0, 0.103)
        c.jewel(turn, fire, 0, 0.7, 0.094, 0.056, 0.073, 0, true)
        moves.push((time, b) => {
          turn.scale.y = 0.847 + 0.171 * cos(time * 4.391 - 0.682 * j) + 0.193 * pose.agitated + 0.139 * b
        })
      }
    wheel(c, g, [0, -0.061, 0.271], 0.221, 18, 1.63)
    c.ring(g, plate, 0, 0.154, -0.253, 0.583, 0.041)
  } else if (kind === 'doll') {
    for (const s of halves) {
      const key = joint(g, s * 0.311, 0.423, -0.118)
      key.name = 'Key:' + s
      hub(c, key, plate, [0, 0.018, 0], 0.073, 0.219)
      for (let j = 0; j < 2; j++) c.ring(key, brass, 0.162 * s, j ? 0.097 : -0.097, -0.094, 0.118, 0.027)
      moves.push((time, b) => {
        key.rotation.z = s * (time * 0.47 + 0.087 * b)
      })
    }
    const skirt = joint(g, 0, 0.252, 0)
    loft(
      c,
      skirt,
      plate,
      [
        [-0.651, 0.544, 0.514],
        [-0.583, 0.551, 0.54],
        [-0.422, 0.417, 0.391],
        [-0.147, 0.263, 0.236],
        [0, 0.306, 0.23],
      ],
      {
        lane: fabric,
        columns: 48,
        power: 0.915,
        upright: true,
        emboss: ([x, y, z], a, v) => {
          const k = 1 + 0.09 * cos(a * 12) * (1 - v)
          return [x * k, y + 0.036 * sin(12 * a) * (1 - v), z * k]
        },
      },
    )
    for (let i = 0; i < 24; i++) {
      const a = (i * PI) / 12
      const x = sin(a) * 0.553,
        z = cos(a) * 0.533
      orb(skirt, bone, x, -0.604, z, 0.042, 0.053, 0.041)
      if (i % 2 === 0) orb(skirt, brass, x * 1.058, -0.712, z * 1.081, 0.039, 0.037, 0.034)
    }
    for (const s of halves) {
      const pin = joint(g, s * 0.098, 0.377, d * 0.964)
      pin.rotation.z = s * 0.893
      c.jewel(pin, plate, 0, 0, 0, 0.158, 0.239)
      c.jewel(pin, hide, 0, 0, 0.037, 0.084, 0.173)
    }
    c.brooch(g, 0, 0.299, d, 0.079)
    moves.push((t, b) => {
      skirt.rotation.y = 0.281 * b + 0.167 * sin(t * 2.813) * pose.playing
    })
  } else if (kind === 'reel') {
    for (const s of halves) {
      const x = s * 0.488
      const reel = joint(g, x, 0.45, -0.243)
      reel.name = 'Recorder:' + s
      hub(c, reel, black, [0, 0, 0], 0.357, 0.193)
      for (const z of [-0.094, 0.094]) {
        wheel(c, reel, [0, 0, z], 0.41, 18, s * 0.731)
        c.ring(reel, brass, 0, 0, z, 0.388, 0.015)
      }
      for (let j = 0; j < 3; j++) {
        const loop = c.panel(3, 27, (u, v) => {
          const a = v * PI * 1.73
          const arc = 0.489 + 0.097 * j + 0.117 * sin(v * 4 * PI)
          return [
            x + s * arc * sin(a) * 0.738,
            0.424 + arc * cos(a) - 0.477 * v,
            (u - 0.5) * 0.084 - 0.196 + 0.391 * v + 0.045 * j,
          ]
        })
        bake(g, loop, j % 2 ? hide : plate)
      }
    }
    for (let j = -4; j <= 4; j++)
      box(c, g, j % 2 ? brass : plate, [j * 0.068, 0.018, d + 0.031], [0.043, 0.218, 0.056])
    c.flex(
      g,
      'Tape',
      (p) => {
        const a = T.MathUtils.smoothstep(Math.abs(p.x), 0.617, 0.93)
        p.y += a * 0.097 * cos(p.x * 3.1)
        p.z += a * 0.18 * sin(p.y * 8)
      },
      (t) => 0.76 * sin(t * 2.178),
    )
  } else if (kind === 'stitch') {
    for (let j = 0; j < 12; j++) {
      const a = (PI * j) / 6
      const x = 0.564 * sin(a),
        z = 0.395 * cos(a)
      const g0 = joint(g, x, 0.132, z)
      g0.rotation.y = a
      loft(
        c,
        g0,
        j % 2 ? plate : hide,
        [
          [-0.562, 0.02, 0.031],
          [-0.39, 0.113, 0.091],
          [-0.128, 0.162, 0.137],
          [0.181, 0.147, 0.116],
          [0.379, 0.041, 0.046],
        ],
        { upright: true, lane: fabric, power: 0.678, columns: 12, refine: 2 },
      )
      for (let i = 0; i < 5; i++)
        box(
          c,
          g0,
          bone,
          [0.114, 0.122 - 0.092 * i, 0.076],
          [0.084, 0.018, 0.02],
          i % 2 ? 0.429 : -0.429,
          0,
          0.419,
        )
      if (!j || j === 10 || j === 3) {
        hub(c, g0, brass, [0, -0.116, 0.162], 0.092, 0.039)
        for (const s of halves)
          for (const k of halves) orb(g0, plate, s * 0.031, -0.116 + k * 0.031, 0.182, 0.018)
      }
      moves.push((time, b) => {
        g0.rotation.x = -0.176 * b + 0.116 * pose.playing * sin(time * 4 + a)
      })
    }
    for (let j = 0; j < 5; j++) {
      const p = c.panel(3, 8, (u, v) => [
        0.764 * (v - 0.5),
        0.369 + j * 0.052 + 0.073 * sin(PI * u),
        0.327 - 0.111 * v * v,
      ])
      bake(g, p, j % 2 ? plate : hide, false, fabric)
    }
  } else if (kind === 'pipes') {
    for (const s of halves) {
      for (let i = 0; i < 6; i++) {
        const pipe = joint(g, s * (0.291 + 0.115 * i), 0.188, -0.189 - 0.046 * i)
        const l = 0.427 + 0.541 * (1 - i / 6)
        pipe.rotation.z = -s * 0.097 * i
        hub(c, pipe, i % 2 ? brass : hide, [0, l * 0.437, 0], 0.065, l, 0)
        for (const y of [0.023, l * 0.141, l * 0.873]) hub(c, pipe, brass, [0, y, 0], 0.076, 0.038, 0)
        hub(c, pipe, black, [0, l * 0.938, 0], 0.047, 0.014, 0)
        box(c, pipe, black, [0, l * 0.652, 0.063], [0.054, 0.02, 0.01])
        sweep(
          g,
          brass,
          [
            [0, 0.013, -0.273],
            [s * 0.548, -0.059, -0.21],
            [s * (0.291 + 0.115 * i), 0.146, -0.189 - 0.046 * i],
          ],
          [0.053, 0.041, 0.046],
        )
      }
    }
    const keys = joint(g, 0, 0.021, d)
    keys.name = 'Bellows'
    for (let i = -5; i <= 5; i++) {
      const g0 = joint(keys, i * 0.052, 0, -0.0031 * i * i)
      g0.rotation.y = i * 0.128
      box(c, g0, bone, [0, 0, 0], [0.051, 0.248, 0.047], 0, 0, 0, enamel)
      if (i % 3 !== 0) box(c, g0, black, [-0.021, 0.067, 0.034], [0.031, 0.137, 0.036])
      moves.push((time) => {
        g0.rotation.x = 0.175 * pose.playing * sin(time * 4.371 + i)
      })
    }
    for (let j = 0; j < 7; j++)
      hub(c, g, plate, [0, -0.107 - 0.041 * j, 0], 0.367 - 0.023 * j, 0.021, 0, fabric)
    moves.push((time, b) => {
      keys.position.z = d + 0.062 * b
    })
  }
}
