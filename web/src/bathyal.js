import * as T from 'three'
import { markMembrane } from './subsurface.js'
import { loft, scute } from './morphology.js'
const { cos, sin, PI } = Math
const halves = [-1, 1]

// A logarithmic coil, with the diameter of each chamber following the
// growth of the outer lip. The open end curls directly into the mantle.
function chambers(c, g) {
  const { bone, plate, hide, fire, joint, sweep, bake, orb } = c
  const shell = joint(g, 0, 0.458, -0.227)
  shell.name = 'Phragmocone'
  shell.rotation.y = 0.716
  const whorl = (u, v) => {
    const a = PI * 4.716 * (v - 1) + PI * 0.53
    const r = 0.446 * Math.exp(2.344 * (v - 1))
    const t = 2 * PI * u
    const d = r * 0.864 * (1 + 0.024 * cos(PI * 66 * v))
    const k = r + d * cos(t)
    return [sin(a) * k, k * cos(a), d * 0.927 * sin(t)]
  }
  bake(shell, c.panel(22, 112, whorl), bone, false, 24)
  for (let j = 0; j < 29; j++) {
    const v = 0.18 + j * 0.029
    const stripe = c.panel(17, 3, (u, k) => {
      const t = v + 0.011 * cos(2 * PI * u) + 0.0074 * k
      const p = whorl(u, t)
      return [p[0] * 1.006, p[1] * 1.006, p[2] * 1.009]
    })
    bake(shell, stripe, j % 3 ? 0x9b4832 : hide, false, 24)
  }
  for (const s of halves) {
    const seam = Array.from({ length: 77 }, (_, i) => whorl(s * 0.25, i / 76))
    sweep(shell, plate, seam, [0.003, 0.009, 0.017])
    orb(shell, fire, 0, 0, s * 0.081, 0.047, 0.046, 0.023, 0, true)
  }
  const lip = Array.from({ length: 29 }, (_, i) => whorl(i / 28, 1))
  sweep(shell, hide, lip, [0.043, 0.056, 0.031, 0.048])
  const hood = whorl(0, 1)
  loft(
    c,
    shell,
    plate,
    [
      [-0.492, 0.071, 0.061, -0.376, hood[0] * 0.544],
      [-0.273, 0.226, 0.199, -0.139, 0.432],
      [0, 0.301, 0.277, 0, 0.418],
      [0.263, 0.217, 0.177, -0.168, 0.451],
      [0.416, 0.059, 0.084, -0.342, 0.221],
    ],
    { lane: 24 },
  )
}

function streamers(c, g) {
  const {
    kind,
    anatomy,
    hide,
    plate,
    bone,
    fire,
    shape: { filaments: n, radius: r, shoulder: d },
    sweep,
    joint,
    moves,
    pose,
    orb,
    bake,
  } = c
  const slim = kind === 'nautilus' || kind === 'siphon'
  const suckers = kind === 'squid'
  for (let i = 0; i < n; i++) {
    const a = (PI * 2 * (i + 0.381)) / n
    const root = joint(g, 0.644 * r * sin(a), -0.206, 0.667 * d * cos(a))
    c.cluster(g, root)
    root.name = 'Streamer:' + i
    const turn = 0.32 * cos(3 * a)
    const size = slim ? 0.032 : suckers ? 0.086 : 0.079
    const long = i === 1 || i === 6
    const l = (slim ? 0.591 : suckers ? (long ? 0.893 : 0.741) : 0.503) * (0.922 + 0.133 * cos(2 * a))
    const endpoint = slim ? 0.433 : suckers && long ? 0.674 : 0.347
    const p = (u, v, w) => [u * sin(a + w), v, u * cos(a + w)]
    const pts = [
      [0, 0.073, 0],
      p(0.196, -l * 0.217, 0.121),
      p(endpoint * 0.679, -l * 0.666, 0.167 + turn),
      p(endpoint, -l * 0.863, 0.364),
      p(endpoint + 0.097, -l * 0.731, 0.51),
      p(endpoint + 0.142, -l * 0.381, 0.541),
    ]
    const shape = sweep(root, i % 2 ? hide : plate, pts, [
      size,
      size * 1.155,
      size * 0.642,
      size * 0.436,
      size * 0.234,
      0.002,
    ])
    if (suckers) {
      for (let j = 0; j < 13; j++) {
        const t = 0.129 + 0.055 * j
        const tangent = shape.getTangentAt(t)
        const f = shape.getPointAt(t)
        const k = 1.19 - 0.993 * t
        const axis = new T.Vector3(sin(a), -0.621, cos(a))
        axis.addScaledVector(tangent, -axis.dot(tangent)).normalize()
        const base = new T.Vector3().crossVectors(tangent, axis)
        for (const s of halves) {
          const center = f
            .clone()
            .addScaledVector(axis, (0.532 + 0.064 * cos(j)) * size * k)
            .addScaledVector(base, s * 0.034 * k)
          const ring = new T.TorusGeometry(0.026 * k, 0.011 * k, 4, 9)
          ring.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), axis))
          bake(root, ring.translate(center.x, center.y, center.z), bone)
        }
      }
    } else if (!slim) {
      for (let j = 0; j < 4; j++)
        orb(root, i % 3 ? bone : fire, ...pts[j + 1], 0.024, 0.059, 0.026, turn, !(i % 3))
    }
    moves.push((time, b) => {
      root.rotation.y = 0.173 * cos(time * 1.68 + a) + 0.218 * pose.friendly
      root.rotation.x = 0.096 * b + 0.129 * sin(time * 1.386 + a) - 0.076 * pose.sleeping
      root.rotation.z = 0.116 * sin(time * 1.978 - a) + 0.086 * pose.playing * sin(time * 3.13)
    })
  }
  if (anatomy.tail === 'tendril') {
    const tail = joint(g, 0, -0.013, -0.889 * d)
    tail.name = 'Tail:0'
    const trail = [
      [0, 0, 0.087],
      [0.173, -0.241, -0.189],
      [0.011, -0.471, -0.468],
      [-0.256, -0.404, -0.56],
      [-0.251, -0.137, -0.587],
      [-0.167, -0.037, -0.641],
    ]
    sweep(tail, plate, trail, [0.081, 0.093, 0.051, 0.041, 0.016, 0.003])
    for (let j = 1; j < trail.length; j++) orb(tail, fire, ...trail[j], 0.033, 0.052, 0.03, 0, true)
    c.flex(
      tail,
      'Swirl',
      (p) => {
        const k = T.MathUtils.smoothstep(-p.z, 0.094, 0.57)
        p.x += 0.144 * k
        p.y += 0.067 * k
      },
      (t) => sin(t * 2.813),
    )
  }
}

function winnow(c, g, s, level = 0) {
  const {
    shape: { radius, shoulder },
    hide,
    plate,
    fire,
    kind,
    joint,
    moves,
    pose,
    sweep,
    bake,
  } = c
  const root = joint(g, s * radius * 0.726, 0.11 + level * 0.201, -0.047)
  root.name = 'Skirt:' + s + ':' + level
  const length = kind === 'beacon' ? 0.721 : kind === 'squid' ? 0.468 : 0.516
  const profile = (u, v) => {
    const a = PI * u
    const k = sin(a) ** 0.689
    const rib = 1 + 0.064 * cos(u * 18 * PI)
    return [
      s * (0.106 + length * v * k) * rib,
      0.086 * k + (0.517 - u) * shoulder + 0.381 * k * v - level * 0.268 * v,
      shoulder * (0.881 - 2.013 * u) - 0.306 * v * v,
    ]
  }
  const veil = c.panel(36, 9, profile)
  markMembrane(veil)
  bake(root, veil, level % 2 ? plate : hide, false, 22)
  for (let j = 0; j < 10; j++) {
    const pts = [profile(j / 9, 0), profile(j / 9, 0.422), profile(j / 9, 0.764), profile(j / 9, 1)]
    sweep(root, plate, pts, [0.018, 0.011, 0.007, 0.002])
    if (j % 2) c.orb(root, fire, ...pts[2], 0.013, 0.018, 0.019, 0, true)
  }
  moves.push((time, b) => {
    root.rotation.z =
      s *
      (0.218 * sin(time * 2.156 + level * 0.45) + 0.146 * b + 0.22 * pose.agitated - 0.227 * pose.sleeping)
    root.rotation.y = s * (0.148 + 0.241 * pose.sleeping)
  })
}

export function mantle(c, g) {
  const {
    kind,
    bone,
    plate,
    hide,
    fire,
    joint,
    moves,
    pose,
    shape: { radius: w, shoulder: d },
    sweep,
    orb,
  } = c
  streamers(c, g)
  if (kind === 'nautilus') chambers(c, g)
  else if (kind === 'angler' || kind === 'gulper' || kind === 'beacon') {
    for (const s of halves) winnow(c, g, s)
    if (kind === 'gulper') {
      const bag = joint(g, 0, -0.303, 0.063)
      bag.name = 'Crop'
      loft(
        c,
        bag,
        0x54283a,
        [
          [-0.527, 0.023, 0.014, 0.107],
          [-0.387, 0.349, 0.32, 0.147],
          [-0.251, 0.539, 0.478, 0.176],
          [0.121, 0.593, 0.498, 0.144],
          [0.281, 0.453, 0.316, 0.017],
          [0.33, 0.146, 0.119],
        ],
        { upright: true },
      )
      for (let i = 0; i < 15; i++) {
        const a = (i * PI) / 7.5
        const p = (u, v) => [u * sin(a), v, 0.876 * u * cos(a) + 0.138]
        sweep(
          bag,
          plate,
          [p(0.044, -0.519), p(0.427, -0.367), p(0.561, -0.239), p(0.616, 0.067), p(0.418, 0.261)],
          [0.016, 0.031, 0.023, 0.034, 0.016],
        )
      }
      moves.push((time, b) => {
        bag.scale.y = 0.931 + 0.061 * b + 0.206 * pose.feeding
        bag.scale.x = 1 + 0.088 * pose.hungry
      })
    } else {
      for (let j = 0; j < 8; j++) {
        const u = (j - 3.5) / 4
        const x = w * 0.869 * u
        const base = [x, 0.347 - 0.219 * u * u, -0.146]
        const end = [x * 1.418, 0.942 - 0.297 * u * u, -0.612 + 0.277 * u * u]
        scute(c, g, j % 2 ? hide : plate, base, end, 0.081, 0.087, u * 0.617)
        if (kind === 'beacon') orb(g, fire, ...end, 0.032, 0.048, 0.036, 0, true)
      }
    }
  } else if (kind === 'squid') {
    const bell = joint(g, 0, 0.148, -0.094)
    bell.name = 'Pen'
    loft(
      c,
      bell,
      hide,
      [
        [-0.116, 0.214, 0.226],
        [0.062, 0.397, 0.318],
        [0.348, 0.435, 0.346, -0.034],
        [0.72, 0.354, 0.287, -0.106],
        [1.113, 0.191, 0.167, -0.26],
        [1.326, 0, 0, -0.321],
      ],
      { upright: true, lane: 24 },
    )
    for (const s of halves) {
      const web = c.panel(17, 9, (u, v) => {
        const r = 0.148 + 0.254 * u
        const bow = sin(PI * u) * v
        return [s * (r + 0.542 * bow), 1.207 - 0.971 * u - 0.237 * bow, -0.38 + 0.347 * u - 0.244 * bow]
      })
      markMembrane(web)
      c.bake(bell, web, plate, false, 22)
    }
    moves.push((time, b) => {
      bell.rotation.x = -0.169 + 0.086 * b
      bell.scale.set(1 + 0.073 * b, 1 - 0.054 * b, 1 + 0.083 * b)
    })
  } else if (kind === 'siphon') {
    let base = joint(g, 0, 0.213, -0.195)
    for (let j = 0; j < 9; j++) {
      const segment = joint(base, 0, 0.112, 0)
      c.cluster(g, segment)
      segment.name = 'Nectophore:' + j
      const x = j % 2 ? -0.123 : 0.123
      orb(segment, plate, 0, 0, 0, 0.086, 0.117, 0.086)
      orb(segment, hide, x, 0.013, 0, 0.154, 0.197, 0.16, x * 2)
      orb(segment, fire, x * 1.771, 0.061, 0.099, 0.069, 0.083, 0.061, x, true)
      for (let i = 0; i < 3; i++) {
        const w = i * 0.064 - 0.072
        sweep(
          segment,
          plate,
          [
            [x, 0.019, w],
            [x * 2.7, 0.073, w],
            [x * 3.1, -0.068, w - 0.061],
            [x * 2.98, -0.241, w],
          ],
          [0.015, 0.009, 0.006, 0.003],
        )
      }
      moves.push((time, b) => {
        segment.rotation.z = 0.091 * cos(time * 1.762 - j * 0.491) + 0.034 * b
        segment.rotation.x = -0.043 + 0.071 * sin(time * 1.213 - j * 0.713)
      })
      base = segment
    }
  } else if (kind === 'vent') {
    for (let i = 0; i < 19; i++) {
      const a = i * 2.4,
        r = i % 2 ? 0.601 : 0.417
      const h = 0.486 + 0.684 * c.random(),
        x = sin(a) * r,
        z = 0.514 * cos(a) * r - 0.243
      const pipe = joint(g, x * 0.341, 0.164, z * 0.576)
      pipe.rotation.z = -x * 0.627
      pipe.rotation.x = z * 0.617
      pipe.userData.mould = g
      loft(
        c,
        pipe,
        i % 3 ? plate : hide,
        [
          [0, 0.121, 0.113],
          [h * 0.286, 0.114, 0.091],
          [h * 0.739, 0.073, 0.064],
          [h - 0.057, 0.087, 0.089],
          [h, 0.091, 0.093],
          [h + 0.024, 0.052, 0.054],
          [h - 0.083, 0.042, 0.044],
        ],
        { upright: true, power: 0.688, columns: 11, refine: 2 },
      )
      orb(pipe, fire, 0, h - 0.021, 0, 0.052, 0.026, 0.057, 0, true)
      const plume = joint(pipe, 0, h, 0)
      c.cluster(g, plume)
      for (let j = 0; j < 5; j++)
        c.spine(
          plume,
          j % 2 ? 0xa73121 : 0xef7849,
          [0, 0, 0],
          [0.037 * cos(j * 2.4), 0.117, 0.037 * sin(j * 2.4)],
          [0.118 * cos(j * 2.4), 0.269, 0.118 * sin(j * 2.4)],
          0.023,
        )
      moves.push((t, b) => {
        plume.scale.y = 0.894 + 0.116 * b - 0.627 * pose.agitated + 0.099 * cos(t * 3.141 + i)
      })
    }
  } else if (kind === 'annelid') {
    let last = joint(g, 0, 0.191, -0.033)
    for (let i = 0; i < 11; i++) {
      const band = joint(last, 0, 0.121, -0.018)
      c.cluster(g, band)
      band.name = 'Ring:' + i
      const r = 0.251 - 0.011 * i
      orb(band, i % 2 ? hide : plate, 0, 0, 0, r, 0.134, r)
      for (let j = 0; j < 7; j++) {
        const a = (j * PI * 2) / 7
        const p = (u, v) => [u * r * sin(a), v, u * r * cos(a)]
        c.spine(band, bone, p(0.674, 0), p(1.13, 0.061), p(1.503, 0.146), 0.018)
        if ((i + j) % 3 === 0) orb(band, fire, ...p(0.947, 0.027), 0.019, 0.021, 0.022, 0, true)
      }
      moves.push((time, b) => {
        band.rotation.x = -0.117 + 0.032 * b + 0.083 * sin(time * 1.632 - 0.372 * i)
        band.rotation.z = 0.116 * sin(time * 2.176 - 0.571 * i)
      })
      last = band
    }
  } else {
    const pressure = kind === 'pressure'
    for (let j = 0; j < 13; j++) {
      const a = (PI * j) / 6 - PI
      const mount = joint(g, sin(a) * w * 0.758, 0.242 + 0.129 * cos(a), -d * 0.598)
      c.cluster(g, mount)
      const end = [sin(a) * 0.492, 0.562 + cos(a) * 0.351, -0.216]
      loft(
        c,
        mount,
        j % 2 ? plate : hide,
        [
          [-0.381, 0, 0, 0.129],
          [-0.261, 0.166, 0.178],
          [0.127, 0.211, 0.238],
          [0.293, 0.137, 0.164, -0.117],
          [0.473, 0, 0, -0.157],
        ],
        { power: 0.566, columns: 11, refine: 2, upright: true },
      )
      c.spine(mount, pressure ? plate : bone, [0, 0.171, -0.016], [end[0] * 0.529, 0.413, -0.144], end, 0.097)
      for (let i = 0; i < 3; i++)
        orb(mount, fire, -0.073 + i * 0.072, 0.16, 0.191, 0.02, 0.031, 0.019, 0, true)
      moves.push((time, b) => {
        mount.rotation.z = sin(a) * (-0.486 + 0.091 * b + 0.187 * pose.sleeping)
      })
    }
    if (!pressure) for (const s of halves) for (let k = 0; k < 2; k++) winnow(c, g, s, k)
  }
}
