import * as T from 'three'

const { sin, cos, PI } = Math
const halves = [-1, 1]
const ta = PI * 2

// The first four inhabitants are the founding forms of the colony. Their
// descendants mimic objects, minerals, currents and even the other cells.
export function reef(kit) {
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
    bake,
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
  const socket = (x, y, z, fn, parent) => moving('Adaptation:' + kind, x, y, z, fn, parent)
  switch (kind) {
    case 'guise': {
      // Segmented porcelain faces part to let the real eyes see.
      const cap = socket(0, 0.176, -0.068, (g, t, r) => (g.rotation.z = 0.139 * cos(1.188 * t) + 0.024 * r))
      for (const s of halves) {
        const mask = moving(
          'Masque:' + s,
          s * 0.198,
          0,
          0.066,
          (g, t, r) => {
            g.rotation.y = s * (-0.42 + 0.301 * sin(1.7 * t) + 0.416 * pose.hiding)
            g.rotation.z = s * (-0.202 - 0.211 * r - 0.367 * pose.friendly)
          },
          cap,
        )
        const curve = (u, v) => {
          const a = (u - 0.51) * 2.143
          return [
            s * (0.226 + 0.277 * sin(a) * (0.6 + 0.42 * sin(PI * v))),
            0.481 * (v - 0.62) + 0.077 * sin(3.14 * u),
            0.223 * cos(a) + 0.045 * sin(v * 4),
          ]
        }
        skin(mask, bone, curve, 11)
        for (const q of [0.087, 0.85]) vein(mask, brass, curve, q, 0.019)
        pearl(mask, night, s * 0.242, 0.02, 0.264, 0.132, 0.052, 0.026, 14, 0.317 * s)
        jewel(mask, trim, s * 0.231, 0.03, 0.289, 0.036, 0.041)
        for (let i = 0; i < 4; i++)
          jewel(
            mask,
            i % 2 ? trim : brass,
            s * (0.092 + 0.101 * i),
            0.202 - 0.023 * i,
            0.117,
            0.086,
            0.146,
            -0.328 * s,
          )
      }
      break
    }
    case 'limpet': {
      const crown = socket(0, 0.258, -0.026, (g, t, r) => {
        g.rotation.y = 0.225 * sin(t * 1.52)
        g.rotation.x = 0.114 * r
        g.scale.y = 0.922 + 0.111 * cos(2.92 * t)
      })
      for (let i = 0; i < 5; i++) {
        const y = 0.051 + 0.081 * i
        const r = 0.31 - 0.033 * i
        pearl(crown, i % 2 ? trim : hide, 0, y, -0.126 * sin(i * 0.91), r, 0.138, r * 0.779)
        ring(crown, plate, 0, y + 0.024, -0.126 * sin(i * 0.91), r * 0.77, 0.019, PI / 2)
      }
      pearl(crown, plate, 0, 0.406, 0.121, 0.156, 0.162, 0.116, 14)
      for (let i = 0; i < 12; i++) {
        const a = (ta * i) / 12,
          x = sin(a),
          y = cos(a)
        sweep(
          crown,
          bone,
          [
            [x * 0.137, y * 0.137 + 0.406, 0.171],
            [x * 0.134, y * 0.134 + 0.406, 0.249],
            [x * 0.067, y * 0.067 + 0.406, 0.267],
          ],
          [0.036, 0.02, 0],
        )
      }
      droplet(crown, trim, 0, 0.404, 0.205, 0.068)
      for (const s of halves)
        for (let j = 0; j < 3; j++)
          sweep(
            b,
            j % 2 ? bone : shell,
            [
              [s * 0.274, 0.221 - 0.176 * j, -0.111],
              [s * (0.536 + 0.049 * j), 0.354 - 0.239 * j, 0.051],
              [s * 0.626, 0.153 - 0.223 * j, 0.218],
              [s * 0.514, 0.085 - 0.212 * j, 0.318],
            ],
            [0.106, 0.084, 0.031, 0],
          )
      break
    }
    case 'reef': {
      const g = socket(0, 0.181, -0.156, (g, t, r) => {
        g.rotation.y = 0.197 * sin(1.37 * t)
        g.scale.y = 1 + 0.101 * r
      })
      // A fan of calcareous polyps, each lined with three rows of enamel.
      for (let j = -5; j <= 5; j++) {
        const a = j * 0.312,
          radius = 0.612 + 0.116 * cos(j * 3.073)
        const x = radius * sin(a),
          y = radius * cos(a),
          z = 0.098 * sin(2.3 * j)
        const w = 0.083 + 0.041 * (0.5 + 0.5 * cos(j * 2.731))
        sweep(
          g,
          j % 2 ? hide : shell,
          [
            [x * 0.219, y * 0.1, -0.027],
            [x * 0.584, y * 0.332, -0.163],
            [x * 0.91, y * 0.775, z - 0.074],
            [x, y, z],
          ],
          [0.082, 0.074, w * 0.743, w],
        )
        for (let k = 0; k < 3; k++)
          ring(g, k === 2 ? trim : shell, x, y, z + k * 0.029, w * (0.74 + 0.112 * k), 0.023)
        droplet(g, plate, x, y, z + 0.04, w * 0.91, w * 0.91, w * 0.43)
        small(g, fire, x, y, z + w * 0.819, w * 0.422, w * 0.422, 0.018, true)
      }
      break
    }
    case 'tide': {
      const g = socket(0, 0.085, -0.182, (g, t, r) => {
        g.rotation.y = 0.201 * sin(t)
        g.rotation.z = 0.36 * r
        g.scale.z = 0.634
      })
      for (let i = 0; i < 14; i++) {
        const j = i * 0.618 * ta
        const y = (i / 14 - 0.417) * 0.891,
          r = 0.46 - 0.3 * y * y
        const w = 0.253 - 0.121 * (0.5 + 0.5 * sin(j))
        const bump = moving(
          'Goutte:' + i,
          sin(j) * r,
          y,
          cos(j) * r,
          (n, t) => {
            n.position.y = y + 0.083 * sin(2.177 * t + j)
            n.scale.setScalar(1 + 0.167 * cos(2.23 * t + j))
          },
          g,
        )
        droplet(bump, i % 3 ? hide : trim, 0, 0, 0, w, w * 1.131, w)
        small(bump, shell, 0.726 * w, 0.614 * w, 0, w * 0.294)
      }
      break
    }
    case 'cairn': {
      const g = socket(0, 0.178, -0.161, (g, t, r) => {
        g.rotation.y = 0.144 * cos(t)
        g.position.y = 0.178 + 0.054 * r
      })
      for (let k = 0; k < 3; k++) {
        const w = [0.502, 0.387, 0.229][k]
        const n = 7 - k
        for (let j = 0; j < n; j++) {
          const a = (ta * (j + 0.45 * k)) / n
          const x = w * sin(a),
            z = w * 0.763 * cos(a) - 0.071
          const y = 0.138 + 0.198 * k + 0.051 * sin(a * 7)
          if (z > 0.151 && k === 0) continue
          const mesh = new T.DodecahedronGeometry(0.23)
          mesh.setIndex(Array.from({ length: mesh.attributes.position.count }, (_, i) => i))
          mesh
            .scale(0.91, 0.766, 0.837)
            .rotateY(a)
            .rotateZ(0.231 * sin(j + 1))
            .translate(x, y, z)
          bake(g, mesh, j % 2 ? shell : plate, false, 28)
          jewel(g, fire, x + 0.125 * sin(a), y, z + 0.135 * cos(a), 0.032, 0.117, -a, true)
        }
        ring(g, trim, 0, 0.232 + 0.204 * k, -0.094, w, 0.022, PI / 2)
      }
      break
    }
    case 'isopod': {
      const shellBack = socket(0, 0.171, -0.183, (g, t, r) => {
        g.rotation.y = 0.11 * sin(t * 1.312)
        g.rotation.x = 0.081 * r
      })
      for (let i = -3; i <= 3; i++) {
        const plateAt = moving(
          'Valve:' + i,
          0.187 * i,
          0.163 - 0.048 * i * i,
          0,
          (g, t) => {
            g.rotation.z = -0.239 * i + 0.177 * sin(2.46 * t + 0.863 * i)
            g.rotation.x = -0.26 + 0.311 * sin(1.687 * t + i)
          },
          shellBack,
        )
        pearl(plateAt, shell, 0, 0.042, 0, 0.189, 0.429, 0.229)
        for (let j = -2; j < 3; j++) {
          const h = 0.085 * j
          pearl(plateAt, j % 2 ? plate : trim, 0, h, 0.226 - 0.039 * j * j, 0.112, 0.039, 0.037)
        }
        jewel(plateAt, bone, 0, 0.452, 0, 0.074, 0.112)
      }
      break
    }
    case 'cathedral': {
      const fan = socket(0, 0.076, -0.206, (g, t, r) => {
        g.rotation.y = 0.267 * sin(1.177 * t)
        g.rotation.z = 0.071 * r
      })
      for (let j = -4; j <= 4; j++) {
        const n = moving(
          'Nef:' + j,
          0,
          0.021,
          0,
          (g, t) => {
            g.rotation.z = j * (0.286 + 0.041 * sin(t * 1.534)) + 0.118 * sin(2 * t + j)
          },
          fan,
        )
        const h = 0.756 + 0.14 * cos(j * 3.11)
        const glass = (u, v) => [
          (u * 2 - 1) * 0.142 * sin(PI * v) ** 0.562,
          h * v,
          0.088 * v + 0.057 * sin(PI * u) * sin(PI * v),
        ]
        skin(n, j % 2 ? shell : trim, glass, 13)
        for (const k of [0.027, 0.5, 0.973]) vein(n, k === 0.5 ? bone : brass, glass, k, 0.015)
        jewel(n, j % 2 ? fire : shell, 0, h * 0.713, 0.134, 0.063, 0.133, 0.03, j % 2 === 0)
      }
      break
    }
    case 'swarm': {
      const flock = socket(0, 0.213, -0.181, (g, t, r) => {
        g.rotation.y = 0.084 * r
        g.scale.z = 0.584
        g.rotation.z = 0.211 * r
      })
      for (let k = 0; k < 4; k++) {
        const crown = moving(
          'Courant:' + k,
          0,
          0,
          0,
          (g, t) => {
            g.rotation.z = 0.352 * sin(1.41 * t + k)
            g.rotation.y = (k % 2 ? 1 : -1) * t * 0.331 + 0.73 * k
          },
          flock,
        )
        for (let j = 0; j <= 4; j++) {
          const a = (j * ta) / 5,
            r = 0.564 + (0.14 * k) / 4
          const x = r * sin(a),
            y = 0.132 * k - 0.11 + 0.078 * sin(j + 1),
            z = r * cos(a)
          pearl(crown, plate, x, y, z, 0.073, 0.105, 0.079)
          small(crown, fire, x, y + 0.066, z + 0.046, 0.039, 0.044, 0.031, true)
          for (const s of halves)
            orb(crown, shell, x + 0.079 * s, y + 0.048, z, 0.097, 0.034, 0.044, 0.66 * s)
        }
      }
      break
    }
    case 'speculum': {
      const halo = socket(0, 0.12, -0.217, (g, t) => {
        g.rotation.z = 0.263 * t
        g.rotation.y = 0.243 * sin(t * 1.096)
      })
      for (const r of [0.49, 0.538, 0.686]) ring(halo, r > 0.6 ? bone : brass, 0, 0, 0, r, 0.028)
      for (let j = 0; j < 13; j++) {
        const a = (j * ta) / 13,
          x = 0.631 * sin(a),
          y = 0.631 * cos(a)
        pearl(halo, plate, x, y, 0, 0.168, 0.261, 0.064, 14, -a)
        pearl(halo, shell, x, y, 0.048, 0.126, 0.214, 0.032, 13, -a)
        jewel(halo, fire, 0.48 * sin(a), 0.48 * cos(a), 0.101, 0.031, 0.072, -a, true)
      }
      break
    }
    case 'prism': {
      const g = socket(0, 0.144, -0.183, (g, t, r) => {
        g.rotation.y = sin(t * 1.447) * 0.236
        g.rotation.z = 0.121 * r
      })
      for (let j = -5; j <= 5; j++) {
        const a = 0.317 * j
        const r = 0.601 + 0.103 * cos(j * 2.822)
        const x = r * sin(a),
          y = r * cos(a),
          z = 0.036 * cos(j)
        const h = 0.282 + 0.109 * cos(1.274 * j)
        const geo = new T.OctahedronGeometry()
        geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, i) => i))
        bake(g, geo.scale(0.154, h, 0.157).rotateZ(-a).translate(x, y, z), j % 2 ? shell : trim, false, 26)
        jewel(g, j % 2 ? trim : shell, x * 0.944, y * 0.913, z + 0.135, 0.074, h * 0.613, -a)
        jewel(g, fire, x * 0.831, y * 0.831, z + 0.178, 0.029, 0.052, -a, true)
      }
      break
    }
    case 'silk':
    case 'wisps':
    case 'laces': {
      const wisps = kind === 'wisps',
        hair = kind === 'laces'
      const plume = socket(0, 0.112, -0.129, (g, t, r) => {
        g.rotation.z = 0.115 * sin(1.097 * t)
        g.rotation.y = 0.1 * r
      })
      for (const s of halves) {
        const fins = moving(
          'Soie:' + s,
          0.287 * s,
          0,
          0,
          (g, t, r) => {
            g.rotation.y = s * (0.247 + 0.319 * sin(1.959 * t + 0.18 * s))
            g.rotation.z = s * (0.157 * r - 0.273 * pose.friendly)
          },
          plume,
        )
        if (hair) {
          for (let j = 0; j < 16; j++) {
            const a = (j - 8) * 0.194,
              x = 0.554 * cos(a),
              y = 0.692 * sin(a)
            const end = [s * x, y, 0.159 * cos(j * 4.6)]
            sweep(
              fins,
              j % 2 ? trim : shell,
              [[0, 0, 0], [0.197 * s, y * 0.373, -0.125], [s * (x + 0.097), y - 0.112, 0.102], end],
              [0.018, 0.015, 0.011, 0.006],
            )
            small(fins, fire, ...end, 0.022, 0.028, 0.022, true)
          }
        } else {
          for (let j = 0; j < (wisps ? 4 : 3); j++) {
            const d = 0.49 + 0.124 * j,
              a = wisps ? 0.177 : 0
            vane(
              fins,
              j % 2 ? trim : shell,
              [0, 0.06 - 0.114 * j, -0.09 * j],
              d * (1 - 0.54 * j),
              wisps ? 0.101 : 0.231,
              -0.41 + 0.207 * j,
              s * (0.417 + a - 0.026 * j),
              wisps ? 0.077 : 0.022,
              wisps ? 12 : 11,
            )
            if (wisps) droplet(fins, shell, 0.49 * s, 0.49 - 0.219 * j, -0.137 * j, 0.061, 0.079, 0.063)
          }
        }
      }
      if (!hair && !wisps)
        for (const s of halves)
          vane(plume, shell, [s * 0.053, 0.081, -0.18], 0.619, 0.174, -0.218, -0.141 * s, 0.023)
      break
    }
    case 'throne': {
      const wood = socket(0, 0, -0.219, (g, t, r) => {
        g.rotation.x = 0.109 * sin(t * 1.77)
        g.rotation.z = 0.063 * r
      })
      const bar = (x, y, z, w, h, d) => bake(wood, new T.BoxGeometry(w, h, d).translate(x, y, z), shell)
      pearl(wood, hide, 0, 0.369, 0.013, 0.412, 0.527, 0.134, 14)
      bar(0, -0.331, 0.191, 0.966, 0.14, 0.739)
      for (let j = -2; j <= 2; j++)
        for (let k = 0; k < 2; k++) small(wood, brass, 0.135 * j, 0.531 + 0.148 * k, 0.148, 0.029)
      for (const s of halves) {
        for (const k of halves) {
          const z = 0.113 + 0.343 * k
          bar(s * 0.428, -0.441, z, 0.097, 0.479, 0.106)
          pearl(wood, shell, s * 0.428, -0.647, z, 0.067, 0.117, 0.073)
        }
        bar(s * 0.413, 0.192, -0.027, 0.073, 1.128, 0.104)
        bar(s * 0.493, -0.027, 0.237, 0.101, 0.084, 0.681)
        bar(s * 0.479, -0.17, 0.493, 0.073, 0.347, 0.073)
        jewel(wood, brass, s * 0.413, 0.807, -0.027, 0.109, 0.147)
        sweep(
          wood,
          shell,
          [
            [0.411 * s, 0.688, 0],
            [0.322 * s, 0.816, 0],
            [0, 0.895, 0],
          ],
          [0.051, 0.064, 0.071],
        )
      }
      jewel(wood, fire, 0, 0.89, 0.053, 0.066, 0.094, 0, true)
      break
    }
    case 'cysts': {
      const pack = socket(0, 0.18, -0.116, (g, t, r) => {
        g.rotation.z = 0.207 * sin(t)
        g.scale.y = 0.926 + 0.119 * r
      })
      for (let k = -3; k <= 3; k++) {
        const x = 0.627 * sin(k * 0.609),
          y = 0.493 * cos(k * 0.609)
        const n = moving(
          'Noyau:' + k,
          x,
          y,
          0,
          (g, t) => {
            g.position.y = y + 0.067 * cos(t * 2.13 + k)
            g.scale.setScalar(0.91 + 0.134 * sin(t * 3.216 + k))
          },
          pack,
        )
        sweep(
          pack,
          plate,
          [
            [x * 0.187, 0.02, -0.156],
            [x * 0.72, y * 0.529, -0.294],
            [x, y, 0],
          ],
          [0.113, 0.069, 0.118],
        )
        pearl(n, shell, 0, 0, 0, 0.194, 0.218, 0.193)
        ring(n, trim, 0, 0, 0.139, 0.142, 0.025)
        droplet(n, hide, 0, 0, 0.162, 0.119)
        small(n, fire, 0, 0, 0.271, 0.039, 0.045, 0.02, true)
      }
      break
    }
    case 'lattice': {
      const grid = socket(0, 0.061, -0.144, (g, t, r) => {
        g.rotation.y = 0.076 * sin(t * 0.792)
        g.scale.z = 0.531
        g.rotation.x = 0.194 * r
      })
      for (let k = 0; k < 3; k++) {
        const n = moving(
          'Orbite:' + k,
          0,
          0,
          0,
          (g, t) => {
            g.rotation.z = t * (0.216 + k * 0.134)
            g.rotation.x = (k * PI) / 3 + 0.112 * sin(3 * t)
          },
          grid,
        )
        for (let j = 0; j < 6; j++) {
          const pt = (i) => [0.719 * cos((ta * i) / 6), 0.719 * sin((ta * i) / 6), 0]
          sweep(n, brass, [pt(j), pt(j + 1)], [0.012, 0.012])
          jewel(n, k === 0 ? shell : trim, ...pt(j), 0.073, 0.117, (ta * j) / 6)
          small(n, fire, ...pt(j), 0.042, 0.042, 0.042, true)
        }
      }
      break
    }
    default:
      return false
  }
  return true
}
