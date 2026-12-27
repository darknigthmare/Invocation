import * as T from 'three'
import { casting } from './metalwork.js'
import { glowMap } from './hall-art.js'
import { carved } from './engraving.js'
import { basin, horizon } from './confluence-basin.js'
import { shoalPass } from './moonrays.js'

const { PI, cos, sin } = Math
const TAU = 2 * PI
const glow = (hex, value) => new T.MeshBasicMaterial({ color: new T.Color(hex).multiplyScalar(value) })

// A flooded court built around an old astrolabe. All moving parts remain
// outside the decorated floor. The two sides of the path have distinct lamps.
export function court(scene) {
  let state = 318201
  const rand = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const standard = (color, roughness, metalness = 0) =>
    new T.MeshStandardMaterial({ color, roughness, metalness })
  const time = { value: 0 }
  scene.fog = new T.FogExp2(0x5898ac, 0.031)
  scene.background = new T.Color(0x16416c)
  const sky = new T.HemisphereLight(0xfff1de, 0x356286, 1.35)
  const sun = new T.DirectionalLight(0xffddb4, 3.4)
  sun.position.set(-5.4, 9.52, 4.7)
  sun.castShadow = true
  sun.shadow.mapSize.set(1536, 1536)
  sun.shadow.bias = -0.0002
  sun.shadow.normalBias = 0.018
  Object.assign(sun.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8, near: 0.1, far: 27 })
  sun.shadow.camera.updateProjectionMatrix()
  const moon = new T.DirectionalLight(0x7ceeff, 4.9)
  moon.position.set(1, 3.2, -6.2)
  const edge = new T.PointLight(0xff8731, 48, 13)
  edge.position.set(4.5, 2.1, 2.6)
  scene.add(sky, sun, sun.target, moon, edge)
  horizon(scene, time, rand)
  basin(scene, time)
  const rays = shoalPass(scene, time)

  const bronze = carved('brass', 149)
  const marble = carved('basalt', 259)
  const gold = standard(0xffca71, 0.24, 0.64)
  const teal = standard(0x16363e, 0.36, 0.38)
  const buds = standard(0xe5685f, 0.52)
  const leaves = standard(0x166861, 0.58)
  const dawn = glow(0xff9a37, 2.85),
    pearl = glow(0x69edff, 2.14)
  const { put, finish } = casting(scene, {
    needle: () => new T.ConeGeometry(0.5, 1, 10),
    bead: () => new T.SphereGeometry(0.5, 12, 8),
    arc: () => new T.TorusGeometry(1, 0.052, 8, 48, PI),
    petal: () => new T.IcosahedronGeometry(0.5, 0),
    wire: () => new T.TorusGeometry(1, 0.006, 5, 96),
    lip: () => new T.TorusGeometry(1, 0.0024, 4, 125),
  })
  const glowTex = glowMap()
  const plumes = [0xff993c, 0x6efaff].map(
    (color) =>
      new T.SpriteMaterial({
        color,
        map: glowTex,
        transparent: true,
        opacity: 0.59,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
  )
  function lamp(x, y, z, scale, c) {
    const sprite = new T.Sprite(plumes[c])
    sprite.position.set(x, y, z)
    sprite.scale.setScalar(scale * 2.7)
    scene.add(sprite)
    put('bead', c ? pearl : dawn, x, y, z, 0.22 * scale, 0.32 * scale, 0.22 * scale)
    for (const s of [-1, 1]) {
      put('rib', bronze, x, y + s * 0.168 * scale, z, 0.28 * scale, 0.07 * scale, 0.28 * scale)
      put(
        'needle',
        gold,
        x,
        y + s * 0.263 * scale,
        z,
        0.233 * scale,
        0.158 * scale,
        0.233 * scale,
        s < 0 ? PI : 0,
      )
    }
    for (let j = 0; j < 4; j++)
      put(
        'rib',
        gold,
        x + 0.123 * scale * cos((j * PI) / 2),
        y,
        z + 0.123 * scale * sin((j * PI) / 2),
        0.016 * scale,
        0.32 * scale,
        0.016 * scale,
      )
  }
  // Compass rose and tide tables, laid as brass inlays in the slate.
  for (const r of [0.88, 1.15, 1.28, 1.35, 3.21, 3.38, 4.75, 4.824, 5.63, 5.71, 6.12, 6.24, 6.32])
    put(r < 3 ? 'wire' : 'lip', r === 1.28 || r === 5.71 ? pearl : bronze, 0, 0.002, 0, r, r, r, PI / 2)
  for (let i = 0; i < 96; i++) {
    const a = (TAU * i) / 96,
      x = sin(a),
      z = cos(a)
    const major = i % 6 === 0
    put(
      'pin',
      major ? gold : bronze,
      x * 5.95,
      0.002,
      z * 5.95,
      major ? 0.18 : 0.043,
      0.027,
      major ? 0.47 : 0.19,
      0,
      a,
    )
    if (i % 3 === 0) {
      put('pin', i % 6 ? bronze : gold, x * 3.93, 0.004, z * 3.93, 0.14, 0.012, i % 6 ? 0.69 : 1.04, 0, a)
      put('pin', i % 6 ? bronze : pearl, x * 3.3, 0.005, z * 3.3, 0.096, 0.014, 0.123, 0, a)
      put('pin', gold, x * 0.38, 0.006, z * 0.38, 0.092, 0.008, i % 6 ? 0.57 : 1.01, 0, a)
      put('wire', bronze, x * 2.22, 0.004, z * 2.22, 0.183, 0.864, 0.74, PI / 2, 0, -a)
    }
  }
  // The low circular parapet is interrupted where the two paths land.
  for (let i = -6; i <= 6; i++) {
    const a = i * 0.217
    const x = 6.9 * sin(a),
      z = -6.9 * cos(a)
    put('rib', teal, x, 0.16, z, 0.57, 0.98, 0.57)
    put('rib', bronze, x, 0.63, z, 0.58, 0.087, 0.58)
    if (i % 2 === 0) lamp(x, 0.99, z, 1.04, i % 4 === 0 ? 1 : 0)
    else put('pin', gold, x, 0.86, z, 0.31, 0.52, 0.31)
    if (i === 6) continue
    const b = a + 0.1085
    for (const y of [0.23, 0.53])
      put('box', y > 0.4 ? bronze : marble, 6.85 * sin(b), y, -6.85 * cos(b), 1.53, 0.1, 0.18, 0, -b)
  }
  // Twin graduated brass arcs, facing over the lake.
  for (const r of [4.52, 4.64, 4.77, 5.09, 5.37, 5.51])
    put('wire', r === 4.64 ? pearl : bronze, 0, 2.31, -11.2, r, r, r)
  for (let i = 0; i < 150; i++) {
    const a = (i * TAU) / 150
    const mark = i % 5 === 0
    put(
      'pin',
      mark ? gold : bronze,
      5.05 * sin(a),
      2.31 + 5.05 * cos(a),
      -11.14,
      mark ? 0.149 : 0.066,
      mark ? 0.66 : 0.29,
      0.104,
      0,
      0,
      -a,
    )
    if (i % 15 === 0) {
      put('pin', pearl, 4.76 * sin(a), 2.31 + 4.76 * cos(a), -11.06, 0.22, 0.52, 0.17, 0, 0, -a)
      put('pin', gold, 5.62 * sin(a), 2.31 + 5.62 * cos(a), -11.14, 0.42, 1.04, 0.21, 0, 0, -a)
    }
  }
  // Flowering vines cast broken shadows along the piers.
  function vine(x, y, z, length) {
    const turns = 1 + rand()
    const count = Math.floor(length * 9)
    let dx = 0,
      dz = 0
    for (let i = 0; i < count; i++) {
      const u = i / count,
        r = turns * u * TAU
      dx += 0.037 * sin(r)
      dz += 0.022 * cos(r * 1.53)
      const s = 0.48 + 0.59 * (1 - u)
      put('rib', teal, x + dx, y - u * length, z + dz, 0.032, 0.141, 0.032)
      put(
        'petal',
        i % 3 === 0 ? buds : leaves,
        x + dx + 0.137 * sin(3 * r),
        y - u * length + 0.047,
        z + dz + 0.127 * cos(3 * r),
        0.178 * s,
        0.49 * s,
        0.076 * s,
        0.34,
        r * 3,
        1.31,
      )
    }
    for (let i = 0; i < 5; i++) {
      const a = (TAU * i) / 5
      put(
        'petal',
        buds,
        x + dx + 0.085 * sin(a),
        y - length,
        z + dz + 0.085 * cos(a),
        0.128,
        0.33,
        0.13,
        0.34,
        a,
        0.21,
      )
    }
    put('bead', dawn, x + dx, y - length - 0.143, z + dz, 0.098, 0.128, 0.098)
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const x = (5.86 + 4.62 * i) * s
      const z = -10.64 + 0.35 * i
      const h = 7.21 + 0.46 * cos(i * 4.4)
      put('baluster', marble, x, h * 0.5 - 0.51, z, 2.95, h + 1.02, 2.95)
      for (const y of [0.6, 0.76, 1.4, h - 0.62, h - 0.36, h]) {
        put('rib', bronze, x, y, z, y < 2 ? 2.54 : 2.99, 0.148, y < 2 ? 2.54 : 2.99)
      }
      put('rib', teal, x, h + 0.19, z, 3.55, 0.29, 3.55)
      put('needle', marble, x, h + 1.76, z, 2.99, 3.1, 2.99)
      put('pin', gold, x, h + 3.46, z, 0.3, 0.86, 0.3)
      for (const off of [-1, 1]) {
        put('box', gold, x + 0.69 * off, h * 0.54, z + 0.57, 0.061, h - 0.53, 0.11)
        put('box', pearl, x + 0.69 * off, h * 0.54, z + 0.64, 0.025, h - 0.73, 0.07)
      }
      if (i > 2) continue
      for (const r of [2.28, 2.53]) {
        put('arc', r === 2.28 ? bronze : marble, x + s * 2.31, h - 2.42, z, r, 2.77, 0.68)
      }
      for (let n = 0; n < 10; n++) {
        const d = (rand() - 0.5) * 3.94
        vine(x + d, h + 0.23, z + 1 + rand() * 0.63, 0.68 + rand() * 2.49)
      }
      lamp(x - 0.03, h * 0.51, z + 1.36, 1.95, 0)
      for (const sign of [-1, 1]) {
        const x0 = x + 0.48 * sign
        const length = h * (0.61 + rand() * 0.21)
        put('rib', gold, x0, h - length / 2, z + 1.31, 0.026, length, 0.026)
        lamp(x0, h - length, z + 1.31, 0.81, 1)
      }
    }
    // Stepping stones of the far causeway.
    for (let i = 0; i < 17; i++) {
      const x = s * (2.45 + i * 1.69),
        z = -18.7 + sin(i + 2)
      const height = (0.18 + rand() ** 3 * 2.4) * Math.min(1, i * 0.16)
      put('rib', marble, x, height / 2 - 0.35, z, 1.4, height + 0.7, 1.4)
      if (i % 3 === 0) lamp(x, height + 0.4, z, 0.94, 0)
    }
    for (let i = 0; i < 36; i++) {
      const a = rand() * 2.51 + 0.23
      const r = 7.5 + rand() * 4.1
      const x = sin(a) * r * s,
        z = -cos(a) * r
      const size = 0.2 + 0.42 * rand()
      for (let n = 0; n < 5; n++) {
        const k = (n * TAU) / 5
        put(
          'petal',
          buds,
          x + 0.15 * size * sin(k),
          0.074 * size,
          z + 0.15 * size * cos(k),
          size * 0.27,
          size * 0.73,
          size * 0.31,
          1.01,
          k,
          0.1,
        )
      }
      put('bead', dawn, x, 0.14 * size, z, 0.22 * size, 0.25 * size, 0.22 * size)
    }
  }
  finish()
  const points = []
  for (let i = 0; i < 1550; i++) points.push(rand() * 24 - 12, rand() * 8, rand() * 19 - 14)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const stars = new T.Points(
    geo,
    new T.PointsMaterial({
      color: new T.Color(1.7, 0.904, 0.35),
      transparent: true,
      opacity: 0.81,
      depthWrite: false,
      blending: T.AdditiveBlending,
      map: glowTex,
      size: 0.092,
    }),
  )
  scene.add(stars)
  return {
    update(t, u, poses, reverse) {
      time.value = t
      rays(poses, u, reverse)
      stars.position.set(0.13 * sin(t * 0.4), 0.15 * cos(t * 0.81), 0.24 * sin(t * 0.32))
    },
    dispose() {
      sun.shadow.dispose()
      const items = new Set()
      scene.traverse((n) => {
        if (n.isInstancedMesh) n.dispose()
        if (n.geometry && !n.isSprite) items.add(n.geometry)
        if (n.material) items.add(n.material)
      })
      for (const item of items) item.dispose()
      glowTex.dispose()
      scene.clear()
    },
  }
}
