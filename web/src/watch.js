import { weathering } from './mineral.js'
import { resonance } from './resonance.js'
import { cellCentres } from './glass-sound.js'
import { fallingPane, glassFragments } from './pane-fall.js'
import { createFrames } from './framing.js'
import { registerPlane } from './planar.js'
import * as T from 'three'
import { glowMap, marble, lancet, banner, sigil } from './hall-art.js'
import { atmospherics } from './hall-surface.js'
import { foundry, panes, addShafts } from './watch-light.js'

const pi = Math.PI,
  tau = 2 * pi
const sides = [-1, 1]
const gold = 0xf5bd70,
  bronze = 0xae6030,
  iron = 0x465163,
  ink = 0x151721
const ivory = 0xffdc95,
  fire = 0xff8a30,
  sky = 0x78cdff
const slate = 0x454764,
  coal = 0x211c2c
const white = 0xffffff

// Each lamp is a sealed vessel of gilded ribs, with one reservoir at
// the foot and a cut crystal in suspension below the larger fixtures.
function lantern(tools, billboard, x, y, z, r) {
  const { shaft, gem, box } = tools
  shaft(x, y, z, r, 2.48 * r, ivory, r * 0.94, 4)
  for (const s of sides) {
    shaft(x, y + r * s * 1.25, z, r * 1.26, 0.32 * r, iron)
    shaft(x, y + r * s * 1.41, z, r * 1.32, 0.12 * r, gold)
    shaft(x, y + r * s * 1.87, z, (s > 0 ? 1.27 : 0.27) * r, 0.87 * r, bronze, r * (s > 0 ? 0.27 : 1.27))
    shaft(x, y + r * s * 2.35, z, 0.48 * r, 0.16 * r, gold)
    gem(x, y + r * s * 2.74, z, 0.31 * r, 0.54 * r, bronze)
  }
  for (let i = 0; i < 8; i++) {
    const a = (pi * (i + 0.5)) / 4
    box(x + Math.sin(a) * 1.03 * r, y, z + Math.cos(a) * 1.03 * r, r * 0.12, 2.45 * r, r * 0.12, bronze)
  }
  shaft(x, y, z, r * 1.026, r * 0.099, bronze)
  billboard(x, y, z + r * 1.05, r * 12, r * 14, fire, 0.54, 1)
  billboard(x, y, z + r * 1.09, r * 5.2, r * 5.2, 0xffc674, 0.59, 1)
}

// The cage sits on a low circular plinth. Each bolt and brass line is
// actual geometry so it retains a silhouette at a grazing camera angle.
function threshold(tools, billboard, x) {
  const { shaft, band, gem, put } = tools
  shaft(x, 0.047, 0, 2.174, 0.121, iron, 2.13, 0, 72)
  shaft(x, 0.136, 0, 2.1, 0.089, bronze, 2.051, 1, 72)
  shaft(x, 0.167, 0, 2.023, 0.066, slate, 2.017, 6, 72)
  for (const [r, y, w, c, k] of [
    [2.158, 0.059, 0.012, gold, 1],
    [2.074, 0.133, 0.021, white, 3],
    [1.961, 0.197, 0.012, gold, 1],
    [1.84, 0.198, 0.024, bronze, 1],
    [1.735, 0.198, 0.012, gold, 1],
    [1.58, 0.2, 0.016, white, 3],
    [1.473, 0.201, 0.011, gold, 1],
    [0.96, 0.2, 0.009, bronze, 1],
  ]) {
    band(x, y, 0, r, w, c, true, k, 72)
  }
  for (let i = 0; i < 80; i++) {
    const a = (tau * i) / 80
    const u = Math.sin(a),
      v = Math.cos(a)
    if (i % 4 === 0) {
      gem(x + 1.894 * u, 0.215, 1.894 * v, 0.042, 0.063, gold)
      gem(x + 1.673 * u, 0.205, 1.673 * v, 0.048, 0.03, white, 3)
    }
    put(
      new T.BoxGeometry(0.012, 0.008, i % 4 ? 0.069 : 0.113).rotateY(a),
      x + 1.661 * u,
      0.204,
      1.661 * v,
      gold,
    )
  }
  for (const s of sides) {
    // Candles follow the two outer rails; the threshold remains clear.
    for (let i = 0; i < 4; i++) {
      const u = x + s * (1.138 + i * 0.151)
      const z = 1.733 - i * 0.116
      const h = [0.359, 0.223, 0.431, 0.281][i]
      shaft(u, 0.217, z, 0.085, 0.083, bronze, 0.071)
      shaft(u, 0.227 + h * 0.5, z, 0.051, h, 0xffca99, 0.05, 0)
      shaft(u, 0.252, z, 0.063, 0.034, gold)
      gem(u, h + 0.29, z, 0.027, 0.077, 0xffc588, 4)
      billboard(u, 0.29 + h, z, 0.097, 0.192, ivory, 2.93, 4)
      billboard(u, 0.29 + h, z, 0.61, 0.77, fire, 0.54, 1)
    }
  }
}

function dial(tools, billboard, x) {
  const { band, box, gem, put } = tools
  const y = 1.91,
    z = -1.85
  put(new T.CylinderGeometry(1.885, 1.887, 0.106, 72).rotateX(pi / 2), x, y, z, iron, 5)
  for (const [r, w, d, c, k] of [
    [1.854, 0.073, 0, iron, 1],
    [1.792, 0.022, 0.069, gold, 1],
    [1.716, 0.029, 0.053, bronze, 1],
    [1.58, 0.015, 0.066, gold, 1],
    [1.522, 0.037, 0.058, iron, 1],
    [1.403, 0.026, 0.067, white, 3],
    [1.327, 0.012, 0.06, gold, 1],
    [1.12, 0.018, 0.062, bronze, 1],
  ])
    band(x, y, z + d, r, w, c, false, k, 64)
  for (let i = 0; i < 72; i++) {
    const a = (tau * i) / 72
    const u = Math.sin(a),
      v = Math.cos(a)
    const r = 1.638
    box(x + r * u, y + r * v, z + 0.088, 0.018, i % 3 ? 0.071 : 0.139, 0.034, gold, -a)
    if (i % 3 === 0) {
      const size = i % 6 ? 0.047 : 0.079
      put(
        new T.OctahedronGeometry(1).scale(size, size * 3, size).rotateZ(-a),
        x + 1.276 * u,
        y + 1.276 * v,
        z + 0.113,
        bronze,
      )
      gem(x + 1.49 * u, y + 1.49 * v, z + 0.103, size, size, i % 6 ? gold : white, i % 6 ? 1 : 3)
    }
    if (i % 6 === 0) {
      const c = new T.TorusGeometry(0.23, 0.015, 4, 18).scale(0.63, 1.58, 1).rotateZ(-a)
      put(c, x + 0.893 * u, y + 0.893 * v, z + 0.077, bronze)
    }
  }
  billboard(x, y, z + 0.39, 5.75, 5.68, 0x6dafff, 0.14)
}

// Brass cartouche and serif numerals, legible at a distance and in
// silhouette. Only the luminous inlay changes with the cell's state.
function cartouche(tools, x, number) {
  const { band, box, gem, put, curve } = tools
  const y = 3.811,
    z = 0.889
  for (const s of sides) {
    curve(
      [
        [x + s * 0.21, y + 0.11, z],
        [x + s * 0.51, y + 0.42, z],
        [x + s * 0.84, y + 0.53, z],
        [x + s * 1.15, y + 0.77, z],
        [x + s * 1.19, y + 0.94, z],
      ],
      0.039,
      gold,
    )
    for (let j = 0; j < 6; j++) {
      const u = (0.483 + 0.129 * j) * s
      put(
        new T.OctahedronGeometry(1).scale(0.095, 0.23 + j * 0.043, 0.061).rotateZ(-s * 0.61),
        x + u,
        y + 0.134 + j * 0.068,
        z,
        j % 2 ? bronze : gold,
      )
    }
  }
  put(new T.CylinderGeometry(0.401, 0.476, 0.163, 12).rotateX(pi / 2), x, y, z, ink)
  for (const [r, w, c, k] of [
    [0.435, 0.032, bronze, 1],
    [0.389, 0.017, gold, 1],
    [0.344, 0.009, white, 3],
  ]) {
    band(x, y, z + 0.082, r, w, c, false, k, 32)
  }
  for (let i = 0; i < 12; i++) {
    const a = (i * pi) / 6
    gem(x + 0.423 * Math.cos(a), y + 0.423 * Math.sin(a), z + 0.115, 0.026, 0.032, gold)
  }
  for (let i = 0; i < number; i++) {
    const u = x + (i - (number - 1) * 0.5) * 0.136
    box(u, y, z + 0.094, 0.04, 0.327, 0.014, ivory, 0, 4)
    for (const s of sides) box(u, y + s * 0.163, z + 0.096, 0.104, 0.022, 0.018, ivory, 0, 4)
  }
  gem(x, y - 0.496, z, 0.069, 0.112, white, 3)
  gem(x, y + 0.577, z, 0.087, 0.164, white, 3)
}

function face(tools, x, number) {
  const { put, shaft, band, curve, gem } = tools
  for (const s of sides) {
    const u = x + s * 1.98
    shaft(u, 1.127, 0.65, 0.085, 2.07, iron)
    shaft(u, 1.181, 0.737, 0.014, 1.95, white, 0.014, 3)
    for (const y of [0.242, 0.343, 0.561, 1.786, 2.034, 2.149]) {
      shaft(u, y, 0.65, 0.114, 0.048, bronze)
      shaft(u, y + 0.028, 0.65, 0.117, 0.012, gold)
    }
  }
  for (const [r, h, w, z, c, k] of [
    [1.981, 2.155, 0.117, 0.65, iron, 1],
    [1.968, 2.161, 0.015, 0.766, white, 3],
    [1.854, 2.046, 0.028, 0.689, gold, 1],
    [2.117, 2.309, 0.045, 0.673, bronze, 1],
    [2.229, 2.529, 0.111, 0.52, iron, 1],
    [2.229, 2.529, 0.016, 0.638, gold, 1],
  ]) {
    const path = []
    for (let i = 0; i <= 36; i++) {
      const a = (i * pi) / 36
      path.push([x + r * Math.cos(a), 2.13 + h * Math.sin(a), z])
    }
    curve(path, w, c, k, 36)
  }
  for (let i = 0; i < 35; i++) {
    const a = (pi * (i + 0.5)) / 35
    const u = Math.cos(a),
      v = Math.sin(a)
    gem(x + 1.986 * u, 2.13 + 2.156 * v, 0.78, 0.024, 0.024, gold)
    if (i % 2 === 0) {
      band(x + 2.111 * u, 2.13 + 2.362 * v, 0.649, 0.142, 0.019, bronze, false, 1, 16)
      put(
        new T.OctahedronGeometry(1).scale(0.071, 0.147, 0.052).rotateZ(a - pi / 2),
        x + 2.111 * u,
        2.13 + 2.362 * v,
        0.691,
        gold,
      )
    }
  }
  cartouche(tools, x, number)
}

function galleries(root, tools, billboard) {
  const { shaft, box, band, gem, curve } = tools
  const windows = new T.MeshBasicMaterial({ map: lancet(), alphaTest: 0.5, color: 0x79a3c8 })
  const drapes = new T.MeshBasicMaterial({ map: banner(), alphaTest: 0.5, color: 0xad898b })
  const light = new T.PlaneGeometry(1.828, 6.398)
  const flag = new T.PlaneGeometry(0.937, 2.811)
  box(0, -0.116, 2.3, 25, 0.173, 26, ink)
  for (let i = -9; i <= 9; i++)
    for (let j = -5; j <= 11; j++) {
      box(i * 1.126, -0.063, j * 1.126, 1.119, 0.126, 1.119, j % 2 === 0 ? 0x393e50 : 0x36394a, 0, 2)
    }
  for (const z of [2.77, 2.85, 4.87, 4.95]) {
    box(0, 0.002, z, 22, 0.006, 0.02, bronze)
  }
  for (let i = -8; i <= 8; i++) {
    box(i * 1.126, 0.005, 2.81, 0.056, 0.007, 0.123, gold)
    box(i * 1.126, 0.005, 4.91, 0.056, 0.007, 0.123, gold)
  }
  box(0, 5, -7.685, 25, 11, 0.38, coal, 0, 0)
  box(0, 10.36, 1, 25, 0.49, 20, coal, 0, 0)
  for (let i = -4; i <= 4; i++) {
    const x = i * 2.25
    const window = new T.Mesh(light, windows)
    window.position.set(x, 5.86, -7.29)
    root.add(window)
    billboard(x, 5.26, -6.95, 6.41, 8.35, sky, 0.31)
    for (const s of sides) shaft(x + s * 0.971, 4.46, -7.31, 0.109, 8.92, slate, 0.094, 0)
    for (let j = 0; j < 4; j++) box(x, j * 0.574 + 0.294, -7.38, 2.239, 0.568, 0.237, slate, 0, 0)
  }
  for (const s of sides) {
    box(s * 9.748, 5, 1.41, 0.4, 11, 18.48, coal, 0, 0)
    for (let i = 0; i < 7; i++) {
      const z = 5.28 - 1.95 * i
      const window = new T.Mesh(light, windows)
      window.rotation.y = -s * pi * 0.5
      window.position.set(s * 9.389, 4.03, z)
      root.add(window)
      shaft(s * 9.177, 4.574, z - 0.98, 0.202, 9.147, slate, 0.168, 0)
      for (const h of [0.31, 0.59, 2.784, 3.124, 7.23]) shaft(s * 9.177, h, z - 0.98, 0.272, 0.124, bronze)
    }
  }
  tools.finish()
  for (let j = -2; j < 2; j++) {
    const x = 2.25 + 4.5 * j
    // Receding stone buttresses frame the high windows. A tall bank of
    // organ pipes rises behind the red pennants.
    for (const z of [-4.92, -2.61]) {
      shaft(x, 5.1, z, 0.464, 10.2, slate, 0.362, 0, 8)
      for (const h of [0.074, 0.65, 2.31, 4.385, 4.57, 6.427, 9.7]) {
        shaft(x, h, z, 0.568, 0.213, iron, 0.522, 0, 8)
        shaft(x, h + 0.064, z, 0.559, 0.034, bronze, 0.54, 1, 8)
      }
    }
    for (let i = -4; i <= 4; i++) {
      const h = 7.68 - 0.714 * Math.abs(i)
      const u = x + i * 0.231
      shaft(u, h * 0.5, -2.097, 0.098, h, iron)
      for (const row of [0.561, 0.913, 2.513, 4.227]) {
        shaft(u, row, -2.097, 0.113, 0.083, bronze, 0.113, 1, 7)
        shaft(u, row + 0.042, -2.097, 0.116, 0.018, gold, 0.116, 1, 7)
      }
      shaft(u, h, -2.097, 0.12, 0.143, bronze)
      shaft(u, h + 0.092, -2.097, 0.13, 0.033, gold)
      gem(u, h + 0.272, -2.097, 0.089, 0.218, bronze)
    }
    for (const [h, w, d, c] of [
      [0.135, 2.34, 0.271, slate],
      [0.341, 2.14, 0.161, iron],
      [0.443, 2.18, 0.043, bronze],
    ]) {
      box(x, h, -2.128, w, d, 0.73, c, 0, c === slate ? 0 : 1)
    }
    const cloth = new T.Mesh(flag, drapes)
    cloth.position.set(x, 5.674, -1.803)
    root.add(cloth)
    shaft(x, 4.98, 0.379, 0.189, 9.976, iron, 0.163)
    for (const y of [0.179, 0.44, 0.77, 1.74, 2.491, 3.009, 3.276, 4.15, 5.84]) {
      shaft(x, y, 0.379, 0.26, 0.121, bronze, 0.288)
      shaft(x, y + 0.074, 0.379, 0.29, 0.034, gold)
    }
    shaft(x, 0.188, 0.541, 0.334, 0.376, slate, 0.319, 0, 8)
    shaft(x, 0.601, 0.541, 0.317, 0.464, iron, 0.231, 1, 8)
    shaft(x, 0.854, 0.541, 0.261, 0.064, bronze)
    for (const s of sides) {
      shaft(x + s * 0.104, 2.781, 0.583, 0.039, 4.498, bronze)
      for (const y of [1.01, 3.419]) gem(x + s * 0.104, y, 0.599, 0.064, 0.148, gold)
    }
    // C-shaped bracket forged out from each pier.
    curve(
      [
        [x, 1.144, 0.56],
        [x, 1.119, 0.834],
        [x, 1.163, 1.113],
        [x, 1.364, 1.282],
        [x, 1.633, 1.31],
      ],
      0.058,
      bronze,
    )
    curve(
      [
        [x, 3.31, 0.49],
        [x, 3.499, 1.176],
        [x, 3.358, 1.494],
        [x, 3.113, 1.461],
        [x, 3.08, 1.31],
      ],
      0.049,
      bronze,
    )
    shaft(x, 2.938, 1.31, 0.021, 0.64, bronze)
    band(x, 2.898, 1.31, 0.104, 0.019, gold, false, 1, 18)
    lantern(tools, billboard, x, 2.18, 1.31, 0.198)
    for (let i = 0; i < 2; i++) {
      const z = i ? -4.063 : -1.172
      const y = i ? 4.573 : 5.622
      const u = x * 0.73
      shaft(u, y * 0.5 + 5, z, 0.014, 10 - y, bronze)
      lantern(tools, billboard, u, y, z, i ? 0.144 : 0.117)
    }
    tools.finish()
  }
  for (const x of [-4.5, 0, 4.5]) {
    for (const s of sides) {
      curve(
        [
          [x + s * 2.206, 4.21, 0.38],
          [x + s * 2.14, 5.45, 0.38],
          [x + s * 1.68, 6.61, 0.38],
          [x + s * 0.781, 7.654, 0.38],
          [x, 8.27, 0.38],
        ],
        0.146,
        slate,
        0,
        24,
      )
      curve(
        [
          [x + s * 2.17, 4.36, 0.511],
          [x + s * 2.075, 5.436, 0.511],
          [x + s * 1.62, 6.555, 0.511],
          [x + s * 0.732, 7.609, 0.511],
          [x, 8.196, 0.511],
        ],
        0.038,
        bronze,
        1,
        24,
      )
      // Weighted catenaries link the massive iron arches to the vault.
      for (let j = 0; j < 2; j++) {
        curve(
          [
            [x + s * 2.2, 6.28 + j * 0.21, 0.48],
            [x + s * 1.463, 5.499 + j * 0.116, 0.45],
            [x + s * 0.631, 5.198 + j * 0.172, 0.504],
            [x, 5.163 + j * 0.313, 0.602],
          ],
          0.022,
          bronze,
        )
      }
    }
    shaft(x, 7.481, 0.602, 0.015, 5.674, bronze)
    band(x, 5.163, 0.602, 0.169, 0.028, gold)
    gem(x, 5.163, 0.602, 0.084, 0.173, white, 3)
    tools.finish()
  }
}

export function createWatch() {
  const scene = new T.Scene()
  scene.background = new T.Color(0x051323)
  const root = new T.Group()
  scene.add(root)
  let seed = 8143
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const time = { value: 0 }
  const stone = marble(rand)
  const stoneMaps = { stone: { value: stone }, finishMap: weathering(stone) }
  const light = [new T.Color(), new T.Color(), new T.Color()]
  const wave = resonance(root)
  const activePane = new T.Vector3()
  const occupied = new T.Vector3()
  const uniforms = {
    ...registerPlane(root, 0),
    time,
    ...stoneMaps,
    light: { value: light },
    activePane: { value: activePane },
    impulse: { value: wave.kind },
    ripple: { value: wave.pulse },
    occupied: { value: occupied },
  }
  const tools = foundry(root, uniforms)
  const air = atmospherics(root, glowMap(), rand, time, { value: 0 })
  const { billboard } = air
  galleries(root, tools, billboard)
  const inlay = sigil(rand)
  const plate = new T.PlaneGeometry(2.94, 2.94)
  const lamps = []
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 4.5
    threshold(tools, billboard, x)
    face(tools, x, i + 1)
    dial(tools, billboard, x)
    tools.finish()
    const inscription = new T.Mesh(
      plate,
      new T.MeshBasicMaterial({
        map: inlay,
        transparent: true,
        opacity: 0.58,
        blending: T.AdditiveBlending,
        depthWrite: false,
      }),
    )
    inscription.material.color = light[i]
    inscription.rotation.x = -pi / 2
    inscription.position.set(x, 0.205, 0)
    root.add(inscription)
    const lamp = new T.PointLight(white, 1, 4.223, 2)
    lamp.position.set(x, 1.861, -1.12)
    root.add(lamp)
    lamps.push(lamp)
  }
  panes(root, uniforms)
  const fragments = glassFragments()
  const glazing = [null, null, null]
  const glass = cellCentres.map((x) => fallingPane(fragments, x))
  for (const piece of glass) root.add(piece.mesh)
  const frame = createFrames(root, light, stoneMaps)
  addShafts(root, uniforms)
  for (let i = 0; i < 928; i++) {
    const r = 0.023 + 0.096 * rand() ** 3
    billboard(rand() * 15 - 7.5, rand() * 5, rand() * 11 - 5, r, r, i % 3 ? 0xffbe7a : sky, 1.49, 2)
  }
  air.finish()
  root.add(new T.HemisphereLight(0xbde9ff, 0x6974bf, 1.35))
  const key = new T.DirectionalLight(0xffceac, 3.54)
  key.position.set(-4, 5, 4)
  const back = new T.DirectionalLight(0x66fffa, 4.2)
  back.position.set(2, 3, -4)
  root.add(key, back)
  function update(t, dt, motion = true, slots = []) {
    time.value = motion ? t : 0
    for (let i = 0; i < 3; i++) {
      const slot = slots[i]
      const phase = slot?.phase
      const pulse = motion ? 0.88 + 0.12 * Math.sin(t * 4.14) : 1
      const glow = light[i]
      if (phase === 'open') glow.set(0xff253b).multiplyScalar(pulse * 2.23)
      else if (phase === 'warning') glow.set(0xff850f).multiplyScalar(pulse * 1.84)
      else if (phase === 'isolated') glow.set(0xb588ff).multiplyScalar(1.57)
      else if (!slot) glow.set(0x39425b)
      else if (!slot.power) glow.set(0x8e5961)
      else if (slot.occupied) glow.set(0x66ffef).multiplyScalar(1.41)
      else glow.set(0x69c6ff)
      occupied.setComponent(i, slot?.occupied ? 1 : 0)
      const sample = glass[i].update(slot, dt, motion)
      glazing[i] = slot ? sample : null
      frame(i, slot, sample, motion)
      wave.step(i, slot, sample, dt, motion)
      activePane.setComponent(i, !slot || sample.visible ? 0 : 1)
      lamps[i].color.copy(glow)
      lamps[i].intensity = slot?.occupied ? 3.9 : 0
    }
  }
  function dispose() {
    root.removeFromParent()
    wave.dispose()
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
  update(0, 0, false)
  return { scene, update, dispose, glazing, stoneMaps, signal: wave.signal }
}
