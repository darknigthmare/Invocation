import * as T from 'three'

// Deterministic room decorations never consume the simulation's stream.
export function variation(seed) {
  let n = seed >>> 0
  return () => (n = (Math.imul(n, 1664525) + 1013904223) >>> 0) / 4294967296
}

export function paint(rock, roughness, metalness = 0, vertexColors = false) {
  const m = new T.MeshStandardMaterial({ roughness, metalness, vertexColors })
  m.userData.rock = rock
  return m
}

// A variable radius tube, swept in the parallel-transport frame of a
// curve. The rings have shared vertices, also at the longitudinal seam.
export function fibre(path, steps, sides, section) {
  const pos = [],
    rgb = [],
    indices = []
  const frames = path.computeFrenetFrames(steps, false)
  const p = new T.Vector3(),
    v = new T.Vector3(),
    shade = new T.Color()
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    path.getPointAt(t, p)
    for (let k = 0; k < sides; k++) {
      const a = (k * 2 * Math.PI) / sides
      const r = section(t, a, shade)
      v.copy(p)
        .addScaledVector(frames.normals[i], Math.cos(a) * r)
        .addScaledVector(frames.binormals[i], Math.sin(a) * r)
      pos.push(v.x, v.y, v.z)
      rgb.push(shade.r, shade.g, shade.b)
      if (i < steps) {
        const x = i * sides + k,
          y = i * sides + ((k + 1) % sides)
        indices.push(x, y, x + sides, x + sides, y, y + sides)
      }
    }
  }
  return hull(pos, indices, rgb)
}
export function hull(pos, indices, rgb) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  if (rgb) g.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
  g.setIndex(indices)
  g.computeVertexNormals()
  g.computeBoundingSphere()
  return g
}

// An iron link hangs in a vertical plane. Equal arc-length spacing along
// a sagging cable keeps the alternating eyes interlocked at the ends too.
export function chain(tools, path, radius, tint, angle = 0) {
  const { shape, finish, place, level } = tools
  const mesh = shape('link' + level, () =>
    new T.TorusGeometry(1, 0.234, level === 2 ? 5 : 3, level === 2 ? 12 : 8).scale(0.76, 1.37, 1),
  )
  const steel = finish('rust', () => paint('frame', 0.46, 0.86))
  const n = Math.max(2, Math.round(path.getLength() / (radius * 2.15)))
  const turn = new T.Quaternion(),
    rotate = new T.Quaternion()
  const up = new T.Vector3(0, 1, 0),
    p = new T.Vector3(),
    d = new T.Vector3()
  for (let i = 0; i <= n; ++i) {
    const t = i / n
    path.getPointAt(t, p)
    path.getTangentAt(t, d)
    rotate.setFromAxisAngle(up, angle + (i % 2) * Math.PI * 0.5 + 0.116 * Math.sin(i * 3.48))
    turn.setFromUnitVectors(up, d).multiply(rotate)
    place(mesh, steel, tint, p.x, p.y, p.z, radius, radius, radius, turn)
  }
}
export function catenary(a, b, sag) {
  const pts = []
  for (let i = 0; i <= 12; ++i) {
    const t = i / 12
    const fall = sag * (1 - (Math.cosh(2 * t - 1) - 1) / (Math.cosh(1) - 1))
    const p = new T.Vector3(...a).lerp(new T.Vector3(...b), t)
    p.y -= fall
    pts.push(p)
  }
  return new T.CatmullRomCurve3(pts)
}
