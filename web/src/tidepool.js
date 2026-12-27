import { coralFace } from './coral-face.js'
import * as T from 'three'
import { markMembrane } from './subsurface.js'
import { reef } from './coralline.js'
import { molts } from './exuviae.js'

const { sin, cos, PI } = Math
const halves = [-1, 1]
const ta = PI * 2
const ballast = new Set(['cairn', 'throne', 'lattice', 'isopod', 'shield', 'marrow', 'prism'])
const moon = new Set(['tide', 'twins', 'cysts', 'laces', 'wisps', 'rafts', 'sprout', 'feelers'])
const veil = new Set(['silk', 'guise', 'cathedral', 'mantle', 'speculum', 'slough', 'fractal'])

// Every free fin has a basal insertion, a ridged membrane and its own
// pigments. Paint before merging so that the three LODs share anatomy.
export function colony(kit) {
  const {
    pattern: [kind, , , , shell, trim],
    joint,
    body,
    anatomy,
    pose,
    moves,
    gaze,
    panel,
    bake,
    sweep,
    hide,
    plate,
    fire,
    bone,
    enclosure,
  } = kit
  const rigid = ballast.has(kind),
    pelagic = moon.has(kind),
    lacy = veil.has(kind)
  const width = rigid ? 0.462 : lacy ? 0.348 : 0.407
  const height = pelagic ? 0.451 : lacy ? 0.517 : rigid ? 0.387 : 0.469
  const b = joint(body, 0, 1.173, 0)
  b.name = 'Mantle'
  const socket = joint(b, 0, 0.076, 0.228)
  gaze(socket)
  const night = 0x100e23
  const mouth = joint(socket, 0, -0.116, 0.267)
  const small = (g, c, x, y, z, r, h = r, d = r, glow = false) => {
    bake(g, new T.SphereGeometry(1, 8, 6).scale(r, h, d).translate(x, y, z), c, glow)
  }
  const pearl = (g, c, x, y, z, w, h = w, d = w, lane = 11, turn = 0) => {
    bake(
      g,
      new T.SphereGeometry(1, 20, 14).scale(w, h, d).rotateZ(turn).translate(x, y, z),
      c,
      false,
      lane * 2,
    )
  }
  const droplet = (g, c, x, y, z, w, h = w, d = w, tilt = 0) => pearl(g, c, x, y, z, w, h, d, 12, tilt)
  function skin(g, c, curve, lane = 11, n = 13, v = 16, thin = true) {
    const geo = panel(n, v, curve)
    if (thin) markMembrane(geo)
    bake(g, geo, c, false, lane * 2)
  }
  // A fine midrib stays on the actual curved surface, even on the curled tip.
  function vein(g, c, curve, t = 0.5, width = 0.013, glow = false) {
    sweep(
      g,
      c,
      Array.from({ length: 6 }, (_, i) => curve(t, i / 5)),
      [width, 0.91 * width, 0.79 * width, 0.61 * width, 0.43 * width, 0.002],
      false,
      glow,
    )
  }
  function vane(g, c, a, L, W, D, lean = 0, wave = 0, lane = 11, edge = trim) {
    const curve = (u, v) => {
      const s = 2 * u - 1,
        r = sin(PI * v)
      const x = a[0] + s * W * (0.023 + Math.pow(r, 0.75)) * (1 - 0.206 * v) + v * v * lean
      const y = a[1] + L * (v - 0.177 * r * s * s)
      const z =
        a[2] + D * v + (0.059 - 0.096 * s * s) * r + wave * (0.51 * s * s + 0.49) * sin(21 * v + s * 3) * r
      return [x, y, z]
    }
    skin(g, c, curve, lane)
    vein(g, edge, curve, 0.49, 0.017)
    if (wave) for (const side of [0.135, 0.865]) vein(g, edge, curve, side, 0.007)
  }
  function moving(name, x, y, z, animate, parent = b) {
    const g = joint(parent, x, y, z)
    g.name = name
    moves.push((t, breath, force) => animate(g, t, breath, force))
    return g
  }
  const carapace = (s, t) => [width * sin(s) * cos(t), height * sin(t), 0.347 * cos(s) * cos(t)]
  // Longitudinal ribs are modelled in the bell, including its scalloped lip.
  const ribs = rigid ? 8 : lacy ? 13 : pelagic ? 7 : 10
  const bell = (a, v) => {
    const t = (v - 0.5) * PI
    const [x, y, z] = carapace(a * ta, t)
    const flare = 1 + 0.088 * cos(a * ta * ribs) * cos(t) + (rigid ? 0 : 0.23) * sin(t)
    return [x * flare, y, z * flare]
  }
  skin(b, hide, bell, pelagic ? 12 : rigid ? 14 : 11, 48, 24, false)
  for (let i = 0; i < ribs; i++) {
    const a = (ta * i) / ribs
    const [x, y, z] = carapace(a, 0.23)
    const crest = [x * 1.07, y, z * 1.05]
    pearl(b, i % 2 ? shell : hide, ...crest, 0.101, 0.251, 0.116, rigid ? 14 : 11, 0.16 * sin(a))
    if (cos(a) < 0.62) {
      small(b, plate, x * 1.247, y - 0.071, z * 1.276, 0.065)
      small(b, fire, x * 1.329, y - 0.071, z * 1.369, 0.033, 0.039, 0.033, true)
    }
  }
  // The hood and the stalk are separate joints. The body rests low between
  // pulses; its world scale and the collision envelope are maintained above.
  moves.push((t, breath, force) => {
    const q = sin(t * (pelagic ? 2.54 : rigid ? 1.86 : 2.182))
    b.rotation.z = (0.037 + 0.021 * force) * cos(t * 1.11)
    b.rotation.x = 0.064 * q + 0.082 * pose.feeding
    b.scale.y = 1 + 0.025 * breath + 0.023 * q
    b.scale.x = b.scale.z = 1 - 0.018 * q
    b.position.y = 1.173 + 0.019 * breath
  })
  // Jet skirt. Keep the lowest curled tip above the tank even at rest.
  const jets = rigid ? 4 : lacy ? 6 : pelagic ? 7 : 5
  for (let i = 0; i < jets; i++) {
    const a = (ta * (i + 0.5)) / jets
    const p = moving('Jet:' + i, 0.228 * sin(a), -0.214, 0.196 * cos(a), (g, t, breath) => {
      g.rotation.y = a + 0.18 * sin(t * 1.74 + i)
      g.rotation.x = -0.13 + 0.14 * sin(t * 2.138 + i) + 0.022 * breath - 0.14 * pose.playing
    })
    const span = (rigid ? 0.411 : 0.586) + 0.09 * (0.5 + 0.5 * cos(a * 3))
    const z = rigid ? 0.201 : 0.348
    const stem = [
      [0, 0, 0],
      [-0.04, -0.174, 0.051],
      [0.062, -span * 0.694, 0.176],
      [0.037, -span, z],
      [-0.071, -span + 0.074, z + 0.082],
    ]
    if (lacy) vane(p, trim, [0, 0, 0.021], -span, 0.124, z, 0.036, 0.03, 12)
    sweep(p, i % 2 ? plate : hide, stem, [0.121, 0.092, 0.057, 0.032, 0.001])
    if (rigid) {
      for (const j of [1, 2]) pearl(p, shell, ...stem[j], 0.137 - 0.026 * j, 0.135, 0.119, j === 2 ? 14 : 11)
    } else {
      droplet(p, trim, 0.022, -0.159, 0.126, 0.071, 0.156, 0.064, 0.412)
      for (let i = 1; i < 4; i++) {
        const [x, y, z] = stem[i]
        small(p, fire, x, y, z + 0.064 / i, 0.029 - i * 0.003, 0.024, 0.021, true)
      }
    }
  }
  // A terminal claw on a two-segment arm, with a folded second pair.
  for (const s of halves)
    for (let j = 0; j < (anatomy.arms ?? 2) / 2; j++) {
      const x = (width - 0.062) * s
      const g = moving('Arm:' + s + ':' + j, x, -0.037 - j * 0.127, 0.109, (p, t, breath) => {
        const swing = kind === 'octave' ? sin(4.14 * t + PI * j + 0.88 * s) : 0.244 * sin(t * 1.49 + 0.46 * s)
        p.rotation.z = s * (-0.424 - 0.34 * j + 0.123 * swing + 0.369 * pose.playing + 0.194 * pose.friendly)
        p.rotation.y = -s * (0.227 + 0.142 * sin(t * 1.854 + j + 1) + 0.564 * pose.feeding)
        p.rotation.x = 0.173 * breath
      })
      if (j) g.scale.setScalar(0.753)
      sweep(
        g,
        plate,
        [
          [0, 0, 0],
          [s * 0.158, -0.037, 0.074],
          [s * 0.277, -0.175, 0.124],
        ],
        [0.099, 0.071, 0.058],
      )
      pearl(g, trim, s * 0.111, -0.048, 0.081, 0.073, 0.132, 0.065, 11, -s * 1.06)
      const fore = moving(
        'Pincer:' + s + ':' + j,
        s * 0.277,
        -0.175,
        0.124,
        (p, t, breath) => {
          p.rotation.z = s * (0.271 - 0.32 * j + 0.215 * sin(2.83 * t + j) + pose.feeding * 0.72)
          p.rotation.y = -s * (0.509 + 0.132 * breath)
        },
        g,
      )
      pearl(fore, shell, 0, 0, 0, 0.075)
      sweep(
        fore,
        hide,
        [
          [0, 0, 0],
          [s * 0.13, -0.04, 0.032],
          [s * 0.171, -0.138, 0.102],
        ],
        [0.039, 0.056, 0.031],
      )
      for (const k of halves) {
        sweep(
          fore,
          k < 0 ? bone : shell,
          [
            [s * 0.116, -0.061, 0.053],
            [s * (0.161 + 0.062 * k), -0.101, 0.115],
            [s * 0.174, -0.123, 0.207],
          ],
          [0.039, 0.026, 0],
        )
      }
    }
  if (anatomy.tail === 'tendril') {
    const tail = moving('Tail mount', 0, -0.136, -0.26, (p, t) => {
      p.rotation.y = sin(t * 1.473) * 0.457
      p.scale.setScalar(enclosure() === 'hall' ? 0.68 : 1)
    })
    sweep(
      tail,
      plate,
      [
        [0, 0, 0],
        [0.11, -0.265, -0.221],
        [-0.134, -0.43, -0.443],
        [-0.184, -0.264, -0.61],
        [-0.053, -0.113, -0.669],
        [0.131, -0.036, -0.606],
      ],
      [0.104, 0.073, 0.057, 0.031, 0.019, 0],
    )
    droplet(tail, trim, -0.062, -0.14, -0.663, 0.049, 0.114, 0.051, -0.545)
  }
  const built = {
    ...kit,
    kind,
    shell,
    trim,
    b,
    socket,
    width,
    height,
    small,
    pearl,
    droplet,
    moving,
    skin,
    vein,
    vane,
    night,
  }
  coralFace(built)
  if (!reef(built)) molts(built)
  return mouth
}
