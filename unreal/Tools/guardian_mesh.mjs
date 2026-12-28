// Standalone glTF 2.0 authoring for the two companions of the tide
// table. One local unit in the miniature cabinet is one decimetre.
import { ocular, sculpture, eyeSurface, pulsePose } from '../../web/src/current-sculpt.js'

const { cos, sin, max, min, hypot } = Math
const METRES = 0.1
const F32 = 5126,
  U8 = 5121,
  U16 = 5123,
  VERTEX = 34962,
  INDEX = 34963
const align = (n) => (n + 3) & ~3
const axes = ['XSin', 'XCos', 'YCos', 'YSin', 'ZSin', 'ZCos']
const channels = ['SCALAR', 'VEC2', 'VEC3', 'VEC4']
const clamp = (x) => min(1, max(0, x))

function normals({ pos: p, index: ix, seams }) {
  const n = new Float32Array(p.length)
  for (let i = 0; i < ix.length; i += 3) {
    const a = ix[i] * 3,
      b = ix[i + 1] * 3,
      c = ix[i + 2] * 3
    const x = p[b] - p[a],
      y = p[b + 1] - p[a + 1],
      z = p[b + 2] - p[a + 2]
    const u = p[c] - p[a],
      v = p[c + 1] - p[a + 1],
      w = p[c + 2] - p[a + 2]
    for (const k of [a, b, c]) {
      n[k] += y * w - z * v
      n[k + 1] += z * u - x * w
      n[k + 2] += x * v - y * u
    }
  }
  for (let i = 0; i < seams.length; i += 2) {
    const a = 3 * seams[i],
      b = 3 * seams[i + 1]
    for (let j = 0; j < 3; j++) n[a + j] = n[b + j] = n[a + j] + n[b + j]
  }
  for (let i = 0; i < n.length; i += 3) {
    const size = hypot(n[i], n[i + 1], n[i + 2])
    if (!size) throw new Error('Empty normal at ' + i / 3)
    for (let j = 0; j < 3; j++) n[i + j] /= size
  }
  return n
}

// Split each harmonic into quadrature components weighted in [0,1].
// The unanimated midpoint (six 0.5 weights) is the undeformed web mesh.
export function modulation(t) {
  return [cos(2.15 * t), sin(2.15 * t), cos(2.63 * t), sin(2.63 * t), cos(1.63 * t), sin(1.63 * t)].map(
    (k) => 0.5 + 0.5 * k,
  )
}

function transmit(part, warm, bone) {
  const { signals: marker, pos, uv } = part
  const n = pos.length / 3,
    base = new Float32Array(n * 3)
  const colors = new Uint8Array(4 * n),
    joints = new Uint8Array(4 * n),
    influence = new Uint8Array(4 * n)
  const shapes = axes.map(() => new Float32Array(pos.length))
  const eye = bone > 1 ? ocular(bone === 2 ? -1 : 1, warm) : null
  const body = warm ? [1, 0.323, 0.114] : [0.111, 0.472, 0.759]
  for (let i = 0; i < n; i++) {
    const k = i * 4,
      kind = marker[k],
      amp = marker[k + 1],
      f = marker[k + 2]
    const off = i * 3,
      x = pos[off],
      y = pos[off + 1],
      z = pos[off + 2]
    const a = uv[2 * i],
      b = uv[2 * i + 1]
    const value = [0.644 * sin(f), 0.644 * cos(f), 0.5 * cos(f), -0.5 * sin(f), sin(f), cos(f)]
    for (let ch = 0; ch < 3; ch++) {
      const l = 2 * ch
      shapes[l][off + ch] = 2 * amp * METRES * value[l]
      shapes[l + 1][off + ch] = 2 * amp * METRES * value[l + 1]
      base[off + ch] = METRES * (pos[off + ch] - amp * (value[l] + value[l + 1]))
    }
    joints[k] = bone
    influence[k] = 255
    let tint
    if (eye) {
      const theta = hypot(x - eye.x, y - eye.y) / eye.r
      const ring = Math.exp(-((theta - 0.72) ** 2) * 123) * Number(z > eye.z)
      tint = [
        0.007 + ring * 0.466,
        0.014 + ring * (warm ? 0.223 : 0.38),
        0.021 + ring * (warm ? 0.031 : 0.41),
      ]
    } else if (kind > 4.5) tint = kind > 5.5 ? [1, 0.961, 0.821] : [1, 0.671, 0.279]
    else {
      const rail = 0.5 + 0.5 * sin(16.7 * a + 51 * b + 2.6 * sin(7 * a))
      const mix = 0.129 + 0.19 * rail + (kind === 1 ? 0.434 * Math.abs(2 * b - 1) ** 6 : 0)
      tint = body.map((v) => v + (1 - v) * mix)
    }
    tint.forEach((v, j) => (colors[k + j] = Math.round(255 * clamp(v))))
    colors[k + 3] = 255
  }
  return { colors, joints, influence, base, shapes }
}

function stock(name, opacity, metallicFactor, roughnessFactor) {
  return {
    name,
    doubleSided: true,
    pbrMetallicRoughness: { baseColorFactor: [1, 1, 1, opacity], metallicFactor, roughnessFactor },
    ...(opacity < 1 ? { alphaMode: 'BLEND' } : {}),
  }
}
function limits(data, size) {
  const lo = Array(size).fill(Infinity),
    hi = Array(size).fill(-Infinity)
  for (let i = 0; i < data.length; i++) {
    const j = i % size
    if (!Number.isFinite(data[i])) throw new Error('Non-finite component')
    lo[j] = min(lo[j], data[i])
    hi[j] = max(hi[j], data[i])
  }
  return { min: lo, max: hi }
}

export function production(warm, reduced = false) {
  const label = warm ? 'Ambre' : 'Ecume'
  const nodes = [
    { name: 'Root', children: [1] },
    { name: 'Mantle', children: [2, 3] },
    ...[-1, 1].map((side) => {
      const { x, y, z } = ocular(side, warm)
      return { name: side < 0 ? 'Eye_A' : 'Eye_B', translation: [x * METRES, y * METRES, z * METRES] }
    }),
    { name: label, mesh: 0, skin: 0 },
  ]
  const mesh = { name: label, primitives: [], weights: axes.map(() => 0.5), extras: { targetNames: axes } }
  const doc = {
    asset: { version: '2.0', generator: 'Abyssarium / Chambre de nacre' },
    scene: 0,
    scenes: [{ name: label, nodes: [0, 4] }],
    nodes,
    meshes: [mesh],
    skins: [],
    buffers: [],
    bufferViews: [],
    accessors: [],
    animations: [],
    materials: [
      stock('Opale', 1, 0.106, 0.284),
      stock('Voile', 0.763, 0.137, 0.321),
      stock('Laiton', 1, 0.823, 0.239),
      stock('Cornee', 1, 0.096, 0.134),
    ],
  }
  const chunks = []
  let size = 0
  function attr(data, n = 1, componentType = F32, target = 0, bounds = false, normalized = false) {
    const type = n === 16 ? 'MAT4' : channels[n - 1]
    const view = { buffer: 0, byteOffset: size, byteLength: data.byteLength, ...(target ? { target } : {}) }
    const bufferView = doc.bufferViews.push(view) - 1
    const descriptor = { bufferView, componentType, type, count: data.length / n }
    if (bounds) Object.assign(descriptor, limits(data, n))
    if (normalized) descriptor.normalized = true
    chunks.push(new Uint8Array(data.buffer, data.byteOffset, data.byteLength))
    size += align(data.byteLength)
    return doc.accessors.push(descriptor) - 1
  }
  const inverse = new Float32Array(4 * 16)
  for (let i = 0; i < 4; i++) {
    for (let k = 0; k < 4; k++) inverse[i * 16 + k * 5] = 1
    if (i > 1) nodes[i].translation.forEach((v, k) => (inverse[16 * i + 12 + k] = -v))
  }
  doc.skins.push({
    name: label + '_Rig',
    joints: [0, 1, 2, 3],
    skeleton: 0,
    inverseBindMatrices: attr(inverse, 16),
  })
  const parts = [...sculpture(warm, reduced), eyeSurface(warm, -1, reduced), eyeSurface(warm, 1, reduced)]
  for (const [i, part] of parts.entries()) {
    if (part.pos.length / 3 >= 65535) throw new RangeError('16-bit vertex limit')
    const { base, shapes, colors, influence, joints } = transmit(part, warm, i < 3 ? 1 : i - 1)
    const attributes = {
      POSITION: attr(base, 3, F32, VERTEX, true),
      NORMAL: attr(normals(part), 3, F32, VERTEX),
      TEXCOORD_0: attr(part.uv, 2, F32, VERTEX),
      COLOR_0: attr(colors, 4, U8, VERTEX, false, true),
      JOINTS_0: attr(joints, 4, U8, VERTEX),
      WEIGHTS_0: attr(influence, 4, U8, VERTEX, false, true),
    }
    const targets = shapes.map((shape) => ({ POSITION: attr(shape, 3, F32, VERTEX, true) }))
    mesh.primitives.push({
      attributes,
      indices: attr(part.index, 1, U16, INDEX),
      material: min(i, 3),
      targets,
    })
  }
  function take(name, seconds, greeting) {
    const hz = 60,
      count = seconds * hz + 1
    const input = attr(
      Float32Array.from({ length: count }, (_, i) => i / hz),
      1,
      F32,
      0,
      true,
    )
    const poses = Array.from({ length: count }, (_, i) =>
      pulsePose(warm, i / hz, greeting ? max(0, 1 - i / hz) : 0),
    )
    const clip = { name, channels: [], samplers: [] }
    function track(node, path, fn) {
      const n = path === 'weights' ? 1 : path === 'rotation' ? 4 : 3
      const output = attr(Float32Array.from(poses.flatMap(fn)), n)
      const sampler = clip.samplers.push({ input, output, interpolation: 'LINEAR' }) - 1
      clip.channels.push({ sampler, target: { node, path } })
    }
    track(1, 'translation', (p) => [0, METRES * p.y, 0])
    track(1, 'rotation', ({ rx, rz }) => {
      const a = rx / 2,
        b = rz / 2
      return [sin(a) * cos(b), -sin(a) * sin(b), cos(a) * sin(b), cos(a) * cos(b)]
    })
    track(1, 'scale', (p) => [p.sx, p.sy, 1])
    for (const eye of [2, 3]) {
      track(eye, 'rotation', (p) => {
        const a = ((eye === 2 ? -1 : 1) * 0.421 + (warm ? 0.2 : -0.2) + 0.066 * cos(p.phase * 1.86)) / 2
        return [0, sin(a), 0, cos(a)]
      })
      track(eye, 'scale', (p) => [1, 1.08 - 0.911 * p.blink, 1])
    }
    track(4, 'weights', (p) => modulation(p.phase))
    doc.animations.push(clip)
  }
  take('Veille', 8, false)
  take('Appel', 2, true)
  doc.buffers = [{ byteLength: size }]
  const str = JSON.stringify(doc)
  const head = align(str.length)
  const out = new Uint8Array(28 + head + size)
  const view = new DataView(out.buffer)
  const word = (i, k) => view.setUint32(i, k, true)
  word(0, 0x46546c67)
  word(4, 2)
  word(8, out.length)
  word(12, head)
  word(16, 0x4e4f534a)
  out.fill(32, 20, 20 + head)
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i)
    if (c > 127) throw new Error('Non-ASCII scene data')
    out[20 + i] = c
  }
  word(20 + head, size)
  word(24 + head, 0x004e4942)
  for (const [i, chunk] of chunks.entries()) out.set(chunk, 28 + head + doc.bufferViews[i].byteOffset)
  return out
}
