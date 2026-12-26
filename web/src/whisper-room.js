import * as T from 'three'
import { glowMap, marble, manuscript } from './hall-art.js'
import { atmospherics } from './hall-surface.js'
import {
  carvings,
  pi,
  tau,
  sides,
  gold,
  bronze,
  iron,
  oak,
  walnut,
  ink,
  stone,
  wax,
  flame,
  sky,
} from './whisper-architecture-material.js'
import { nocturne, windowFrame } from './whisper-architecture-glass.js'

function inlay(tools) {
  const { box, column, ring, put } = tools
  box(0, -0.213, 1.416, 10.03, 0.168, 9.467, ink)
  for (let i = -5; i <= 5; i++)
    for (let j = -3; j <= 6; j++) {
      box(i * 0.871, -0.155, j * 0.871, 0.864, 0.098, 0.864, (i + j) % 2 ? 0x4b3546 : 0x684039, 0, 3)
    }
  column(0, -0.112, 0, 1.569, 0.078, walnut, 1.528, 2, 80)
  column(0, -0.062, 0, 1.499, 0.066, bronze, 1.474, 1, 80)
  column(0, -0.025, 0, 1.441, 0.05, 0x563339, 1.44, 3, 80)
  for (const [r, h, w, c] of [
    [1.525, -0.084, 0.011, gold],
    [1.488, -0.053, 0.016, iron],
    [1.442, -0.021, 0.016, gold],
    [1.399, -0.001, 0.009, gold],
    [1.344, 0.001, 0.012, bronze],
    [1.215, 0.001, 0.012, bronze],
    [1.176, 0.001, 0.007, gold],
    [0.93, 0.001, 0.007, bronze],
  ])
    ring(0, h, 0, r, w, c, true, 1, 80)
  // The brass-edged lip supports the three gifts across the full
  // range of their landscape and portrait spacing.
  box(0, -0.074, 1.667, 3.137, 0.113, 0.837, walnut)
  box(0, -0.077, 2.086, 3.149, 0.068, 0.022, bronze)
  for (const s of sides) box(s * 1.553, -0.023, 1.667, 0.021, 0.027, 0.841, gold)
  for (const z of [1.971, 2.044]) box(0, -0.017, z, 3.129, 0.011, 0.014, gold)
  for (let i = -14; i <= 14; i++) {
    box(i * 0.105, -0.011, 2.007, 0.034, 0.008, 0.034, bronze, pi / 4)
  }
  for (let i = 0; i < 80; i++) {
    const a = (tau * i) / 80
    const u = Math.sin(a),
      v = Math.cos(a)
    for (const j of sides) box(u * 1.279, 0.002, v * 1.279, 0.013, 0.007, 0.117, bronze, a + j * pi * 0.266)
    if (i % 5 === 0) {
      put(
        new T.OctahedronGeometry(1).scale(0.052, 0.009, 0.118).rotateY(a),
        u * 1.028,
        0.002,
        v * 1.028,
        gold,
      )
      box(u * 1.279, 0.008, v * 1.279, 0.043, 0.007, 0.043, gold, a + pi / 4)
    }
  }
}

function candle(tools, billboard, x, y, z, h, r = 0.044) {
  const { column, gem } = tools
  column(x, y + 0.017, z, r * 1.48, 0.034, bronze)
  column(x, y + 0.024 + h * 0.5, z, r, h, wax, r * 0.94, 6, 9)
  column(x, y + 0.024 + h, z, r * 1.05, 0.017, 0xefa868, r * 0.93, 6, 9)
  for (const s of sides) {
    const u = x + s * r * 0.47
    const v = z + r * 0.84
    gem(u, y + h + 0.009, v, r * 0.186, r * (s > 0 ? 1.69 : 0.92), wax, 6)
  }
  column(x, y + 0.03 + h, z, 0.006, 0.034, ink, 0, 0, 5)
  billboard(x, y + 0.105 + h, z, 0.102, 0.164, 0xffdb94, 2.38, 4)
  billboard(x, y + 0.107 + h, z, 0.598, 0.783, 0xff8d2e, 0.61, 1)
}

function site(root, tools, uniforms, billboard) {
  const { put, box, column, gem, ring, curve } = tools
  box(0, 2.47, -2.974, 10.04, 5.442, 0.35, 0x151220)
  box(0, 5.183, 1.334, 10.23, 0.331, 9.081, walnut)
  box(0, 2.481, 6.12, 10.03, 5.422, 0.237, stone)
  for (const s of sides) {
    box(s * 4.74, 2.475, 1.526, 0.189, 5.44, 9.216, stone)
    for (let i = 0; i < 11; i++) {
      const y = 0.167 + i * 0.461
      box(s * 3.114, y, -2.774, 0.496, 0.456, 0.072, stone)
      for (let j = 0; j < 7; j++) {
        box(s * 4.643, y, -2.498 + j * 1.23 + (i % 2 ? 0.32 : 0), 0.087, 0.456, 1.225, stone)
      }
    }
    for (const z of [-1.476, 1.921, 4.538]) {
      const x = s * (z < 0 ? 2.459 : 3.721)
      column(x, 1.309, z, 0.137, 2.782, stone, 0.117)
      for (const d of sides) column(x + d * 0.092, 1.485, z + 0.082, 0.034, 2.611, bronze)
      for (const h of [0.183, 0.306, 0.612, 1.539, 2.311, 2.538, 2.642]) {
        column(x, h, z, 0.192, 0.078, iron, 0.171)
        column(x, h + 0.051, z, 0.188, 0.021, gold)
      }
      for (const [d, w, c] of [
        [0, 0.143, stone],
        [0.137, 0.029, bronze],
        [0.203, 0.024, gold],
      ]) {
        const path = [
          [x - s * d, 2.506, z],
          [x * 0.944 - s * d, 3.239, z],
          [x * 0.72 - s * d, 4.08, z],
          [x * 0.352 - s * d, 4.719, z],
          [0, 5.077 - d, z],
        ]
        curve(path, w, c, undefined, 24)
      }
    }
    // Long silk curtains, pleated and tied off to the sides.
    const drape = new T.PlaneGeometry(1, 1, 29, 17)
    const p = drape.attributes.position
    for (let i = 0; i < p.count; i++) {
      const u = p.getX(i)
      const h = p.getY(i) + 0.5
      const tie = 1 - Math.exp(-((h - 0.387) ** 2) * 72)
      const width = 0.24 + tie * (h > 0.39 ? 0.419 : 0.285)
      const fold = Math.cos(u * pi * 14)
      p.setXYZ(
        i,
        2.177 * s + u * width,
        -0.093 + h * 4.363 + 0.017 * fold * (1 - h),
        -1.927 + 0.064 * fold - 0.073 * tie,
      )
    }
    drape.computeVertexNormals()
    put(drape, 0, 0, 0, 0x80172e, 7)
    for (let i = -1; i <= 1; i++) box(s * 2.177, 1.722 + i * 0.044, -1.842, 0.328, 0.031, 0.087, bronze)
    curve(
      [
        [s * 2.063, 1.749, -1.779],
        [s * 1.94, 1.665, -1.729],
        [s * 1.948, 1.428, -1.75],
      ],
      0.018,
      gold,
    )
    gem(s * 1.948, 1.383, -1.75, 0.042, 0.113, gold)
    // The pair of pierced metal crescents frames the wings of the rose.
    const x = s * 2.159,
      z = -1.372
    column(x, 3.765, z, 0.013, 2.017, bronze)
    for (const y of [2.774, 2.892, 3.341]) gem(x, y, z, 0.038, 0.071, gold)
    for (const [r, w, c] of [
      [0.271, 0.024, bronze],
      [0.229, 0.01, gold],
      [0.128, 0.01, bronze],
    ]) {
      ring(x, 2.473, z, r, w, c)
    }
    for (let i = 0; i < 12; i++) {
      const a = (i * pi) / 6
      gem(x + Math.cos(a) * 0.251, 2.473 + Math.sin(a) * 0.251, z, 0.027, 0.039, gold)
    }
    gem(x, 2.475, z, 0.088, 0.161, 0xffc365, 4)
    gem(x, 2.058, z, 0.052, 0.109, sky, 4)
    column(x, 2.186, z, 0.012, 0.154, bronze)
    billboard(x, 2.473, z + 0.076, 1.747, 2.08, flame, 0.58, 1)
    for (let j = 0; j < 5; j++) {
      const x = s * (1.576 + 0.111 * j)
      candle(
        tools,
        billboard,
        x,
        -0.084,
        1.136 + 0.083 * Math.cos(3.92 * j),
        [0.211, 0.113, 0.363, 0.257, 0.152][j],
      )
    }
  }
  windowFrame(root, tools, uniforms, billboard)
}

function library(tools, rand, s) {
  const { box, column, gem } = tools
  const bindings = [0x75252a, 0x30222b, 0x174348, 0x6c3933, 0x212640, 0x896344, 0x64436d, 0x235552]
  const angle = s * 0.362
  const dx = Math.cos(angle),
    dz = Math.sin(angle)
  const X = s * 3.324,
    Z = -1.628
  function timber(u, y, v, w, h, d, c) {
    box(X + u * dx + v * dz, y, Z - u * dz + v * dx, w, h, d, c, angle)
  }
  timber(0, 1.861, -0.276, 1.47, 3.918, 0.102, ink)
  timber(0, 0.307, -0.023, 1.443, 0.766, 0.502, oak)
  for (const d of sides) {
    timber(d * 0.728, 1.916, 0.008, 0.102, 4.059, 0.621, walnut)
    timber(d * 0.728, 1.92, 0.337, 0.057, 4.064, 0.027, bronze)
    timber(d * 0.347, 0.318, 0.266, 0.592, 0.551, 0.078, walnut)
    timber(d * 0.347, 0.318, 0.321, 0.516, 0.468, 0.096, oak)
    gem(X + d * 0.116 * dx + 0.384 * dz, 0.354, Z - d * 0.116 * dz + 0.384 * dx, 0.044, 0.069, gold)
    column(X + d * 0.728 * dx + 0.364 * dz, 1.862, Z - d * 0.728 * dz + 0.364 * dx, 0.063, 3.771, oak)
  }
  for (let row = 0; row < 7; row++) {
    const y = 0.71 + row * 0.493
    timber(0, y, -0.013, 1.464, 0.066, 0.619, oak)
    timber(0, y - 0.027, 0.314, 1.473, 0.014, 0.028, bronze)
    let u = -0.66
    while (u < 0.563) {
      const w = 0.063 + 0.069 * rand()
      const h = 0.269 + 0.143 * rand()
      const d = 0.121 + rand() * 0.074
      const x = u + w * 0.5
      timber(
        x,
        y + 0.033 + h * 0.5,
        d - 0.109,
        w * 0.95,
        h,
        0.21,
        bindings[Math.floor(rand() * bindings.length)],
      )
      for (const g of [0.181, 0.849]) {
        timber(x, y + 0.033 + h * g, d + 0.001, 0.956 * w, 0.014, 0.017, rand() > 0.42 ? gold : bronze)
      }
      if (rand() > 0.36) {
        timber(x, y + 0.033 + h * 0.659, d, 0.67 * w, 0.047, 0.016, ink)
        timber(x, y + 0.033 + h * 0.659, d + 0.012, 0.44 * w, 0.012, 0.012, gold)
      }
      u += w
    }
  }
}

function writingDesk(root, tools, billboard, s, rand) {
  const { box, gem, put, column, curve, ring } = tools
  const x = s * 2.537
  for (const y of [0.663, 0.768]) {
    box(x, y, -0.103, 1.503, 0.049, 0.731, oak)
    box(x, y, 0.273, 1.521, 0.018, 0.034, gold)
  }
  box(x, 0.715, -0.101, 1.486, 0.079, 0.684, walnut)
  box(x, 0.607, -0.136, 1.328, 0.094, 0.556, oak)
  box(x, 0.552, -0.136, 1.316, 0.029, 0.529, bronze)
  for (let i = -2; i <= 2; i++) gem(x + i * 0.213, 0.607, 0.153, 0.029, 0.042, gold)
  for (const d of sides) {
    const u = x + 0.582 * d
    column(u, 0.246, 0.151, 0.078, 0.782, oak, 0.049)
    column(u, 0.246, -0.369, 0.078, 0.782, oak, 0.049)
    for (const z of [0.151, -0.369]) {
      column(u, -0.069, z, 0.112, 0.071, bronze, 0.09)
      column(u, -0.015, z, 0.092, 0.041, oak, 0.078)
    }
    box(u, 0.112, -0.111, 0.079, 0.057, 0.523, oak)
    for (const y of [0.031, 0.112, 0.497, 0.617]) {
      column(u, y, 0.151, 0.089, 0.056, bronze)
      column(u, y + 0.031, 0.151, 0.092, 0.012, gold)
    }
    curve(
      [
        [u, 0.331, 0.15],
        [u - d * 0.061, 0.496, 0.162],
        [u - d * 0.173, 0.572, 0.164],
        [u - d * 0.282, 0.567, 0.156],
      ],
      0.029,
      bronze,
    )
  }
  // Flowering candelabrum with a long brass stem.
  const cx = s * 2.117
  column(cx, 0.829, 0.057, 0.142, 0.077, bronze, 0.09)
  column(cx, 1.032, 0.057, 0.042, 0.413, gold, 0.024)
  for (const d of [-1, 0, 1]) {
    const u = cx + d * 0.189
    const y = 1.242 - 0.091 * Math.abs(d)
    if (d) {
      curve(
        [
          [cx, 0.964, 0.057],
          [cx + d * 0.071, 0.935, 0.057],
          [u, 1.018, 0.057],
          [u, y, 0.057],
        ],
        0.026,
        gold,
      )
    }
    column(u, y, 0.057, 0.062, 0.074, bronze, 0.096)
    candle(tools, billboard, u, y + 0.038, 0.057, d === 0 ? 0.301 : 0.222, 0.042)
  }
  billboard(cx, 1.462, 0.063, 1.79, 1.911, flame, 0.37, 1)
  if (s < 0) {
    // A folio lies open on a lectern next to a stack of leather-bound books.
    for (let i = 0; i < 4; i++) {
      const u = -2.936 + 0.049 * Math.sin(i * 3.791)
      const y = 0.849 + i * 0.103
      const a = 0.273 * Math.sin(i * 1.891)
      box(u, y, -0.079, 0.434, 0.071, 0.346, 0xce9459, a)
      for (const d of sides)
        box(u, y + d * 0.042, -0.079, 0.451, 0.018, 0.373, [0x541931, 0x1e3832, 0x391724, walnut][i], a)
    }
    for (const d of sides) {
      const g = new T.PlaneGeometry(0.291, 0.401)
        .rotateX(-pi / 2)
        .rotateZ(0.217 * d)
        .rotateX(0.692)
      const page = new T.Mesh(g, new T.MeshBasicMaterial({ map: manuscript(rand), transparent: true }))
      page.position.set(-2.586 + d * 0.147, 0.991, 0.087)
      root.add(page)
      put(
        new T.BoxGeometry(0.31, 0.039, 0.423).rotateZ(0.217 * d).rotateX(0.692),
        -2.586 + d * 0.147,
        0.966,
        0.061,
        0xf5c583,
      )
    }
    const quill = new T.LatheGeometry(
      [
        [0, 0],
        [0.088, 0],
        [0.094, 0.088],
        [0.049, 0.132],
        [0.061, 0.167],
        [0, 0.167],
      ].map(([r, y]) => new T.Vector2(r, y)),
      12,
    )
    put(quill, -2.98, 1.211, -0.11, 0x1675bc, 5)
    put(new T.CylinderGeometry(0.003, 0.007, 0.64, 5).rotateZ(0.39), -3.102, 1.622, -0.11, gold)
    for (let i = 0; i < 14; i++) {
      const a = i * 0.022
      put(
        new T.OctahedronGeometry(1).scale(0.069, 0.024, 0.016).rotateZ(-0.931),
        -3.091 - 0.411 * a,
        1.599 + a,
        -0.11,
        0xe2c588,
      )
    }
  } else {
    // A gilded orrery resting in its yoke.
    const u = 2.779,
      v = -0.039,
      h = 1.349
    column(u, 0.843, v, 0.229, 0.087, bronze, 0.16)
    column(u, 0.976, v, 0.083, 0.32, oak, 0.037)
    put(new T.IcosahedronGeometry(0.198, 2), u, h, v, 0x277cb2, 5)
    for (const [r, w, a, b] of [
      [0.411, 0.022, 0, 0],
      [0.35, 0.014, 0.54, 0.42],
      [0.346, 0.012, -0.671, -0.82],
      [0.294, 0.019, 1.13, 0.91],
      [0.257, 0.011, 1.49, 0.33],
    ]) {
      put(new T.TorusGeometry(r, w, 5, 39).rotateX(a).rotateZ(b), u, h, v, gold)
    }
    for (let i = 0; i < 12; i++) {
      const a = (tau * i) / 12
      gem(u + 0.414 * Math.cos(a), h + 0.414 * Math.sin(a), v, 0.021, 0.036, bronze)
    }
    ring(u, h, v, 0.198, 0.016, bronze, true)
    gem(u, h + 0.472, v, 0.027, 0.064, gold)
    billboard(u, h, v + 0.159, 0.924, 0.941, sky, 0.39)
  }
}

export function whisperRoom() {
  const root = new T.Group()
  let seed = 499
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const time = { value: 0 }
  const uniforms = { time, field: { value: marble(rand) }, glass: { value: nocturne(rand) } }
  const tools = carvings(root, uniforms)
  const air = atmospherics(root, glowMap(), rand, time, { value: 0 })
  const { billboard } = air
  inlay(tools)
  site(root, tools, uniforms, billboard)
  tools.finish()
  for (const s of sides) {
    library(tools, rand, s)
    writingDesk(root, tools, billboard, s, rand)
    tools.finish()
  }
  for (const s of sides) {
    for (let i = 0; i < 8; i++) {
      const h = 0.172 + rand() * 0.28
      billboard(
        s * (0.611 + rand() * 1.516),
        h * 0.441,
        -0.282 - rand() * 1.836,
        2.613,
        h * 1.57,
        0x927eff,
        0.083,
      )
    }
  }
  for (let i = 0; i < 659; i++) {
    const r = 0.014 + 0.052 * rand() ** 3
    billboard(rand() * 8 - 4, rand() * 4, rand() * 5.79 - 2.182, r, r, i % 3 ? 0xffbe7a : sky, 1.46, 2)
  }
  air.finish()
  root.userData.update = (t, reduced) => {
    time.value = reduced ? 0 : t
  }
  root.userData.dispose = () => {
    root.removeFromParent()
    const assets = new Set()
    root.traverse((node) => {
      if (!node.material) return
      assets.add(node.geometry)
      assets.add(node.material)
      if (node.material.map) assets.add(node.material.map)
      for (const u of Object.values(node.material.uniforms ?? {})) if (u.value?.isTexture) assets.add(u.value)
    })
    for (const asset of assets) asset.dispose()
  }
  return root
}
