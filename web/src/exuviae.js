const { sin, cos, PI } = Math
const halves = [-1, 1]
const ta = PI * 2

// Each mutation grows from a real hinge on the dorsal shell. A fold or
// turn uncovers an inner structure that was already present at rest.
export function molts(kit) {
  const {
    kind,
    b,
    plate,
    hide,
    fire,
    shell,
    trim,
    bone,
    brass,
    moving,
    skin,
    vane,
    vein,
    pearl,
    droplet,
    small,
    sweep,
    orb,
    jewel,
    ring,
    pose,
    night,
  } = kit
  const socket = (x, y, z, fn) => moving('Adaptation:' + kind, x, y, z, fn)
  switch (kind) {
    case 'claw': {
      const giant = socket(-0.263, 0.113, -0.055, (g, t, r) => {
        g.rotation.z = 0.093 * r + 0.21 * cos(t * 1.644) + 0.194 * pose.friendly
        g.rotation.y = 0.118 * cos(1.16 * t)
      })
      sweep(
        giant,
        plate,
        [
          [0, 0, 0],
          [-0.317, -0.089, 0.168],
          [-0.438, 0.191, 0.288],
        ],
        [0.129, 0.194, 0.137],
      )
      for (let j = 0; j < 4; j++)
        pearl(
          giant,
          j % 2 ? hide : shell,
          -0.371 - 0.038 * j,
          0.083 * j - 0.061,
          0.223,
          0.227 - 0.016 * j,
          0.119,
          0.162,
          11,
          -0.487,
        )
      const claw = moving(
        'Cisaille',
        -0.443,
        0.217,
        0.254,
        (g, t, r) => {
          g.rotation.z = -0.242 + 0.166 * snip(t)
          g.rotation.y = 0.19 * r
        },
        giant,
      )
      function snip(t) {
        return Math.max(0, cos(1.628 * t)) ** 8
      }
      pearl(claw, shell, 0, 0.074, 0, 0.221, 0.218, 0.153)
      sweep(
        claw,
        shell,
        [
          [-0.081, 0.089, 0],
          [-0.173, 0.291, 0.007],
          [-0.089, 0.496, 0],
          [0.077, 0.592, 0],
        ],
        [0.143, 0.093, 0.052, 0],
      )
      const lip = moving('Couteau', 0.084, 0.111, 0, (g, t) => (g.rotation.z = -0.74 + 0.698 * snip(t)), claw)
      sweep(
        lip,
        trim,
        [
          [0, 0, 0],
          [0.134, 0.138, 0],
          [0.125, 0.268, 0],
          [0.044, 0.338, 0],
        ],
        [0.102, 0.071, 0.036, 0],
      )
      for (let i = 0; i < 4; i++)
        jewel(lip, bone, 0.013 + 0.021 * i, 0.056 + i * 0.057, 0.002, 0.019, 0.053, -0.914)
      for (let j = 0; j < 5; j++)
        pearl(b, trim, 0.29 + 0.053 * j, 0.22 + 0.051 * j, -0.209, 0.057, 0.168, 0.044, 14, -0.691)
      break
    }
    case 'slough': {
      const cone = socket(0, 0.026, -0.074, (g, t, r) => {
        g.rotation.y = 0.16 * sin(t * 1.738)
        g.rotation.x = 0.047 * r
      })
      for (let i = 0; i < 9; i++) {
        const a = (ta * (i + 0.5)) / 9
        // Leave the feeding cleft open at all depths.
        if (cos(a) > 0.723) continue
        const plateAt = moving(
          'Exuvie:' + i,
          0.27 * sin(a),
          -0.153,
          0.224 * cos(a),
          (g, t) => {
            g.rotation.y = a
            g.rotation.order = 'YXZ'
            g.rotation.x = 0.254 + 0.521 * (0.5 + 0.5 * cos(t * 1.817 + 0.382 * i)) + 0.154 * pose.playing
          },
          cone,
        )
        const scale = (u, v) => {
          const x = 2 * u - 1
          return [
            0.219 * x * (0.446 + 0.573 * sin(PI * v)),
            v * (0.883 - 0.197 * x * x),
            0.148 * sin(PI * v) - 0.092 * x * x - 0.122 * v * v,
          ]
        }
        skin(plateAt, shell, scale, 11, 16, 24)
        for (const edge of [0, 0.5, 1]) vein(plateAt, edge === 0.5 ? trim : bone, scale, edge)
        for (let j = 0; j < 5; j++)
          small(
            plateAt,
            j === 4 ? fire : plate,
            ...scale(0.344, 0.27 + 0.127 * j),
            0.023,
            0.024,
            0.036,
            j === 4,
          )
      }
      for (const s of halves)
        vane(cone, trim, [s * 0.077, 0.301, -0.059], 0.347, 0.103, -0.042, s * 0.116, 0.023, 12)
      break
    }
    case 'twins': {
      const mother = socket(0, 0.164, -0.127, (g, t, r) => {
        g.rotation.z = 0.102 * sin(t * 1.95)
        g.rotation.y = 0.159 * r
      })
      // A pair of independently beating sacs, linked by a returning artery.
      for (const s of halves) {
        const x = 0.423 * s
        sweep(
          mother,
          plate,
          [
            [0, 0, 0],
            [x * 0.892, 0.073, 0],
            [x, 0.287, 0],
          ],
          [0.194, 0.153, 0.127],
        )
        const child = moving(
          'Symbiote:' + s,
          x,
          0.303,
          0,
          (g, t) => {
            const beat = sin(t * 3.956 + 1.079 * s)
            g.rotation.z = -s * 0.443 + 0.211 * beat
            g.scale.set(0.946 - 0.11 * beat, 1 + 0.12 * beat, 1)
          },
          mother,
        )
        droplet(child, s > 0 ? shell : trim, 0, 0, 0, 0.251, 0.316, 0.231)
        pearl(child, plate, 0, 0.011, 0.133, 0.178, 0.239, 0.149, 11)
        droplet(child, s > 0 ? trim : shell, 0, 0.024, 0.223, 0.131, 0.17, 0.097)
        for (let i = 0; i < 7; i++) {
          const a = (i * ta) / 7
          small(child, fire, 0.143 * sin(a), 0.018 + 0.187 * cos(a), 0.252, 0.023, 0.024, 0.028, true)
        }
        sweep(
          mother,
          s > 0 ? shell : trim,
          [
            [x, 0.236, -0.078],
            [x * 0.742, 0.451, -0.094],
            [x * 0.46, 0.433, -0.146],
            [0, 0.298, -0.126],
          ],
          [0.066, 0.041, 0.039, 0.037],
        )
      }
      break
    }
    case 'rafts': {
      const stack = socket(0, 0.186, -0.21, (g, t) => {
        g.rotation.y = 0.094 * sin(t)
        g.scale.z = 0.656
        g.rotation.z = 0.133 * cos(t)
      })
      for (let j = 0; j < 3; j++) {
        const band = moving(
          'Récif:' + j,
          0,
          0.245 * j,
          0,
          (g, t, r) => {
            g.rotation.y = j * 0.723 + (j % 2 ? -1 : 1) * 0.178 * t
            g.position.y = j * (0.223 + 0.026 * r)
          },
          stack,
        )
        const count = 8 - j * 2
        for (let i = 0; i < count; i++) {
          const a = (ta * i) / count
          const x = (0.527 - 0.13 * j) * sin(a),
            z = (0.502 - 0.136 * j) * cos(a)
          pearl(band, (j + i) % 2 ? shell : hide, x, 0.064 * sin(4 * a), z, 0.197, 0.193, 0.171)
          jewel(band, trim, x, 0.193, z, 0.091, 0.146)
          small(band, fire, x, 0.316, z, 0.026, 0.046, 0.026, true)
        }
      }
      break
    }
    case 'weevil': {
      const back = socket(0, 0.11, -0.136, (g, t) => {
        g.rotation.x = 0.129 * cos(1.911 * t)
        g.rotation.y = 0.122 * sin(t * 1.324)
      })
      sweep(
        back,
        plate,
        [
          [0, 0.208, 0],
          [0, 0.46, 0.115],
          [0, 0.598, 0.164],
          [0, 0.771, 0.326],
        ],
        [0.176, 0.127, 0.072, 0.036],
      )
      for (const s of halves) {
        sweep(
          back,
          bone,
          [
            [0, 0.708, 0.269],
            [0.099 * s, 0.76, 0.302],
            [0.124 * s, 0.829, 0.288],
          ],
          [0.064, 0.044, 0],
        )
        const wing = moving(
          'Élytre:' + s,
          0.228 * s,
          0.229,
          -0.077,
          (g, t, r) => {
            g.rotation.z = s * (-0.259 - 0.863 * (0.5 + 0.5 * sin(t * 2.091)) - 0.427 * pose.playing)
            g.rotation.y = s * 0.112 * r
          },
          back,
        )
        pearl(wing, shell, 0.143 * s, -0.174, -0.087, 0.231, 0.456, 0.157, 11, s * 0.291)
        for (let k = 0; k < 4; k++) {
          const y = 0.051 - 0.128 * k
          pearl(wing, plate, 0.147 * s, y, 0.059 - 0.019 * k * k, 0.077, 0.044, 0.023, 13)
        }
        for (let i = 0; i < 3; i++)
          sweep(
            back,
            trim,
            [
              [0.267 * s, -0.148 * i, 0.041],
              [s * (0.519 + 0.107 * i), 0.123 - 0.191 * i, 0.037],
              [s * (0.621 + 0.051 * i), -0.149 - 0.161 * i, 0.158],
            ],
            [0.052, 0.036, 0],
          )
      }
      break
    }
    case 'sprout': {
      const crown = socket(0, 0.212, -0.111, (g, t, r) => {
        g.rotation.z = 0.129 * r
        g.rotation.y = 0.22 * cos(t * 1.092)
      })
      for (let i = -5; i <= 5; i++) {
        const n = moving(
          'Rejet:' + i,
          0,
          0,
          0,
          (g, t) => {
            g.rotation.z = i * 0.288
            g.scale.y = 0.313 + 0.811 * (0.5 + 0.5 * cos(t * 2.064 - i * 0.626))
          },
          crown,
        )
        sweep(
          n,
          bone,
          [
            [0, 0.047, -0.064],
            [0.056, 0.244, -0.145],
            [0.036, 0.462, -0.027],
            [0.032, 0.581, 0.034],
          ],
          [0.055, 0.049, 0.027, 0.014],
        )
        for (const s of halves)
          orb(n, s > 0 ? shell : trim, 0.056 * s, 0.453, -0.018, 0.044, 0.126, 0.044, -s * 0.627)
        droplet(n, shell, 0.031, 0.605, 0.057, 0.072, 0.111, 0.072)
        small(n, fire, 0.03, 0.659, 0.119, 0.036, 0.058, 0.031, true)
      }
      break
    }
    case 'octave': {
      // A chain of flexible paddles follows the gripping pair. These are
      // swimming surfaces, not additional hands in the inherited skeleton.
      const bell = socket(0, 0.153, -0.164, (g, t, r) => {
        g.rotation.y = 0.174 * r
        g.rotation.z = 0.104 * sin(2 * t)
      })
      for (let i = -4; i <= 4; i++) {
        const g = moving(
          'Palette:' + i,
          0,
          0,
          0,
          (g, t) => {
            g.rotation.z = i * 0.46 + 0.155 * sin(t * 2.681 + i * 1.107)
            g.rotation.x = 0.344 * cos(t * 2.681 + i)
          },
          bell,
        )
        const h = 0.596 + 0.11 * cos(i * 3.111)
        sweep(
          g,
          plate,
          [
            [0.017, 0, 0.017],
            [-0.053, h * 0.45, -0.121],
            [0.037, h, 0.107],
          ],
          [0.108, 0.066, 0.049],
        )
        vane(g, i % 2 ? shell : trim, [0.041, h * 0.646, 0.091], 0.361, 0.138, -0.043, 0.032, 0.016, 12)
        for (let j = 0; j < 4; j++)
          small(g, fire, 0.037, h * 0.679 + j * 0.058, 0.151, 0.022, 0.026, 0.017, true)
      }
      break
    }
    case 'shield': {
      const rack = socket(0, 0.102, -0.207, (g, t, r) => {
        g.rotation.z = 0.13 * r
        g.rotation.y = 0.111 * sin(t)
      })
      for (const s of halves) {
        const g = moving(
          'Écu:' + s,
          0.458 * s,
          0.151,
          0,
          (g, t) => {
            g.rotation.y = s * PI * (0.51 + 0.476 * cos(t * 1.233))
            g.rotation.x = 0.141 * sin(t * 1.2)
          },
          rack,
        )
        for (const k of halves) {
          const curve = (u, v) => {
            const q = 2 * u - 1,
              r = sin(PI * v)
            return [
              q * 0.352 * (0.036 + 0.97 * r),
              v * 1.16 - 0.62,
              k * (0.045 + r * (0.164 - 0.151 * q * q)),
            ]
          }
          skin(g, k > 0 ? shell : trim, curve, k > 0 ? 11 : 13, 20, 20, false)
          for (const q of [0.064, 0.5, 0.936]) vein(g, k > 0 ? bone : plate, curve, q, 0.026)
          for (let j = 0; j < 5; j++)
            jewel(g, j % 2 ? brass : plate, ...curve(0.501, 0.276 + j * 0.116), 0.053, 0.066)
        }
      }
      break
    }
    case 'fractal': {
      const bush = socket(0, 0.138, -0.159, (g, t, r) => {
        g.rotation.y = 0.312 * sin(t)
        g.rotation.z = 0.126 * r
      })
      function branch(parent, x, y, a, L, w, k) {
        const end = [x + L * sin(a), y + L * cos(a), 0.049 * sin(a * 7)]
        sweep(
          parent,
          k > 1 ? shell : trim,
          [[x, y, 0.013], [x + 0.48 * L * sin(a - 0.216), y + 0.51 * L * cos(a), 0], end],
          [w, w * 0.746, w * 0.411],
        )
        if (k > 0)
          for (const d of halves) branch(parent, end[0], end[1], a + d * 0.627, L * 0.741, w * 0.697, k - 1)
        else small(parent, fire, ...end, 0.027, 0.029, 0.031, true)
      }
      for (let i = -2; i <= 2; i++) {
        const fan = moving(
          'Arbre:' + i,
          0,
          0,
          0,
          (g, t) => (g.rotation.z = i * 0.821 + 0.096 * cos(2 * t + i)),
          bush,
        )
        branch(fan, 0, 0.006, 0, 0.341, 0.074, 3)
      }
      break
    }
    case 'marrow': {
      const spine = socket(0, 0.121, -0.177, (g, t, r) => {
        g.rotation.y = 0.273 * sin(1.301 * t)
        g.rotation.z = 0.111 * r
      })
      for (const s of halves)
        for (let k = 0; k < 3; k++) {
          const arm = moving(
            'Attelle:' + s + ':' + k,
            0.196 * s,
            0.166 - k * 0.177,
            0,
            (g, t) => {
              g.rotation.z = s * (0.356 - 0.565 * k + 0.123 * sin(t * 2.166 + k))
            },
            spine,
          )
          const segment = (parent, x, y) => {
            pearl(parent, plate, 0, 0, 0, 0.116, 0.116, 0.119)
            for (const d of halves)
              sweep(
                parent,
                shell,
                [
                  [0, 0, d * 0.072],
                  [x * 0.566, y * 0.613, d * 0.044],
                  [x, y, d * 0.072],
                ],
                [0.053, 0.043, 0.039],
              )
            small(parent, fire, 0, 0, 0.109, 0.064, 0.064, 0.033, true)
          }
          segment(arm, 0.394 * s, 0.148)
          const joint = moving(
            'Piston:' + s + ':' + k,
            0.394 * s,
            0.148,
            0,
            (g, t, r) => {
              g.rotation.z = s * (0.927 - 0.346 * k + 0.244 * cos(t * 2.861 + k))
            },
            arm,
          )
          segment(joint, 0.304 * s, 0.096)
          pearl(joint, trim, 0.309 * s, 0.097, 0, 0.099)
          jewel(joint, bone, 0.37 * s, 0.093, 0, 0.061, 0.142, -1.318 * s)
        }
      break
    }
    case 'mantle': {
      const g = socket(0, 0.143, -0.113, (g, t, r) => {
        g.rotation.y = 0.263 * cos(1.437 * t)
        g.rotation.z = 0.13 * r
      })
      for (const s of halves) {
        for (let j = 0; j < 4; j++) {
          const ray = moving(
            'Pan:' + s + ':' + j,
            0.146 * s,
            0.121,
            0,
            (g, t, r) => {
              g.rotation.z = -s * (j * 0.398 + 0.244 + 0.168 * r)
              g.rotation.x = 0.15 + 0.114 * cos(2.214 * t + j)
            },
            g,
          )
          vane(
            ray,
            j % 2 ? shell : trim,
            [0, 0, 0],
            0.832 - 0.084 * j,
            0.196,
            -0.209 + j * 0.113,
            0.066 * s,
            0.054,
            13,
          )
        }
        sweep(
          g,
          plate,
          [
            [0, 0.127, 0.047],
            [s * 0.21, 0.362, 0.102],
            [s * 0.218, 0.595, 0.063],
            [s * 0.107, 0.732, 0.092],
          ],
          [0.088, 0.081, 0.049, 0.004],
          true,
        )
      }
      break
    }
    case 'feelers': {
      const crown = socket(0, 0.205, -0.056, (g, t, r) => {
        g.rotation.y = 0.179 * cos(t * 1.168)
        g.rotation.z = 0.141 * r
      })
      for (let i = 0; i < 12; i++) {
        const a = (i * ta) / 12
        const g = moving(
          'Vibrisse:' + i,
          0.243 * sin(a),
          0.073,
          0.226 * cos(a),
          (g, t) => {
            g.rotation.y = a
            g.rotation.order = 'YXZ'
            g.rotation.x = 0.059 + 0.337 * sin(t * 2.19 + i)
          },
          crown,
        )
        const L = 0.47 + 0.117 * sin(i * 3.73)
        sweep(
          g,
          i % 2 ? trim : hide,
          [
            [0, 0, 0],
            [0.056, L * 0.481, 0.074],
            [0.004, L, 0.237],
            [0, L - 0.082, 0.367],
          ],
          [0.052, 0.032, 0.015, 0.022],
        )
        pearl(g, shell, 0, L - 0.082, 0.364, 0.078, 0.131, 0.076)
        droplet(g, trim, 0, L - 0.031, 0.397, 0.053, 0.077, 0.058)
        small(g, fire, 0, L + 0.006, 0.438, 0.03, 0.032, 0.028, true)
      }
      break
    }
    default:
      throw new Error('Missing mantle')
  }
}
