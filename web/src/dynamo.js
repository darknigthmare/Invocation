import * as T from 'three'
import { die } from './casting.js'
import { pantheon } from './pantheon.js'
import { cloudForms } from './cloud-forms.js'
import { engines } from './engines.js'

const { PI, cos, sin } = Math
const wire = 0xb4764a,
  tin = 0xc8d4d7,
  oil = 0x11151f,
  halves = [-1, 1]

// Friendly greeting, in radians at the left shoulder, right shoulder and
// wrist, then the angular frequency while playing. Independent of seed.
const gestures = {
  bishop: [0.28, 0.28, 0.61, 4.76],
  haze: [0.738, 0.126, 0.44, 3.98],
  node: [0.05, 0.334, 0.14, 6.41],
  flock: [0.793, 0.746, 0.011, 5.91],
  doll: [0.249, 1.005, 0.393, 4.57],
  smelter: [0.116, 0.201, 0.31, 3.86],
  prism: [0.713, 0.416, 0.542, 4.014],
  shark: [0.082, 0.041, 0.45, 3.97],
  ember: [0.361, 0.686, 0.188, 5.44],
  sentry: [0.822, 0.076, 0.266, 4.46],
  split: [0.146, 0.529, 0.56, 4.831],
  fibre: [0.17, 0.679, 0.41, 5.877],
  wisp: [0.026, 0.117, 0.263, 4.61],
}

// Moulds carry their own UV lane on a shared surface. The empty anchors
// remain in the hierarchy for the anatomical viewer and the assembly bench.
export function instrumentKit(tools) {
  const { joint, pose, moves, bake, orb, ring, sweep, plate, hide, fire } = tools
  const rotate = (geo, r) =>
    Array.isArray(r) ? geo.rotateX(r[0]).rotateY(r[1]).rotateZ(r[2]) : geo.rotateZ(r)
  function block(p, c, x, y, z, w, h, d, bevel = 0.014, r = 0, lane = 20) {
    const part = die(w, h, d, bevel, bevel > 0.04 ? 2 : 1)
    bake(p, rotate(part, r).translate(x, y, z), c, lane === -1, lane)
  }
  function rotor(p, c, x, y, z, a, b, h, r = 0, lane = 20, segments = 12) {
    const part = new T.CylinderGeometry(a, b, h, segments)
    bake(p, rotate(part, r).translate(x, y, z), c, lane === -1, lane)
  }
  function ball(p, c, x, y, z, w, h = w, d = w, lane = 20) {
    bake(p, new T.SphereGeometry(1, 20, 14).scale(w, h, d).translate(x, y, z), c, false, lane)
  }
  function socket(p, x, y, z, r, lit = true) {
    rotor(p, oil, x, y, z, r, r, 0.045, [PI / 2, 0, 0])
    ring(p, tin, x, y, z + 0.024, r * 0.87, r * 0.116)
    orb(p, lit ? fire : plate, x, y, z + 0.022, r * 0.631, r * 0.631, r * 0.222, 0, lit)
  }
  function pen(p, c, centres, thickness = 0.009, lit = false) {
    sweep(
      p,
      c,
      centres,
      centres.map(() => thickness),
      false,
      lit,
    )
  }
  function bearing(p, x, y, z, r, angle = 0) {
    rotor(p, oil, x, y, z, r, r, 0.079, [PI / 2, 0, 0])
    rotor(p, tin, x, y, z + 0.049, r * 0.664, r * 0.664, 0.044, [PI / 2, 0, angle], 20, 6)
    block(p, plate, x, y, z + 0.076, r * 0.94, 0.016, 0.018, 0.002, angle)
  }
  function exhaust(p, x, y, z, r, height) {
    rotor(p, oil, x, y, z, 0.84 * r, r, height)
    for (let i = 0; i < 5; i++) {
      const radius = r * (0.86 + 0.028 * i)
      rotor(p, i === 4 ? wire : tin, x, y + (0.44 - i * 0.175) * height, z, radius, radius, height * 0.065)
    }
    rotor(p, fire, x, y + 0.51 * height, z, r * 0.624, r * 0.612, 0.017, 0, 24)
  }
  function drive(p, y, z, r, speed, axis = 'z', teeth = 10, colour = wire) {
    const g = joint(p, 0, y, z)
    g.name = 'Induction'
    if (axis === 'y') g.rotation.x = PI / 2
    ring(g, colour, 0, 0, 0, r, 0.024)
    ring(g, oil, 0, 0, -0.013, r - 0.033, 0.024)
    for (let j = 0; j < teeth; j++) {
      const a = (j * PI * 2) / teeth
      block(
        g,
        j % 3 === 0 ? fire : colour,
        r * sin(a),
        r * cos(a),
        0.018,
        0.231 * r,
        0.053,
        0.063,
        0.008,
        -a,
        j % 3 === 0 ? -1 : 20,
      )
    }
    moves.push((t) => (g.rotation.z = t * speed + 0.37 * pose.feeding + 0.21 * pose.playing * sin(4 * t)))
    return g
  }
  // Opposed tool arms use a fixed shoulder. The forearm carries the pincer
  // and its terminal, so the two fingers stay on their hinge while reaching.
  function shin(bone) {
    // All cuffs share the two existing weights. They join the same solid
    // batch as the leg so they never have to estimate the ankle pose.
    const { kind } = tools
    if (['smelter', 'sentry', 'ember'].includes(kind)) {
      block(bone, hide, 0.621, 0.584, 0, 0.137, 0.286, 0.201, 0.026, -0.383)
      block(bone, 0xffcb49, 0.683, 0.599, 0, 0.026, 0.153, 0.191, 0.012, -0.383, 26)
      block(bone, tin, 0.623, 0.191, 0, 0.163, 0.157, 0.186, 0.035, 0.429)
    } else if (['haze', 'wisp', 'prism', 'fibre'].includes(kind)) {
      for (let j = 0; j < 3; j++) {
        const f = 0.076 * j
        rotor(bone, fire, 0.616 - 0.464 * f, 0.597 - f, 0, 0.093, 0.092, 0.041, -0.447, 24)
      }
    } else if (['node', 'shark', 'flock'].includes(kind)) {
      for (const q of halves) {
        block(bone, oil, 0.657, 0.594, 0.073 * q, 0.066, 0.234, 0.06, 0.021, -0.45)
        block(bone, tin, 0.595, 0.491, 0.073 * q, 0.036, 0.204, 0.041, 0.013, -0.492)
      }
    } else {
      for (let j = 0; j < 3; j++) {
        block(
          bone,
          j === 1 ? wire : hide,
          0.677 - 0.045 * j,
          0.684 - 0.102 * j,
          0,
          0.138,
          0.101,
          0.181,
          0.019,
          -0.416,
          22,
        )
      }
    }
  }
  function arms(style = 'claw', span = 0.356, height = 1.327) {
    if (!(tools.anatomy.arms ?? 2)) return
    const [left, right, curl, tempo] = gestures[tools.kind]
    for (const s of halves) {
      const g = joint(tools.body, span * s, height, 0)
      g.name = 'Arm:' + s
      ball(g, oil, 0, 0, 0, 0.139)
      bearing(g, 0.021 * s, 0, 0.111, 0.094, 0.72 * s)
      const reach = style === 'heavy' ? 0.278 : 0.206
      block(g, hide, reach * 0.52 * s, -0.056, 0, reach + 0.063, 0.111, 0.15, 0.029, -0.42 * s)
      const wrist = joint(g, reach * s, -0.119, 0)
      ball(wrist, wire, 0, 0, 0, 0.088)
      block(
        wrist,
        style === 'probe' ? tin : plate,
        0.033 * s,
        -0.129,
        0.052,
        0.125,
        0.255,
        0.145,
        0.028,
        [0.21, 0, 0.24 * s],
        22,
      )
      for (const q of halves) {
        const x = (0.042 + q * 0.067) * s
        pen(
          wrist,
          q > 0 ? fire : wire,
          [
            [x, -0.013, 0],
            [x + 0.036 * s, -0.151, 0.048],
            [x, -0.217, 0.129],
          ],
          0.013,
          q > 0,
        )
      }
      const palm = joint(wrist, 0.055 * s, -0.236, 0.107)
      palm.rotation.x = -0.83
      if (style === 'heavy') {
        block(palm, hide, 0, -0.042, 0, 0.29, 0.238, 0.201, 0.058)
        block(palm, 0xffbb29, 0, -0.034, 0.107, 0.232, 0.088, 0.017, 0.007, 0, 26)
        for (let i = -1; i <= 1; i++) block(palm, tin, 0.076 * i, -0.168, 0.021, 0.063, 0.109, 0.113, 0.016)
      } else if (style === 'probe') {
        rotor(palm, wire, 0, 0, 0, 0.08, 0.062, 0.159)
        for (let k = -1; k <= 1; k++) {
          const r = 0.043 * k
          rotor(palm, tin, r, -0.111, 0, 0.014, 0.006, 0.173)
          orb(palm, fire, r, -0.193, 0, 0.017, 0.014, 0.019, 0, true)
        }
      } else {
        block(palm, hide, 0, 0, 0, 0.193, 0.111, 0.119, 0.021)
        for (const q of halves) {
          const finger = joint(palm, 0.076 * q, -0.036, 0)
          sweep(
            finger,
            tin,
            [
              [0, 0, 0],
              [q * 0.02, -0.087, 0.006],
              [q * 0.014, -0.146, 0.035],
              [-q * 0.041, -0.204, 0.046],
            ],
            [0.036, 0.039, 0.023, 0.005],
          )
          moves.push(
            (t) =>
              (finger.rotation.z =
                q * (0.15 * sin(t * 3.1 + s) - 0.134 * pose.feeding + 0.17 * pose.friendly)),
          )
        }
      }
      moves.push((t, b) => {
        const lift = (s < 0 ? left : right) * pose.friendly + 0.281 * pose.playing * sin(t * tempo + s)
        g.rotation.z = s * (0.157 + 0.108 * b + 0.123 * sin(t * 2.091 + s) + lift - 0.21 * pose.sleeping)
        g.rotation.x = -0.36 * pose.feeding - 0.18 * pose.friendly - 0.063 * sin(2 * t + s)
        wrist.rotation.x =
          -0.266 - 0.617 * pose.feeding - curl * pose.friendly + 0.157 * sin(0.561 * tempo * t + s)
        wrist.rotation.y = -s * (0.164 + (0.2 + 0.17 * sin(tempo * t)) * pose.friendly)
        palm.rotation.z = 0.168 * sin(0.773 * tempo * t + 2 * s)
      })
    }
  }
  return {
    ...tools,
    shin,
    block,
    rotor,
    ball,
    socket,
    drive,
    exhaust,
    pen,
    bearing,
    arms,
    halves,
    wire,
    tin,
    oil,
  }
}
export function dynamo(kit) {
  const {
    body,
    anatomy,
    moves,
    pose,
    joint,
    gaze,
    eye,
    ring,
    rotor,
    block,
    brooch,
    plate,
    hide,
    fire,
    kind,
  } = kit
  const core = joint(body, 0, 0.991)
  core.name = 'Stator'
  rotor(core, plate, 0, 0.045, 0, 0.434, 0.371, 0.188, 0, 22, 18)
  rotor(core, oil, 0, -0.09, 0, 0.392, 0.261, 0.146)
  rotor(core, wire, 0, -0.011, 0, 0.439, 0.432, 0.036)
  for (let i = 0; i < 12; i++) {
    const a = (PI * i) / 6
    block(
      core,
      i % 3 === 0 ? fire : tin,
      0.412 * sin(a),
      0.061,
      0.412 * cos(a),
      0.09,
      0.106,
      0.041,
      0.013,
      [0, a, 0],
      i % 3 ? 20 : -1,
    )
  }
  brooch(core, 0, -0.009, 0.448, 0.058)
  if (!(anatomy.legs ?? 4)) {
    rotor(core, oil, 0, -0.185, 0, 0.264, 0.198, 0.117)
    ring(core, fire, 0, -0.207, 0, 0.219, 0.013, PI / 2, true)
    kit.drive(core, -0.241, 0, 0.191, -0.7, 'y', 8, tin)
    rotor(core, fire, 0, -0.265, 0, 0.146, 0.039, 0.125, 0, 24)
  }
  const head = joint(body, 0, 1.489, 0)
  gaze(head)
  let mouth
  function face(p, x, y, z, r, my, mz, tilt = 0.105) {
    if (anatomy.eyes ?? 2) {
      for (const s of halves) {
        const px = x * s
        ring(p, oil, px, y, z - 0.016, r * 1.07, r * 0.132)
        eye(p, px, y, z, r, s * tilt)
      }
    } else {
      const blind = anatomy.head === 'orb'
      if (blind) {
        ring(p, wire, 0, y, z + 0.027, 0.09, 0.014)
        rotor(p, fire, 0, y, z + 0.028, 0.075, 0.075, 0.03, [PI / 2, 0, 0], 24, 8)
      } else {
        block(p, oil, 0, y, z, x * 2 + r * 2, r * 1.122, 0.048, 0.016)
        for (let j = -2; j <= 2; j++) {
          block(
            p,
            fire,
            j * x * 0.422,
            y,
            z + 0.031,
            x * 0.211,
            r * (1.021 - 0.159 * Math.abs(j)),
            0.016,
            0.005,
            -0.186,
            -1,
          )
        }
      }
    }
    mouth = joint(p, 0, my, mz)
    mouth.name = 'Inlet'
    if (anatomy.head === 'mask') {
      for (const s of halves)
        block(p, tin, (x + r * 0.842) * s, y + r * 0.857, z, 0.112, 0.027, 0.039, 0.01, 0.216 * s)
    }
  }
  const parts = { ...kit, head, core, face }
  if (['bishop', 'split', 'doll', 'ember', 'sentry'].includes(kind)) pantheon(parts)
  else if (['haze', 'wisp', 'prism', 'flock'].includes(kind)) cloudForms(parts)
  else engines(parts)
  const { y } = head.position
  const strength = head.userData.focus ?? 0.69
  moves.push((t, b) => {
    head.rotation.x *= strength
    head.rotation.y *= strength
    head.rotation.z *= strength
    head.position.y = y + 0.021 * b + 0.068 * pose.playing * Math.abs(sin(4.14 * t)) - 0.043 * pose.sleeping
  })
  return mouth
}

// Armoured lenses mount on the same skull and knee pivots used for skinning.
export function canineCasing(kit, head, index) {
  const { block, oil, wire, tin, hide, fire, joint, moves, pose, bearing } = kit
  for (const s of halves) {
    const x = 0.172 * s
    block(head, tin, x, 0.009, 0.061, 0.052, 0.143, 0.194, 0.019, s * 0.293)
    block(head, hide, s * 0.134, 0.097, 0.083, 0.101, 0.063, 0.193, 0.018, 0.252 * s)
    block(head, oil, s * 0.089, -0.059, 0.248, 0.041, 0.046, 0.169, 0.009, [0, 0.218 * s, -0.191 * s])
    block(head, fire, s * 0.077, -0.054, 0.299, 0.019, 0.012, 0.082, 0.003, [0, 0.28 * s, 0], -1)
    bearing(head, 0.162 * s, 0.007, 0.149, 0.034, 0.53 * s)
    const guard = joint(head, s * 0.149, 0.114, -0.069)
    guard.name = 'Helmet:' + index + ':' + s
    for (let i = 0; i < 3; i++) {
      const y = 0.023 * i
      block(
        guard,
        i === 2 ? wire : hide,
        s * (0.031 + i * 0.026),
        y,
        -0.048 + i * 0.011,
        0.038,
        0.113 + i * 0.022,
        0.119,
        0.012,
        [0.387, 0, -0.441 * s],
      )
    }
    moves.push((t) => (guard.rotation.x = 0.155 * cos(t * 2.7 + index * 1.27) + 0.362 * pose.feeding))
  }
  block(head, wire, 0, 0.127, 0.072, 0.054, 0.084, 0.173, 0.013, [-0.476, 0, 0])
  block(head, fire, 0, 0.12, 0.155, 0.018, 0.051, 0.041, 0.009, [-0.476, 0, 0], -1)
}

export function houndEngine(kit, trunk) {
  const { block, exhaust, pen, tin, plate, hide, fire, drive, wire } = kit
  drive(trunk, -0.081, 0.803, 0.179, 0.86, 'z', 6, wire)
  for (const s of halves) {
    exhaust(trunk, 0.32 * s, 0.418, -0.171, 0.119, 0.476)
    for (let j = 0; j < 4; j++) {
      const z = -0.437 + j * 0.161
      block(trunk, j % 2 ? hide : plate, 0.383 * s, 0.233, z, 0.291, 0.122, 0.18, 0.021, -0.782 * s, 22)
      block(trunk, tin, 0.445 * s, 0.186, z, 0.218, 0.048, 0.048, 0.011, -0.782 * s)
    }
    pen(
      trunk,
      fire,
      [
        [0.302 * s, 0.401, -0.367],
        [0.426 * s, 0.408, 0.013],
        [0.559 * s, 0.218, 0.348],
        [0.372 * s, 0.226, 0.668],
      ],
      0.016,
      true,
    )
  }
}
export function netFrame(kit, face) {
  const { block, body, drive, ring, jewel, socket, pen, oil, tin, wire, fire, hide, pose, moves, joint } = kit
  const halo = drive(body, 1.774, -0.487, 0.48, 0.384, 'y', 14, wire)
  const prism = joint(body, 0, 1.982, -0.463)
  prism.name = 'Emitter'
  jewel(prism, fire, 0, 0.027, 0, 0.127, 0.231, 0, true)
  ring(prism, tin, 0, 0.024, 0, 0.219, 0.016)
  moves.push((t) => {
    prism.rotation.y = 0.96 * t
    prism.position.y = 1.974 + 0.049 * sin(2.77 * t) + 0.112 * pose.playing
    halo.rotation.x = 1.386 + 0.11 * cos(t * 2.12)
  })
  for (const s of halves) {
    block(face, oil, s * 0.151, 1.169, 0.499, 0.231, 0.117, 0.123, 0.021, s * 0.356, 22)
    block(face, wire, s * 0.143, 1.169, 0.559, 0.183, 0.034, 0.049, 0.008, s * 0.356)
    socket(face, 0.243 * s, 0.923, 0.567, 0.068)
    for (let j = 0; j < 4; j++) {
      const x = 0.37 + 0.068 * j
      const z = 0.386 - 0.261 * j
      block(body, j % 2 ? hide : tin, x * s, 1.401, z - 0.442, 0.173, 0.263, 0.236, 0.029, s * 0.412, 22)
      pen(
        body,
        j % 2 ? fire : wire,
        [
          [x * s, 1.377, z - 0.432],
          [s * 0.719, 1.58, z - 0.416],
          [s * 0.517, 1.823, z - 0.422],
          [s * 0.323, 1.778, -0.482],
        ],
        0.018,
        j % 2 === 1,
      )
    }
  }
}
export function relayJoint(kit, leg, knee, s) {
  const { block, fire, wire, oil } = kit
  const [x, y, z] = knee
  block(leg, oil, x, y, z, 0.209, 0.19, 0.228, 0.039, -0.102 * s, 22)
  block(leg, wire, x, y, z + 0.101, 0.182, 0.097, 0.041, 0.014, -0.102 * s)
  block(leg, fire, x, y, z + 0.12, 0.101, 0.052, 0.029, 0.009, -0.102 * s, -1)
}
