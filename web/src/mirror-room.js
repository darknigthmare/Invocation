import * as T from 'three'
import { noiseMap } from './rift-sky.js'
import { glowMap } from './hall-art.js'
import { atmospherics } from './hall-surface.js'
import { stonework, pi, tau, sides, gold, brass, iron, ink, slate } from './crucible-art-stone.js'
import { fragment } from './mirror-art-material.js'

const offset = 0.42,
  spring = 1.9,
  depth = -1.05,
  hinge = 1.22
const blue = 0x5ea8d7,
  shine = 0x77f6ed,
  bone = 0xffdda1
const edge = (s, r, t, z) => [
  s * ((r + offset) * Math.cos(t * Math.acos(offset / (r + offset))) - offset),
  spring + (r + offset) * Math.sin(t * Math.acos(offset / (r + offset))),
  z,
]
const contour = (s, r, z) => [[s * r, 0, z], ...Array.from({ length: 27 }, (_, j) => edge(s, r, j / 26, z))]

function archFrame({ curve, rod, gem, put, column }, s) {
  // Fill the spandrel behind the rim, clear of the moving doors.
  const wall = new T.Shape()
  wall.moveTo(s * 1.42, 3.647)
  wall.lineTo(s * 1.42, spring)
  for (const [x, y] of contour(s, 1.336, 0).slice(1)) wall.lineTo(x, y)
  wall.lineTo(0, 3.647)
  wall.closePath()
  put(new T.ShapeGeometry(wall), 0, 0, -0.116, ink)
  for (const [r, w, z, c, k] of [
    [1.344, 0.122, 0, slate],
    [1.271, 0.052, 0.059, iron],
    [1.228, 0.021, 0.071, gold],
    [1.253, 0.011, 0.097, brass],
    [1.294, 0.014, 0.132, gold],
    [1.363, 0.022, 0.114, brass],
    [1.399, 0.012, 0.123, gold],
  ]) {
    const path = contour(s, r, z)
    column(s * r, spring * 0.5, z, w, spring, c, w, k, 10)
    curve(path.slice(1), w, c, k, 29)
  }
  for (let i = 0; i < 18; i++) {
    const u = (i + 0.5) / 18
    const a = edge(s, 1.307, u, 0.122),
      b = edge(s, 1.422, u, 0.122)
    rod(a, b, 0.012, 0.009, i % 3 === 0 ? gold : brass)
    if (i % 3 === 0) gem(...edge(s, 1.341, u, 0.154), 0.022, 0.03, shine, 3)
  }
  // Cusped arcading along the outside of the pointed arch.
  for (let i = 0; i < 7; i++) {
    const path = [0, 0.18, 0.5, 0.82, 1].map((t) =>
      edge(s, 1.402 + 0.153 * Math.sin(t * pi), (i + t) / 7, 0.052),
    )
    curve(path, 0.016, gold, 1, 10)
    gem(...edge(s, 1.446, (i + 0.5) / 7, 0.059), 0.026, 0.041, blue, 3)
  }
}

function leaf({ put, curve, gem, box }, s, rand) {
  const shape = new T.Shape()
  shape.moveTo(0, 0)
  for (const [x, y] of contour(s, hinge, 0)) shape.lineTo(x, y)
  shape.closePath()
  put(new T.ShapeGeometry(shape), 0, 0, 0, 0xffffff, 5)
  const crest = contour(s, 1.173, 0.017)
  curve(crest.slice(1), 0.012, gold, 1, 34)
  box(s * 1.173, spring / 2, 0.017, 0.024, spring, 0.028, gold)
  box(s * 0.008, 1.714, 0.015, 0.016, 3.428, 0.028, brass)
  box(s * 0.62, 0.045, 0.013, 1.22, 0.091, 0.063, brass)
  for (const y of [0.11, 0.18, 2.52, 2.63, 3.264]) {
    gem(0.014 * s, y, 0.031, 0.028, 0.088, brass)
  }
  for (const high of [false, true]) {
    const anchor = (x, y) => [s * x, high ? 2.387 + y : 0.12 + y, 0.026]
    for (const k of [0.093, 0.188, 0.301]) {
      curve(
        [
          anchor(k * 0.28, high ? 0.854 - k : 0),
          anchor(0.31, high ? 0.57 - k : k * 0.5),
          anchor(0.771, high ? 0.314 - k * 0.56 : k * 0.9),
          anchor(1.153 - k * 0.27, high ? -0.175 - k * 0.6 : 0.496 + k),
        ],
        0.008,
        gold,
        1,
        15,
      )
    }
    curve(
      [
        anchor(0.015, high ? 0.424 : 0.027),
        anchor(0.363, high ? 0.081 : 0.271),
        anchor(0.82, high ? 0.117 : 0.268),
        anchor(0.992, high ? 0.321 : 0.147),
        anchor(0.863, high ? 0.382 : 0.061),
        anchor(0.796, high ? 0.277 : 0.14),
      ],
      0.013,
      brass,
      1,
      25,
    )
  }
  for (let i = 0; i < 74; i++) {
    const x = (0.034 + rand() * 1.08) * s,
      y = 0.2 + rand() * 2.49
    const r = 0.004 + 0.013 * rand() ** 5
    gem(x, y, 0.019, r, r * (i % 9 ? 1.26 : 3.74), i % 3 ? blue : bone, 3)
  }
  for (const f of [0.33, 0.5, 0.66]) {
    const y = spring + f * 1.38
    curve(
      [
        [0.03 * s, y - 0.116, 0.026],
        [s * 0.14, y, 0.03],
        [s * 0.03, y + 0.116, 0.026],
      ],
      0.008,
      gold,
      1,
      8,
    )
    gem(s * 0.054, y, 0.042, 0.019, 0.041, shine, 3)
  }
}

function rose(tools, x, y, z, r) {
  const { ring, curve, gem, rod } = tools
  for (const v of [0.303, 0.394, 0.91, 1])
    ring(x, y, z, r * v, r * 0.026, v === 0.91 ? brass : gold, false, 1, 30)
  for (let j = 0; j < 10; j++) {
    const point = (angle, d) => [x + Math.sin(angle) * r * d, y + Math.cos(angle) * r * d, z]
    const a = (j * tau) / 10
    curve(
      [point(a, 0.38), point(a - 0.218, 0.63), point(a, 0.923), point(a + 0.218, 0.63), point(a, 0.38)],
      r * 0.024,
      brass,
      1,
      9,
    )
    gem(...point(a, 0.716), r * 0.039, r * 0.087, shine, 3)
  }
  gem(x, y, z, 0.077, 0.181, shine, 3)
}

function vault(tools, billboard) {
  const { put, curve, ring, box, rod, gem } = tools
  // In portrait, the camera sees the entire upper gallery above the doors.
  box(0, 9.78, -1.427, 24, 12.4, 0.166, slate)
  box(0, 3.644, -1.233, 10, 0.094, 0.153, iron)
  box(0, 3.673, -1.143, 10, 0.021, 0.033, brass)
  const y = 4.926
  put(new T.CircleGeometry(1.094, 64), 0, y, -1.138, blue, 8)
  for (const [r, w, c] of [
    [1.141, 0.088, iron],
    [1.113, 0.029, gold],
    [1.236, 0.023, brass],
  ]) {
    ring(0, y, -1.108, r, w, c, false, undefined, 64)
  }
  rose(tools, 0, y, -1.071, 1.087)
  billboard(0, y, -0.985, 3.66, 3.66, blue, 0.291)
  for (const dir of sides) {
    // The ribs meet in a point directly over the stained glass.
    for (const [r, w, z, c] of [
      [2.939, 0.169, -1.095, iron],
      [2.816, 0.033, -0.961, brass],
      [2.774, 0.018, -0.93, gold],
      [2.993, 0.042, -0.923, gold],
    ]) {
      curve(
        contour(dir, r, z)
          .slice(1)
          .map(([x, y, z]) => [x, y + 3.173, z]),
        w,
        c,
        undefined,
        23,
      )
    }
    for (const s of sides) {
      for (const [r, w, c] of [
        [0.729, 0.082, iron],
        [0.697, 0.036, brass],
        [0.654, 0.011, gold],
      ]) {
        const x = dir * 1.996
        curve(
          contour(s, r, -1.037)
            .slice(1)
            .map(([dx, y, z]) => [x + dx, y + 2.861, z]),
          w,
          c,
          undefined,
          14,
        )
        rod([x + s * r, 3.814, -1.037], [x + s * r, 4.761, -1.037], w, w, c)
      }
    }
    const x = dir * 1.996
    rod([x, 4.461, -0.831], [x, 5.85, -0.831], 0.013, 0.013, brass)
    gem(x, 4.463, -0.831, 0.167, 0.368, gold)
    gem(x, 4.463, -0.736, 0.144, 0.29, shine, 3)
    billboard(x, 4.463, -0.551, 1.27, 1.482, shine, 0.42)
    curve(
      [
        [dir * 0.12, 3.317, -0.893],
        [dir * 0.477, 3.621, -0.88],
        [dir * 0.949, 3.785, -0.873],
        [dir * 1.313, 4.369, -0.897],
      ],
      0.026,
      brass,
    )
    curve(
      [
        [dir * 0.087, 6.182, -1.03],
        [dir * 1.36, 5.849, -1.036],
        [dir * 2.581, 4.927, -1.038],
      ],
      0.047,
      brass,
    )
  }
  rose(tools, 0, 6.924, -1.048, 0.557)
  billboard(0, 6.924, -0.79, 1.497, 1.43, shine, 0.43)
}

function pier({ column, gem }, x, z, r) {
  const rear = z < -2
  const height = x === 0 ? 3.108 : 5.04
  column(x, height * 0.5, z, r * 0.769, height, ink)
  for (let i = 0; !rear && i < 9; i++) {
    const a = (i * tau) / 9
    column(
      x + 0.786 * r * Math.cos(a),
      height * 0.5,
      z + r * 0.786 * Math.sin(a),
      0.21 * r,
      height,
      i % 3 ? slate : iron,
      0.223 * r,
      undefined,
      7,
    )
  }
  for (const y of rear || x === 0 ? [0, 1.81] : [0, 1.81, 3.661]) {
    for (const [size, h, dy, shade] of [
      [1.007, 0.036, 0.321, gold],
      [1.13, 0.052, 0.284, brass],
      [1.28, 0.071, 0.239, iron],
      [1.21, 0.19, 0.111, slate],
      [1.35, 0.067, 0.028, brass],
    ]) {
      column(x, y + dy, z, size * r, h, shade, size * r, undefined, 10)
    }
    gem(x, y + 0.131, z + 1.24 * r, r * 0.216, 0.134, gold)
    gem(x, y + 0.131, z + 1.4 * r, r * 0.117, 0.085, shine, 3)
  }
}

function candles({ column, rod, gem }, billboard, x, y, z) {
  column(x, y / 2, z, 0.113, y, brass, 0.086)
  for (const j of [0, 0.084, 0.173, y - 0.173, y - 0.052]) {
    column(x, j, z, 0.189, 0.067, iron, 0.21)
    column(x, j + 0.053, z, 0.19, 0.042, gold)
  }
  for (let i = -1; i <= 1; i++) {
    const px = x + 0.218 * i,
      py = y + (i === 0 ? 0.37 : 0)
    rod([x, y - 0.35, z], [px, py, z], 0.047, 0.036, brass)
    column(px, py, z, 0.062, 0.1, gold, 0.117)
    column(px, py + 0.182, z, 0.062, 0.26, 0xf8c888)
    gem(px, py + 0.411, z, 0.043, 0.115, bone, 3)
    billboard(px, py + 0.416, z + 0.042, 0.104, 0.275, 0xffcb71, 2.41, 4)
    billboard(px, py + 0.416, z + 0.06, 1.094, 1.134, 0xff6a22, 0.53, 1)
  }
}

function silk({ put, curve }, s) {
  const cols = 48,
    rows = 16
  const drape = new T.PlaneGeometry(1, 1, cols, rows)
  const p = drape.attributes.position
  for (let i = 0; i <= cols; i++) {
    for (let j = 0; j <= rows; j++) {
      const u = i / cols,
        v = j / rows
      const width = 0.153 + 1.05 * (1 - v) + 0.54 * Math.cos(v * tau * 0.66) ** 2
      const pull = 0.486 * Math.sin(v * pi)
      const wave = 0.091 * Math.cos(u * 48 + 2 * v) + 0.074 * Math.sin(u * 19 - v)
      p.setXYZ(
        i + j * (cols + 1),
        s * (3.816 + pull + (u - 0.67) * width),
        4.823 - 4.817 * v + 0.053 * Math.sin(u * 23) * v,
        -0.145 + wave - 0.813 * (v - 0.6) ** 2,
      )
    }
  }
  drape.computeVertexNormals()
  put(drape, 0, 0, 0, 0x972332, 7)
  for (const k of [0, 2, cols - 2]) {
    const edge = []
    for (let j = 0; j <= rows; j++) {
      const i = j * (cols + 1) + k
      edge.push([p.getX(i), p.getY(i), p.getZ(i) + 0.016])
    }
    curve(edge, 0.012, gold, 1, rows)
  }
}

export function mirrorRoom() {
  const root = new T.Group()
  let seed = 910077
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const time = { value: 0 },
    transit = { value: new T.Vector2() }
  const carriages = { value: new T.Vector3(0.65, 0.65, 1) }
  const uniforms = { time, transit, carriages, clouds: { value: noiseMap(rand) } }
  const tools = stonework(uniforms)
  const { put, box, gem, finish } = tools
  const air = atmospherics(root, glowMap(), rand, time, { value: 0 })
  const { billboard } = air
  const arches = new T.Group()
  const leaves = []
  const panels = []
  for (const s of sides) archFrame(tools, s)
  gem(0, 3.516, 0.134, 0.138, 0.311, brass)
  gem(0, 3.516, 0.227, 0.068, 0.144, shine, 3)
  finish(arches)
  for (const s of sides) {
    const panel = new T.Group()
    leaf(tools, s, rand)
    finish(panel)
    panels.push(panel)
  }
  const material = arches.children[0].material
  material.side = T.DoubleSide
  material.fragmentShader = fragment
  for (const dir of sides) {
    const x = 1.42 * dir
    const opening = arches.clone()
    opening.position.set(x, 0, depth)
    root.add(opening)
    for (const [i, s] of sides.entries()) {
      // Opposite hinge offsets preserve continuous local glass coordinates.
      const pivot = new T.Group()
      pivot.position.set(x + s * hinge, 0, depth)
      const panel = panels[i].clone()
      panel.position.x = -s * hinge
      pivot.add(panel)
      root.add(pivot)
      leaves.push({ pivot, dir, s })
    }
    for (const z of [-2.65, -4.41]) {
      pier(tools, 2 * x, z, 0.166)
      if (dir === 1) pier(tools, 0, z, 0.166)
      for (const s of sides) billboard(x + s * 1.1, 1.8, z, 0.463, 3.174, shine, 0.268)
    }
    for (let i = 0; i < 123; i++) {
      const r = 0.019 + 0.08 * rand() ** 6
      billboard(x + 2.42 * (rand() - 0.5), rand() * 3.43, -1.98 - rand() * 3.83, r, r, shine, 0.89, 2)
    }
    box(dir * 7.42, 2.5, -1.564, 9.16, 5, 0.321, ink)
    pier(tools, 2.87 * dir, depth, 0.197)
    pier(tools, 3.71 * dir, -0.57, 0.356)
    silk(tools, dir)
    candles(tools, billboard, dir * 3.251, 1.127, 0.211)
    candles(tools, billboard, dir * 3.864, 0.784, 1.57)
    pier(tools, dir * 4.432, 1.26, 0.407)
    rose(tools, dir * 2.785, 3.166, -0.918, 0.328)
    billboard(dir * 2.785, 3.166, -0.84, 0.687, 0.687, shine, 0.45)
  }
  put(new T.PlaneGeometry(16, 7.5), 0, 3.75, -5.835, ink, 6)
  put(new T.PlaneGeometry(24, 22).rotateX(-pi / 2), 0, 0, 0, slate, 4)
  vault(tools, billboard)
  box(0, 2.966, -1.147, 0.47, 1.29, 0.208, ink)
  pier(tools, 0, depth, 0.161)
  rose(tools, 0, 3.103, -0.78, 0.385)
  billboard(0, 3.103, -0.63, 0.812, 0.973, shine, 0.23)
  for (let i = 0; i < 309; i++) {
    const size = 0.023 + rand() ** 5 * 0.052
    billboard(
      rand() * 9 - 4.5,
      rand() * 4,
      -0.79 + rand() * 2.93,
      size,
      size,
      i % 3 ? 0xffd69a : shine,
      0.841,
      2,
    )
  }
  finish(root)
  air.finish()
  root.userData.update = (t, reduced, side, open = 0, z = 0.65, intact = 1) => {
    time.value = reduced ? 0 : t
    transit.value.set(side === 0 ? open : 0, side === 1 ? open : 0)
    carriages.value.set(side === 0 ? z : 0.65, side === 1 ? z : 0.65, intact)
    for (const { pivot, dir, s } of leaves)
      pivot.rotation.y = -s * pi * 0.5 * (dir < 0 ? transit.value.x : transit.value.y)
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
