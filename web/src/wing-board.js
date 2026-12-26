import * as T from 'three'
import { gold, brass, iron, slate, ink, violet, white, pi, tau, sides } from './wing-metal.js'

// One master engraving for the empty sockets. A compass rose with
// crescent moons at the cardinal points and an eight-pointed star.
function compass() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 512
  const c = canvas.getContext('2d')
  c.translate(256, 256)
  c.scale(256, 256)
  c.lineWidth = 0.009
  c.lineJoin = 'round'
  c.strokeStyle = c.fillStyle = 'white'
  function ring(r) {
    c.beginPath()
    c.arc(0, 0, r, 0, tau)
    c.stroke()
  }
  function star(r, inner, n) {
    c.beginPath()
    for (let i = 0; i < n * 2; i++) {
      const a = (i * pi) / n
      c.lineTo((i % 2 ? inner : r) * Math.sin(a), (i % 2 ? inner : r) * Math.cos(a))
    }
    c.closePath()
    c.stroke()
  }
  for (const r of [0.917, 0.89, 0.764, 0.722, 0.396, 0.329]) ring(r)
  star(0.69, 0.304, 8)

  for (let i = 0; i < 64; i++) {
    c.rotate(tau / 64)
    if (i % 8 === 0) {
      c.save()
      c.translate(0, -0.82)
      star(0.05, 0.022, 4)
      c.restore()
    } else {
      c.fillRect(-0.006, -0.875, 0.012, i % 2 ? 0.054 : 0.082)
    }
  }
  for (let i = 0; i < 4; i++) {
    c.save()
    c.translate(0, -0.506)
    c.beginPath()
    c.arc(0, 0, 0.187, 0.412, pi - 0.412)
    c.quadraticCurveTo(0, 0.204, 0.171, 0.075)
    c.fill()
    c.restore()
    c.rotate(pi / 2)
  }
  c.resetTransform()
  return canvas
}

function die(tools) {
  const { box, shaft, gem, tile, band, finish } = tools
  // The brass lip catches the highlight of the occupied or targeted
  // square. All floor geometry ends at y=0, below the miniature.
  tile(-0.72, 1.58, 0.36, 0.33, iron, 1, 0.05)
  tile(-0.653, 1.62, 0.078, 0.31, brass, 1)
  tile(-0.519, 1.628, 0.134, 0.31, ink, 1)
  tile(-0.477, 1.68, 0.061, 0.32, white, 2)
  tile(-0.298, 1.753, 0.192, 0.367, iron, 1, 0.051)
  tile(-0.242, 1.802, 0.061, 0.396, brass, 1)
  tile(-0.116, 1.789, 0.13, 0.376, ink, 1)
  tile(-0.064, 1.799, 0.052, 0.377, white, 2)
  tile(-0.023, 1.784, 0.045, 0.36, gold, 1)
  tile(0, 1.734, 0.047, 0.344, slate, 5)
  shaft(0, -1.69, 0, 0.294, 1.44, iron, 1.67, 1, 8)
  shaft(0, -2.163, 0, 0.528, 0.069, brass, 0.607)
  gem(0, -2.491, 0, 0.348, 0.827, white, 2)
  for (const x of sides)
    for (const z of sides) {
      const q = x * z
      shaft(x * 1.434, -0.301, z * 1.434, 0.142, 0.638, iron, 0.171, 1, 8)
      shaft(x * 1.434, 0.01, z * 1.434, 0.157, 0.058, brass, 0.131, 1, 8)
      gem(x * 1.434, 0.053, z * 1.434, 0.097, 0.083, white, 2)
      box(1.288 * x, 0.009, 1.288 * z, 0.578, 0.014, 0.026, brass, (q * pi) / 4)
      for (const i of [1.01, 1.27]) {
        box(i * x, 0.014, 1.59 * z, 0.192, 0.026, 0.067, brass, (q * pi) / 4)
        box(1.59 * x, 0.014, i * z, 0.067, 0.026, 0.192, brass, (q * pi) / 4)
      }
      box(x * 1.584, -0.327, z * 1.584, 0.404, 0.337, 0.148, brass, (q * pi) / 4)
      gem(x * 1.657, -0.324, z * 1.657, 0.128, 0.145, gold)
    }
  for (const s of sides) {
    for (const r of [1.608, 1.674]) {
      box(0, 0.006, s * r, 2.786, 0.014, 0.017, brass)
      box(s * r, 0.006, 0, 0.017, 0.014, 2.786, brass)
    }
    for (let i = -4; i <= 4; i++) {
      const offset = i * 0.232
      box(offset, 0.018, s * 1.64, 0.047, 0.016, 0.047, gold, pi / 4)
      box(s * 1.64, 0.018, offset, 0.047, 0.016, 0.047, gold, pi / 4)
    }
    for (const n of [-1.23, -0.813, 0, 0.813, 1.23]) {
      box(n, -0.28, 1.76 * s, 0.152, 0.361, 0.088, brass)
      box(s * 1.76, -0.28, n, 0.088, 0.361, 0.152, brass)
    }
  }
  for (const r of [1.345, 1.41]) band(0, 0.005, 0, r, 0.012, brass, 1, 48)
  return finish()
}

function highlight(tools) {
  const { box, gem, finish } = tools
  for (const s of sides) {
    box(0, 0.053, s * 1.747, 2.776, 0.046, 0.048, white, 0, 2)
    box(s * 1.747, 0.053, 0, 0.048, 0.046, 2.776, white, 0, 2)
    for (const j of sides) {
      box(s * 1.535, 0.074, j * 1.535, 0.643, 0.057, 0.061, white, (s * j * pi) / 4, 2)
      gem(s * 1.433, 0.197, j * 1.433, 0.101, 0.181, white, 2)
    }
  }
  return finish()
}

function bridge(tools) {
  const { box, gem, shaft, finish } = tools
  box(0, 0.036, 0, 1.03, 0.095, 1.124, iron)
  for (let i = -4; i <= 4; i++) {
    box(0, 0.091, i * 0.12, 0.91, 0.025, 0.107, i % 2 ? brass : 0x684139)
    box(0, 0.106, i * 0.12, 0.036, 0.012, 0.036, gold, pi / 4)
  }
  for (const s of sides) {
    box(s * 0.487, 0.123, 0, 0.076, 0.061, 1.139, gold)
    box(s * 0.49, 0.263, 0, 0.036, 0.038, 1.16, gold)
    box(s * 0.49, 0.182, 0, 0.029, 0.026, 1.16, 0x88faef, 0, 3)
    for (const z of [-0.495, 0, 0.495]) {
      shaft(s * 0.49, 0.207, z, 0.044, 0.286, brass)
      gem(s * 0.49, 0.37, z, 0.053, 0.081, 0xffdb83, 3)
    }
  }
  return finish()
}

function outcrop(tools) {
  const { gem, put, finish } = tools
  for (const [x, z, r] of [
    [-1.31, -0.82, 0.81],
    [1.41, 0.247, 0.49],
    [-0.836, 1.316, 0.53],
  ]) {
    for (let j = 0; j < 7; j++) {
      const a = (tau * j) / 7
      const h = (j === 0 ? 1.26 : 0.28 + (0.69 * ((j * 13) % 7)) / 7) * r
      const u = x + (j ? 0.31 * Math.sin(a) * r : 0)
      const v = z + (j ? 0.29 * Math.cos(a) * r : 0)
      const g = new T.OctahedronGeometry(1).scale(r * 0.177, h * 0.82, r * 0.177)
      if (j) g.rotateX(0.4 * Math.cos(a)).rotateZ(-0.4 * Math.sin(a))
      put(g, u, h * 0.34, v, j % 2 ? 0xa633ff : violet, 4)
      gem(u, h * 0.72, v, 0.054 * r, h * 0.31, 0xb460fa, 3)
    }
  }
  return finish()
}

export const centers = Array.from(
  { length: 9 },
  (_, i) => new T.Vector3(((i % 3) - 1) * 4, 0, (Math.floor(i / 3) - 1) * 4),
)
export function board(root, tools, uniforms) {
  const { trim, filled, vein } = uniforms
  const plinth = die(tools)
  const trimGeometry = highlight(tools)
  const path = bridge(tools)
  const mineral = outcrop(tools)
  const engravings = compass()
  const slab = new T.PlaneGeometry(2.84, 2.84)
  const pads = centers.map((center, i) => {
    const base = plinth.clone()
    base.position.copy(center)
    root.add(base)
    const edge = trimGeometry.clone()
    edge.position.copy(center)
    root.add(edge)
    const label = document.createElement('canvas')
    label.width = label.height = 512
    const c = label.getContext('2d')
    c.globalAlpha = 0.54
    c.drawImage(engravings, 0, 0)
    c.globalAlpha = 1
    c.fillStyle = 'white'
    c.font = 'bold 73px Georgia, serif'
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillText('ABC'[i % 3] + (1 + Math.floor(i / 3)), 256, 260)
    const mat = new T.MeshBasicMaterial({
      map: new T.CanvasTexture(label),
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    })
    mat.color = trim.value[i]
    const seal = new T.Mesh(slab, mat)
    seal.rotation.x = -pi / 2
    seal.position.copy(center)
    seal.position.y = 0.016
    root.add(seal)
    return { edge, seal }
  })
  const paths = []
  for (let i = 0; i < 9; i++) {
    for (const step of [1, 3]) {
      if (i + step > 8 || (step === 1 && i % 3 === 2)) continue
      const mesh = path.clone()
      mesh.position.lerpVectors(centers[i], centers[i + step], 0.5)
      if (step === 1) mesh.rotation.y = pi / 2
      root.add(mesh)
      paths.push({ mesh, a: i, b: i + step })
    }
  }
  const cluster = new T.Group()
  cluster.add(mineral)
  root.add(cluster)
  function sync(wing, selected, targets, mine) {
    const rooms = Object.values(wing.rooms)
    vein.value = mine
    cluster.visible = !!centers[mine]
    if (cluster.visible) cluster.position.copy(centers[mine])
    for (const [i, pad] of pads.entries()) {
      const present = rooms.includes(i)
      const chosen = i === selected
      const allowed = targets.includes(i)
      const color = trim.value[i]
      if (allowed) color.set(0x32ffdf).multiplyScalar(1.83)
      else if (chosen) color.set(0xffb028).multiplyScalar(2.62)
      else if (i === mine) color.set(violet).multiplyScalar(1.33)
      else if (present) color.set(wing.power ? 0x54a6d9 : 0x976b67)
      else color.set(0x7d92bf)
      filled.value[i] = Number(present)
      pad.edge.visible = chosen || allowed
      pad.seal.visible = !present
      pad.seal.material.opacity = allowed ? 0.95 : 0.924
    }
    for (const link of paths) link.mesh.visible = rooms.includes(link.a) && rooms.includes(link.b)
  }
  function animate(t) {
    for (const [i, pad] of pads.entries()) {
      if (pad.edge.visible) pad.edge.position.y = 0.03 + 0.029 * Math.sin(t * 2.7 + 0.3 * i)
    }
  }
  return { sync, animate }
}
