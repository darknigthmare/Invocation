// Diadem, feeding organ, horizontal and vertical proportions, angle of
// the eyelids. A brood shares its mother's eye count, never her mask.
export const masks = {
  guise: ['porcelain', 'beak', 0.908, 1.186, 0.153],
  limpet: ['tusks', 'sucker', 0.884, 1.04, -0.273],
  reef: ['frond', 'sieve', 1.117, 0.814, 0.142],
  tide: ['vesicles', 'sucker', 1.128, 1.061, -0.106],
  cairn: ['horns', 'mill', 1.237, 0.812, -0.272],
  isopod: ['shields', 'sieve', 1.116, 0.943, 0.382],
  cathedral: ['prongs', 'beak', 0.94, 1.209, 0.397],
  swarm: ['frond', 'fangs', 0.961, 1.063, 0.341],
  speculum: ['porcelain', 'sucker', 1.102, 1.062, 0.129],
  prism: ['prongs', 'fangs', 0.93, 1.148, 0.583],
  silk: ['frond', 'beak', 1.076, 0.923, 0.231],
  laces: ['feelers', 'sieve', 1.03, 1.014, -0.176],
  throne: ['porcelain', 'mill', 1.292, 0.817, -0.136],
  cysts: ['vesicles', 'sieve', 1.133, 0.963, -0.322],
  wisps: ['feelers', 'beak', 0.965, 1.117, 0.491],
  lattice: ['prongs', 'mill', 0.98, 0.981, 0.037],
  claw: ['tusks', 'fangs', 1.16, 0.94, -0.249],
  slough: ['shields', 'beak', 0.841, 1.191, 0.446],
  twins: ['vesicles', 'beak', 0.985, 1.076, 0.129],
  rafts: ['shields', 'sucker', 1.253, 0.861, 0.211],
  weevil: ['tusks', 'mill', 0.964, 1.113, 0.437],
  sprout: ['frond', 'sucker', 1.057, 1.011, 0.293],
  octave: ['tusks', 'sieve', 1.21, 0.873, -0.111],
  shield: ['shields', 'mill', 1.153, 1.009, 0.187],
  fractal: ['prongs', 'sieve', 1.17, 0.878, 0.034],
  marrow: ['horns', 'fangs', 1.071, 1.12, -0.132],
  mantle: ['horns', 'beak', 0.957, 1.166, 0.379],
  feelers: ['feelers', 'sucker', 1.069, 1.074, -0.327],
}

const { sin, cos, PI } = Math
const halves = [-1, 1]
export function coralFace(kit) {
  const {
    socket,
    pearl,
    droplet,
    moving,
    small,
    shell,
    hide,
    trim,
    fire,
    night,
    bone,
    brass,
    plate,
    jewel,
    sweep,
    orb,
    eye,
    ring,
    pose,
    anatomy,
    kind,
    vane,
  } = kit
  const [crown, feed, width, height, tilt] = masks[kind]
  socket.scale.set(width, height, 1)
  const eyes = anatomy.eyes ?? 2,
    cluster = anatomy.head === 'cluster'
  const pale = crown === 'porcelain'
  pearl(socket, pale ? bone : plate, 0, 0.03, 0.067, 0.312, 0.27, 0.198, pale ? 11 : 12)
  for (const s of halves) {
    // Visible, freely hinged cheek pieces follow the gaze. The eyes are
    // rooted in the stationary central shield, away from moving seams.
    const cheek = moving(
      'Joue:' + s,
      0.218 * s,
      0.056,
      0.127,
      (g, t, r) => {
        g.rotation.z = s * (-0.179 - 0.311 * pose.playing + 0.156 * pose.sleeping - 0.097 * r)
        g.rotation.y = s * (0.11 + 0.177 * sin(2 * t))
      },
      socket,
    )
    if (crown === 'porcelain') {
      pearl(cheek, bone, 0.041 * s, 0.007, 0, 0.121, 0.254, 0.101, 11, -0.41 * s)
      for (let i = 0; i < 5; i++) {
        const x = s * (0.071 + 0.016 * i)
        jewel(cheek, i % 2 ? hide : brass, x, 0.177 - i * 0.069, 0.079, 0.031, 0.067, -0.214 * s)
      }
      pearl(socket, night, s * 0.128, 0.063, 0.193, 0.123, 0.149, 0.061, 14, 0.317 * s)
      jewel(socket, trim, s * 0.107, -0.036, 0.266, 0.022, 0.054, 0.107 * s)
    } else if (crown === 'horns') {
      sweep(
        cheek,
        bone,
        [
          [0, 0, 0],
          [0.128 * s, 0.063, 0.029],
          [0.237 * s, 0.241, -0.063],
          [0.154 * s, 0.367, -0.113],
        ],
        [0.118, 0.085, 0.044, 0],
        true,
      )
      for (let i = 0; i < 3; i++)
        sweep(
          socket,
          shell,
          [
            [s * 0.069, 0.176, 0.107],
            [0.071 * s, 0.218, 0.221],
            [0.211 * s, 0.155 + 0.057 * i, 0.227],
          ],
          [0.047, 0.033, 0],
        )
    } else if (crown === 'frond') {
      for (let k = 0; k < 3; k++) {
        vane(
          cheek,
          k % 2 ? hide : trim,
          [0, -0.076 * k, 0],
          0.299 - 0.17 * k,
          0.087,
          0.038,
          s * (0.092 + 0.101 * k),
          0.023,
          11,
          shell,
        )
      }
      small(socket, bone, s * 0.036, 0.23, 0.186, 0.032, 0.066, 0.042)
    } else if (crown === 'tusks') {
      for (let j = 0; j < 3; j++) {
        const y = 0.109 - 0.076 * j
        sweep(
          cheek,
          j % 2 ? shell : bone,
          [
            [0.012 * s, y, -0.008],
            [(0.139 + 0.027 * j) * s, y - 0.034, 0.016],
            [0.117 * s, y - 0.17, 0.057],
            [0.066 * s, y - 0.201, 0.139],
          ],
          [0.071, 0.063, 0.029, 0],
        )
      }
      pearl(socket, hide, s * 0.119, 0.223, 0.126, 0.107, 0.079, 0.128, 11, -0.289 * s)
    } else if (crown === 'prongs') {
      for (let j = 0; j < 4; j++) {
        const a = 0.183 + 0.749 * j
        jewel(cheek, j % 2 ? trim : shell, 0.133 * sin(a) * s, 0.192 * cos(a), 0, 0.068, 0.168, -s * a)
        jewel(
          cheek,
          j % 2 ? fire : plate,
          0.12 * sin(a) * s,
          0.169 * cos(a),
          0.059,
          0.024,
          0.059,
          -s * a,
          j % 2 === 0,
        )
      }
      jewel(socket, brass, 0.05 * s, 0.231, 0.201, 0.049, 0.133, -0.264 * s)
    } else if (crown === 'vesicles') {
      for (let i = 0; i < 5; i++) {
        const a = 0.16 + i * 0.755
        const x = 0.129 * sin(a) * s,
          y = 0.192 * cos(a)
        droplet(cheek, i % 2 ? trim : shell, x, y, 0.021, 0.113 - 0.018 * (i % 3))
        small(cheek, fire, x, y, 0.126, 0.021, 0.031, 0.021, true)
      }
    } else if (crown === 'shields') {
      for (let i = 0; i < 4; i++) {
        pearl(
          cheek,
          i % 2 ? shell : hide,
          s * (0.091 - 0.013 * i),
          0.111 - 0.092 * i,
          0.049,
          0.148,
          0.085,
          0.113,
          11,
          -0.262 * s,
        )
        small(cheek, trim, s * (0.101 - 0.013 * i), 0.098 - 0.092 * i, 0.159, 0.05, 0.024, 0.021)
      }
      pearl(socket, shell, 0.073 * s, 0.19, 0.143, 0.098, 0.091, 0.101, 11, 0.732 * s)
    } else if (crown === 'feelers') {
      for (let i = 0; i < 4; i++) {
        const x = (0.104 + 0.082 * i) * s,
          y = 0.309 - 0.147 * i
        sweep(
          cheek,
          i % 2 ? shell : hide,
          [
            [0, 0, 0],
            [s * 0.101, y * 0.62, 0.055],
            [x, y, 0.019],
          ],
          [0.053, 0.031, 0.006],
        )
        small(cheek, fire, x, y, 0.019, 0.032, 0.039, 0.037, true)
      }
    }
    const jaw = moving(
      'Palp:' + s,
      0.071 * s,
      -0.104,
      0.198,
      (g, t, breath) => {
        g.rotation.z =
          s * (0.064 * breath + 0.053 * sin(t * 4.8) + pose.feeding * (0.42 + 0.204 * sin(9 * t)))
      },
      socket,
    )
    if (feed === 'beak') {
      sweep(
        jaw,
        shell,
        [
          [0, 0, 0],
          [s * 0.021, -0.029, 0.066],
          [s * 0.017, -0.101, 0.132],
          [-s * 0.026, -0.163, 0.123],
        ],
        [0.052, 0.07, 0.037, 0],
      )
      sweep(
        jaw,
        bone,
        [
          [s * 0.029, 0, 0.047],
          [s * 0.052, -0.057, 0.109],
          [s * 0.013, -0.118, 0.145],
        ],
        [0.021, 0.028, 0],
      )
    } else if (feed === 'sucker') {
      pearl(jaw, hide, s * 0.083, -0.059, 0.024, 0.074, 0.105, 0.069, 11, 0.127 * s)
      for (let i = 0; i < 5; i++) {
        const a = ((i + 0.5) * PI) / 5
        const x = s * (0.094 * sin(a) - 0.071),
          y = 0.084 * cos(a)
        pearl(jaw, i % 2 ? shell : trim, x, y, 0.099, 0.042, 0.047, 0.041)
      }
    } else if (feed === 'sieve') {
      for (let i = 0; i < 6; i++) {
        const x = s * (0.034 * i - 0.051)
        sweep(
          jaw,
          i % 2 ? shell : trim,
          [
            [x, -0.021, 0.031],
            [x * 1.433, -0.131, 0.147],
            [x * 1.728, -0.382 + 0.048 * i, 0.085],
          ],
          [0.024, 0.018, 0.002],
        )
      }
    } else if (feed === 'fangs') {
      sweep(
        jaw,
        shell,
        [
          [0, 0, 0],
          [0.099 * s, -0.065, 0.044],
          [0.069 * s, -0.18, 0.114],
          [-0.018 * s, -0.219, 0.151],
        ],
        [0.073, 0.069, 0.043, 0],
      )
      for (let i = 0; i < 4; i++)
        jewel(jaw, bone, 0.05 * s, -0.046 - 0.037 * i, 0.091, 0.021, 0.049, 1.201 * s)
    } else {
      pearl(jaw, shell, 0.041 * s, -0.033, 0.013, 0.087, 0.107, 0.062, 14)
      for (let j = 0; j < 4; j++)
        pearl(jaw, bone, 0.011 * s, -0.036 * j, 0.095, 0.037, 0.021, 0.058, 14, 0.15 * s)
    }
    if (!eyes) {
      for (let i = 0; i < 6; i++) {
        const x = s * (0.028 + 0.03 * i)
        const base = 0.055 + 0.063 * Math.cos(i * 0.79)
        sweep(
          socket,
          i % 2 ? shell : trim,
          [
            [x, 0.164, 0.178],
            [x * 1.094, base + 0.029, 0.276],
            [x * 1.18, base, 0.291],
          ],
          [0.012, 0.013, 0],
        )
      }
    }
    for (let i = 0; i < eyes / 2; i++) {
      const x = s * (0.11 + 0.021 * i),
        y = (eyes > 2 ? i - 1 : 0) * 0.087 + 0.053
      const z = 0.107 + 0.198 * Math.sqrt(1 - (x / 0.314) ** 2 - ((y - 0.034) / 0.267) ** 2)
      const r = eyes === 2 ? 0.094 : i === 0 ? 0.049 : 0.058
      if (cluster) orb(socket, hide, x, y, z - 0.025, r * 1.31, r * 0.924, r * 0.71)
      const bearing = eyes === 2 ? tilt : tilt * 0.56 + 0.064 * i
      eye(socket, x, y, z + (cluster ? 0.014 : 0), r, s * bearing)
      if (eyes === 2) {
        const lid = moving(
          'Sourcil:' + s,
          x,
          y + 0.08,
          z - 0.003,
          (g, t, r) => {
            g.rotation.z = s * (bearing - 0.194 * pose.agitated + 0.153 * pose.friendly + 0.065 * r)
            g.position.y = y + 0.083 - 0.026 * pose.sleeping + 0.025 * pose.playing + 0.009 * r
          },
          socket,
        )
        pearl(lid, pale ? bone : shell, 0, 0, 0, 0.128, 0.027, 0.059, 11)
      }
    }
  }
  droplet(socket, night, 0, -0.1, 0.234, 0.104, 0.074, 0.06)
  if (feed === 'sucker') ring(socket, bone, 0, -0.105, 0.299, 0.059, 0.009)
  jewel(socket, fire, 0, -0.104, 0.291, 0.022, 0.037, 0, true)
}
