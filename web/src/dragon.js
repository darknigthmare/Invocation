import * as T from 'three'
import { makeHead } from './dragon-head.js'
import { makeWings } from './dragon-wings.js'

const { sin, cos } = Math
const { lerp } = T.MathUtils

// Skin, shadow, iris, membrane and the exposed scales on the keel.
export const dragonColors = {
  ember: [0xb62f20, 0x451527, 0xffa02e, 0xd22926, 0xf98032],
  verdigris: [0x139375, 0x103246, 0x8cfff9, 0x087962, 0x78edba],
  obsidian: [0x493851, 0x171323, 0xff6134, 0x8e2046, 0xc75452],
  ivory: [0xf3daaa, 0x775560, 0x80e8ff, 0xd88358, 0xffbd76],
  violet: [0x663b9c, 0x282046, 0xe5aaff, 0x8f4ec4, 0xf490dc],
  ash: [0x6e747f, 0x22273c, 0xffbd44, 0x755451, 0xf4a361],
}

// A short bevelled sweep for claws, wire and back spines. All skin sections
// use the same local coordinates so they can be batched at their joints.
function primitiveTools({ bake }) {
  function scaled(parent, geo, color) {
    // Tile 2 on the opaque batch carries scales. Jewellery and membranes
    // retain the material grain without inheriting the animal's scales.
    const uv = geo.attributes.uv
    for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) + 2)
    bake(parent, geo, color)
  }
  function quill(parent, color, points, widths, steps = 8, segments = 5) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    const geo = new T.TubeGeometry(path, steps, 1, segments, false)
    const p = geo.attributes.position,
      n = geo.attributes.normal
    for (let i = 0; i <= steps; i++) {
      const centre = path.getPointAt(i / steps)
      const f = (i / steps) * (widths.length - 1)
      const k = Math.min(Math.floor(f), widths.length - 2)
      const radius = lerp(widths[k], widths[k + 1], f - k)
      for (let j = 0; j <= segments; j++) {
        const a = i * (segments + 1) + j
        p.setXYZ(
          a,
          centre.x + n.getX(a) * radius,
          centre.y + n.getY(a) * radius,
          centre.z + n.getZ(a) * radius,
        )
      }
    }
    // Close cut ends even when the adjoining plate moves independently.
    const indices = Array.from(geo.index.array)
    const end = steps * (segments + 1)
    for (let i = 1; i < segments - 1; i++) {
      if (widths[0]) indices.push(0, i, i + 1)
      if (widths.at(-1)) indices.push(end, end + i + 1, end + i)
    }
    geo.setIndex(indices)
    geo.computeVertexNormals()
    if (widths[0] > 0.09) scaled(parent, geo, color)
    else bake(parent, geo, color)
    return path
  }
  function paint(parent, geo, fn) {
    bake(parent, geo, 0xffffff)
    const { color, uv } = geo.attributes
    for (let i = 0; i < color.count; i++) {
      const c = fn(uv.getX(i), uv.getY(i)),
        value = color.getX(i)
      color.setXYZ(i, c.r * value, c.g * value, c.b * value)
    }
  }
  return { scaled, quill, paint }
}

function talons(c, parent, arm, side) {
  const { joint, orb, quill, jewel, skin, dark, ivory, gold, moves, pose } = c
  const root = arm ? joint(parent, 0.303 * side, 0.093, 0.076) : joint(parent, 0.229 * side, 0.831, -0.37)
  root.name = (arm ? 'Foreleg:' : 'Hindleg:') + side
  root.scale.x = side
  const bend = arm ? [0.239, -0.176, -0.081] : [0.113, -0.323, 0.242]
  const foot = arm ? [0.229, -0.414, 0.247] : [0.071, -0.708, 0.142]
  const radii = arm ? [0.124, 0.122, 0.068] : [0.195, 0.214, 0.098]
  orb(root, skin, 0, -0.071, 0, radii[0], radii[0] * 1.3, radii[0])
  quill(root, dark, [[0, 0, 0], [0.101, -0.156, bend[2] * 0.73], bend], radii, 13, 12)
  orb(root, skin, ...bend, radii[2] * 1.41)
  const shin = joint(root, ...bend)
  const shank = joint(shin, ...bend.map((v) => -v))
  const ankle = arm ? [0.267, -0.316, 0.051] : [0.116, -0.569, -0.046]
  quill(shank, skin, [bend, ankle, foot], [0.097, 0.105, 0.068], 16, 10)
  const spurs = arm ? 2 : 3
  for (let i = 0; i < spurs; i++) {
    const x = 0.069 + i * 0.042,
      y = -0.015 - i * 0.067
    const z = arm ? 0 : 0.036 * i
    quill(
      root,
      skin,
      [
        [x, y, z],
        [x + 0.146, y + 0.031, z - 0.025],
        [x + 0.201, y + 0.104, z - 0.112],
      ],
      [0.079, 0.047, 0],
      8,
    )
    jewel(root, gold, x + 0.089, y, z + 0.038, 0.016, 0.049, -0.68)
  }
  const [x, y, z] = foot
  const palm = joint(shank, x, y, z)
  orb(palm, dark, 0, -0.018, 0.04, 0.133, 0.079, 0.164)
  const count = arm ? 3 : 4
  for (let i = 0; i < count; i++) {
    const t = i - (count - 1) / 2
    const pad = [0.072 * t, -0.029, 0.122 - 0.022 * Math.abs(t)]
    orb(palm, skin, ...pad, 0.049, 0.061, 0.101)
    const [a, b, d] = pad
    const hook = arm ? 0.111 : 0.061
    quill(
      palm,
      ivory,
      [
        pad,
        [a * 1.14, b + 0.017, d + 0.087],
        [a * 1.14, b - 0.029, d + 0.147],
        [a * 0.87, b - hook, d + 0.166],
      ],
      [0.036, 0.033, 0.019, 0],
      10,
      7,
    )
    jewel(palm, gold, a, b + 0.056, d + 0.027, 0.022, 0.013)
  }
  const cusp = arm ? [0.251, -0.328, 0.15] : [0.113, -0.335, 0.368]
  jewel(shank, gold, ...cusp, 0.053, 0.099)
  jewel(shank, dark, cusp[0], cusp[1], cusp[2] + 0.025, 0.024, 0.059)
  moves.push((t, b) => {
    const tired = pose.resting + pose.sleeping
    const leap = pose.playing * sin(t * 5 + side)
    root.rotation.x =
      (arm ? -0.16 : 0.067) * b + 0.205 * tired - 0.118 * leap - (arm ? 0.27 : 0) * pose.feeding
    shin.rotation.x = arm
      ? -0.176 * pose.friendly - 0.25 * pose.feeding - 0.121 * sin(t * 2 + side)
      : 0.107 * b + 0.127 * leap
    palm.rotation.x = (arm ? 0.25 : 0.156) + 0.197 * tired - 0.073 * b
  })
}

function tail(c) {
  const { joint, body, quill, jewel, orb, skin, dark, ivory, light, gold, anatomy, moves, pose } = c
  // The next joint is always at the exact end of the previous segment.
  // Local bends accumulate towards the mobile vane without opening a gap.
  const path = [
    [0, 0.761, -0.516],
    [0, 0.673, -0.921],
    [0.243, 0.431, -1.213],
    [0.736, 0.275, -1.2],
    [1.223, 0.235, -0.969],
    [1.523, 0.291, -0.518],
    [1.621, 0.413, -0.144],
    [1.517, 0.658, 0.076],
  ]
  const width = [0.227, 0.174, 0.135, 0.101, 0.079, 0.056, 0.037, 0.019]
  let parent = body
  for (let i = 0; i < path.length - 1; i++) {
    const offset = i === 0 ? path[0] : path[i].map((p, k) => p - path[i - 1][k])
    const pivot = joint(parent, ...offset)
    pivot.name = 'Tail:' + i
    parent = pivot
    const before = path[Math.max(0, i - 1)],
      after = path[Math.min(path.length - 1, i + 2)]
    const local = [before, path[i], path[i + 1], after].map(
      (p) => new T.Vector3(...p.map((v, k) => v - path[i][k])),
    )
    const line = new T.CatmullRomCurve3(local, false, 'catmullrom')
    const axis = (u) => line.getPoint((u + 1) / 3).toArray()
    quill(pivot, skin, [axis(0), axis(0.33), axis(0.67), axis(1)], [width[i], width[i + 1]], 10, 10)
    orb(pivot, dark, 0, 0, 0, width[i] * 1.015)
    for (let j = 0; j < 2; j++) {
      const [x, y, z] = axis(0.213 + 0.452 * j)
      const length = (width[i] + 0.08) * 0.85
      const dir = axis(0.15 + j * 0.41).map((v, k) => axis(0.4 + j * 0.41)[k] - v)
      quill(
        pivot,
        j ? gold : dark,
        [
          [x, y + width[i] * 0.81, z],
          [x + dir[0] * 0.37, y + length, z + dir[2] * 0.37],
          [x + dir[0], y + length * 1.33, z + dir[2]],
        ],
        [width[i] * 0.43, width[i] * 0.22, 0],
        6,
      )
    }
    if (i === path.length - 2) {
      const tip = joint(pivot, ...axis(1))
      if (anatomy.tail === 'feathered') {
        for (let j = -3; j <= 3; j++) {
          const y = 0.379 - Math.abs(j) * 0.04
          quill(
            tip,
            j % 2 ? light : skin,
            [
              [0.019, -0.02, 0],
              [-0.046 + 0.041 * j, y * 0.45, 0.042 * j],
              [-0.087 + 0.089 * j, y, 0.077 * j],
            ],
            [0.012, 0.045, 0],
            10,
          )
        }
      } else {
        for (let j = -1; j <= 1; j++) {
          quill(
            tip,
            ivory,
            [
              [0.024, -0.024, -0.03],
              [-0.063 + 0.051 * j, 0.132, 0.066 * j],
              [-0.132 + 0.112 * j, 0.265 - 0.075 * Math.abs(j), 0.161 * j],
            ],
            [0.031, 0.057, 0],
            9,
            7,
          )
        }
      }
      jewel(tip, gold, 0, 0, 0, 0.048, 0.095, 0.34)
    }
    moves.push((t) => {
      const phase = t * 1.85 - i * 0.58
      pivot.rotation.y = sin(phase) * (0.047 + 0.038 * pose.friendly + 0.023 * pose.playing)
      pivot.rotation.x = 0.023 * cos(phase)
    })
  }
}

function mantle(c, torso) {
  const { orb, quill, jewel, brooch, skin, light, dark, ivory, gold, glint } = c
  orb(torso, skin, 0, -0.106, 0.037, 0.315, 0.346, 0.262)
  for (const s of [-1, 1]) {
    const bands = [
      [
        [0, -0.232, 0.317],
        [s * 0.202, -0.144, 0.287],
        [s * 0.34, 0.096, 0.221],
        [s * 0.215, 0.227, -0.086],
      ],
      [
        [0, -0.126, 0.355],
        [s * 0.213, -0.069, 0.302],
        [s * 0.341, 0.144, 0.166],
        [s * 0.2, 0.21, -0.104],
      ],
    ]
    for (const wire of bands) {
      const line = quill(torso, gold, wire, [0.015, 0.023, 0.012], 16, 7)
      for (let i = 1; i < 8; i++) {
        const p = line.getPointAt(i * 0.081)
        jewel(torso, i % 2 ? ivory : dark, p.x, p.y, p.z + 0.022, 0.014, 0.026, -s * 0.55)
      }
    }
    for (let i = 0; i < 4; i++) {
      const y = 0.169 - i * 0.087
      quill(
        torso,
        dark,
        [
          [s * 0.113, y, 0.061],
          [s * 0.267, y, 0.148],
          [s * 0.419, y - 0.092, 0.098],
        ],
        [0.119, 0.086, 0],
        9,
        8,
      )
    }
  }
  for (let i = 0; i < 6; i++) {
    const y = 0.143 - i * 0.103
    const z = 0.259 + 0.02 * i - 0.008 * i * i
    orb(torso, i % 2 ? skin : dark, 0, y, z, 0.211 - i * 0.012, 0.081, 0.081)
    for (const s of [-1, 1]) {
      quill(
        torso,
        light,
        [
          [0, y - 0.053, z + 0.064],
          [s * 0.105, y - 0.028, z + 0.066],
          [s * (0.237 - 0.009 * i), y + 0.031, z - 0.068],
        ],
        [0.008, 0.023, 0],
        11,
      )
    }
    jewel(torso, light, 0, y - 0.021, z + 0.071, 0.046, 0.048)
  }
  brooch(torso, 0, -0.127, 0.37, 0.104)
  glint(torso, 0, -0.127, 0.474, 0.208)
}

export function makeDragon(ctx) {
  const c = { ...ctx, ...primitiveTools(ctx) }
  const { joint, body, quill, orb, gaze, skin, dark, gold, ivory, light, moves, pose, anatomy } = c
  const torso = joint(body, 0, 1.008, 0.02)
  torso.name = 'Keel'
  quill(
    torso,
    skin,
    [
      [0, -0.295, -0.736],
      [0, -0.256, -0.411],
      [0, -0.041, -0.131],
      [0, 0.017, 0.05],
      [0, 0.235, 0.051],
    ],
    [0.129, 0.319, 0.344, 0.296, 0.206],
    25,
    20,
  )
  mantle(c, torso)
  for (const s of [-1, 1]) {
    talons(c, body, false, s)
    if (anatomy.arms === 2) talons(c, torso, true, s)
  }
  const neck = joint(torso, 0, 0.2, 0.05)
  neck.name = 'Neck'
  const head = joint(neck, 0, 0.54, 0.317)
  quill(
    neck,
    skin,
    [
      [0, -0.086, 0],
      [0, 0.155, -0.039],
      [0, 0.392, 0.094],
      [0, 0.541, 0.334],
    ],
    [0.219, 0.185, 0.139, 0.166],
    25,
    16,
  )
  for (let i = 0; i < 5; i++) {
    const y = i * 0.078,
      z = 0.163 - 0.014 * i + 0.0075 * i * i
    orb(neck, i % 2 ? light : skin, 0, y, z, 0.143 - 0.007 * i, 0.068, 0.047)
    for (const s of [-1, 1]) {
      quill(
        neck,
        dark,
        [
          [s * 0.117, y, 0.072],
          [s * 0.196, y + 0.021, -0.021],
          [s * 0.273, y + 0.049, -0.143],
        ],
        [0.079, 0.047, 0],
        7,
        7,
      )
      quill(
        neck,
        gold,
        [
          [0, y - 0.031, z + 0.049],
          [s * 0.097, y - 0.018, z + 0.025],
          [s * 0.164, y + 0.044, z - 0.096],
        ],
        [0.006, 0.011, 0],
        10,
      )
    }
  }
  for (let i = 0; i < 8; i++) {
    const y = 0.439 - i * 0.068,
      z = 0.136 - i * 0.047 + 0.003 * i * i
    quill(
      neck,
      i % 2 ? dark : ivory,
      [
        [0, y, z],
        [0, y + 0.045, z - 0.18],
        [0, y + 0.169, z - 0.269],
      ],
      [0.073, 0.056, 0],
      10,
      6,
    )
  }
  makeHead(c, head)
  gaze(head)
  makeWings(c, torso)
  tail(c)
  moves.push((t, b) => {
    torso.rotation.y = 0.041 * sin(t * 1.16)
    torso.rotation.x = 0.022 * b + 0.056 * pose.feeding
    torso.scale.x = 1 + 0.016 * b
    neck.rotation.y = head.rotation.y * 0.216
    neck.rotation.x = 0.026 * b + 0.121 * pose.hungry + 0.134 * pose.sleeping
    // Neck rotation shares the gaze arc rather than amplifying extreme turns.
    head.rotation.y *= 0.817
    head.rotation.x = 0.114 + 0.756 * head.rotation.x
  })
  return joint(head, 0, -0.151, 0.58)
}
