import * as T from 'three'
import { carved } from './engraving.js'
import { polish } from './polish.js'
import { glowMap, rose, lancet, banner } from './hall-art.js'
import { highLake, lakeLayer } from './gantry-night.js'

const { PI, sin, cos } = Math
const TAU = 2 * PI,
  sides = [-1, 1]
const bronze = 0xbd814b,
  gold = 0xffd385,
  oak = 0x9b5938,
  black = 0x181929,
  shale = 0x485d7d
const pale = 0xffecba,
  ember = 0xff9838
export const beacons = {
  gate: { name: 'Sas', tint: 0xff784d },
  store: { name: 'Réserve', tint: 0xffce68 },
  dome: { name: 'Vivarium', tint: 0x42ebbf },
  lab: { name: 'Verrière', tint: 0x70cfff },
}

function tracery() {
  const points = []
  for (let i = 0; i < 30; i++) {
    const f = i / 29
    points.push(new T.Vector3((1 - f ** 2) * 1.595, 0.167 + 1.543 * f - 0.27 * f * f, 0))
  }
  return new T.TubeGeometry(new T.CatmullRomCurve3(points), 17, 0.063, 5, false)
}
function column() {
  const profile = [
    [0.236, 0],
    [0.236, 0.05],
    [0.212, 0.12],
    [0.177, 0.15],
    [0.19, 0.25],
    [0.142, 0.3],
    [0.121, 0.55],
    [0.118, 1.97],
    [0.149, 2.1],
    [0.141, 2.16],
    [0.159, 2.19],
    [0.179, 2.28],
    [0.22, 2.33],
    [0.22, 2.397],
  ]
  return new T.LatheGeometry(
    profile.map((p) => new T.Vector2(...p)),
    12,
  )
}
function vase(radial) {
  const shape = [
    [0.31, 0],
    [0.47, 0.063],
    [0.5, 0.31],
    [0.468, 0.576],
    [0.215, 0.764],
    [0.196, 0.96],
    [0.245, 1],
  ]
  return new T.LatheGeometry(
    shape.map((v) => new T.Vector2(...v)),
    radial,
  )
}

function grain(shader) {
  polish(shader)
  shader.vertexShader = shader.vertexShader.replace(
    '#include <uv_vertex>',
    `
  #include <uv_vertex>
  #ifdef USE_INSTANCING
   vec2 slip=fract(instanceMatrix[3].xz*vec2(.663,.5487));
   vMapUv+=slip;
   vAoMapUv+=slip;
   vNormalMapUv+=slip;
   vMetalnessMapUv+=slip;
   vRoughnessMapUv+=slip;
  #endif
  `,
  )
}
function buildSet(root, alloy, rand) {
  const coarse = {
    ring: () => new T.TorusGeometry(1, 0.018, 3, 18),
    cylinder: () => new T.CylinderGeometry(0.5, 0.5, 1, 6),
    shaft: () =>
      new T.LatheGeometry(
        [
          [0.216, 0],
          [0.141, 0.289],
          [0.12, 2.1],
          [0.22, 2.397],
        ].map((p) => new T.Vector2(...p)),
        7,
      ),
    leaves: () => new T.OctahedronGeometry(0.5),
    bottle: () => vase(5),
  }
  const compact = []
  function detail(reduce) {
    for (const obj of compact) {
      if (reduce && !obj.low) obj.low = coarse[obj.shape]()
      obj.wall.geometry = reduce ? obj.low : obj.full
    }
  }
  function release() {
    for (const { wall, full, low } of compact) {
      if (full !== wall.geometry) full.dispose()
      if (low && low !== wall.geometry) low.dispose()
    }
  }
  const geometries = {
    bottle: () => vase(12),
    block: () => new T.BoxGeometry(),
    shaft: column,
    curve: tracery,
    lamp: () => new T.CylinderGeometry(0.527, 0.368, 1, 6),
    cylinder: () => new T.CylinderGeometry(0.5, 0.5, 1, 12),
    finial: () => new T.OctahedronGeometry(0.5),
    tip: () => new T.ConeGeometry(0.5, 1, 8),
    ring: () => new T.TorusGeometry(1, 0.018, 5, 50),
    leaves: () => new T.SphereGeometry(0.5, 6, 5),
    strap: () => new T.PlaneGeometry(),
  }
  const stone = carved('basalt', 772),
    timber = carved('walnut', 599),
    glint = carved('brass', 743)
  stone.normalScale.set(0.66, 0.66)
  stone.roughness = 0.847
  stone.onBeforeCompile = timber.onBeforeCompile = grain
  for (const tex of [timber.map, timber.normalMap, timber.aoMap]) tex.repeat.set(2.9, 0.817)
  glint.normalScale.set(0.47, 0.47)
  const emissive = new T.MeshBasicMaterial({ color: new T.Color(2.42, 2.64, 2.8) })
  const glass = new T.MeshBasicMaterial({
    map: rose(rand),
    color: new T.Color(1.71, 1.83, 2.1),
    side: T.DoubleSide,
    alphaTest: 0.5,
  })
  const spire = new T.MeshBasicMaterial({
    map: lancet(),
    color: new T.Color(1.25, 1.37, 1.4),
    side: T.DoubleSide,
    alphaTest: 0.6,
  })
  const pennant = new T.MeshStandardMaterial({ map: banner(), side: T.DoubleSide, alphaTest: 0.47 })
  const materials = [stone, timber, glint, alloy, emissive, glass, spire, pennant]
  const transforms = new Map(),
    dummy = new T.Object3D()
  let x0 = 0,
    z0 = 0,
    turn = 0,
    c = 1,
    s = 0
  function frame(x, z, theta = 0) {
    x0 = x
    z0 = z
    turn = theta
    c = cos(theta)
    s = sin(theta)
  }
  function put(shape, m, color, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0) {
    const key = shape + '-' + m
    if (!transforms.has(key)) transforms.set(key, { shape, m, items: [] })
    dummy.position.set(x0 + c * x + s * z, y, z0 + c * z - s * x)
    dummy.rotation.set(rx, turn + ry, rz, 'YXZ')
    dummy.scale.set(w, h, d)
    dummy.updateMatrix()
    transforms.get(key).items.push([dummy.matrix.clone(), new T.Color(color)])
  }
  function build() {
    for (const { shape, m, items } of transforms.values()) {
      const wall = new T.InstancedMesh(geometries[shape](), materials[m], items.length)
      for (const [i, [matrix, tint]] of items.entries()) {
        wall.setMatrixAt(i, matrix)
        wall.setColorAt(i, tint)
      }
      if (coarse[shape]) compact.push({ shape, wall, full: wall.geometry })
      wall.castShadow = m < 4 && ['block', 'shaft', 'lamp', 'tip'].includes(shape)
      wall.receiveShadow = m < 4 || m === 7
      if (['block', 'strap', 'lamp', 'tip'].includes(shape)) wall.layers.enable(lakeLayer)
      wall.name = 'Wing ' + shape + ' ' + m
      root.add(wall)
    }
    transforms.clear()
  }
  const box = (...args) => put('block', ...args)
  const pillar = (...args) => put('cylinder', ...args)
  return { frame, put, build, box, pillar, materials, detail, release }
}

function flags(root, deck, tools) {
  const silk = glowMap()
  const shine = new T.SpriteMaterial({
    map: silk,
    color: 0xffaf54,
    transparent: true,
    opacity: 0.54,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const signs = new Map()
  function label(id, back) {
    const markId = id + (back ? ' reverse' : '')
    if (signs.has(markId)) return signs.get(markId)
    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = 152
    const c = canvas.getContext('2d')
    const text = back ? { gate: '☼', store: '◆', dome: '❦', lab: '✵' }[id] : beacons[id].name.toUpperCase()
    const light = '#' + new T.Color(beacons[id].tint).getHexString()
    c.fillStyle = '#11111b'
    c.fillRect(0, 0, 640, 152)
    c.strokeStyle = '#c9975f'
    for (const border of [3, 11]) {
      c.lineWidth = border === 3 ? 5 : 1.75
      c.strokeRect(border, border, 640 - 2 * border, 152 - 2 * border)
    }
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.font = '600 74px Cinzel,Georgia,serif'
    c.fillStyle = light
    if (back) {
      c.lineWidth = 7
      for (const s of sides)
        for (const y of [-1, 1]) {
          c.beginPath()
          c.moveTo(320 + s * 63, 76 + y * 34)
          c.bezierCurveTo(320 + s * 117, 76 + y * 34, 320 + s * 196, 76 - y * 47, 320 + s * 228, 76)
          c.stroke()
        }
    }
    c.fillText(text, 320, 81, 471)
    c.fillText('✦', 51, 81, 45)
    c.fillText('✦', 589, 81, 45)
    const tex = new T.CanvasTexture(canvas)
    tex.colorSpace = T.SRGBColorSpace
    tex.anisotropy = 4
    const mark = new T.MeshBasicMaterial({ map: tex, color: new T.Color(1.36, 1.48, 1.65) })
    signs.set(markId, mark)
    return mark
  }
  function portal(x, z, angle, id, here) {
    const { box } = tools
    const edge = deck.hall
    box(2, bronze, 0, 2.81, edge, 1.633, 0.391, 0.046)
    for (const s of sides) {
      const plate = new T.Mesh(new T.PlaneGeometry(1.608, 0.38), label(s === -1 ? id : here, s === 1))
      plate.rotation.y = angle + (s === -1 ? PI : 0)
      plate.position.set(x + (edge + s * 0.03) * sin(angle), 2.81, z + (edge + s * 0.03) * cos(angle))
      root.add(plate)
      box(2, gold, s * 0.51, 3.151, edge, 0.031, 0.421, 0.036)
    }
    for (const side of sides) {
      const glow = new T.Sprite(shine)
      glow.position.set(
        x + side * 2.166 * cos(angle) + (edge - 0.046) * sin(angle),
        1.656,
        z - side * 2.166 * sin(angle) + (edge - 0.046) * cos(angle),
      )
      glow.scale.set(1.46, 2.347, 1)
      root.add(glow)
    }
  }
  return {
    portal,
    update(t) {
      shine.opacity = 0.586 + 0.047 * sin(t * 9.24) + 0.028 * cos(t * 16.1)
    },
    dispose() {
      silk.dispose()
      for (const m of signs.values()) m.map.dispose()
    },
  }
}

function station(t, deck, id, marks, rand) {
  const { x, z } = deck.centres[id]
  const { box, put, pillar } = t
  const size = deck.hall
  const light = beacons[id].tint
  t.frame(x, z)
  box(3, black, 0, -0.249, 0, 6.52, 0.41, 6.52)
  box(0, 0x9394a4, 0, -0.076, 0, 7.36, 0.137, 7.36)
  box(2, bronze, 0, -0.423, 0, 6.58, 0.075, 6.58)
  for (let row = 0; row < 8; row++)
    for (let col = 0; col < 8; col++) {
      const k = (2 * size) / 8
      box(
        0,
        (row + col) % 2 ? 0xa4a3ae : 0xe9f2ef,
        k * (col - 3.5),
        -0.048,
        k * (row - 3.5),
        k - 0.007,
        0.096,
        k - 0.007,
      )
    }
  for (const r of [0.395, 0.654, 1.173, 1.266, 2.597]) {
    put('ring', 2, r < 1 ? gold : bronze, 0, 0.002, 0, r, r, 0.26, 0, PI / 2)
  }
  for (let i = 0; i < 32; i++) {
    const a = (i * PI) / 16
    const c = cos(a),
      s = sin(a)
    box(2, i % 4 ? bronze : gold, s * 1.214, 0.005, c * 1.214, 0.047, 0.01, 0.081, a)
    if (i % 4 === 0) {
      put('finial', 2, gold, s * 0.911, 0.008, c * 0.911, 0.188, 0.025, 1.093, a)
      put('finial', 4, light, s * 0.911, 0.017, c * 0.911, 0.074, 0.022, 0.315, a)
    }
  }
  pillar(3, black, 0, 0.004, 0, 0.741, 0.01, 0.741)
  put('ring', 4, light, 0, 0.012, 0, 0.259, 0.259, 0.19, 0, PI / 2)
  put('finial', 2, gold, 0, 0.015, 0, 0.358, 0.031, 0.358)
  // The suspension ring carries the lantern and the rose above the keeper.
  for (const r of [1.73, 2.23]) put('ring', 2, gold, 0, 4.418, 0, r, r, 2.68, 0, PI / 2)
  for (let i = 0; i < 16; i++) {
    const a = (i * PI) / 8
    box(3, black, 1.958 * sin(a), 4.404, 1.958 * cos(a), 0.106, 0.084, 0.631, a)
    put('finial', 2, gold, 1.96 * sin(a), 4.257, 1.96 * cos(a), 0.212, 0.55, 0.212, a)
  }
  put('strap', 5, 0xfffcf6, 0, 4.437, 0, 3.54, 3.54, 1, 0, PI / 2)
  for (let dir = 0; dir < 4; dir++) {
    const angle = (dir * PI) / 2
    const to = deck.links[id].find((room) => {
      const p = deck.centres[room]
      return (p.x - x) * sin(angle) + (p.z - z) * cos(angle) > 1
    })
    t.frame(x, z, angle)
    const frame = size + 0.392
    box(0, 0x8293ab, 0, 4.193, frame, 6.457, 0.256, 0.417)
    box(2, gold, 0, 4.006, frame, 6.487, 0.067, 0.494)
    box(3, black, 0, 4.427, frame, 6.546, 0.247, 0.568)
    box(2, bronze, 0, 4.527, frame, 6.611, 0.068, 0.625)
    box(3, black, 0, 4.617, frame - 0.787, 0.141, 0.174, 2.062, 0, -0.229)
    for (const s of sides) {
      const u = s * 1.651
      put('shaft', 0, 0xe2ddd5, u, 0, frame, 1.21, 1, 1.21)
      for (const y of [0.169, 0.346, 1.97, 2.188, 2.38]) {
        const r = y === 1.97 ? 0.319 : 0.504
        pillar(2, gold, u, y, frame, r, 0.06, r)
      }
      for (let i = 0; i < 4; i++) {
        const a = (i * PI) / 2 + PI / 4
        pillar(2, bronze, u + 0.135 * sin(a), 1.179, frame + 0.135 * cos(a), 0.043, 1.714, 0.043)
      }
      put('curve', 3, black, 0, 2.149, frame, 1, 1, 1.44, s === 1 ? 0 : PI)
      put('curve', 2, gold, 0, 2.092, frame - 0.057, 0.938, 1, 0.658, s === 1 ? 0 : PI)
      put('curve', 2, bronze, 0, 2.254, frame, 1.069, 1.15, 1.9, s === 1 ? 0 : PI)
      box(0, 0xcacdd6, s * 2.489, 1.974, frame + 0.034, 1.417, 4.021, 0.312)
      box(2, gold, s * 2.272, 2.081, frame - 0.172, 0.986, 3.723, 0.022)
      box(3, black, s * 2.272, 2.081, frame - 0.191, 0.938, 3.683, 0.025)
      put('strap', 6, 0xfff1ca, s * 2.272, 2.239, frame - 0.218, 0.848, 2.985, 1)
      put('shaft', 0, 0xe5e5ea, s * 2.941, 0, frame - 0.22, 0.838, 1.693, 0.838)
      if (to) {
        box(2, bronze, s * 2.166, 1.332, size + 0.156, 0.083, 0.086, 0.402)
        put('lamp', 4, 0xffb858, s * 2.166, 1.634, size + 0.055, 0.336, 0.527, 0.336)
        put('tip', 2, gold, s * 2.166, 2.011, size + 0.055, 0.497, 0.26, 0.497)
        put('finial', 2, bronze, s * 2.166, 1.25, size + 0.055, 0.272, 0.389, 0.272)
        for (const j of sides) box(3, black, s * 2.166 + j * 0.098, 1.639, size - 0.08, 0.031, 0.601, 0.033)
      }
    }
    put('finial', 2, gold, 0, 3.608, frame, 0.429, 0.896, 0.498)
    put('finial', 4, to ? beacons[to].tint : light, 0, 3.651, frame - 0.173, 0.207, 0.421, 0.178)
    if (to) {
      marks.portal(x, z, angle, to, id)
      const beacon = beacons[to].tint
      for (let j = 0; j < 3; j++)
        for (const side of sides) {
          box(4, beacon, side * 0.164, 0.013, 1.965 + j * 0.319, 0.402, 0.018, 0.041, side * 0.536)
        }
      if (id < to) span(t, deck, beacon)
    } else niche(t, id, light, rand, frame)
  }
}

function span({ box, put, pillar }, deck, light) {
  const w = deck.rail,
    h = deck.hall,
    b = deck.pitch - 2 * h,
    mid = deck.pitch * 0.5
  box(3, black, 0, -0.197, mid, w * 2, 0.24, b + 0.11)
  const planks = 19
  for (let i = 0; i < planks; i++) {
    const z = h + ((i + 0.5) * b) / planks
    box(1, i % 3 ? oak : 0xab6d47, 0, -0.063, z, w * 2 - 0.052, 0.122, b / planks - 0.008)
    for (const s of sides) box(2, gold, s * 1.003, 0.009, z, 0.045, 0.009, 0.038)
  }
  for (const s of sides) {
    for (const x of [0.921, 1.094, 1.33]) box(2, bronze, s * x, 0.004, mid, 0.024, 0.004, b)
    for (const y of [0.057, 0.299, 0.909, 1.028]) {
      const gauge = y > 1 ? 0.121 : 0.069
      box(y === 1.028 ? 2 : 3, y > 1 ? gold : shale, s * w, y, mid, gauge, gauge, b + 0.21)
    }
    for (let i = 0; i < 13; i++) {
      const z = h + (b * i) / 12
      if (i % 3 === 0) {
        pillar(3, black, s * w, 0.58, z, 0.146, 1.24, 0.146)
        pillar(2, gold, s * w, 1.151, z, 0.209, 0.057, 0.209)
        put('finial', 4, light, s * w, 1.293, z, 0.124, 0.24, 0.124)
      } else box(3, black, s * w, 0.51, z, 0.047, 0.827, 0.047)
      if (i < 12) put('ring', 2, bronze, s * w, 0.598, z + b / 24, 0.147, 0.297, 1.031, PI / 2)
    }
    for (const t of sides) box(3, black, s * 1.37, -0.583, mid, 0.182, 0.199, b * 1.035, 0, t * 0.155)
  }
}
function niche({ put, box, pillar }, id, light, rand, z) {
  // Cabinets are recessed OUTSIDE the floor, leaving the full square available
  // for the hand-carried case even in a blind alcove.
  const back = z + 0.485
  box(0, 0x899498, 0, 0.323, back, 3.456, 0.692, 1.237)
  box(2, bronze, 0, 0.716, back, 3.475, 0.092, 1.303)
  const consoleZ = z + 0.225
  if (id === 'store' || id === 'lab') {
    for (let j = 0; j < 3; j++) {
      const y = 0.762 + 0.437 * j
      box(1, oak, 0, y, back, 3.389, 0.081, 1.197)
      box(2, bronze, 0, y + 0.021, z - 0.102, 3.37, 0.024, 0.044)
      let x = -1.396
      while (x < 1.38) {
        if (id === 'store' && rand() < 0.42) {
          const w = 0.399 + 0.127 * rand()
          box(1, rand() < 0.55 ? oak : 0x9b4838, x, y + 0.242, consoleZ + 0.124, w, 0.362, 0.572)
          for (const s of sides)
            box(2, gold, x + w * 0.313 * s, y + 0.242, consoleZ + 0.124, 0.034, 0.379, 0.602)
          put('finial', 2, gold, x, y + 0.258, consoleZ - 0.17, 0.1, 0.132, 0.044)
          x += w + 0.169
        } else {
          const r = 0.092 + 0.085 * rand(),
            h = 0.127 + 0.072 * rand()
          const hue = [0x147889, 0xa33756, 0xbe712d, 0x325585, 0x68be77][Math.floor(rand() * 5)]
          const diameter = r * 1.36
          put('bottle', 3, hue, x, y + 0.04, consoleZ, diameter, h + 0.101, diameter)
          pillar(2, gold, x, y + 0.067, consoleZ, diameter * 0.96, 0.022, diameter * 0.96)
          pillar(2, gold, x, y + 0.127 + h, consoleZ, r * 0.759, 0.024, r * 0.759)
          pillar(1, oak, x, y + 0.161 + h, consoleZ, r * 0.537, 0.049, r * 0.537)
          put(
            'finial',
            4,
            hue,
            x,
            y + 0.022 + (h + 0.101) * 0.439,
            consoleZ - 0.5 * diameter,
            0.069,
            0.112,
            0.048,
          )
          x += 0.33
        }
      }
    }
  } else if (id === 'dome') {
    for (let k = 0; k < 8; k++) {
      const x = -1.34 + 0.386 * k
      put('lamp', 1, 0x8c3d2c, x, 0.961, consoleZ, 0.348, 0.401, 0.346)
      pillar(2, bronze, x, 1.119, consoleZ, 0.413, 0.041, 0.413)
      const height = 0.188 + rand() * 0.729
      pillar(3, 0x527837, x, 1.118 + 0.5 * height, consoleZ, 0.033, height, 0.033)
      for (let i = 0; i < 9; i++) {
        const t = i * 0.698
        put(
          'leaves',
          3,
          rand() > 0.42 ? 0x148575 : 0x407438,
          x + 0.151 * cos(t),
          1.134 + rand() * 0.27,
          consoleZ + 0.145 * sin(t),
          0.13,
          0.53,
          0.069,
          t,
          0.61,
          1.12,
        )
      }
      for (const s of [-1, 0, 1]) {
        put(
          'leaves',
          3,
          0xe27087,
          x + 0.067 * s,
          1.135 + height,
          consoleZ,
          0.126,
          0.209,
          0.154,
          0,
          0,
          -s * 0.59,
        )
      }
      put('finial', 4, light, x, 1.128 + height, consoleZ - 0.08, 0.067, 0.135, 0.071)
    }
  } else {
    const y = 1.615
    for (const r of [0.427, 0.672, 0.913]) {
      put('ring', 2, gold, 0, y, consoleZ, r, r, 3)
      for (let i = 0; i < 28; i++) {
        const a = (i * TAU) / 28
        box(2, bronze, r * sin(a), y + r * cos(a), consoleZ, 0.069, 0.154, 0.065, 0, 0, -a)
      }
    }
    put('strap', 5, 0xffae85, 0, y, consoleZ, 0.941, 0.941, 1)
    put('finial', 4, light, 0, y, consoleZ - 0.096, 0.288, 0.471, 0.249)
    for (const s of sides) put('strap', 7, 0xf9ebe6, s * 1.229, 1.63, consoleZ, 0.451, 1.67, 1)
  }
}

function dust(scene, rand) {
  const cloud = new T.BufferGeometry()
  const points = []
  for (let i = 0; i < 740; i++) {
    points.push((rand() - 0.5) * 35, rand() * 8 - 2.7, (rand() - 0.5) * 35)
  }
  cloud.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  const stars = new T.Points(
    cloud,
    new T.PointsMaterial({
      color: 0xffe6a3,
      size: 0.026,
      transparent: true,
      opacity: 0.83,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  scene.add(stars)
  return (t, motion) => {
    stars.visible = motion
    stars.position.set(0.49 * sin(t * 0.17), 0.47 * cos(t * 0.27), 0.37 * cos(t * 0.21))
  }
}

export function buildBridges(scene, deck) {
  let seed = 4391
  const rand = () => (seed = (1664525 * seed + 1013904223) >>> 0) / 4294967296
  const lake = highLake(scene, rand)
  const flurry = dust(scene, rand)
  scene.fog = new T.FogExp2(0x415e82, 0.022)
  const alloy = new T.MeshStandardMaterial({ roughness: 0.378, metalness: 0.326 })
  alloy.onBeforeCompile = polish
  const tools = buildSet(scene, alloy, rand)
  const signs = flags(scene, deck, tools)
  for (const id of deck.ids) station(tools, deck, id, signs, rand)
  tools.build()
  const fill = new T.HemisphereLight(0xb5eaff, 0x9888ae, 1.367)
  const sun = new T.DirectionalLight(0xaddfff, 3.14)
  sun.position.copy(lake.sun).multiplyScalar(23)
  sun.position.y += 11
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { top: 8, bottom: -8, left: -8, right: 8, near: 0.01, far: 57 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -0.0002
  sun.shadow.normalBias = 0.019
  const carried = new T.PointLight(0xffbf86, 3.3, 5.51)
  const lamps = deck.ids.map((id) => {
    const c = deck.centres[id]
    const light = new T.PointLight(beacons[id].tint, 12.58, 7.88)
    light.position.set(c.x, 3.424, c.z)
    return light
  })
  const key = new T.DirectionalLight(0xffcf9b, 0.89)
  key.position.set(-6, 7, 4)
  fill.layers.enable(lakeLayer)
  key.layers.enable(lakeLayer)
  scene.add(fill, sun, sun.target, key, carried, ...lamps)
  const offset = sun.position.clone()
  function update(p, t, motion, power, shadows) {
    lake.update(t)
    signs.update(t)
    flurry(t, motion)
    for (let i = 0; i < lamps.length; i++) lamps[i].intensity = power ? 13.5 + sin(7.71 * t + i) * 0.18 : 1.04
    carried.position.set(p.x - 0.11, 1.81, p.z + 0.001)
    carried.intensity = 2.13 + 0.147 * sin(t * 16.72)
    sun.castShadow = shadows
    sun.target.position.set(Math.round(p.x * 0.5) * 2, 0, Math.round(p.z * 0.5) * 2)
    sun.position.copy(offset).add(sun.target.position)
  }
  function dispose() {
    lake.dispose()
    signs.dispose()
    tools.release()
    sun.shadow.dispose()
    for (const m of tools.materials.slice(5)) m.map.dispose()
    // Dispose even the finishes omitted from a particular arrangement.
    for (const m of tools.materials) m.dispose()
  }
  return {
    update,
    dispose,
    materials: tools.materials,
    detail(reduce) {
      tools.detail(reduce)
      lake.detail(reduce)
    },
  }
}
