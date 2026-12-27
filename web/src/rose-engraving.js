import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { carved } from './engraving.js'

const { PI, sin, cos } = Math
const TAU = 2 * PI
const runes = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']
export const hues = [0xffbb60, 0x6aeee7, 0xf687ce, 0xff8045, 0x94bfff, 0xf4dd9b]

// The enamel sits just above the turning and just below the faceted
// cabochons. Varying the pen width keeps the fine inlay legible at a tilt.
function inlay() {
  const size = 2048
  const plate = document.createElement('canvas')
  plate.width = plate.height = size
  const g = plate.getContext('2d')
  g.translate(size / 2, size / 2)
  const circle = (r, width = 2, opacity = 1) => {
    g.globalAlpha = opacity
    g.lineWidth = width
    g.beginPath()
    g.arc(0, 0, r, 0, TAU)
    g.stroke()
  }
  g.strokeStyle = '#e3b266'
  g.fillStyle = '#ffdd98'
  g.lineJoin = 'round'
  for (const [r, w, a] of [
    [1004, 4, 0.63],
    [994, 2, 0.81],
    [925, 2, 0.78],
    [909, 3, 0.43],
    [874, 2, 0.33],
    [668, 5, 0.34],
    [655, 1.8, 0.85],
    [641, 2, 0.52],
    [250, 2, 0.53],
    [236, 6, 0.45],
    [230, 2, 0.47],
    [140, 2, 0.66],
  ])
    circle(r, w, a)
  for (let i = 0; i < 8; i++) {
    g.save()
    g.rotate((TAU * i) / 8)
    g.lineWidth = 1.6
    g.strokeStyle = '#b4986e'
    g.globalAlpha = 0.41
    g.beginPath()
    g.moveTo(-2, -898)
    g.quadraticCurveTo(-230, -668, -58, -369)
    g.lineTo(0, -267)
    g.lineTo(58, -369)
    g.quadraticCurveTo(230, -668, 2, -898)
    g.lineTo(0, -266)
    g.stroke()
    g.strokeStyle = '#82d5d9'
    for (const dir of [-1, 1]) {
      g.save()
      g.scale(dir, 1)
      for (let j = 0; j < 3; j++) {
        g.globalAlpha = 0.23 + j * 0.05
        g.beginPath()
        g.moveTo(20 + j * 3, -888)
        g.bezierCurveTo(588 - j * 19, -664, 18 + j * 11, -456, 0, -253)
        g.stroke()
      }
      g.restore()
    }
    g.globalAlpha = 0.82
    g.font = '580 45px serif'
    g.textAlign = 'center'
    g.fillText(runes[i], 0, -943)
    g.globalAlpha = 0.63
    g.lineWidth = 3
    g.strokeStyle = '#f7c373'
    for (let k = 0; k < 4; k++) {
      const y = -600 + 66 * k
      g.beginPath()
      g.moveTo(0, y - 18)
      g.lineTo(8, y)
      g.lineTo(0, y + 18)
      g.lineTo(-8, y)
      g.closePath()
      g.stroke()
    }
    g.rotate(TAU / 16)
    g.globalAlpha = 0.27
    g.lineWidth = 2
    g.beginPath()
    g.moveTo(0, -258)
    g.lineTo(1, -922)
    g.stroke()
    g.restore()
  }
  for (let i = 0; i < 384; i++) {
    g.save()
    g.rotate((TAU * i) / 384)
    if (i % 48 > 4 && i % 48 < 44) {
      g.globalAlpha = i % 6 ? 0.51 : 0.91
      const length = i % 6 ? (i % 3 ? 14 : 23) : 34
      g.fillRect(-1.6, -991, 3.2, length)
      g.fillRect(-1.6, -929 - length, 3.2, length)
    }
    if (i % 2 === 0) {
      g.globalAlpha = 0.36
      g.fillRect(-1, -651, 2, 7)
      g.fillRect(-1, -893, 2, 11)
    }
    if (i % 3 === 0) {
      g.globalAlpha = 0.44
      g.fillRect(-1.45, -223, 2.9, i % 12 ? 15 : 31)
    }
    g.restore()
  }
  // An eight-leaf rosette chased with two continuous epicycles.
  for (let k = 0; k < 6; k++) {
    g.globalAlpha = 0.47
    g.lineWidth = 1.5
    g.beginPath()
    for (let i = 0; i <= 640; i++) {
      const w = (TAU * i) / 640
      const r = 157 + 33 * cos(8 * w + 0.13 * k) + 3 * k
      g.lineTo(cos(w) * r, sin(w) * r)
    }
    g.closePath()
    g.stroke()
  }
  const tex = new T.CanvasTexture(plate)
  tex.colorSpace = T.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

function turning(profile, n = 64) {
  return new T.LatheGeometry(
    profile.map(([r, y]) => new T.Vector2(r, y)),
    n,
  )
}
const band = (r, w, y, n = 64) => new T.TorusGeometry(r, w, 8, n).rotateX(-PI / 2).translate(0, y, 0)
const batch = (...items) =>
  mergeGeometries(items.some((g) => !g.index) ? items.map((g) => (g.index ? g.toNonIndexed() : g)) : items)
const lamp = (tint, scale = 1) => new T.MeshBasicMaterial({ color: new T.Color(tint).multiplyScalar(scale) })

// Six signs are built as separate, original filigree. They stay upright
// while the outer arrow turns, so an angle can never change a glyph's name.
function seal(i) {
  const parts = [band(0.139, 0.004, 0, 36)]
  function line(...knots) {
    const pts = knots.map(([x, z]) => new T.Vector3(x * 0.102, 0, z * 0.102))
    for (let k = 1; k < pts.length; k++)
      parts.push(new T.TubeGeometry(new T.LineCurve3(pts[k - 1], pts[k]), 1, 0.009, 6))
    for (const p of pts) parts.push(new T.SphereGeometry(0.009, 6, 4).translate(p.x, 0, p.z))
  }
  function eye(x, z, r) {
    parts.push(band(r * 0.1, 0.008, 0, 26).translate(x * 0.1, 0, z * 0.1))
  }
  if (i === 0) {
    eye(0, 0, 0.62)
    eye(0, 0, 0.17)
    line([0, -1.05], [0, -0.52])
    line([0, 0.52], [0, 1.05])
    line([-0.52, 0], [-1, 0])
    line([0.52, 0], [1, 0])
  }
  if (i === 1) {
    line([-0.92, -0.8], [0, -0.31], [0.92, -0.8], [0.72, 0.23], [0, 1], [-0.72, 0.23], [-0.92, -0.8])
    line([0, -0.31], [0, 1])
  }
  if (i === 2) {
    line([0, -1], [-0.62, 0.12], [-0.61, 0.64], [0, 0.98], [0.61, 0.64], [0.62, 0.12], [0, -1])
    eye(0, 0.35, 0.24)
  }
  if (i === 3) {
    line([0.32, -1], [-0.77, 0.12], [0.07, 0.04], [-0.26, 1], [0.81, -0.24], [0.14, -0.16], [0.32, -1])
  }
  if (i === 4) {
    eye(0, -0.64, 0.32)
    line([0, -0.32], [0, 1])
    line([-0.89, 0.17], [-0.72, 0.66], [0, 0.94], [0.72, 0.66], [0.89, 0.17])
    line([-0.49, -0.13], [0.49, -0.13])
  }
  if (i === 5) {
    line([0, -1], [-0.91, 0], [0, 1], [0.91, 0], [0, -1])
    line([-1, 0], [1, 0])
    eye(0, 0, 0.4)
  }
  return batch(...parts)
}

export function bronze(root) {
  const gold = carved('brass', 7194),
    jade = carved('basalt', 1252)
  gold.emissive.set(0x301304)
  jade.color.set(0xa6c7d9)
  const plate = turning(
    [
      [0, 0.06],
      [2.25, 0.06],
      [2.25, 0.07],
      [2.166, 0.104],
      [2.12, 0.112],
      [0, 0.112],
    ],
    144,
  )
  const metal = batch(
    band(2.202, 0.028, 0.097, 160),
    band(2.129, 0.016, 0.112, 160),
    band(1.954, 0.011, 0.115, 152),
    band(1.401, 0.008, 0.113, 124),
    band(0.498, 0.012, 0.12),
    band(0.298, 0.014, 0.12),
  )
  const foil = inlay()
  const engraving = new T.MeshBasicMaterial({
    map: foil,
    transparent: true,
    depthWrite: false,
    alphaTest: 0.02,
  })
  engraving.addEventListener('dispose', () => foil.dispose())
  function add(owner, shape, finish) {
    const obj = new T.Mesh(shape, finish)
    obj.receiveShadow = obj.castShadow = !!finish.isMeshStandardMaterial
    owner.add(obj)
    return obj
  }
  add(root, plate, jade)
  add(root, metal, gold)
  add(root, new T.PlaneGeometry(4.278, 4.278).rotateX(-PI / 2).translate(0, 0.127, 0), engraving)
  const star = new T.MeshStandardMaterial({
    color: 0x225364,
    metalness: 0.6,
    roughness: 0.256,
    emissive: 0x043944,
  })
  add(
    root,
    turning(
      [
        [0.01, 0.115],
        [0.3, 0.115],
        [0.249, 0.199],
        [0.162, 0.258],
        [0.022, 0.31],
        [0, 0.31],
      ],
      8,
    ),
    star,
  )
  const petals = []
  for (let i = 0; i < 8; i++) {
    const a = (TAU * i) / 8
    for (const [r, w, h] of [
      [0.364, 0.052, 0.09],
      [1.874, 0.035, 0.065],
      [2.194, 0.047, 0.061],
    ]) {
      petals.push(new T.OctahedronGeometry(1).scale(w, 0.041, h).translate(0, 0.149, -r).rotateY(-a))
    }
    for (const sign of [-1, 1])
      petals.push(
        new T.BoxGeometry(0.008, 0.015, 0.25)
          .translate(0.075 * sign, 0.126, -0.381)
          .rotateY(-a + sign * 0.063),
      )
  }
  add(root, batch(...petals), gold)
  return { gold, jade, add }
}

// The same six carriages carry a rotating pointer, an enamel glyph,
// a shallow channel of powder or liquid, and up to three inlaid measures.
export function carriages(parent, work, shadow) {
  const { add, gold, jade } = work
  const rim = turning([
    [0.14, 0.005],
    [0.246, 0.005],
    [0.265, 0.032],
    [0.247, 0.052],
    [0.248, 0.075],
    [0.221, 0.11],
    [0.171, 0.103],
    [0.158, 0.085],
    [0.14, 0.085],
  ])
  const disk = turning(
    [
      [0, 0.016],
      [0.249, 0.03],
      [0.22, 0.11],
      [0.162, 0.126],
      [0, 0.126],
    ],
    48,
  )
  const beads = [band(0.258, 0.009, 0.05), band(0.221, 0.013, 0.105), band(0.16, 0.008, 0.125)]
  for (let i = 0; i < 32; i++) {
    const a = (TAU * i) / 32
    beads.push(new T.BoxGeometry(0.011, 0.026, i % 4 ? 0.018 : 0.044).translate(0, 0.086, 0.246).rotateY(a))
  }
  const insets = batch(...beads)
  const arrow = batch(
    new T.ConeGeometry(0.076, 0.141, 4).rotateX(-PI / 2).translate(0, 0.082, -0.244),
    new T.OctahedronGeometry(1).scale(0.029, 0.032, 0.082).translate(0, 0.14, -0.24),
  )
  const measure = batch(band(0.19, 0.012, 0.123), band(0.204, 0.006, 0.116))
  const crystal = new T.OctahedronGeometry(1).scale(0.025, 0.037, 0.039)
  const shade = new T.PlaneGeometry(1.05, 1.05).rotateX(-PI / 2)
  const glass = new T.MeshPhysicalMaterial({
    roughness: 0.124,
    metalness: 0.26,
    color: 0x124855,
    emissive: 0x031820,
    clearcoat: 0.88,
    clearcoatRoughness: 0.14,
  })
  const contact = new T.MeshBasicMaterial({
    transparent: true,
    opacity: 0.94,
    map: shadow,
    color: 0x000515,
    depthWrite: false,
  })
  contact.addEventListener('dispose', () => shadow.dispose())
  return hues.map((hue, i) => {
    const holder = new T.Group()
    parent.add(holder)
    const foot = add(holder, shade, contact)
    foot.position.set(0.03, -0.001, 0.038)
    add(holder, disk, i % 2 ? glass : jade)
    add(holder, rim, gold)
    add(holder, insets, gold)
    const rune = lamp(hue, 2.1)
    const sign = add(holder, seal(i), rune)
    sign.position.y = 0.137
    const dial = add(holder, arrow, rune)
    const ingredient = new T.MeshStandardMaterial({ metalness: 0.28, roughness: 0.27 })
    const strip = add(holder, measure, ingredient)
    const gems = []
    for (let n = 0; n < 3; n++) {
      const jewel = add(holder, crystal, ingredient)
      const a = (n - 1) * 0.52
      jewel.rotation.y = a
      jewel.position.set(0.219 * sin(a), 0.133, 0.219 * cos(a))
      gems.push(jewel)
    }
    const ink = new T.Color(hue)
    function set(node, cup, dim, chosen) {
      holder.position.set((node[0] - 500) * 0.0042, 0.137, (node[1] - 500) * 0.0042)
      dial.rotation.y = (-node[2] * PI) / 4
      rune.color.copy(ink).multiplyScalar(chosen ? 3.2 : dim ? 0.72 : 1.75)
      strip.visible = !!cup
      if (cup) {
        const [key, n] = cup
        const hue =
          { MIN: 0.485, POU: 0.04, LIQ: 0.545, BIO: 0.75, ANA: 0.984, ORG: 0.336 }[key.slice(0, 3)] ?? 0.8
        ingredient.color.setHSL((hue + 0.022 * Number(key.slice(-3))) % 1, 0.74, 0.529)
        ingredient.emissive.copy(ingredient.color).multiplyScalar(0.64 + 0.39 * n)
      }
      gems.forEach((g, j) => (g.visible = !!cup && j < cup[1]))
    }
    return { set, holder }
  })
}
export function lockRing(parent, work) {
  const { add } = work
  const ingot = lamp(0xffbf55, 1.78)
  const lock = add(
    parent,
    batch(
      ...Array.from({ length: 8 }, (_, i) =>
        new T.TorusGeometry(0.298, 0.006, 6, 16, PI * 0.159).rotateX(-PI / 2).rotateY((i * PI) / 4),
      ),
      ...Array.from({ length: 8 }, (_, i) =>
        new T.OctahedronGeometry(1)
          .scale(0.016, 0.01, 0.021)
          .translate(0, 0, 0.298)
          .rotateY((i * PI) / 4 - 0.143),
      ),
    ),
    ingot,
  )
  const sector = add(
    parent,
    batch(
      ...[1.914, 2.106].map((radius) =>
        new T.TorusGeometry(radius, 0.009, 6, 40, 0.72).rotateX(-PI / 2).rotateY(0.36 + PI / 2),
      ),
    ),
    lamp(0x9ffff8, 2),
  )
  sector.position.y = 0.139
  const shadow = add(
    parent,
    new T.RingGeometry(1.92, 2.099, 48, 1, PI / 2 - 0.36, 0.72).rotateX(-PI / 2),
    new T.MeshBasicMaterial({
      color: 0x3cdedb,
      transparent: true,
      opacity: 0.28,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  shadow.position.y = 0.14
  return {
    select(center, position, closed) {
      lock.position.copy(center)
      lock.position.y = 0.237
      ingot.color.set(closed ? 0x8cfff3 : 0xffc46a).multiplyScalar(1.85)
      sector.rotation.y = shadow.rotation.y = (-position * PI) / 4
    },
    update(t) {
      lock.rotation.y = 0.183 * t
    },
  }
}
