import * as T from 'three'
import { carved } from './engraving.js'
import { glowMap, lancet, rose } from './hall-art.js'
import { halfDoor, doorZ } from './airlock-rules.js'

const { PI, sin, cos } = Math
const TAU = 2 * PI
const sides = [-1, 1]
const bright = (color, intensity = 1) =>
  new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(intensity) })

// Every station shares the same rails and keystones. Keep the two moving
// leaves separate from the fixed jambs, the carriage and the hall.
function casting(root) {
  const pool = new Map()
  const dummy = new T.Object3D()
  const shapes = {
    box: () => new T.BoxGeometry(),
    rib: () => new T.CylinderGeometry(0.5, 0.5, 1, 16),
    pin: () => new T.OctahedronGeometry(0.5),
    circ: () => new T.TorusGeometry(1, 0.018, 6, 64),
    baluster: () =>
      new T.LatheGeometry(
        [
          [0.42, 0],
          [0.44, 0.05],
          [0.45, 0.08],
          [0.38, 0.14],
          [0.33, 0.15],
          [0.3, 0.24],
          [0.31, 0.27],
          [0.21, 0.68],
          [0.25, 0.78],
          [0.36, 0.91],
          [0.44, 0.93],
          [0.44, 1],
        ].map(([x, y]) => new T.Vector2(x, y - 0.5)),
        12,
      ),
  }
  function put(shape, m, x, y, z, w, h, d, rx = 0, ry = 0, rz = 0) {
    dummy.position.set(x, y, z)
    dummy.scale.set(w, h, d)
    dummy.rotation.set(rx, ry, rz)
    dummy.updateMatrix()
    const key = shape + m.id
    if (!pool.has(key)) pool.set(key, { shape, m, matrices: [] })
    pool.get(key).matrices.push(dummy.matrix.clone())
  }
  function finish() {
    for (const { shape, m, matrices } of pool.values()) {
      const batch = new T.InstancedMesh(shapes[shape](), m, matrices.length)
      batch.castShadow = batch.receiveShadow = m.isMeshStandardMaterial === true
      matrices.forEach((v, i) => batch.setMatrixAt(i, v))
      root.add(batch)
    }
  }
  return { put, finish }
}
function panel(root, mat, x, y, z, w, h, yaw = 0) {
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h), mat)
  mesh.position.set(x, y, z)
  mesh.rotation.y = yaw
  root.add(mesh)
  return mesh
}

export function foundry(scene) {
  let seed = 68443
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const stone = carved('basalt', 23)
  const bronze = carved('brass', 142)
  const gold = new T.MeshStandardMaterial({ color: 0xe9aa53, roughness: 0.245, metalness: 0.64 })
  const iron = new T.MeshStandardMaterial({ color: 0x14283b, roughness: 0.34, metalness: 0.68 })
  const amber = bright(0xff9f40, 2.1),
    frost = bright(0x71e0ee, 1.66)
  const night = bright(0x07141e),
    smoke = glowMap()
  const pane = new T.MeshBasicMaterial({
    map: lancet(),
    color: new T.Color(1.7, 1.45, 1.16),
    alphaTest: 0.5,
    side: T.DoubleSide,
  })
  const dial = new T.MeshBasicMaterial({
    map: rose(rand),
    color: new T.Color(0.82, 1.6, 2.2),
    alphaTest: 0.5,
    side: T.DoubleSide,
  })
  const lanterns = sides.map(
    (s) =>
      new T.SpriteMaterial({
        map: smoke,
        color: s < 0 ? 0xff9958 : 0x7debff,
        transparent: true,
        opacity: 0.44,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
  )
  function glow(root, x, y, z, c, size) {
    const sprite = new T.Sprite(lanterns[c])
    sprite.position.set(x, y, z)
    sprite.scale.setScalar(size)
    root.add(sprite)
  }
  const ambient = new T.HemisphereLight(0xfff6f0, 0x453359, 1.29)
  const sun = new T.DirectionalLight(0xffdfa0, 2.6)
  sun.castShadow = true
  sun.shadow.mapSize.set(1536, 1536)
  Object.assign(sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 0.1, far: 32 })
  sun.shadow.normalBias = 0.023
  sun.shadow.bias = -0.0002
  const sky = new T.DirectionalLight(0x8dd8ff, 3.8)
  sky.position.set(-5.4, 4.23, 1.5)
  scene.add(ambient, sun, sun.target, sky)
  scene.background = new T.Color(0x09233c)
  scene.fog = new T.FogExp2(0x16415b, 0.043)
  const { put, finish } = casting(scene)
  for (let i = -16; i <= 16; i++) {
    for (let s = -4; s <= 4; s++) put('box', stone, s * 1.72, -0.13, i * 1.2, 1.711, 0.24, 1.19)
    for (const sign of sides) {
      put('box', iron, sign * 1.23, 0.009, i * 1.2, 0.33, 0.041, 1.2)
      put('box', bronze, sign * 1.23, 0.036, i * 1.2, 0.18, 0.042, 1.188)
      put('box', frost, sign * 1.02, 0.022, i * 1.2, 0.017, 0.024, 0.98)
      put('box', gold, sign * 2.7, 0.015, i * 1.2, 0.022, 0.03, 1.198)
      put('pin', bronze, sign * 2.42, 0.012, i * 1.2, 0.25, 0.04, 0.47)
      put('pin', amber, sign * 0.91, 0.014, i * 1.2, 0.076, 0.056, 0.17)
    }
  }
  for (const s of sides) {
    put('box', stone, 7.15 * s, 4.65, 0, 0.37, 9.3, 36)
    put('box', bronze, s * 6.92, 0.36, 0, 0.26, 0.21, 36)
    put('box', iron, s * 6.88, 0.18, 0, 0.35, 0.32, 36)
    for (let j = -5; j <= 5; j++) {
      const z = 3.2 * j
      put('baluster', stone, 6.53 * s, 3.46, z, 1.24, 6.92, 1.24)
      for (const y of [0.5, 1.14, 1.31, 5.75, 6.18, 6.47]) {
        put('rib', bronze, 6.53 * s, y, z, 1.065, 0.077, 1.065)
      }
      put('rib', bronze, s * 6, 1, z, 0.16, 2, 0.16)
      put('pin', gold, s * 6, 2.05, z, 0.46, 1, 0.46)
      put('pin', amber, s * 6, 2.45, z, 0.17, 0.48, 0.17)
      glow(scene, s * 6, 2.48, z, 0, 1.84)
      for (const side of sides) {
        panel(scene, pane, 6.95 * s, 3.78, z + side * 0.88, 0.99, 5.94, (-s * PI) / 2)
        put('box', bronze, 6.87 * s, 3.62, z + side * 1.44, 0.108, 6.37, 0.065)
      }
      // Ribbed vault spanning the nave.
      for (let i = 0; i < 10; i++) {
        const a = ((i + 0.5) * PI) / 20
        put(
          'box',
          i % 3 === 0 ? bronze : iron,
          6.55 * s * cos(a),
          6.34 + 5.25 * sin(a),
          z,
          0.34,
          1.08,
          0.295,
          0,
          0,
          s * Math.atan2(6.55 * sin(a), 5.25 * cos(a)),
        )
      }
    }
    const end = s * 17.6
    put('box', stone, 0, 5, end, 14.2, 10.6, 0.65)
    const window = end - s * 0.35
    panel(scene, dial, 0, 4.52, window, 7.34, 7.34, s < 0 ? 0 : PI)
    for (const r of [3.51, 3.77, 3.84, 4.16]) put('circ', bronze, 0, 4.52, window, r, r, r)
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * TAU
      put('pin', gold, 4.06 * sin(a), 4.52 + 4.06 * cos(a), window, 0.28, 0.84, 0.27, 0, 0, -a)
    }
    glow(scene, 0, 4.52, window - s * 0.27, 1, 10.4)
  }
  put('box', night, 0, 11.86, 0, 18, 0.17, 36)
  const doors = doorZ.map((z, i) => {
    const cold = i === 1
    const light = bright(cold ? 0x43f2ff : 0xff974b, 2.3)
    const panels = []
    for (const s of sides) {
      // The glass slides behind the heavy cast cheeks. Visible and tested
      // bounds are the same on both sides of the bulkhead.
      put('box', stone, s * 5.25, 2.9, z, 4.18, 5.81, 0.59)
      for (const face of sides) {
        const dz = z + face * 0.38
        put('baluster', iron, s * 3.43, 2.87, dz, 1.1, 5.74, 1.1)
        for (const y of [0.37, 0.83, 1.19, 3.92, 4.47, 5.04]) {
          put('rib', bronze, s * 3.43, y, dz, 1.02, 0.074, 1.02)
        }
        put('box', gold, s * 2.96, 2.83, dz, 0.146, 5.56, 0.14)
        put('box', light, s * 2.91, 2.62, dz + face * 0.112, 0.047, 5.24, 0.04)
        for (let n = 0; n < 3; n++)
          put('pin', n === 1 ? light : gold, s * 3.45, 2.49 + n * 0.44, dz + face * 0.5, 0.21, 0.51, 0.22)
        panel(scene, pane, s * 4.68, 2.97, dz, 1.22, 4.72)
        glow(scene, s * 3.45, 2.94, dz + face * 0.6, i, 2.34)
      }
      const root = new T.Group()
      root.position.z = z
      scene.add(root)
      const board = casting(root)
      const door = board.put
      door('box', iron, s * 1.491, 2.75, 0, 2.98, 5.5, 0.19)
      for (const face of sides) {
        for (let j = 0; j < 7; j++) {
          door('box', j % 2 ? stone : bronze, s * (0.259 + 0.403 * j), 2.72, face * 0.107, 0.358, 5.29, 0.039)
          door('box', iron, s * (0.259 + 0.403 * j), 2.72, face * 0.128, 0.31, 5.24, 0.037)
        }
        for (const y of [0.24, 0.49, 4.99, 5.18])
          door('box', bronze, s * 1.46, y, face * 0.141, 2.92, 0.105, 0.1)
        door('box', gold, s * 0.088, 2.75, face * 0.131, 0.152, 5.47, 0.128)
        door('box', light, s * 0.179, 2.75, face * 0.162, 0.028, 5.2, 0.05)
        for (let j = 0; j < 13; j++) {
          const a = ((j - 6) * PI) / 14
          const x = s * 1.87 * cos(a),
            y = 2.74 + 1.87 * sin(a)
          door('pin', bronze, x, y, 0.177 * face, 0.923, 0.16, 0.08, 0, 0, a * s)
          door('pin', light, x, y, 0.225 * face, 0.273, 0.062, 0.025, 0, 0, a * s)
        }
        for (let j = 0; j < 7; j++) {
          const a = ((j - 3) * PI) / 8
          door(
            'pin',
            gold,
            s * 0.88 * cos(a),
            2.74 + 0.88 * sin(a),
            0.173 * face,
            0.67,
            0.193,
            0.112,
            0,
            0,
            a * s,
          )
        }
        for (const r of [0.49, 1.41, 1.48, 2.42]) {
          const arc = new T.Mesh(new T.TorusGeometry(r, 0.037, 6, 38, PI - 0.18), bronze)
          arc.position.set(0, 2.74, 0.184 * face)
          arc.rotation.z = s > 0 ? -PI * 0.5 + 0.09 : PI * 0.5 + 0.09
          root.add(arc)
        }
      }
      board.finish()
      panels.push({ root, s })
    }
    put('box', stone, 0, 7.56, z, 14.1, 4.42, 0.54)
    put('box', bronze, 0, 5.54, z, 7.94, 0.39, 0.86)
    for (const side of sides) {
      put('circ', bronze, 0, 6.73, z + side * 0.37, 1.19, 1.19, 1.19)
      panel(scene, dial, 0, 6.73, z + side * 0.39, 2.25, 2.25)
      put('box', light, 0, 5.46, z + side * 0.46, 6.91, 0.039, 0.042)
    }
    return { panels, light }
  })
  finish()
  const sled = new T.Group()
  scene.add(sled)
  const deck = casting(sled)
  deck.put('rib', iron, 0, 0.136, 0, 3.9, 0.186, 3.9)
  deck.put('rib', stone, 0, 0.221, 0, 3.62, 0.08, 3.62)
  for (const r of [1.01, 1.67, 1.78, 1.94])
    deck.put('circ', r === 1.78 ? frost : bronze, 0, 0.25, 0, r, r, r, PI / 2)
  for (let i = 0; i < 64; i++) {
    const a = (TAU * i) / 64
    deck.put(
      'pin',
      i % 4 ? gold : frost,
      1.58 * sin(a),
      0.257,
      1.58 * cos(a),
      0.079,
      0.042,
      i % 4 ? 0.135 : 0.28,
      0,
      a,
    )
  }
  deck.finish()
  const lamp = new T.PointLight(0xff8735, 8, 7.6, 1.95)
  lamp.position.set(1.6, 1.19, 1.12)
  sled.add(lamp)
  const dust = new T.BufferGeometry()
  const coords = []
  for (let i = 0; i < 1950; i++) coords.push(12 * rand() - 6, rand() * 8.5, 35 * rand() - 17.5)
  dust.setAttribute('position', new T.Float32BufferAttribute(coords, 3))
  const motes = new T.Points(
    dust,
    new T.PointsMaterial({
      color: 0xffd49f,
      size: 0.083,
      map: smoke,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      opacity: 0.69,
    }),
  )
  scene.add(motes)
  return {
    update({ z, gates, turn }, time) {
      for (const [i, { light, panels }] of doors.entries()) {
        for (const { root, s } of panels) root.position.x = s * halfDoor * gates[i]
        light.color.set(gates[i] === 1 ? 0x42ffcb : i ? 0x43f2ff : 0xff974b).multiplyScalar(2.16)
      }
      sled.position.z = z
      sun.position.set(4.32, 8.6, z + (2 * turn - 1) * 3.17)
      sun.target.position.z = z
      motes.position.set(0.13 * sin(time * 0.45), 0.23 * sin(time * 0.28), 0.19 * cos(time * 0.64))
    },
    dispose() {
      sun.shadow.dispose()
      const assets = new Set()
      scene.traverse((node) => {
        if (node.isInstancedMesh) node.dispose()
        if (node.geometry && !node.isSprite) assets.add(node.geometry)
        if (node.material) assets.add(node.material)
        if (node.material?.map) assets.add(node.material.map)
      })
      for (const asset of assets) asset.dispose()
      scene.clear()
    },
  }
}
