const { PI, sin, cos } = Math
const halves = [-1, 1]
export function secondHeaven(kit) {
  const {
    kind,
    chest,
    head,
    d,
    h,
    shoulders,
    hands,
    block,
    shell,
    hoop,
    vane,
    pivot,
    mask,
    mantle,
    hide,
    plate,
    fire,
    brass,
    bone,
    black,
    glint,
    jewel,
    orb,
    sweep,
    brooch,
    joint,
    pose,
    bake,
    panel,
  } = kit
  if (kind === 'static') {
    mask(0x192449, 0.147, 0.229, 0.173, 32, 0.12)
    const hood = pivot(head, 'Veil', 0, 0.025, -0.094, (o, t, b) => {
      o.rotation.y = sin(t * 1.52) * 0.139
      o.scale.y = 1 + 0.043 * b
    })
    const veil = (u, v) => {
      const a = PI * (0.818 + 1.364 * u)
      const r = 0.108 + 0.174 * sin(v * 1.886) + 0.024 * v * sin(14 * PI * u)
      return [
        cos(a) * r * (0.78 + v),
        0.306 - 0.889 * v * (1 + 0.127 * sin(u * 6 * PI)),
        0.071 + sin(a) * r - 0.154 * v,
      ]
    }
    bake(hood, panel(52, 18, veil), 0x344076, false, 28)
    for (let i = 0; i < 15; i++) {
      const route = Array.from({ length: 6 }, (_, k) => veil(i / 14, k / 5))
      sweep(hood, i % 3 ? brass : fire, route, [0.008, 0.005, 0.004, 0.004, 0.003, 0.001], false, !(i % 3))
      for (let j = 2; j < 5; j++) jewel(hood, j === 3 ? fire : bone, ...route[j], 0.014, 0.028, 0, j === 3)
    }
    const spool = pivot(chest, 'Loom', 0, 0.416, -0.074, (o, t) => {
      o.rotation.y = 0.097 * sin(1.452 * t)
      o.rotation.z = 0.094 * cos(1.82 * t)
    })
    for (const s of halves) {
      for (let j = 0; j < 5; j++) {
        const points = [
          [s * 0.096, 0.018, -0.226],
          [s * 0.276, 0.353, -0.187],
          [s * (0.47 + 0.042 * j), 0.51 - 0.138 * j, -0.078],
          [s * (0.636 + 0.061 * j), -0.014 - 0.099 * j, 0.106],
          [s * (0.469 + 0.087 * j), -0.785 + 0.049 * j, 0.153],
          [s * (0.68 + 0.037 * j), -1.024 + 0.09 * j, 0.076],
        ]
        sweep(spool, j % 2 ? hide : brass, points, [0.04, 0.024, 0.021, 0.015, 0.006, 0])
        for (let k = 1; k < 5; k++) jewel(spool, fire, ...points[k], 0.019, 0.051, -s * 0.208, true)
        vane(spool, hide, points[3], points[5], 0.067, s * 0.075, 32, 1.63)
      }
      for (let j = 0; j < 6; j++) {
        const y = 0.068 - j * 0.031
        vane(
          head,
          plate,
          [s * 0.116, y, 0.135],
          [s * (0.218 - j * 0.016), y - 0.236, 0.203],
          0.022,
          -s * 0.017,
          32,
        )
      }
    }
    for (let j = 0; j < 7; j++) {
      const y = 0.526 - 0.187 * j
      const x = 0.125 - 0.014 * j
      block(chest, plate, 0, y, 0.225, 0.161, 0.161, 0.033, PI / 4, 32)
      jewel(chest, fire, 0, y, 0.257, x * 0.32, 0.054, 0, true)
    }
  } else if (kind === 'crag') {
    mask(0x354765, 0.205, 0.194, 0.164, 30, 0.19)
    for (const [i, s] of halves.entries()) {
      const rock = pivot(shoulders[i], 'Fault:' + i, 0.119, 0.122, 0.01, (o, t, b) => {
        o.rotation.z = 0.089 * b
        o.position.y = 0.158 + 0.041 * sin(t * 2.7 + i) + 0.09 * pose.agitated
      })
      for (let j = 0; j < 4; j++) {
        const x = 0.019 + j * 0.106,
          y = 0.132 - j * 0.099
        block(rock, plate, x, y, 0, 0.226, 0.255, 0.353, -0.392)
        block(rock, hide, x, y, 0.031, 0.199, 0.226, 0.356, -0.392)
        vane(
          rock,
          0x2d3e61,
          [x - 0.031, y + 0.03, -0.034],
          [x + 0.184, y + 0.428 - 0.049 * j, -0.061],
          0.135,
          0.015,
          30,
        )
        jewel(rock, fire, x - 0.045, y + 0.021, 0.21, 0.012, 0.129, -0.265, true)
      }
      for (let j = 0; j < 4; j++) {
        const y = 0.537 - j * 0.124
        block(
          chest,
          j % 2 ? plate : hide,
          s * (0.184 - j * 0.011),
          y,
          0.202 - j * 0.012,
          0.328 - j * 0.028,
          0.124,
          0.103,
          s * (0.39 - 0.051 * j),
        )
        jewel(
          chest,
          fire,
          s * 0.164,
          y + 0.056,
          0.265 - j * 0.011,
          0.012,
          0.144,
          s * (-1.18 - 0.051 * j),
          true,
        )
        block(
          hands[i],
          j % 2 ? plate : hide,
          j * 0.06 - 0.082,
          -0.063,
          0.033,
          0.074,
          0.189 - j * 0.014,
          0.118,
          0.139,
        )
      }
      block(head, plate, s * 0.158, -0.017, 0.06, 0.12, 0.246, 0.117, -s * 0.182)
      vane(head, hide, [s * 0.129, 0.084, 0.013], [s * 0.221, 0.399, -0.122], 0.124, s * 0.053)
    }
    const kernel = pivot(chest, 'Geode', 0, 0.414, 0.275, (o, t) => {
      o.rotation.y = t * 1.785
      o.position.z = 0.288 + 0.015 * cos(t * 2)
    })
    jewel(kernel, fire, 0, 0, 0, 0.064, 0.175, 0, true)
    glint(kernel, 0, 0, 0.025, 0.273)
  } else if (kind === 'chronicle') {
    mask(brass, 0.166, 0.197, 0.167, 30, 0.25)
    const pendulum = pivot(chest, 'Pendulum', 0, 0.476, d + 0.081, (o, t) => {
      o.rotation.z = 0.387 * sin(t * 4.04) * (1 - 0.9 * pose.sleeping)
    })
    block(pendulum, brass, 0, -0.243, 0, 0.013, 0.506, 0.031)
    hoop(pendulum, brass, 0, -0.482, 0, 0.066, 0.013)
    jewel(pendulum, fire, 0, -0.482, 0, 0.037, 0.053, 0, true)
    function gear(g, r, count, c) {
      hoop(g, c, 0, 0, 0, r, 0.12 * r)
      hoop(g, plate, 0, 0, 0.007, r * 0.69, 0.086 * r)
      for (let j = 0; j < count; j++) {
        const a = (2 * PI * j) / count
        block(g, c, r * 1.116 * sin(a), r * 1.116 * cos(a), 0, r * 0.153, 0.26 * r, 0.26 * r, -a, 30, 0.003)
        if (!(j % 3)) vane(g, brass, [0, 0, 0], [r * sin(a), r * cos(a), 0], 0.158 * r)
      }
      brooch(g, 0, 0, 0.025, r * 0.25)
    }
    const collar = pivot(chest, 'Orrery', 0, 0.849, -0.165, (o, t) => {
      o.rotation.z = -t * 0.218
    })
    gear(collar, 0.372, 30, brass)
    for (const [i, s] of halves.entries()) {
      const wheel = pivot(shoulders[i], 'Gears:' + s, 0.086, 0.049, 0.186, (o, t) => {
        o.rotation.z = s * t * 0.837
      })
      gear(wheel, 0.13, 15, 0xc88440)
      for (let j = 0; j < 3; j++) {
        vane(
          head,
          hide,
          [s * 0.081, 0.096 - j * 0.064, 0.032],
          [s * 0.298, 0.293 - 0.044 * j, -0.081],
          0.055,
          s * 0.025,
        )
        sweep(
          chest,
          brass,
          [
            [s * (0.147 + j * 0.069), 0.524, 0.027],
            [s * (0.126 + j * 0.064), 0.316, 0.15],
            [s * (0.071 + j * 0.061), 0.101, 0.102],
          ],
          [0.018, 0.016, 0.027],
        )
      }
      for (let j = 0; j < 3; j++)
        hoop(
          head,
          j === 1 ? fire : brass,
          s * 0.076,
          0.051,
          0.23,
          0.076 - 0.009 * j,
          j === 1 ? 0.003 : 0.009,
          0,
          j === 1,
        )
    }
    const heart = pivot(chest, 'Escapement', 0, 0.467, d + 0.028, (o, t) => {
      o.rotation.z = -t * 0.614
    })
    gear(heart, 0.141, 18, brass)
  } else skyCourt(kit)
}

function skyCourt({
  enclosure,
  kind,
  chest,
  head,
  d,
  h,
  shoulders,
  hands,
  block,
  shell,
  hoop,
  vane,
  pivot,
  mask,
  mantle,
  hide,
  plate,
  fire,
  brass,
  bone,
  black,
  glint,
  jewel,
  orb,
  sweep,
  brooch,
  joint,
  fixed,
  pose,
  bake,
  panel,
}) {
  if (kind === 'beacon') {
    mask(0x323640, 0.204, 0.188, 0.181, 30, 0.08)
    mantle(0x173459, 1.336, 0.049, 0.52)
    const lamp = (base, y, r) => {
      for (let j = 0; j < 8; j++) {
        const a = j * PI * 0.25
        const x = r * sin(a),
          z = r * cos(a)
        block(base, brass, x, y, z, 0.096 * r, r * 1.713, 0.086 * r)
        vane(base, 0x29625c, [x, y + r * 0.696, z], [0, y + r * 1.916, 0], 0.54 * r, 0, 30, a)
      }
      hoop(base, brass, 0, y + 0.706 * r, 0, r, 0.12 * r, PI / 2)
      hoop(base, brass, 0, y - 0.706 * r, 0, r, 0.12 * r, PI / 2)
      shell(base, plate, 0, y + 0.899 * r, 0, r, 0.287 * r, r)
      jewel(base, fire, 0, y, 0, 0.622 * r, 0.842 * r, 0, true)
      glint(base, 0, y, 0, 2.38 * r)
    }
    lamp(head, 0.291, 0.187)
    const eye = pivot(head, 'Watch', 0, 0.302, 0, (o, t) => {
      o.rotation.y = 1.97 * t
    })
    orb(eye, fire, 0, 0, 0.173, 0.048, 0.036, 0.034, 0, true)
    glint(eye, 0, 0, 0.173, 0.482)
    hoop(head, brass, 0, 0.139, 0, 0.244, 0.017, PI / 2)
    for (const s of halves) {
      vane(chest, plate, [s * 0.352, 0.636, 0.109], [0, 0.16, 0.228], 0.126, s * 0.043, 28)
      vane(chest, brass, [s * 0.292, 0.623, 0.148], [0, 0.246, 0.264], 0.017, s * 0.037)
      for (let j = 0; j < 4; j++) orb(chest, brass, s * 0.101, 0.143 + j * 0.086, 0.242, 0.027, 0.027, 0.016)
      for (let j = 0; j < 3; j++)
        sweep(
          head,
          0x28726b,
          [
            [s * (0.084 + 0.033 * j), -0.021, 0.19 - j * 0.021],
            [s * (0.083 + j * 0.031), -0.18, 0.199],
            [s * (0.056 + j * 0.046), -0.353, 0.231],
          ],
          [0.031, 0.02, 0],
        )
    }
    const dolphin = pivot(hands[1], 'Lantern', 0.046, 0.009, 0.063, (o, t) => {
      o.rotation.x = 0.175 * cos(t * 3)
      o.rotation.z = 0.137 * sin(t * 2.7)
    })
    hoop(dolphin, brass, 0, -0.074, 0, 0.072, 0.014)
    lamp(dolphin, -0.287, 0.127)
  } else if (kind === 'pilot') {
    mask(0x1d3e51, 0.219, 0.209, 0.169, 32, -0.113)
    shell(head, 0xf0d4ab, 0, 0.023, -0.082, 0.277, 0.284, 0.256)
    for (let i = 0; i < 3; i++)
      hoop(
        head,
        i === 1 ? fire : brass,
        0,
        0.013,
        0.124 - 0.016 * i,
        0.223 + 0.011 * i,
        0.014 - 0.003 * i,
        0,
        i === 1,
      )
    for (const [i, s] of halves.entries()) {
      block(shoulders[i], 0xe8cda5, 0.07, 0.08, 0, 0.269, 0.183, 0.342, -0.262)
      block(shoulders[i], hide, 0.078, 0.073, 0.046, 0.289, 0.067, 0.263, -0.262)
      block(head, hide, s * 0.238, 0.033, -0.027, 0.13, 0.245, 0.173, -s * 0.086)
      sweep(
        chest,
        plate,
        [
          [s * 0.258, 0.677, -0.092],
          [s * 0.511, 0.47, -0.219],
          [s * 0.419, 0.126, 0.005],
          [s * 0.138, 0.144, 0.152],
        ],
        [0.043, 0.051, 0.035, 0.021],
        true,
      )
      shell(chest, 0xd1bb93, s * 0.206, 0.471, -0.231, 0.194, 0.537, 0.19)
      hoop(chest, brass, s * 0.206, 0.052, -0.231, 0.116, 0.024, PI / 2)
      jewel(chest, fire, s * 0.206, -0.116, -0.242, 0.047, 0.165, 0, true)
      for (let j = 0; j < 3; j++) {
        block(chest, plate, s * (0.092 + 0.048 * j), 0.385, 0.24, 0.036, 0.203, 0.035)
        block(
          chest,
          j === 2 ? fire : hide,
          s * (0.092 + 0.048 * j),
          0.433 - 0.014 * j,
          0.263,
          0.024,
          0.094,
          0.017,
        )
      }
    }
    const fan = pivot(hands[0], 'Turbine', 0.102, 0.009, 0.127, (o, t) => {
      o.rotation.z = 3.47 * t
    })
    hoop(fan, brass, 0, 0, 0, 0.224, 0.017)
    for (let j = 0; j < 6; j++) {
      const a = (j * PI) / 3
      vane(fan, 0xe3baa3, [0, 0, 0], [0.215 * cos(a), 0.215 * sin(a), 0], 0.067, -0.036, 30, 1.019)
    }
    brooch(fan, 0, 0, 0.036, 0.05)
    jewel(chest, fire, 0, 0.44, 0.282, 0.041, 0.093, 0, true)
  } else if (kind === 'glass') {
    mask(0x8dbdd3, 0.159, 0.228, 0.163, 32, 0.398)
    for (const [i, s] of halves.entries()) {
      const shatter = pivot(chest, 'Splinter:' + s, s * 0.178, 0.479, -0.17, (o, t, b) => {
        o.rotation.z = s * (0.148 * b + 0.279 * pose.playing)
        o.rotation.y = s * 0.13 * cos(t * 1.29)
        // Retract the glass vanes inside the curved rear wall.
        const narrow = enclosure() === 'hall'
        o.scale.set(narrow ? 0.635 : 1, 1, narrow ? 0.56 : 1)
        if (narrow) o.rotation.y -= s * 0.167
      })
      for (let j = 0; j < 11; j++) {
        const a = j * 0.245 + 0.059
        const p = [s * 0.141 * sin(a), 0.154 * cos(a), 0]
        const q = [
          s * (1.042 - 0.212 * (j % 3)) * sin(a),
          (0.987 - 0.182 * (j % 3)) * cos(a),
          -0.13 + 0.212 * sin(j * 0.86),
        ]
        vane(shatter, j % 3 ? 0x6399b6 : 0x9bd4ea, p, q, 0.133, 0.037, 32, j * 0.22)
        sweep(shatter, j % 2 ? brass : fire, [p, q], [0.009, 0.003], false, !(j % 2))
        jewel(shatter, fire, q[0], q[1], q[2], 0.013, 0.023, -s * a, true)
      }
      for (let j = 0; j < 4; j++) {
        vane(
          head,
          plate,
          [s * (0.074 + 0.014 * j), -0.171 + j * 0.034, 0.186],
          [s * (0.225 + j * 0.022), 0.041 + 0.099 * j, -0.085],
          0.059,
          -s * 0.06,
          32,
        )
        vane(
          chest,
          j % 2 ? 0x4d6096 : hide,
          [s * 0.287, 0.605 - 0.084 * j, 0.128],
          [0, 0.371 - 0.091 * j, 0.249],
          0.084,
          s * 0.041,
          32,
        )
        jewel(
          shoulders[i],
          j % 2 ? hide : plate,
          0.089 + j * 0.053,
          0.081 - j * 0.056,
          0.158,
          0.086,
          0.171,
          -0.535,
        )
      }
    }
    jewel(head, fire, 0, 0.141, 0.177, 0.024, 0.089, 0, true)
    brooch(chest, 0, 0.423, 0.271, 0.077)
  } else if (kind === 'arden') {
    mask(0xdac389, 0.166, 0.208, 0.161, 0, 0.22)
    const rose = (g, x, y, z, r) => {
      for (let i = 0; i < 12; i++) {
        const a = (i * PI) / 6
        const col = [0x77223f, 0xe76f92, 0xb64165][i % 3]
        const k = (i % 2 ? 0.824 : 1) * r
        vane(g, col, [x, y, z], [x + k * sin(a), y + k * cos(a), z + 0.019], 0.294 * r, 0.15 * k, 28, 0.613)
      }
      for (let i = 0; i < 6; i++)
        jewel(
          g,
          brass,
          x + 0.219 * r * sin((i * PI) / 3),
          y + 0.219 * r * cos((i * PI) / 3),
          z + 0.05,
          0.079 * r,
          0.143 * r,
        )
      jewel(g, fire, x, y, z + 0.046, 0.147 * r, 0.214 * r, 0, true)
    }
    const bloom = pivot(head, 'Flower', 0, 0.209, 0.06, (o, t, b) => {
      o.rotation.z = 0.264 * sin(1.47 * t)
      o.scale.setScalar(0.869 + b * 0.113 + 0.192 * pose.friendly)
    })
    rose(bloom, 0, 0, 0.086, 0.207)
    for (const [i, s] of halves.entries()) {
      sweep(
        head,
        hide,
        [
          [s * 0.126, 0.084, 0],
          [s * 0.218, 0.267, -0.106],
          [s * 0.118, 0.492, -0.06],
          [s * 0.046, 0.402, -0.07],
        ],
        [0.036, 0.022, 0.013, 0.003],
      )
      for (let j = 0; j < 4; j++) {
        vane(
          head,
          hide,
          [s * 0.178, 0.206 - j * 0.082, -0.061],
          [s * (0.478 - j * 0.032), 0.416 - j * 0.179, -0.083],
          0.084,
          -s * 0.077,
          28,
          1.145,
        )
        vane(
          chest,
          j % 2 ? 0x265642 : 0x589747,
          [s * 0.024, 0.296 - j * 0.072, 0.173],
          [s * (0.351 - j * 0.014), 0.562 - j * 0.131, 0.103],
          0.102,
          s * 0.022,
          28,
          0.487,
        )
        vane(
          chest,
          j % 2 ? plate : hide,
          [s * 0.104, 0.097, -0.04],
          [s * (0.089 + j * 0.106), -0.427 + j * 0.074, 0.223 - j * 0.084],
          0.125,
          s * 0.118,
          28,
        )
      }
      rose(shoulders[i], 0.104, 0.081, 0.177, 0.172)
      rose(hands[i], 0.044, 0.008, 0.105, 0.118)
    }
    const orbit = pivot(chest, 'Garden', 0, 0.128, 0, (o, t) => {
      o.rotation.y = t * 0.66
      o.rotation.x = 0.26 + 0.17 * sin(1.396 * t)
    })
    hoop(orbit, brass, 0, 0, 0, 0.531, 0.011, PI / 2)
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4
      orb(orbit, j % 2 ? fire : 0xef6c85, 0.532 * sin(a), 0, 0.532 * cos(a), 0.036, 0.058, 0.036, 0, !(j % 2))
    }
    rose(chest, 0, 0.448, 0.216, 0.121)
  } else if (kind === 'binder') {
    mask(0xead8b8, 0.183, 0.214, 0.171, 0, 0.085)
    mantle(0x6a162c, 1.227, 0.084, 0.631)
    const shelves = pivot(head, 'Library', 0, 0.234, -0.107, (o, t) => {
      o.rotation.y = 0.614 * t
      o.rotation.z = 0.113 * cos(t * 1.61)
    })
    for (let j = 0; j < 12; j++) {
      const book = fixed(shelves)
      book.rotation.y = (j * PI) / 6
      const length = 0.213 + 0.077 * sin(j * 2.3)
      block(book, j % 3 ? plate : hide, 0, length * 0.5, 0.221, 0.111, length, 0.083, 0, 28)
      for (const k of [0.023, length - 0.023]) block(book, brass, 0, k, 0.268, 0.108, 0.009, 0.021)
      jewel(book, j % 2 ? fire : bone, 0, length * 0.5, 0.27, 0.013, 0.027, 0, !(j % 2))
    }
    hoop(head, brass, 0, 0.18, -0.101, 0.261, 0.019, PI / 2)
    for (const [i, s] of halves.entries()) {
      hoop(head, brass, s * 0.081, 0.034, 0.237, 0.086, 0.013)
      for (let j = 0; j < 3; j++) {
        block(
          shoulders[i],
          j === 1 ? bone : plate,
          0.121,
          0.011 + 0.042 * j,
          0.014,
          0.316,
          0.044,
          0.319,
          -0.174,
          28,
        )
        vane(
          chest,
          j === 1 ? brass : bone,
          [s * 0.257, 0.592, 0.091],
          [0, 0.408 - j * 0.06, 0.264],
          0.081,
          s * 0.077,
          28,
        )
      }
    }
    const folio = joint(hands[1], 0.01, 0.161, 0.132)
    folio.rotation.x = -0.26
    for (const s of halves) {
      block(folio, hide, s * 0.151, 0, 0, 0.299, 0.36, 0.056, s * -0.089, 28)
      block(folio, bone, s * 0.151, 0.003, 0.035, 0.287, 0.341, 0.036, s * -0.089, 28)
      for (let j = 0; j < 7; j++)
        block(
          folio,
          plate,
          s * 0.147,
          0.115 - 0.043 * j,
          0.055,
          0.17 + 0.047 * sin(j * 2),
          0.007,
          0.006,
          -s * 0.089,
        )
    }
    const page = pivot(folio, 'Page', 0, 0, 0.062, (o, t) => {
      o.rotation.y = -PI / 2 + 0.5 * PI * sin(t * 1.78)
    })
    block(page, 0xf3dec9, 0.142, 0, 0, 0.284, 0.347, 0.009, 0, 28)
    brooch(chest, 0, 0.319, 0.242, 0.068)
  } else if (kind === 'luna') {
    mask(0xefe3d5, 0.178, 0.227, 0.162, 0, -0.26)
    mantle(plate, 1.091, 0.284, 0.578)
    const moon = pivot(head, 'Crescent', 0, 0.108, -0.184, (o, t) => {
      o.rotation.z = 0.191 + 0.261 * sin(t * 1.48)
    })
    const horn = (i) => [0.394 * sin(i * 0.228), -0.419 * cos(i * 0.228), 0]
    for (const s of halves) {
      const path = Array.from({ length: 12 }, (_, i) => horn(s * i))
      sweep(
        moon,
        brass,
        path,
        path.map((p, j) => 0.092 * (1 - (j / 11) ** 2)),
      )
      for (let j = 1; j <= 9; j++)
        jewel(
          moon,
          j % 3 ? bone : fire,
          path[j][0],
          path[j][1],
          0.111 - j * 0.007,
          0.017,
          0.041,
          s * j * 0.23,
          !(j % 3),
        )
      for (let i = 0; i < 5; i++) {
        const a = s * (0.267 + i * 0.296)
        vane(
          shoulders[s > 0 ? 1 : 0],
          i % 2 ? bone : hide,
          [0, 0.068, 0.017],
          [0.29 * Math.abs(sin(a)), 0.416 * cos(a), -0.122],
          0.087,
          0.026,
          28,
        )
        jewel(
          chest,
          i % 2 ? brass : bone,
          s * 0.117,
          0.168 + 0.074 * i,
          0.151 + 0.01 * i,
          0.044,
          0.069,
          s * 0.254,
        )
      }
      jewel(head, hide, s * 0.09, -0.031, 0.188, 0.023, 0.042, -s * 0.105)
      const bell = pivot(hands[s > 0 ? 1 : 0], 'Rattle:' + s, 0.056, 0.031, 0.061, (o, t) => {
        o.rotation.z = t * s * 2.69
        o.rotation.y = 0.369 * sin(1.636 * t)
      })
      hoop(bell, brass, 0, 0, 0, 0.16, 0.015)
      for (let j = 0; j < 8; j++) {
        const a = (j * PI) / 4
        const x = 0.189 * sin(a),
          y = 0.189 * cos(a)
        orb(bell, brass, x, y, 0, 0.041)
        jewel(bell, fire, x, y, 0.042, 0.011, 0.016, 0, true)
      }
    }
    for (let i = 0; i < 16; i++) {
      const a = (i * PI) / 8
      shell(
        chest,
        i % 2 ? hide : bone,
        0.251 * sin(a),
        0.582 - 0.044 * cos(a),
        0.244 * cos(a),
        0.103,
        0.061,
        0.118,
        0.226 * cos(a),
        28,
      )
    }
    brooch(chest, 0, 0.433, 0.209, 0.082)
    jewel(head, fire, 0, 0.126, 0.195, 0.027, 0.065, 0, true)
  }
}
