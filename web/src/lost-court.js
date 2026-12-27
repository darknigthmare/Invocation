// The visitors of the lower court. All props live on articulated joints.
// A mirrored arm already carries the sign of its side.
const { PI, cos, sin } = Math
const halves = [-1, 1]
export function lostCourt({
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
  fixed,
  pose,
}) {
  if (kind === 'venery') {
    mask(0xe4c89e, 0.178, 0.239, 0.159, 0, 0.368)
    mantle(0x144e4b, 1.079, 0.22, 0.59)
    for (const [i, s] of halves.entries()) {
      // Forked antlers and ear feathers.
      sweep(
        head,
        bone,
        [
          [s * 0.108, 0.117, -0.092],
          [s * 0.258, 0.262, -0.14],
          [s * 0.282, 0.453, -0.086],
          [s * 0.413, 0.595, -0.137],
        ],
        [0.071, 0.041, 0.03, 0],
        true,
      )
      for (let j = 0; j < 3; j++) {
        const x = s * (0.216 + 0.033 * j),
          y = 0.213 + j * 0.117
        const tip = s * (0.432 + 0.042 * j)
        sweep(
          head,
          j === 1 ? brass : bone,
          [
            [x, y, -0.132],
            [tip, y + 0.072, -0.149],
            [tip + 0.041 * s, y + 0.18, -0.087],
          ],
          [0.035, 0.021, 0],
        )
        vane(
          head,
          j === 1 ? 0x882530 : plate,
          [s * 0.164, 0.058 - j * 0.04, 0],
          [s * (0.45 - 0.023 * j), 0.135 - 0.104 * j, -0.076],
          0.054,
          s * 0.04,
          28,
        )
      }
      for (let j = 0; j < 7; j++) {
        const k = j / 6
        vane(
          shoulders[i],
          [0x3e8472, 0x1d343a, 0x8c392b][j % 3],
          [0.011 + j * 0.022, 0.064, 0.017],
          [0.23 + j * 0.041, 0.282 - 0.509 * k, 0.028 + k * 0.116],
          0.076,
          0.046,
          28,
          0.8 * k,
        )
        jewel(shoulders[i], brass, 0.04 + j * 0.028, 0.128 - j * 0.021, 0.146, 0.014, 0.028, -0.48)
        vane(
          chest,
          j % 2 ? hide : plate,
          [s * (0.017 + j * 0.04), 0.08, -0.061],
          [s * (0.017 + j * 0.053), -0.391 + 0.233 * k, 0.3 - 0.216 * k],
          0.073,
          s * 0.077,
          28,
        )
      }
      for (let k = 0; k < 4; k++) {
        vane(
          chest,
          k === 3 ? brass : plate,
          [s * 0.309, 0.595 - k * 0.054, 0.121],
          [0, 0.375 - 0.065 * k, 0.231],
          0.073,
          s * 0.059,
          30,
        )
      }
      jewel(head, plate, 0.097 * s, -0.056, 0.186, 0.018, 0.058, -s * 0.25)
    }
    vane(head, brass, [0, 0.246, 0.055], [0, -0.076, 0.248], 0.041)
    brooch(chest, 0, 0.487, d + 0.034, 0.074)
    // The string pulls the two prongs of a divining fork together.
    const bow = pivot(hands[1], 'Tine', 0.083, 0.076, 0.076, (m, t) => {
      m.rotation.z = -0.42 + 0.048 * sin(3 * t)
      m.rotation.y = 0.48 + 0.31 * cos(1.7 * t)
      m.scale.x = 1 - 0.19 * pose.agitated
    })
    for (const s of halves) {
      sweep(
        bow,
        brass,
        [
          [0, 0, 0],
          [0.083 * s, 0.093, -0.012],
          [s * 0.143, 0.291, 0.04],
          [s * 0.09, 0.58, 0.057],
        ],
        [0.029, 0.026, 0.015, 0.013],
      )
      vane(bow, bone, [0.103 * s, 0.549, 0.046], [0.032 * s, 0.683, 0.084], 0.028, s * 0.028)
    }
    sweep(
      bow,
      fire,
      [
        [-0.091, 0.577, 0.058],
        [0, 0.16, 0.03],
        [0.091, 0.577, 0.058],
      ],
      [0.003, 0.005, 0.003],
      false,
      true,
    )
    jewel(bow, fire, 0, 0.219, 0.055, 0.022, 0.111, 0, true)
  } else if (kind === 'diver') {
    mask(0x246976, 0.208, 0.186, 0.19, 30, -0.024)
    const pod = pivot(head, 'Bladder', 0, 0.106, -0.128, (o, t, b) => {
      o.rotation.y = sin(t * 0.968) * 0.133
      o.scale.y = 1 + 0.088 * b
    })
    shell(pod, 0xc45b20, 0, 0.037, 0, 0.257, 0.293, 0.277, 0, 32)
    for (let i = 0; i < 9; i++) {
      const a = (i * PI) / 4.5
      const segment = fixed(pod)
      segment.rotation.y = a
      sweep(
        segment,
        brass,
        [
          [0, -0.064, 0.26],
          [0, 0.197, 0.238],
          [0, 0.329, 0.037],
        ],
        [0.017, 0.009, 0.012],
      )
      jewel(segment, fire, 0, 0.185, 0.238, 0.012, 0.042, 0, true)
    }
    for (const [i, s] of halves.entries()) {
      for (let j = 0; j < 3; j++) {
        const g = pivot(head, 'Gills:' + s + ':' + j, s * 0.14, -0.098, 0.124 - 0.061 * j, (o, t) => {
          o.rotation.z = s * (0.174 * sin(t * 3 + j * 0.97) + 0.16 * pose.agitated)
          o.rotation.x = 0.16 * cos(t * 2.7 + j)
        })
        sweep(
          g,
          j === 1 ? hide : plate,
          [
            [0, 0.064, 0],
            [s * (0.101 + j * 0.04), -0.07, 0.011],
            [s * (0.06 + j * 0.04), -0.289, 0.107],
            [s * (0.113 + j * 0.071), -0.443 + 0.079 * j, 0.162],
            [s * (0.21 + j * 0.083), -0.371 + 0.046 * j, 0.182],
          ],
          [0.062, 0.037, 0.021, 0.017, 0.002],
          j === 1,
        )
        for (let k = 0; k < 4; k++)
          jewel(g, brass, s * (0.092 + 0.042 * j), -0.079 - k * 0.042, 0.055 + 0.026 * k, 0.011, 0.018)
      }
      for (let k = 0; k < 5; k++)
        vane(
          shoulders[i],
          k % 2 ? 0xd77547 : hide,
          [0.068, 0.08, 0.056],
          [0.412, 0.324 - 0.13 * k, -0.106 + 0.081 * k],
          0.093,
          0.049,
          32,
        )
      hoop(shoulders[i], brass, 0.069, 0.015, 0.157, 0.088, 0.018)
      orb(shoulders[i], fire, 0.069, 0.015, 0.166, 0.043, 0.043, 0.021, 0, true)
      if (i === 0)
        for (let k = 0; k < 4; k++)
          hoop(chest, brass, 0, 0.12 + k * 0.044, 0, 0.204 + 0.005 * k, 0.008, PI / 2)
    }
    shell(chest, brass, 0, 0.435, 0.215, 0.163, 0.163, 0.067)
    shell(chest, 0xf56911, 0, 0.435, 0.248, 0.142, 0.144, 0.063, 0, 32)
    hoop(chest, brass, 0, 0.435, 0.296, 0.107, 0.008)
    hoop(chest, fire, 0, 0.435, 0.303, 0.066, 0.007, 0, true)
    jewel(chest, fire, 0, 0.435, 0.321, 0.032, 0.066, 0, true)
  } else if (kind === 'cipher') {
    mask(0x251945, 0.192, 0.187, 0.178, 32, 0.08)
    const frame = pivot(head, 'Orbits', 0, 0.045, -0.125, (o, t) => {
      o.rotation.z = 0.247 * t
      o.rotation.y = 0.125 * cos(1.7 * t)
    })
    for (let j = 0; j < 3; j++) {
      const g = fixed(frame)
      g.rotation.z = (j * PI) / 3
      for (const s of halves) {
        block(g, j % 2 ? hide : brass, 0, s * 0.369, 0, 0.457, 0.039, 0.037)
        for (let i = -1; i <= 1; i++)
          jewel(g, i ? brass : fire, i * 0.138, s * 0.368, 0.031, 0.023, i ? 0.021 : 0.045, 0, !i)
        block(g, j % 2 ? brass : plate, 0, s * 0.277, 0.014, 0.25, 0.033, 0.039)
      }
    }
    const cube = pivot(chest, 'Keystone', 0, 0.435, d + 0.06, (o, t, b) => {
      o.rotation.y = t * 0.66
      o.rotation.x = PI / 4 + 0.14 * b
    })
    block(cube, plate, 0, 0, 0, 0.211, 0.211, 0.211, 0, 32)
    for (let j = 0; j < 6; j++) {
      const face = fixed(cube)
      if (j < 4) face.rotation.y = (j * PI) / 2
      else face.rotation.x = (j - 4.5) * PI
      block(face, brass, 0, 0, 0.105, 0.127, 0.127, 0.016, PI / 4)
      jewel(face, fire, 0, 0, 0.125, 0.043, 0.06, 0, true)
    }
    for (const g of shoulders) {
      for (let j = 0; j < 4; j++) {
        const a = (j * PI) / 2
        block(
          g,
          j % 2 ? brass : hide,
          0.124 + 0.125 * cos(a),
          0.04 + 0.125 * sin(a),
          0.036,
          0.216,
          0.213,
          0.204,
          -0.46,
          30,
        )
        jewel(g, fire, 0.124 + 0.125 * cos(a), 0.04 + 0.125 * sin(a), 0.152, 0.02, 0.031, -0.46, true)
      }
    }
    for (const s of halves) {
      for (let j = 0; j < 4; j++) {
        block(
          chest,
          j % 2 ? 0x733779 : plate,
          s * (0.154 + j * 0.013),
          0.267 - j * 0.102,
          0.159 - j * 0.029,
          0.198,
          0.066,
          0.166,
          s * 0.372,
          30,
        )
        block(
          chest,
          brass,
          s * (0.154 + j * 0.013),
          0.249 - j * 0.102,
          0.251 - j * 0.029,
          0.198,
          0.015,
          0.013,
          s * 0.372,
        )
      }
    }
  } else if (kind === 'leech') {
    mask(0x68233c, 0.145, 0.215, 0.19, 0, 0.3)
    shell(head, plate, 0, 0.071, -0.183, 0.214, 0.249, 0.408, 0.048, 0)
    for (let j = 0; j < 7; j++) {
      const t = j / 6
      hoop(head, j % 3 === 0 ? bone : hide, 0, 0.068, -0.102 - 0.067 * j, 0.225 - 0.089 * t * t, 0.011)
    }
    for (const [i, s] of halves.entries()) {
      for (let j = 0; j < 4; j++) {
        const lash = pivot(chest, 'Tendril:' + i + ':' + j, s * 0.116, 0.523 - 0.093 * j, -0.096, (o, t) => {
          o.rotation.x = 0.157 * sin(t * 2 + j)
          o.rotation.z = s * (0.091 * cos(t * 2.3 + j) - 0.08 * pose.feeding)
        })
        const k = 0.74 - 0.42 * j
        sweep(
          lash,
          plate,
          [
            [0, 0, 0],
            [s * 0.258, k * 0.36, -0.17],
            [s * 0.584, k * 0.945, -0.218],
            [s * 0.792, k, -0.02],
            [s * 0.844, k * 0.801, 0.117],
          ],
          [0.095, 0.071, 0.047, 0.029, 0.006],
          true,
        )
        vane(lash, bone, [s * 0.801, k, 0.022], [s * 0.803, k * 0.771 - 0.147, 0.201], 0.039, s * 0.046)
        jewel(lash, j % 2 ? brass : fire, s * 0.815, k * 0.947, 0.061, 0.021, 0.043, s * 0.465, j % 2 === 0)
      }
      for (let j = 0; j < 6; j++) {
        const y = 0.516 - 0.067 * j
        sweep(
          chest,
          j % 2 ? 0xb3686b : bone,
          [
            [s * 0.216, y, -0.038],
            [s * 0.188, y - 0.033, 0.093],
            [s * 0.036, y - 0.129, 0.218],
          ],
          [0.031, 0.027, 0],
        )
      }
      for (let j = 0; j < 3; j++)
        sweep(
          head,
          j === 1 ? hide : bone,
          [
            [s * 0.109, -0.041, -0.044 * j + 0.088],
            [s * (0.162 + j * 0.032), -0.153, 0.223],
            [s * 0.058, -0.213 - j * 0.058, 0.267],
          ],
          [0.036, 0.029, 0],
        )
      for (const t of halves) {
        sweep(
          hands[i],
          bone,
          [
            [0, 0.025, 0],
            [0.138 * t, -0.106, 0.054],
            [0.18 * t, -0.21, 0.092],
            [0.035 * t, -0.326, 0.115],
          ],
          [0.036, 0.041, 0.025, 0],
        )
      }
    }
    for (let i = 0; i < 8; i++)
      jewel(chest, fire, 0, 0.131 + i * 0.051, 0.185 + 0.02 * sin(i * 0.36), 0.021, 0.052, 0, true)
  } else if (kind === 'cinder') {
    mask(0x4c3f41, 0.192, 0.242, 0.183, 30, 0.191)
    mantle(0x851525, 1.384, 0.34, 0.734)
    const smoke = pivot(head, 'Plume', 0, 0.157, -0.063, (o, t, b) => {
      o.rotation.z = 0.208 * sin(t * 2) + 0.18 * b
      o.rotation.x = 0.022 - 0.37 * pose.agitated
    })
    for (let i = -4; i <= 4; i++) {
      const col = [0xf85816, 0xa52418, 0xed9d2a][Math.abs(i) % 3]
      vane(
        smoke,
        col,
        [0, 0.012, -0.003],
        [i * 0.047, 0.582 - 0.069 * Math.abs(i), -0.378],
        0.092,
        0.1 * sin(i * 3),
        28,
        i * 0.42,
      )
      jewel(smoke, fire, i * 0.041, 0.301 - 0.029 * Math.abs(i), -0.142, 0.015, 0.071, i * 0.056, true)
    }
    for (const [i, s] of halves.entries()) {
      const g = shoulders[i]
      for (let j = 0; j < 4; j++) {
        const x = 0.061 + 0.075 * j,
          y = 0.138 - 0.071 * j
        shell(g, j % 2 ? 0x585360 : plate, x, y, 0, 0.233, 0.145, 0.224, -0.246)
        sweep(
          g,
          brass,
          [
            [x - 0.207, y - 0.024, 0.128],
            [x, y - 0.061, 0.209],
            [x + 0.211, y - 0.096, 0.106],
          ],
          [0.011, 0.012, 0.013],
        )
        jewel(g, fire, x + 0.084, y - 0.033, 0.215, 0.012, 0.035, -0.438, true)
        vane(g, plate, [x - 0.02, y, 0.04], [x + 0.169, y + 0.298 - j * 0.036, -0.007], 0.065, 0.017)
        vane(
          chest,
          0x37323c,
          [s * 0.29, 0.598 - 0.087 * j, 0.159],
          [0, 0.399 - j * 0.09, 0.281],
          0.113,
          s * 0.07,
        )
        vane(
          chest,
          brass,
          [s * 0.272, 0.539 - 0.085 * j, 0.197],
          [0, 0.37 - 0.087 * j, 0.301],
          0.028,
          s * 0.036,
        )
      }
      for (let j = 0; j < 3; j++)
        block(
          head,
          brass,
          s * (0.061 + j * 0.031),
          -0.134,
          0.187 - j * 0.012,
          0.013,
          0.105 - j * 0.016,
          0.021,
          -s * 0.236,
        )
      vane(head, brass, [s * 0.191, 0.094, 0.111], [0, 0.101, 0.239], 0.032, s * 0.046)
    }
    brooch(chest, 0, 0.443, 0.308, 0.066)
    const poker = pivot(hands[0], 'Brand', 0.048, 0.006, 0.083, (o, t) => {
      o.rotation.z = -0.153 + 0.038 * sin(1.87 * t)
      o.rotation.x = 0.218 + 0.07 * cos(t * 1.52)
    })
    sweep(
      poker,
      brass,
      [
        [0, -0.409, 0],
        [0, 0.086, 0],
        [0, 0.577, 0],
      ],
      [0.026, 0.018, 0.029],
    )
    hoop(poker, brass, 0, 0.578, 0, 0.096, 0.018, PI / 2)
    for (const s of halves) vane(poker, plate, [s * 0.09, 0.576, 0], [0, 1.229, 0], 0.066, -s * 0.074)
    jewel(poker, fire, 0, 0.883, 0, 0.042, 0.32, 0, true)
    glint(poker, 0, 0.873, 0, 0.21)
  } else return false
  return true
}
