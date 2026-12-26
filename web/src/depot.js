import * as T from 'three'
import { workshop, oak, ebony, ink, bronze, gold, slate } from './depot-light.js'
import { roseWindow } from './depot-glass.js'
import { coffer } from './depot-coffer.js'
import { glowMap, lancet, manuscript } from './hall-art.js'
import { atmospherics } from './hall-surface.js'
import { addMist } from './crypt-mist.js'

const pi = Math.PI,
  tau = 2 * pi,
  sides = [-1, 1]
const flame = 0xff994c,
  ice = 0x6ddaff
const elixirs = [0x4adbba, 0x9567e6, 0xc41c4d, 0xc7742a, 0x218cb2]
const bindings = [0x751d25, 0x30222b, 0x174348, 0x6c3933, 0x212640, 0x896344, 0x64436d]

function canWalk(x, z) {
  return Math.abs(x) <= 3.86 && z >= 1.22 && z <= 6.25
}

export function createDepot(scene) {
  const root = new T.Group()
  scene.add(root)
  let seed = 31872
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const pick = (values) => values[Math.floor(rand() * values.length)]
  const time = { value: 0 },
    open = { value: 0 },
    status = { value: 0 }
  const glow = glowMap()
  const air = atmospherics(root, glow, rand, time, open)
  const { billboard } = air
  const tools = workshop(rand, time, open, status)
  const { put, finish, column, box, gem, ring, vial } = tools

  // Inlaid flagstones and a runner between the entrance and the counter.
  box(0, -0.116, 1, 10.6, 0.18, 12.3, ink)
  for (let i = -5; i <= 5; i++)
    for (let j = -4; j <= 7; j++) {
      box(i, -0.05, j, 0.99, 0.1, 0.99, slate, 0, 7)
    }
  box(0, 0.009, 3.8, 2.38, 0.014, 6.42, 0x4e1228)
  for (const s of sides) {
    for (const x of [0.994, 1.08, 1.13]) box(s * x, 0.017, 3.8, 0.019, 0.005, 6.42, bronze)
    for (let i = 0; i < 24; i++) box(0.987 * s, 0.019, 0.821 + i * 0.253, 0.073, 0.004, 0.073, gold, 0, 1)
  }
  box(0, 6.65, 1.26, 10.2, 0.35, 12.71, ebony)
  for (const s of sides) {
    box(s * 4.99, 3.22, 1.26, 0.192, 6.7, 12.71, 0x211926)
    box(0, 3.28, 1.26 + s * 5.869, 10.23, 6.73, 0.27, 0x292331)
    for (let i = 0; i < 5; i++) {
      const x = s * (0.39 + i * 0.99)
      box(x, 6.4, 1.34, 0.173, 0.284, 12.273, oak)
      box(x, 6.25, 1.34, 0.032, 0.016, 12.273, bronze)
    }
  }
  finish(root)
  roseWindow(root, tools, rand, billboard)
  // The receiving house has a vault of dark oak with a chased brass lip.
  for (const z of [-3.61, -1.47, 1.14, 3.86, 6.45]) {
    for (const s of sides) {
      column(4.393 * s, 1.819, z, 0.161, 3.64, ebony, 0.136)
      for (const h of [0.183, 0.42, 1.039, 2.784, 3.19, 3.391]) {
        column(4.393 * s, h, z, 0.209, 0.089, bronze, 0.194)
        column(4.393 * s, h + 0.051, z, 0.211, 0.024, gold)
      }
    }
    for (const [w, r, h, depth, c] of [
      [0.139, 4.41, 3.19, 3.25, oak],
      [0.034, 4.224, 3.22, 3.026, bronze],
    ]) {
      const path = []
      for (let j = 0; j <= 32; j++) {
        const a = (pi * j) / 32
        path.push(new T.Vector3(r * Math.cos(a), h + depth * Math.sin(a), z))
      }
      put(new T.TubeGeometry(new T.CatmullRomCurve3(path), 36, w, 8), 0, 0, 0, c)
    }
    for (let i = 0; i < 23; i++) {
      const a = (pi * (i + 1)) / 24
      gem(4.29 * Math.cos(a), 3.22 + 3.09 * Math.sin(a), z + 0.066, 0.067, 0.117, gold, 1)
    }
  }
  finish(root)

  function library(x, z, width, rows, side = 0) {
    // Local shelf coordinates face the aisle, including the book bindings.
    function plank(u, y, d, w, h, b, c) {
      if (side) box(x + side * d, y, z + u, b, h, w, c)
      else box(x + u, y, z + d, w, h, b, c)
    }
    const height = rows * 0.615 + 0.73
    plank(0, height / 2, -0.228, width, height, 0.119, ink)
    for (const s of sides) {
      plank((s * width) / 2, height / 2, 0.017, 0.089, height, 0.53, oak)
      plank((s * width) / 2, height / 2, 0.292, 0.041, height, 0.036, bronze)
    }
    for (let j = 0; j <= rows; j++) {
      const y = 0.641 + j * 0.615
      plank(0, y, 0, width, 0.071, 0.566, oak)
      plank(0, y, 0.291, width, 0.017, 0.019, bronze)
      if (j === rows) break
      const potions = j % 3 === 0 || j === 4
      let u = -width / 2 + 0.088
      while (u < width / 2 - 0.224) {
        if (potions) {
          const h = 0.271 + 0.246 * rand()
          const k = u + 0.118
          vial(x + (side ? 0.059 * side : k), y + 0.036, z + (side ? k : 0.052), h, pick(elixirs))
          u += 0.269 + rand() * 0.077
        } else {
          const w = 0.074 + 0.113 * rand()
          const h = 0.372 + 0.157 * rand()
          const d = 0.12 + 0.062 * rand()
          const k = u + w / 2
          plank(k, y + 0.036 + h / 2, d - 0.146, w, h, 0.289, pick(bindings))
          for (const row of [0.22, 0.81]) plank(k, y + 0.036 + h * row, d, w * 0.96, 0.016, 0.026, bronze)
          u += w + 0.009
        }
      }
    }
    for (const s of sides) {
      const k = (s * width) / 4
      plank(k, 0.316, 0.035, width * 0.481, 0.54, 0.442, ebony)
      plank(k, 0.316, 0.255, width * 0.426, 0.44, 0.038, oak)
      plank(k, 0.316, 0.295, 0.141, 0.064, 0.043, gold)
    }
    finish(root)
  }
  for (const s of sides) {
    library(s * 3.48, -4.06, 2.05, 8)
    for (const z of [-2.57, -0.14, 2.46, 5.19]) library(s * 4.717, z, 2.28, 6, -s)
    library(s * 3.45, 6.785, 2.16, 7)
  }
  // Gallery exit and high, slender service windows.
  const pointed = new T.MeshBasicMaterial({
    map: lancet(),
    side: T.DoubleSide,
    alphaTest: 0.5,
    color: new T.Color(1.6, 2, 2.1),
  })
  for (const s of sides) {
    const window = new T.Mesh(new T.PlaneGeometry(0.81, 3.54), pointed)
    window.position.set(s * 1.72, 2.63, 6.93)
    root.add(window)
    billboard(s * 1.72, 2.89, 6.61, 4.2, 5.35, ice, 0.24)
    box(s * 0.629, 1.64, 6.912, 1.24, 3.28, 0.162, ebony)
    for (let i = 0; i < 7; i++) box(s * (0.055 + i * 0.191), 1.648, 6.824, 0.036, 3.255, 0.02, oak)
    for (const y of [0.387, 0.958, 2.558, 3.081]) box(s * 0.632, y, 6.791, 1.243, 0.117, 0.052, bronze)
    ring(s * 0.233, 1.469, 6.757, 0.107, 0.026, gold)
  }
  for (const r of [0.88, 1.13, 1.24]) ring(0, 3.493, 6.888, r, 0.054, bronze)
  gem(0, 3.739, 6.812, 0.243, 0.39, ice)
  billboard(0, 3.74, 6.52, 3.6, 3.65, ice, 0.45)
  finish(root)

  function lamp(x, y, z, c) {
    const top = 5.476
    column(x, (top + y) / 2, z, 0.017, top - y, bronze, 0.017, undefined, 6)
    for (const off of [-0.233, 0.233]) {
      column(x, y + off, z, 0.228, 0.066, bronze)
      ring(x, y + off, z, 0.228, 0.016, gold, true, 18)
    }
    for (let i = 0; i < 8; i++) {
      const a = (tau * i) / 8
      column(x + 0.196 * Math.sin(a), y, z + 0.196 * Math.cos(a), 0.017, 0.443, bronze, 0.017, undefined, 5)
    }
    column(x, y + 0.346, z, 0.246, 0.176, bronze, 0.063)
    column(x, y - 0.344, z, 0.081, 0.176, bronze, 0.237)
    column(x, y, z, 0.177, 0.405, c, 0.177, 4)
    gem(x, y - 0.48, z, 0.074, 0.138, c)
    billboard(x, y, z, 4.14, 4.92, c, 0.54, 1)
    billboard(x, y, z, 1.66, 1.53, c, 0.67, 1)
  }
  function candles(x, y, z, n) {
    for (let i = 0; i < n; i++) {
      const a = i * 2.39
      const u = x + 0.076 * Math.sqrt(i) * Math.cos(a),
        v = z + 0.076 * Math.sqrt(i) * Math.sin(a)
      const h = 0.148 + rand() * 0.225
      column(u, y + h / 2, v, 0.042, h, 0xd3ac84, 0.042, 8, 8)
      column(u, y + h, v, 0.008, 0.044, ink, 0.006, undefined, 4)
      billboard(u, y + h + 0.068, v, 0.083, 0.15, 0xffdb8b, 2.41, 4)
      billboard(u, y + h + 0.052, v, 0.71, 0.86, 0xff721d, 0.498, 1)
    }
    billboard(x, y + 0.368, z, 2.05, 2.25, flame, 0.182)
  }
  for (const s of sides) {
    lamp(s * 3, 3.12, -1.47, flame)
    lamp(s * 3.49, 2.66, 1.14, flame)
    lamp(s * 3.55, 2.38, 4.87, ice)
    // Suspended chimes in front of the rose.
    for (let i = 0; i < 5; i++) {
      const x = s * (1.71 + 0.19 * i),
        y = 2.27 + 0.11 * i + 0.421 * Math.abs(Math.sin(2 * i + 1))
      column(x, 3.8 + y * 0.43, -2.61, 0.009, 7.6 - y * 1.14, bronze, 0.009, undefined, 5)
      ring(x, y, -2.61, 0.086, 0.011, gold, false, 14)
      gem(x, y - 0.12, -2.61, 0.047, 0.162, i % 2 ? ice : flame)
      billboard(x, y - 0.12, -2.61, 0.88, 1.07, i % 2 ? ice : flame, 0.263)
    }
  }
  finish(root)

  // A carved counter fills the width of the room. Slender columns carry a
  // marble worktop above interlocking panels and their copper corner pieces.
  box(0, 0.419, 0, 9.21, 0.838, 1.33, ebony)
  box(0, 0.846, 0, 9.32, 0.115, 1.701, 0x353544, 0, 6)
  box(0, 0.905, 0, 9.284, 0.044, 1.69, 0x393646, 0, 6)
  for (const z of [-0.842, 0.842]) box(0, 0.854, z, 9.32, 0.023, 0.021, gold)
  for (const y of [0.044, 0.122, 0.704, 0.789]) box(0, y, 0.671, 9.21, 0.048, 0.083, bronze)
  for (let i = -5; i <= 5; i++) {
    const x = i * 0.82
    box(x, 0.42, 0.676, 0.697, 0.493, 0.045, oak)
    box(x, 0.42, 0.701, 0.62, 0.425, 0.046, ebony)
    for (const s of sides) {
      box(x + 0.33 * s, 0.417, 0.712, 0.024, 0.471, 0.035, bronze)
      for (const d of sides)
        box(x + 0.129 * s, 0.417 + 0.103 * d, 0.731, 0.337, 0.017, 0.026, bronze, -s * d * 0.694)
    }
    ring(x, 0.417, 0.731, 0.121, 0.014, bronze, false, 16)
    gem(x, 0.416, 0.727, 0.041, 0.086, gold, 1)
    column(x + 0.401, 0.414, 0.683, 0.064, 0.576, oak, 0.049)
    for (const h of [0.164, 0.647]) column(x + 0.401, h, 0.683, 0.083, 0.098, bronze, 0.09)
  }

  for (const s of sides) {
    // Ornate twin candelabra frame the coffer without obscuring it.
    const x = s * 1.63,
      z = 0.14
    column(x, 1.014, z, 0.18, 0.174, bronze, 0.079)
    column(x, 1.214, z, 0.061, 0.282, bronze, 0.053)
    for (const y of [0.941, 1.103, 1.282]) ring(x, y, z, y < 1 ? 0.169 : 0.081, 0.016, gold, true)
    for (let i = -1; i <= 1; i++) {
      const u = x + i * 0.156
      box(x + i * 0.078, 1.302, z, 0.022, 0.197, 0.025, gold, -i * 1.089)
      column(u, 1.377, z, 0.042, 0.087, bronze, 0.091)
      const h = i ? 0.167 : 0.283
      column(u, 1.42 + h / 2, z, 0.046, h, 0xf1c496, 0.046, 8)
      billboard(u, 1.482 + h, z, 0.092, 0.166, 0xffdb94, 2.38, 4)
      billboard(u, 1.481 + h, z, 0.783, 0.941, 0xff8d2e, 0.61, 1)
    }
    billboard(x, 1.651, z, 2.1, 2.17, flame, 0.31, 1)
    candles(s * 2.944, 0.931, 0.332, 6)
    for (let j = 0; j < 7; j++) {
      vial(s * (2.08 + j * 0.231), 0.932, -0.05 - 0.33 * (j % 2), 0.34 + 0.227 * rand(), pick(elixirs))
    }
    for (let j = 0; j < 4; j++) {
      const x = s * (3.52 + (j % 2) * 0.521)
      const y = 1.054 + 0.248 * Math.floor(j / 2)
      box(x, y, 0.176, 0.502, 0.244, 0.44, oak)
      box(x, y, 0.404, 0.131, 0.071, 0.011, bronze)
      box(x, y, 0.411, 0.079, 0.039, 0.013, ink)
    }
  }
  // An open dispatch ledger and a stack of leather-bound registers.
  for (let i = 0; i < 4; i++) {
    const x = -1.172 + 0.045 * Math.sin(i * 2),
      y = 0.983 + i * 0.114
    box(x, y, -0.089, 0.53, 0.077, 0.374, 0xd7b886)
    for (const d of sides) box(x, y + d * 0.045, -0.089, 0.551, 0.02, 0.396, pick(bindings))
    box(x, y, 0.104, 0.551, 0.1, 0.036, 0x471727)
    for (const d of sides) box(x + d * 0.196, y, 0.128, 0.021, 0.097, 0.012, bronze)
  }
  vial(-1.162, 1.386, -0.086, 0.329, 0x178b8f)
  vial(-1.084, 0.928, 0.411, 0.316, 0xc5583b)
  vial(-1.306, 0.928, 0.358, 0.453, 0x267ad6)
  const ledger = new T.Mesh(
    new T.PlaneGeometry(0.76, 0.489),
    new T.MeshBasicMaterial({ map: manuscript(rand), transparent: true }),
  )
  ledger.rotation.x = -pi / 2
  ledger.position.set(1.17, 0.943, 0.535)
  root.add(ledger)
  box(1.17, 0.932, 0.532, 0.798, 0.02, 0.53, 0xab8451)
  // Precision balance with a pan at each end of the carved crossbar.
  const scale = 1.244
  column(scale, 0.989, -0.217, 0.143, 0.122, bronze, 0.067)
  column(scale, 1.354, -0.217, 0.026, 0.618, gold, 0.021)
  ring(scale, 1.684, -0.217, 0.069, 0.014, gold)
  box(scale, 1.627, -0.217, 0.611, 0.027, 0.035, gold)
  for (const s of sides) {
    const x = scale + s * 0.254
    for (const d of sides) box(x + 0.053 * d, 1.447, -0.217, 0.009, 0.38, 0.01, gold, d * 0.289)
    column(x, 1.249, -0.217, 0.055, 0.048, bronze, 0.142)
    ring(x, 1.274, -0.217, 0.142, 0.009, gold, true)
    gem(x, 1.319, -0.217, 0.058, 0.094, s > 0 ? 0xc8433a : 0x43b6ca, 3)
  }
  finish(root)
  const parcel = coffer(root, tools, glow, open, status)
  addMist(root, tools.field, time, open)
  for (let i = 0; i < 700; i++) {
    const s = 0.013 + rand() ** 3 * 0.068
    billboard(rand() * 9 - 4.5, rand() * 5, rand() * 11 - 4.4, s, s, i % 3 ? 0xffbe7a : 0x81d0ff, 1.79, 2)
  }
  for (let i = 0; i < 42; i++) {
    billboard(
      rand() * 8 - 4,
      0.96 + rand() * 1.34,
      -rand() * 2.75 - 1.42,
      3.79,
      0.49 + rand() * 0.45,
      0xa774ff,
      0.051,
    )
  }
  air.finish()
  function update(t, dt, current = 'idle', motion = true, order) {
    time.value = motion ? t : 0
    parcel.update(time.value, dt, current, motion, order)
  }
  function dispose() {
    root.removeFromParent()
    const assets = new Set()
    root.traverse((node) => {
      if (!node.material) return
      if (!node.isSprite) assets.add(node.geometry)
      assets.add(node.material)
      if (node.material.map) assets.add(node.material.map)
      for (const u of Object.values(node.material.uniforms ?? {})) if (u.value?.isTexture) assets.add(u.value)
    })
    for (const asset of assets) asset.dispose()
  }
  update(0, 0, 'idle', false)
  const { seal, chest, contents } = parcel
  return { canWalk, update, dispose, seal, chest, contents }
}
