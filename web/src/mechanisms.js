import * as T from 'three'
import { loft } from './morphology.js'
import { hub, box, helix, wheel } from './clockwork.js'
import { copper, enamel } from './effigy-finish.js'
const { sin, cos, PI } = Math
const sides = [-1, 1]

function ventricles(c, base, mechanical) {
  const {
    black,
    brass,
    bone,
    plate,
    fire,
    orb,
    joint,
    sweep,
    moves,
    pose,
    shape: { depth: d, radius: r },
  } = c
  const heart = joint(base, 0, 0.012, d)
  heart.name = 'Ventricle'
  orb(base, black, 0, 0.024, d, 0.251, 0.264, 0.098)
  for (const s of sides) {
    orb(heart, mechanical ? brass : 0x9d2933, s * 0.072, 0.052, 0.096, 0.084, 0.144, 0.086, -s * 0.426)
    orb(heart, fire, s * 0.066, 0.048, 0.155, 0.05, 0.108, 0.042, -s * 0.428, true)
    for (let j = 0; j < 3; j++) {
      const y = 0.088 + j * 0.079
      sweep(
        base,
        j % 2 ? plate : brass,
        [
          [s * 0.064, y, d + 0.046],
          [s * 0.186, y + 0.16, d + 0.052],
          [s * (r + 0.054), y + 0.243, 0.021],
          [s * r * 0.514, y + 0.063, -d * 0.801],
        ],
        [0.018, 0.034, 0.039, 0.041],
      )
    }
    for (let j = 0; j < 4; j++) {
      const y = 0.151 - 0.096 * j
      sweep(
        base,
        mechanical ? brass : bone,
        [
          [s * 0.112, y, -d],
          [s * r, y + 0.062, 0],
          [s * 0.296, y - 0.061, d + 0.006],
          [s * 0.119, y - 0.105, d + 0.189],
        ],
        [0.062, 0.049, 0.036, 0.012],
      )
    }
  }
  moves.push((time, b) => {
    const u = (time * 1.147) % 1
    const beat =
      Math.exp(-((u - 0.24) ** 2) * 315) +
      0.732 * Math.exp(-((u - 0.475) ** 2) * 434) +
      pose.agitated * 0.973 * Math.exp(-((u - 0.752) ** 2) * 316)
    heart.scale.setScalar(0.977 + beat * (0.171 + 0.13 * pose.agitated) + 0.063 * b)
  })
}

export function engine(c, base) {
  const {
    kind,
    bone,
    plate,
    brass,
    black,
    hide,
    fire,
    joint,
    shape: { radius: r, depth: d, rise: h },
    spine,
    bake,
    orb,
    sweep,
    moves,
    pose,
  } = c
  if (kind === 'systole' || kind === 'pulse') {
    const clock = kind === 'pulse'
    ventricles(c, base, clock)
    if (clock) {
      wheel(c, base, [0, 0.36, -0.266], 0.739, 36, -0.377, 'Heart wheel')
      for (const s of sides) wheel(c, base, [s * 0.418, 0.112, d * 0.627], 0.224, 15, s * 1.16)
    } else {
      for (const s of sides)
        for (let i = 0; i < 4; i++) {
          const x = s * (0.157 + 0.125 * i)
          sweep(
            base,
            plate,
            [
              [s * r * 0.468, 0.204, -d * 0.528],
              [x, 0.419, -0.277],
              [x * 1.317, 0.78 - 0.086 * i, -0.168],
              [s * 0.13, 0.306, 0.066],
            ],
            [0.041, 0.055, 0.034, 0.013],
          )
          orb(base, fire, x * 1.313, 0.773 - 0.086 * i, -0.164, 0.036, 0.043, 0.039, 0, true)
        }
    }
  } else if (kind === 'prisoner') {
    const shroud = joint(base, 0, 0.527, -0.061)
    shroud.name = 'Cloister'
    for (let i = 0; i < 17; i++) {
      const a = (i / 16) * PI * 1.557 - PI * 0.778
      const p = (u, v) => [u * sin(a), v, -u * cos(a)]
      sweep(
        shroud,
        i % 2 ? plate : brass,
        [p(0.372, -0.621), p(0.539, 0.027), p(0.426, 0.359), p(0.043, 0.748)],
        [0.032, 0.024, 0.024, 0.016],
      )
    }
    hub(c, shroud, brass, [0, 0.732, 0], 0.211, 0.057, 0)
    c.ring(shroud, brass, 0, 0.849, 0, 0.118, 0.032)
    for (const s of sides)
      for (let j = 0; j < 3; j++) {
        const x = s * (0.361 + j * 0.122)
        const g = joint(base, x, 0.337, -0.153)
        sweep(
          base,
          plate,
          [
            [s * 0.137, 0.327, 0],
            [s * 0.468, 0.554, -0.117],
            [x, 0.341, -0.152],
          ],
          [0.052, 0.042, 0.026],
        )
        for (let i = 0; i <= 6; i++) {
          const loop = new T.TorusGeometry(0.051, 0.011, 4, 12)
          loop
            .scale(0.812, 1.173, 1)
            .rotateY(i % 2 ? PI * 0.5 : 0)
            .translate(0, -i * 0.091, 0)
          bake(g, loop, brass)
        }
        c.jewel(g, fire, 0, -0.619, 0, 0.037, 0.082, 0, true)
        moves.push((time) => {
          g.rotation.z = 0.174 * sin(time * 2.319 + j * 0.48)
        })
      }
    moves.push((t, b) => {
      shroud.rotation.y = 0.108 * b - 0.121 * pose.agitated * sin(t * 4.237)
    })
  } else if (kind === 'golem') {
    for (const s of sides)
      for (let j = 0; j < 4; j++) {
        const g = joint(base, s * 0.419, 0.418 - 0.152 * j, -0.036)
        const h = 0.163 - 0.019 * j
        box(c, g, plate, [s * 0.089, 0, 0], [0.48, h, 0.692], s * 0.154, 0, s * 0.269)
        box(c, g, hide, [s * 0.084, 0.024, 0], [0.499, 0.043, 0.721], s * 0.154, 0, s * 0.269, enamel)
        for (let i = 0; i < 3; i++) orb(g, brass, -s * 0.018 + i * s * 0.078, 0.009, 0.348, 0.024)
        spine(g, bone, [s * 0.193, 0, -0.052], [s * 0.348, 0.133, -0.09], [s * 0.41, 0.278, -0.189], 0.083)
        moves.push((time, b) => {
          g.rotation.z = s * (0.072 * b + 0.146 * pose.agitated + 0.053 * sin(time * 2.23 - j * 0.493))
        })
      }
    hub(c, base, black, [0, 0.009, d], 0.164, 0.091)
    for (let j = -2; j <= 2; j++)
      box(c, base, brass, [0.056 * j, 0.021, d + 0.068], [0.029, 0.251 - 0.031 * Math.abs(j), 0.068])
  } else if (kind === 'kettle') {
    hub(c, base, plate, [0, 0.04, d], 0.227, 0.113)
    hub(c, base, bone, [0, 0.04, d + 0.068], 0.19, 0.041, PI / 2, enamel)
    for (let i = 0; i < 19; i++) {
      const a = (i / 18 - 0.5) * PI * 1.35
      box(
        c,
        base,
        i > 15 ? 0x9b1927 : plate,
        [0.16 * sin(a), 0.04 + 0.16 * cos(a), d + 0.093],
        [0.012, i % 3 ? 0.031 : 0.06, 0.01],
        -a,
      )
    }
    const needle = joint(base, 0, 0.041, d + 0.107)
    needle.name = 'Gauge'
    spine(needle, plate, [0, -0.059, 0], [0, 0.049, 0], [0, 0.179, 0], 0.021)
    orb(needle, brass, 0, 0, 0, 0.033)
    moves.push((time, b) => {
      needle.rotation.z = 0.194 + b * 0.683 - 1.383 * pose.agitated - 0.084 * cos(time * 8.766)
    })
    for (const s of sides) {
      const x = 0.471 * s
      hub(c, base, plate, [x, 0.453, -0.188], 0.097, 0.712, 0)
      for (let j = 0; j < 4; j++) hub(c, base, brass, [x, 0.513 + j * 0.103, -0.188], 0.138, 0.043, 0)
      for (let i = 0; i < 3; i++) {
        const point = [s * (r + 0.069 * i), 0.507 - 0.193 * i, 0.016]
        sweep(
          base,
          hide,
          [
            [s * 0.113, 0.178 - 0.084 * i, -d * 0.924],
            point,
            [s * (r + 0.207), 0.149 - 0.081 * i, 0.111],
            [s * r * 0.512, -0.173 + 0.076 * i, d * 0.787],
          ],
          [0.042, 0.044, 0.036, 0.027],
        )
      }
    }
  } else if (kind === 'pump') {
    for (let j = 0; j < 2; j++)
      for (const s of sides) {
        const x = s * (0.247 + 0.277 * j)
        const axis = joint(base, x, 0.173, -0.129 - 0.107 * j)
        axis.name = 'Ram:' + s + ':' + j
        axis.rotation.z = -s * (0.179 + j * 0.187)
        hub(c, axis, plate, [0, 0.155, 0], 0.106, 0.544, 0)
        for (const y of [0.107, 0.396]) hub(c, axis, brass, [0, y, 0], 0.144, 0.064, 0)
        const piston = joint(axis, 0, 0.39, 0)
        hub(c, piston, bone, [0, 0.041, 0], 0.062, 0.528, 0)
        hub(c, piston, hide, [0, 0.286, 0], 0.123, 0.081, 0)
        helix(c, piston, brass, [0, 0.068, 0], 0.091, 0.181, 5)
        sweep(
          base,
          black,
          [
            [x, 0.292, -0.073],
            [x * 1.43, 0.414, -0.031],
            [x * 1.574, 0.263, 0.199],
            [x, 0.111, 0.352],
          ],
          [0.047, 0.041, 0.046, 0.039],
        )
        moves.push((t, b) => {
          piston.position.y = 0.416 + 0.136 * sin(t * 3.46 + j * PI + s) + b * 0.068
        })
      }
    for (const s of sides) wheel(c, base, [s * 0.328, 0.156, d * 0.819], 0.154, 12, s * 2.081)
  } else if (kind === 'wheel') {
    wheel(c, base, [0, 0.353, -0.377], 0.858, 36, -0.347, 'Flywheel')
    for (const s of sides) {
      wheel(c, base, [s * 0.462, 0.392, 0.076], 0.429, 24, s * 0.692)
      wheel(c, base, [s * 0.321, -0.089, 0.358], 0.242, 14, -s * 1.223)
      const axis = joint(base, s * 0.445, 0.478, -0.152)
      axis.rotation.y = s * PI * 0.323
      for (let i = 0; i < 2; i++)
        wheel(c, axis, [0, 0.059 + i * 0.123, -i * 0.117], 0.316 - 0.092 * i, 16, s * 0.926)
    }
    hub(c, base, plate, [0, 0.041, d], 0.204, 0.091)
    wheel(c, base, [0, 0.051, d + 0.067], 0.164, 16, 0.91)
  } else if (kind === 'optic') {
    const fans = joint(base, 0, 0.287, -0.193)
    fans.name = 'Filaments'
    for (let j = 0; j < 63; j++) {
      const a = j * 2.39996
      const u = 0.349 + 0.813 * ((j % 13) / 13)
      const n = 0.346 + 0.654 * (0.5 + 0.5 * sin(j * 0.588))
      const x = u * cos(a),
        z = u * sin(a) * 0.517
      const point = [x, (n * 0.861 + 0.213) * (1 - 0.286 * Math.abs(x)), z - 0.136]
      const path = [
        [x * 0.128, 0.048, -0.118],
        [x * 0.426, 0.589 * n, z * 0.315 - 0.119],
        [x * 0.797, n + 0.151, z * 0.817 - 0.112],
        point,
      ]
      sweep(fans, j % 2 ? hide : brass, path, [0.014, 0.011, 0.008, 0.004])
      if (j % 3 === 0) sweep(fans, fire, path.slice(1), [0.004, 0.003, 0.001], false, true)
      orb(fans, j % 3 ? fire : 0xb399ff, ...point, 0.014, 0.026, 0.016, a * 0.223, true)
    }
    c.flex(
      fans,
      'Caress',
      (p) => {
        const f = Math.max(0, p.y - 0.061)
        p.x += 0.107 * f * sin(3 * p.z + 1.182)
        p.z += 0.124 * f * cos(p.x * 3.1)
      },
      (time, b) => 0.67 * sin(time * 1.841) + 0.323 * b,
    )
  } else if (kind === 'urn') {
    for (const s of sides) {
      const handle = [
        [s * 0.199, 0.564, -0.139],
        [s * 0.473, 0.77, -0.144],
        [s * 0.726, 0.548, -0.114],
        [s * 0.568, 0.153, -0.066],
        [s * 0.271, 0.037, 0.036],
      ]
      sweep(base, bone, handle, [0.053, 0.066, 0.059, 0.036, 0.05])
      for (let j = 0; j < 5; j++)
        c.scaleBlade(
          base,
          hide,
          [s * 0.392, 0.342 - j * 0.071, 0.136],
          [s * (0.655 - 0.088 * j), 0.666 - 0.154 * j, 0.239],
          0.074,
          0.042,
        )
    }
    for (let i = 0; i < 13; i++) {
      const a = (2 * PI * i) / 13
      const b = joint(base, r * 0.918 * sin(a), -0.069, d * 0.914 * cos(a))
      b.rotation.y = a
      loft(
        c,
        b,
        hide,
        [
          [-0.311, 0, 0],
          [-0.194, 0.076, 0.059],
          [-0.04, 0.103, 0.071],
          [0.106, 0.081, 0.077],
          [0.223, 0, 0],
        ],
        { upright: true, power: 0.88, columns: 11, refine: 2, lane: enamel },
      )
      c.jewel(b, plate, 0, -0.061, 0.067, 0.041, 0.082)
    }
  }
}
