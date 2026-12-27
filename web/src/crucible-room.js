import * as T from 'three'
import { noiseMap } from './rift-sky.js'
import { glowMap } from './hall-art.js'
import { atmospherics } from './hall-surface.js'
import { night } from './crucible-art-night.js'
import { vessel } from './crucible-art-vessel.js'
import {
  stonework,
  pi,
  tau,
  sides,
  gold,
  brass,
  iron,
  ink,
  jade,
  slate,
  flame,
  ice,
} from './crucible-art-stone.js'

function terrace(root, tools) {
  const { put, box, column, gem, ring } = tools
  column(0, -0.214, 0, 4.633, 0.391, slate, 4.511, 4, 96)
  column(0, -0.037, 0, 3.966, 0.074, 0x444057, 3.939, 4, 96)
  for (const [r, w, c] of [
    [0.612, 0.011, brass],
    [0.673, 0.014, gold],
    [0.738, 0.007, brass],
    [1.197, 0.01, brass],
    [1.354, 0.014, gold],
    [1.435, 0.029, iron],
    [1.552, 0.008, gold],
    [1.846, 0.021, brass],
    [1.916, 0.011, gold],
    [2.019, 0.044, iron],
    [2.124, 0.016, gold],
    [2.297, 0.021, brass],
    [3.166, 0.021, iron],
    [3.273, 0.014, gold],
    [3.652, 0.018, brass],
    [3.874, 0.037, iron],
    [4.022, 0.052, brass],
    [4.46, 0.046, gold],
  ])
    ring(0, 0.001, 0, r, w, c, true, undefined, 96)
  for (let i = 0; i < 96; i++) {
    const a = (tau * i) / 96,
      u = Math.sin(a),
      v = Math.cos(a)
    for (const r of [1.284, 2.218]) {
      box(u * r, 0.005, v * r, 0.013, 0.008, i % 4 ? 0.081 : 0.126, brass, a)
    }
    if (i % 4 === 0) {
      gem(1.472 * u, 0.014, 1.472 * v, 0.039, 0.037, ice, 3)
      put(
        new T.OctahedronGeometry(1).scale(0.052, 0.009, 0.234).rotateY(a),
        u * 0.971,
        0.009,
        v * 0.971,
        gold,
      )
      box(2.694 * u, 0.006, 2.694 * v, 0.024, 0.009, 0.793, brass, a)
      box(2.763 * u, 0.012, 2.763 * v, 0.138, 0.014, 0.138, gold, a + pi / 4)
      box(2.763 * u, 0.021, 2.763 * v, 0.092, 0.014, 0.092, jade, a + pi / 4)
    }
    for (const s of sides) box(u * 1.704, 0.006, v * 1.704, 0.011, 0.008, 0.256, brass, a + s * 0.436)
  }
  tools.finish(root)
}

function bastion(tools, billboard, s) {
  const { column, box, gem, ring, curve, put, rod } = tools
  // A pair of heraldic stone wyrms watches over the horizon.
  const x = s * 2.821,
    z = -1.318
  for (const [r, h, y, c, top] of [
    [0.629, 0.114, 0.057, iron, 0.629],
    [0.598, 0.067, 0.145, brass, 0.522],
    [0.538, 0.334, 0.347, slate, 0.463],
    [0.531, 0.079, 0.541, brass, 0.528],
    [0.566, 0.093, 0.611, iron, 0.544],
  ])
    column(x, y, z, r, h, c, top, undefined, 8)
  for (let i = 0; i < 8; i++) {
    const a = ((i + 0.5) * pi) / 4
    gem(x + Math.sin(a) * 0.477, 0.353, z + Math.cos(a) * 0.477, 0.051, 0.157, brass)
  }
  const pos = (u, h, d) => [x + s * u, h, z + d]
  function mass(u, h, d, r, t, v, c, slope = 0) {
    put(new T.IcosahedronGeometry(1, 1).scale(r, t, v).rotateZ(s * slope), ...pos(u, h, d), c)
  }
  mass(-0.04, 0.952, 0.036, 0.473, 0.522, 0.433, slate)
  mass(-0.126, 1.337, 0.076, 0.368, 0.579, 0.378, slate, 0.26)
  // Scutes run down the neck and taper into the plinth.
  for (let i = 0; i < 6; i++) {
    const h = 0.779 + i * 0.129
    mass(-0.081 - i * 0.034, h, 0.386, 0.26 - i * 0.012, 0.127, 0.089, iron, 0.083)
    for (const dir of sides) {
      const u = -0.13 - 0.021 * i + dir * (0.317 - 0.019 * i)
      rod(pos(u, h, 0.19), pos(u + 0.114, h + 0.19, 0.273), 0.081, 0.018, brass)
    }
    rod(pos(0.371 - 0.042 * i, h, 0.044), pos(0.532 - 0.025 * i, h + 0.233, 0.096), 0.092, 0.006, slate)
  }
  mass(-0.382, 1.689, 0.141, 0.403, 0.329, 0.367, slate, 0.24)
  mass(-0.728, 1.536, 0.281, 0.369, 0.171, 0.221, slate, 0.337)
  mass(-0.727, 1.426, 0.294, 0.311, 0.097, 0.192, iron, 0.309)
  mass(-0.976, 1.498, 0.391, 0.061, 0.061, 0.044, ink)
  for (let j = 0; j < 4; j++) {
    const u = -0.928 + j * 0.103
    rod(pos(u, 1.448 + j * 0.028, 0.467), pos(u - 0.016, 1.364 + j * 0.025, 0.475), 0.026, 0.004, gold, 1, 6)
  }
  for (const d of sides) {
    const v = 0.161 + d * 0.201
    curve(
      [
        pos(-0.303, 1.859, v),
        pos(-0.066, 2.042, v),
        pos(0.137, 2.129, v - 0.037),
        pos(0.267, 2.281, v - 0.089),
      ],
      0.071,
      brass,
    )
    rod(pos(0.221, 2.216, v - 0.06), pos(0.427, 2.59, v - 0.226), 0.093, 0.002, gold)
    rod(pos(-0.487, 1.889, v), pos(-0.313, 2.177, v), 0.094, 0.008, slate)
    rod(pos(-0.268, 1.61, v + 0.07), pos(0.224, 1.941, v + 0.12), 0.173, 0.005, slate)
  }
  for (const [u, h, d, r, c, k] of [
    [-0.556, 1.73, 0.433, 0.121, ink, 0],
    [-0.568, 1.733, 0.469, 0.074, 0x6dffe4, 3],
  ]) {
    put(new T.OctahedronGeometry(1).scale(r, 0.057, 0.044).rotateZ(-s * 0.32), ...pos(u, h, d), c, k)
  }
  rod(pos(-0.729, 1.759, 0.39), pos(-0.157, 1.977, 0.487), 0.056, 0.018, brass)
  billboard(...pos(-0.57, 1.731, 0.501), 0.55, 0.47, 0x3cffe2, 0.381)
  for (let i = 0; i < 4; i++) gem(...pos(-0.128 + 0.124 * i, 1.67 - 0.047 * i, 0.417), 0.044, 0.088, brass)
  // Two partial meridians, their brass settings and the suspended star.
  for (const [r, w, c] of [
    [3.744, 0.109, iron],
    [3.598, 0.031, gold],
    [3.939, 0.027, brass],
  ]) {
    const path = []
    for (let i = 0; i <= 24; i++) {
      const a = (i * pi) / 48
      path.push([s * Math.cos(a) * r, 0.216 + Math.sin(a) * r, -1.882])
    }
    curve(path, w, c, undefined, 32)
  }
  for (let i = 0; i < 23; i++) {
    const a = ((i + 0.5) * pi) / 48
    const u = s * 3.756 * Math.cos(a),
      y = 0.216 + 3.756 * Math.sin(a)
    put(new T.BoxGeometry(0.251, 0.038, 0.06).rotateZ(s * a), u, y, -1.747, gold)
    if (i % 3 === 0) gem(u, y, -1.706, 0.039, 0.068, ice, 3)
  }
  for (const r of [0.134, 0.166]) ring(s * 3.481, 2.371, -1.62, r, 0.013, brass)
  column(s * 3.481, 2.874, -1.62, 0.011, 0.677, brass)
  const anchor = [s * 3.481, 3.198, -1.62]
  curve([[s * 2.317, 3.112, -1.853], [s * 3.102, 3.339, -1.721], anchor], 0.032, brass)
  curve(
    [[s * 2.563, 2.843, -1.846], [s * 2.869, 3.129, -1.734], [s * 3.19, 3.003, -1.66], anchor],
    0.016,
    gold,
  )
  gem(...anchor, 0.061, 0.118, gold)
  gem(s * 3.481, 3.248, -1.62, 0.044, 0.086, ice, 3)
  gem(s * 3.481, 2.381, -1.62, 0.061, 0.117, 0xffdb94, 3)
  billboard(s * 3.481, 2.381, -1.592, 0.941, 1.024, flame, 0.41, 1)
  box(s * 3.69, 0.097, -1.874, 0.568, 0.194, 0.61, slate)
}

function pyre(tools, billboard, x, y, z, r) {
  const { column, gem, ring } = tools
  column(x, 0.093, z, r * 1.26, 0.186, iron, r * 1.106, 1, 8)
  column(x, y * 0.49, z, r * 0.656, y * 0.877, slate, r * 0.484, 0, 8)
  for (const h of [0.171, 0.283, y * 0.52, y * 0.761]) {
    column(x, h, z, r * 0.847, 0.082, brass, r * 0.872, 1, 8)
    column(x, h + 0.044, z, r * 0.884, 0.019, gold, r * 0.864, 1, 8)
  }
  column(x, y - r * 0.384, z, r * 0.533, 0.773 * r, brass, r * 1.11)
  column(x, y, z, r * 1.104, 0.106 * r, iron)
  ring(x, y + 0.046, z, r * 1.116, r * 0.082, gold, true)
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4
    const u = x + Math.sin(a) * r,
      v = z + Math.cos(a) * r
    gem(u, y + 0.041, v, r * 0.107, r * 0.467, brass)
    gem(
      x + 0.43 * (u - x),
      y + 0.149,
      z + 0.43 * (v - z),
      r * 0.26,
      r * (0.733 + 0.17 * Math.sin(i * 3.22)),
      flame,
      3,
    )
  }
  billboard(x, y + r * 0.958, z, r * 1.89, r * 3.21, 0xffdc89, 2.13, 4)
  billboard(x, y + r * 0.78, z, r * 4.68, r * 5.326, flame, 0.854, 1)
  billboard(x, y + r * 0.96, z, r * 9.714, r * 9.739, flame, 0.296, 1)
}

function citadel(tools, rand, x, z, h, scale) {
  const { column, box } = tools
  function tower(u, v, top, r) {
    column(u, (top - 6) / 2, v, r * 1.16, top + 6, ink, r, 5, 8)
    column(u, top, v, r * 1.19, 0.44 * r, ink, r * 1.27, 5, 8)
    column(u, top + r * 1.96, v, r * 1.28, 3.88 * r, ink, 0.019, 5, 8)
    column(u, top + r * 4.32, v, r * 0.085, 1.86 * r, ink, 0.006, 5, 5)
    for (let j = 0; j < 4; j++) {
      const y = top - r * (1.304 + j * 1.458)
      for (let i = -1; i <= 1; i++) {
        if (rand() < 0.38) continue
        box(
          u + i * r * 0.46,
          y,
          v + r * 1.016,
          r * 0.114,
          r * 0.46,
          0.027,
          rand() < 0.61 ? 0xffb668 : 0x9cebff,
          0,
          6,
        )
      }
    }
  }
  tower(x, z, h, 0.392 * scale)
  for (const dir of sides)
    for (let i = 0; i < 5; i++) {
      tower(
        x + dir * scale * (0.428 + i * 0.316),
        z + rand() * 0.84,
        h - scale * (0.438 + rand() * 1.724),
        scale * (0.126 + 0.161 * rand()),
      )
    }
}

export function crucibleRoom(withVessel = true) {
  const root = new T.Group()
  let seed = 441133
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const time = { value: 0 }
  const uniforms = { time, clouds: { value: noiseMap(rand) } }
  const tools = stonework(uniforms)
  const air = atmospherics(root, glowMap(), rand, time, { value: 0 })
  const { billboard } = air
  night(root, uniforms, billboard, rand)
  terrace(root, tools)
  for (const s of sides) {
    bastion(tools, billboard, s)
    pyre(tools, billboard, s * 2.27, 1.018, 0.41, 0.243)
    for (let i = 0; i < 42; i++) {
      const radius = 0.011 + rand() ** 2 * 0.037
      billboard(
        s * 2.27 + (rand() - 0.5) * 0.38,
        1.14 + rand() ** 2 * 0.644,
        0.453,
        radius,
        radius,
        flame,
        1.58,
        1,
      )
    }
    tools.finish(root)
  }
  for (const args of [
    [-4.371, -9.873, 0.806, 1.19],
    [5.824, -10.711, 0.198, 0.893],
    [-1.533, -14.327, -0.237, 0.734],
    [1.81, -12.84, -0.713, 0.827],
  ]) {
    citadel(tools, rand, ...args)
  }
  tools.finish(root)
  const bowl = withVessel ? vessel(tools) : new T.Group()
  root.add(bowl)
  for (let i = 0; i < 336; i++) {
    const s = 0.021 + 0.046 * rand() ** 3
    billboard(rand() * 11 - 5.5, rand() * 5, rand() * 8 - 6, s, s, i % 3 ? 0xffc778 : 0x96edff, 0.923, 2)
  }
  air.finish()
  root.userData.bowl = bowl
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
      for (const u of Object.values(node.material.uniforms ?? {})) if (u.value?.isTexture) assets.add(u.value)
    })
    for (const asset of assets) asset.dispose()
  }
  return root
}
