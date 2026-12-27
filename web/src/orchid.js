import { markMembrane } from './subsurface.js'

const { PI, cos, sin } = Math
const sides = [-1, 1]

// Fold a thin blade across its vein. Closing the calyx rotates the whole
// blade at its base. Stitches and pollen stay on the same local surface.
export function blade(length, width, curl, frill) {
  return (u, v) => {
    const x = 2 * u - 1
    const belly = sin(PI * v)
    const edge = x * x
    const wave = sin(v * PI * 9 + 0.7 * x) * frill
    return [
      width * x * (0.045 + belly ** 0.76 * (0.55 + 0.83 * v)) * (1 + 0.19 * wave),
      length * (v - 0.15 * edge * belly + 0.022 * wave * edge),
      length * (-0.22 * belly + curl * v * v + 0.077 * belly * edge + 0.055 * wave * edge),
    ]
  }
}

export function orchid({
  joint,
  body,
  anatomy,
  pose,
  moves,
  gaze,
  panel,
  bake,
  orb,
  eye,
  glint,
  jewel,
  sweep,
  hide,
  plate,
  fire,
  brass,
  bone,
}) {
  const iris = joint(body, 0, 1.33, 0.16)
  gaze(iris)
  const mouth = joint(iris, 0, -0.139, 0.389)
  const pollen = 0xffdb73
  const throat = 0x5c1635
  const petals = 0xd94e66
  const rim = 0xffb882
  const leaf = 0x207761
  const stalk = 0x183e41
  const gold = 0xef9360
  const eyes = anatomy.eyes ?? 2

  function leafAt(g, length, width, curl, frill, ink, lining, flower = false) {
    const curve = blade(length, width, curl, frill)
    const bladeMesh = panel(16, 24, curve)
    markMembrane(bladeMesh)
    bake(g, bladeMesh, ink, false, 16)
    // Sweep the pigment ridge over the convex side. Do not offset the tips.
    const spine = Array.from({ length: 8 }, (_, k) => curve(0.5, k / 7))
    sweep(g, lining, spine, [0.024, 0.016, 0.013, 0.011, 0.01, 0.006, 0.003, 0])
    if (!flower) return
    for (const side of sides) {
      const border = Array.from({ length: 10 }, (_, i) => curve(side < 0 ? 0 : 1, i / 9))
      sweep(g, rim, border, [0.011, 0.008, 0.006, 0.008, 0.01, 0.011, 0.009, 0.006, 0.004, 0])
      for (let i = 0; i < 5; i++) {
        const v = 0.22 + i * 0.099
        const pt = curve(0.5 + side * (0.107 + 0.065 * sin(i * 1.3)), v)
        orb(g, throat, ...pt, 0.022, 0.038, 0.012, side * 0.4)
      }
    }
  }
  // The aerial roots trail below the receptacle. Each one follows the
  // previous root with a phase lag. An extra tendril curls down the back.
  orb(body, hide, 0, 1.18, -0.099, 0.398, 0.487, 0.414)
  orb(body, plate, 0, 1.28, -0.109, 0.421, 0.403, 0.366)
  for (let i = 0; i < 9; i++) {
    const a = (2 * PI * i) / 9
    const root = joint(body, 0.268 * sin(a), 1.122, 0.234 * cos(a) - 0.101)
    const drop = 0.87 + 0.114 * sin(13 * i)
    const p = [
      [0, 0, 0],
      [0.13, -0.29, 0.116],
      [0.043, -0.59, 0.204],
      [-0.18, -drop, 0.41],
      [-0.3, -drop + 0.08, 0.542],
      [-0.23, -drop + 0.13, 0.64],
    ]
    sweep(root, i % 2 ? leaf : stalk, p, [0.118, 0.086, 0.061, 0.032, 0.019, 0.002])
    for (let j = 2; j < 5; j++)
      orb(root, j === 4 ? fire : gold, ...p[j], 0.041 - j * 0.004, 0.034, 0.032, 0, j === 4)
    moves.push((t, b) => {
      root.rotation.y = a + 0.29 * sin(1.47 * t + a) + 0.21 * pose.playing * sin(4 * t + a)
      root.rotation.x = 0.096 * b + 0.053 * sin(t * 2 + a) - 0.41 * pose.friendly
      root.scale.y = 1 + 0.06 * sin(2 * t + a)
    })
  }
  if (anatomy.tail === 'tendril') {
    joint(body, 0, 1.26, -0.32).name = 'Tail mount'
    sweep(
      body,
      leaf,
      [
        [0, 1.26, -0.32],
        [0.41, 0.84, -0.83],
        [0.33, 0.69, -1.23],
        [-0.24, 0.39, -1.36],
        [-0.49, 0.42, -0.97],
        [-0.061, 0.61, -0.87],
      ],
      [0.16, 0.114, 0.072, 0.054, 0.03, 0.004],
    )
  }
  for (let i = 0; i < 8; i++) {
    const a = (2 * PI * i) / 8
    const rosette = joint(body, 0.198 * sin(a), 1.086, 0.16 * cos(a) - 0.111)
    rosette.rotation.y = a
    const sepal = joint(rosette)
    leafAt(sepal, 0.8 + 0.22 * sin(a), 0.21, -0.19, 0.25, leaf, brass)
    moves.push((t, b) => {
      sepal.rotation.x = 1.97 + 0.19 * b + 0.09 * sin(t * 1.8 + a) + pose.sleeping * 0.27
    })
  }
  // A petal and its edge are a single batch. Each whorl closes on its own
  // rhythm, leaving the luminous stamens visible through the gaps.
  for (let i = 0; i < 8; i++) {
    const inner = i >= 5
    const a = inner ? (2 * PI * (i - 5)) / 3 + PI : (2 * PI * i) / 5
    const base = joint(iris)
    base.rotation.z = a
    const bud = joint(base, 0, 0.19, inner ? 0.156 : 0.014)
    bud.name = 'Petal:' + i
    leafAt(
      bud,
      inner ? 0.644 : 1.027,
      inner ? 0.226 : 0.405,
      inner ? 0.36 : 0.138,
      inner ? 0.54 : 0.83,
      inner ? 0xed8666 : petals,
      inner ? throat : gold,
      true,
    )
    const tip = (inner ? blade(0.644, 0.226, 0.36, 0.54) : blade(1.027, 0.405, 0.138, 0.83))(0.5, 0.79)
    jewel(bud, inner ? bone : gold, ...tip, 0.034, 0.062, 0, true)
    moves.push((t, b, m) => {
      const closing = 0.86 * pose.sleeping + 0.63 * pose.hiding + 0.28 * pose.feeding
      bud.rotation.x =
        (inner ? 0.114 : -0.1) +
        0.09 * b +
        0.077 * sin(2.42 * t + a) +
        0.37 * m -
        0.17 * pose.friendly +
        closing
      bud.rotation.z = 0.064 * sin(1.1 * t + a)
    })
  }
  orb(iris, hide, 0, 0, 0, 0.278, 0.312, 0.31)
  orb(iris, throat, 0, -0.051, 0.24, 0.21, 0.211, 0.106)
  for (const s of sides) {
    for (let i = 0; i < eyes / 2; i++)
      eye(iris, s * (0.092 + 0.048 * i), 0.03 + 0.048 * i, 0.32 - 0.037 * i, 0.069 - i * 0.018, s * 0.34)
    orb(iris, petals, s * 0.121, -0.128, 0.311, 0.117, 0.086, 0.071, s * 0.37)
    for (let i = 0; i < 4; i++) {
      const tip = [s * (0.22 + 0.073 * i), 0.241 + 0.18 * cos(i), 0.441 - 0.042 * i]
      sweep(iris, gold, [[s * 0.064, -0.09, 0.314], [s * 0.27, 0.043, 0.388], tip], [0.024, 0.012, 0.007])
      orb(iris, pollen, ...tip, 0.027, 0.039, 0.028, -s * 0.5, true)
    }
    for (let j = 0; j < (anatomy.arms ?? 2) / 2; j++) {
      const stem = joint(body, s * 0.23, 1.07 - j * 0.13, 0.097)
      stem.name = 'Arm:' + s + ':' + j
      const tip = [s * (1.09 - 0.13 * j), 0.135 - 0.39 * j, 0.39 + 0.28 * j]
      sweep(
        stem,
        leaf,
        [[0, 0, 0], [s * 0.324, -0.25, 0.04], [s * 0.71, -0.32, 0.19], tip],
        [0.092, 0.069, 0.061, 0.039],
      )
      const wrist = joint(stem, ...tip)
      for (let k = -1; k <= 1; k++) {
        const finger = joint(wrist)
        finger.rotation.z = s * (-0.61 + k * 0.784)
        leafAt(finger, 0.312, 0.075, 0.19, 0.34, petals, pollen)
      }
      moves.push((t) => {
        stem.rotation.z = s * (0.096 * sin(2 * t + j + s) + 0.21 * pose.playing - 0.12 * pose.sleeping)
      })
    }
  }
  jewel(iris, pollen, 0, -0.065, 0.366, 0.067, 0.112, 0, true)
  glint(iris, 0, -0.065, 0.442, 0.44)
  return mouth
}
