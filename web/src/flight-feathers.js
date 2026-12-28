import { markMembrane } from './subsurface.js'
import { vane, ocellus, glassWing } from './plumage.js'
import * as T from 'three'

const { sin, cos, PI, abs } = Math
const { lerp, smoothstep } = T.MathUtils

// A cambered feather, including its rachis. The thin margin carries the
// same UV coordinates as the barbs, so a folded wing remains iridescent.
export function feather(c, mount, tint, base, tip, breadth, sweep = 0.039, split = false) {
  const dx = tip[0] - base[0],
    dy = tip[1] - base[1]
  const r = Math.max(0.0001, Math.hypot(dx, dy)),
    x = -dy / r,
    y = dx / r
  const point = (u, v) => {
    const t = 2 * u - 1
    const nick =
      split && abs(t) > 0.84 ? 1 - 0.256 * Number(v > 0.59 && v < 0.728) - 0.119 * abs(sin(v * 31)) : 1
    const width = breadth * (1 + 0.183 * t) * sin(PI * v ** 0.813) ** 0.713 * nick
    const d = sweep * sin(PI * v) + t * width
    return [
      base[0] + dx * v + d * x,
      base[1] + dy * v + d * y,
      lerp(base[2], tip[2], v) + 0.174 * width * (1 - t * t) + 0.024 * sin(PI * v),
    ]
  }
  const g = c.panel(6, 12, point)
  markMembrane(g)
  c.bake(mount, g, tint, false, vane)
  const p = (v) => point(0.5, v)
  c.sweep(
    mount,
    c.plate,
    [p(0), p(0.33), p(0.66), p(0.986)],
    [breadth * 0.133, breadth * 0.091, breadth * 0.042, 0.001],
  )
}
function bird(c, socket, s, hind) {
  const { kind, hide, plate, brass, bone, sweep } = c
  const ivory = kind === 'seraph'
  const l = hind ? 0.793 : 1.021
  // Humerus, elbow and wrist delineate the edge of the arm wing.
  const edge = (u) => [
    s * l * (0.041 + 0.937 * u),
    (0.17 * u + 0.39 * sin(u * PI * 0.823)) * (hind ? 0.36 : 1),
    -0.221 * u,
  ]
  sweep(socket, hide, [edge(0), edge(0.31), edge(0.681), edge(1)], [0.101, 0.086, 0.061, 0.027])
  const count = hind ? 9 : 14
  for (let i = 0; i < count; i++) {
    const u = i / (count - 1)
    const p = edge(u)
    const dy = -0.917 + 0.639 * u ** 2
    const stretch = 1 - 0.106 * sin(PI * u * 13) + (ivory ? 0.01 : 0.083 * cos(71 * u))
    const tip = [
      s * l * (0.21 + 1.436 * u) * stretch,
      p[1] + dy * (0.851 + 0.169 * sin(PI * u)),
      -0.173 - 0.431 * u,
    ]
    feather(
      c,
      socket,
      i % 3 ? (ivory ? bone : plate) : hide,
      p,
      tip,
      (hind ? 0.11 : 0.138) - 0.034 * u,
      -0.104 * s,
      !ivory && i % 3 !== 0,
    )
  }
  for (let row = 1; row <= 2; row++)
    for (let i = 0; i < (hind ? 7 : 11); i++) {
      const u = (i + 0.48) / (hind ? 7 : 11)
      const base = edge(u)
      base[2] += 0.042 * row
      const tip = [
        base[0] + s * (0.22 + 0.104 * u),
        base[1] - (0.669 - 0.166 * row) * (0.89 - 0.29 * u),
        base[2] - 0.028,
      ]
      feather(
        c,
        socket,
        row === 2 && i % 3 === 0 ? brass : ivory && i % 2 === 0 ? bone : hide,
        base,
        tip,
        0.093 - 0.016 * u,
        -0.046 * s,
        !ivory,
      )
    }
  for (let i = 0; i < 8; i++) {
    const u = (i + 0.5) / 8,
      p = edge(u)
    c.spine(
      socket,
      ivory ? brass : bone,
      p,
      [p[0] + s * 0.054, p[1] + 0.081, p[2] - 0.051],
      [p[0] + s * 0.139, p[1] + 0.124 * u, p[2] - 0.163],
      0.028,
    )
  }
}
function drake(c, socket, s, hind) {
  const { kind, hide, plate, brass, bone, sweep, spine } = c
  const devil = kind === 'fiend'
  const span = hind ? 0.716 : 1
  const wrist = [s * span * 0.772, 0.647 * span, -0.19]
  const elbow = [s * span * 0.452, 0.139 * span, -0.224]
  const roots = [[0, 0, 0], elbow, wrist]
  sweep(socket, hide, roots, [0.107, 0.087, 0.069])
  c.orb(socket, plate, ...elbow, 0.092, 0.114, 0.098)
  c.orb(socket, hide, ...wrist, 0.081, 0.086, 0.071)
  spine(
    socket,
    bone,
    wrist,
    [wrist[0] + s * 0.167, wrist[1] + 0.131, wrist[2]],
    [wrist[0] + s * 0.194, wrist[1] + 0.178, wrist[2] + 0.057],
    0.045,
  )
  const tips = [
    [1.639, 0.18, -0.461],
    [1.368, -0.286, -0.537],
    [0.984, -0.553, -0.511],
    [0.598, -0.687, -0.426],
    [0.127, -0.436, -0.267],
  ]
  const pin = (i, t) => {
    const [x, y, z] = tips[i]
    const curve = sin(PI * t)
    return [
      s * (lerp(abs(wrist[0]), x * span, t) + curve * (0.263 - i * 0.06)),
      lerp(wrist[1], y * span, t) + curve * (0.298 - 0.063 * i),
      lerp(wrist[2], z, t),
    ]
  }
  for (let i = 0; i < 5; i++) {
    sweep(
      socket,
      i === 0 ? hide : plate,
      [wrist, pin(i, 0.32), pin(i, 0.68), pin(i, 1)],
      [i === 0 ? 0.077 : 0.042, 0.043, 0.018, 0.006],
    )
    if (devil || i % 2 === 0) {
      const p = pin(i, 0.687)
      spine(
        socket,
        i === 0 ? bone : brass,
        p,
        [p[0] + s * 0.047, p[1] + 0.072, p[2] + 0.039],
        [p[0] + s * 0.149, p[1] + 0.101, p[2] + 0.063],
        0.032,
      )
    }
    if (!i) continue
    const web = (u, v) => {
      const scallop = sin(PI * u) * v ** 3
      const t = v - (0.114 + 0.051 * i) * scallop
      const a = pin(i - 1, t),
        b = pin(i, t)
      return [
        lerp(a[0], b[0], u),
        lerp(a[1], b[1], u),
        lerp(a[2], b[2], u) + 0.051 * sin(PI * v) * sin(PI * u),
      ]
    }
    const g = c.panel(10, 14, web)
    markMembrane(g)
    c.bake(socket, g, devil ? 0x733648 : 0xb54b23)
    for (let j = 0; j < 4; j++) {
      const u = 0.16 + 0.21 * j
      sweep(
        socket,
        j % 3 === 0 ? hide : plate,
        [web(0.07, 0.184 + j * 0.086), web(0.71 * u, 0.569), web(u, 0.814), web(u, 1)],
        [0.012, 0.008, 0.004, 0.001],
      )
    }
  }
  const inner = c.panel(8, 12, (u, v) => {
    const rim = pin(4, v)
    const arm = v < 0.5 ? elbow : [0, -0.309, -0.041]
    return rim.map((q, j) => lerp(q, lerp(wrist[j], arm[j], v), u))
  })
  markMembrane(inner)
  c.bake(socket, inner, plate)
}
function insect(c, socket, s, hind) {
  const { kind, bake, panel, sweep, plate, hide, brass, fire } = c
  const moth = kind === 'nightmare',
    fly = kind === 'lantern'
  const span = (hind ? 0.712 : 1) * (fly ? 1.187 : moth ? 1.413 : 1.55)
  const point = (u, v) => {
    const edge = u * 2 - 1
    const scallop = moth ? 0.041 * cos(22 * u) * v ** 3 : 0
    const breadth = (moth ? 0.588 : fly ? 0.304 : 0.239) * sin(PI * v ** 0.903) ** 0.522
    const x = span * v + edge * breadth * (hind ? 0.226 : -0.165) + scallop
    const y = (hind ? -0.71 : moth ? 0.536 : 0.412) * v + edge * breadth + 0.073 * sin(PI * v)
    return [s * x, y, -0.089 - 0.379 * v + 0.118 * (1 - edge * edge) * sin(v * PI)]
  }
  const panelWing = panel(22, 28, point)
  markMembrane(panelWing)
  bake(socket, panelWing, moth ? 0x703455 : fly ? 0x508487 : 0x938469, false, moth ? ocellus : glassWing)
  for (const edge of [0, 1]) {
    const vein = Array.from({ length: 14 }, (_, j) => point(edge, j / 13))
    sweep(socket, plate, vein, [0.029, 0.021, 0.012, 0.003])
  }
  for (let j = 0; j < 7; j++) {
    const u = j / 6
    sweep(
      socket,
      j === 3 ? brass : plate,
      [point(0.511, 0.041), point(0.44 + 0.25 * u, 0.287), point(u, 0.612), point(u, 0.938)],
      [0.014, 0.011, 0.006, 0.003],
    )
    if (!moth)
      for (let k = 0; k < 2; k++) {
        const v = 0.39 + k * 0.316 + 0.104 * sin(j * 0.91)
        sweep(
          socket,
          plate,
          [point(u, v), point(u * 0.723 + 0.139, v + 0.072), point(0.456, v + 0.117)],
          [0.005, 0.004, 0.002],
        )
      }
  }
  if (moth) {
    for (let j = 0; j < 15; j++) {
      const v = 0.34 + j * 0.041
      const p = point(0, v)
      feather(
        c,
        socket,
        j % 3 ? plate : hide,
        p,
        [p[0] + s * 0.167, p[1] - (hind ? 0.389 : 0.158), p[2] - 0.06],
        0.049,
        s * 0.043,
        true,
      )
    }
    if (hind) {
      const tip = point(0, 0.84)
      const tail = [
        tip,
        [s * 0.796, -1.216, -0.406],
        [s * 0.756, -1.391, -0.298],
        [s * 0.641, -1.349, -0.214],
      ]
      sweep(socket, hide, tail, [0.039, 0.028, 0.021, 0.006])
      c.orb(socket, fire, ...tail[3], 0.019, 0.024, 0.021, 0, true)
    }
  }
  if (fly && !hind) {
    const elytron = panel(14, 18, (u, v) => {
      const width = 0.377 * sin(PI * v) ** 0.714
      return [
        s * (v * 0.864 + width * (u - 0.5)),
        -0.663 * v - 0.079 * sin(PI * u) * width,
        -0.128 + width * sin(PI * u) - 0.114 * v,
      ]
    })
    bake(socket, elytron, plate)
    sweep(
      socket,
      brass,
      [
        [0, 0, -0.12],
        [s * 0.424, -0.349, 0.239],
        [s * 0.864, -0.663, -0.241],
      ],
      [0.018, 0.012, 0.004],
    )
  }
}
export function wings(c, root, s, hind = false) {
  const {
    shape: { wing, rate, width },
    kind,
    joint,
    flex,
    moves,
    pose,
  } = c
  const socket = joint(
    root,
    s * width * 0.584,
    hind ? (kind === 'nightmare' ? -0.061 : -0.151) : 0.128,
    hind ? -0.187 : -0.067,
  )
  socket.name = (hind ? 'Hindwing:' : 'Forewing:') + s
  const craft = wing === 'feathers' ? bird : wing === 'skin' ? drake : insect
  craft(c, socket, s, hind)
  // Spanwise bending is shared by the primaries, the shafts, and any
  // emissive tips. In a narrow cell the wrist folds towards the shoulder.
  const cycle = (t) => t * rate + (hind ? 0.734 : 0)
  flex(
    socket,
    'Trailing',
    (p) => {
      const f = smoothstep(abs(p.x), 0.091, 1.648)
      p.z += f * (0.384 - 0.193 * p.y)
      p.y -= 0.165 * f
    },
    (t) =>
      sin(cycle(t) - 0.9) *
      (0.519 + 0.19 * pose.playing - 0.41 * pose.sleeping) *
      (c.enclosure() === 'hall' ? 0.439 : 1),
  )
  flex(
    socket,
    'Rest',
    (p) => {
      const dx = Math.abs(p.x)
      const f = smoothstep(dx, 0.293, 1.829)
      p.x = s * (dx - 0.829 * f)
      p.y += f * (0.086 - 0.352 * dx - 0.159 * p.y)
      p.z *= 1 - 0.607 * smoothstep(dx, 0.03, 1.121)
    },
    () =>
      Math.max(
        0.735 * pose.sleeping,
        c.enclosure() === 'hall' ? 0.964 : c.enclosure() === 'gallery' ? 0.483 : 0,
      ),
  )
  moves.push((t) => {
    const stroke = sin(cycle(t))
    const fold = c.enclosure() === 'hall'
    const down = 1 - 0.81 * pose.sleeping
    const amp = (wing === 'gauze' ? 0.591 : wing === 'skin' ? 0.47 : 0.333) * down * (fold ? 0.518 : 1)
    // The insect's flight stroke is predominantly fore and aft.
    socket.rotation.order = 'ZXY'
    socket.rotation.z =
      s *
      ((hind ? 0.061 : 0.196) +
        (kind === 'nightmare' ? 0.061 : 0) +
        amp * (wing === 'gauze' ? 0.481 : 1) * stroke -
        (kind === 'nightmare' && hind ? 0.103 : 0.298) * pose.sleeping)
    socket.rotation.y =
      s * ((fold ? 0.076 : 0.327) + amp * (wing === 'gauze' ? 0.916 : 0.391) * cos(cycle(t)))
    socket.rotation.x = (0.191 + 0.158 * sin(cycle(t) + 0.397)) * (fold ? 0.529 : 1)
  })
}
