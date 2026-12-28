import * as T from 'three'

// Sow on triangles in proportion to surface area. The roots are a few
// millimetres under the surface. The two sides of each tuft share one tip.
// Distribute long guard hairs first, so reduced levels retain the contour.
export function bristles(c, parent, skin, { count, length, breadth, flow, color, filter = () => true }) {
  const { position, normal } = skin.attributes
  const faces = skin.index.array,
    ends = [],
    cells = []
  const a = new T.Vector3(),
    b = new T.Vector3(),
    d = new T.Vector3()
  const axis = new T.Vector3(),
    root = new T.Vector3(),
    cross = new T.Vector3()
  const lean = new T.Vector3(...flow),
    along = new T.Vector3()
  const read = (i, source = position) => {
    a.fromBufferAttribute(source, faces[i])
    b.fromBufferAttribute(source, faces[i + 1])
    d.fromBufferAttribute(source, faces[i + 2])
  }
  let area = 0
  for (let j = 0; j < faces.length; j += 3) {
    read(j)
    root
      .copy(a)
      .add(b)
      .add(d)
      .multiplyScalar(1 / 3)
    if (!filter(root)) continue
    const weight = b.sub(a).cross(d.sub(a)).length()
    if (weight <= 1e-10) continue
    area += weight
    ends.push(area)
    cells.push(j)
  }
  if (!cells.length) return
  const vertices = [],
    tex = [],
    indices = []
  const limit = Math.ceil(count * 0.27)
  for (let i = 0; i < count; i++) {
    const k = T.MathUtils.clamp(find(ends, c.random() * area), 0, cells.length - 1)
    const u = Math.sqrt(c.random()),
      v = c.random() * u
    const sample = (out, attr) => {
      read(cells[k], attr)
      out
        .copy(a)
        .multiplyScalar(1 - u)
        .addScaledVector(b, u - v)
        .addScaledVector(d, v)
    }
    sample(root, position)
    sample(axis, normal)
    axis.normalize()
    along.copy(lean).addScaledVector(axis, -axis.dot(lean))
    cross.crossVectors(axis, along)
    if (cross.lengthSq() < 1e-9) {
      cross.set(1, 0, 0)
      if (Math.abs(axis.x) > 0.8) cross.set(0, 0, 1)
      cross.addScaledVector(axis, -cross.dot(axis))
    }
    cross.normalize().applyAxisAngle(axis, (c.random() - 0.5) * 2.65)
    const l = length * (i < limit ? 0.876 : 0.274) * (0.918 + c.random() * 0.427)
    const w = breadth * (0.57 + c.random() * 0.58)
    const spread = (c.random() - 0.5) * l * 0.52
    const knot = (side, t) => {
      a.copy(root).addScaledVector(axis, -0.009 + l * t * (1 - 0.348 * t))
      a.addScaledVector(along, t * l * (0.21 + 0.811 * t))
      a.addScaledVector(cross, w * side * (1 - t) + spread * t * t)
      vertices.push(a.x, a.y, a.z)
      tex.push(0.5 + 0.5 * side, 4 + t)
    }
    knot(-1, 0)
    knot(1, 0)
    knot(-1, 0.52)
    knot(1, 0.52)
    knot(0, 1)
    const p = 5 * i
    indices.push(p, p + 1, p + 2, p + 2, p + 1, p + 3, p + 2, p + 3, p + 4)
  }
  const hair = new T.BufferGeometry()
  hair.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  hair.setAttribute('uv', new T.Float32BufferAttribute(tex, 2))
  hair.setIndex(indices)
  hair.computeVertexNormals()
  hair.userData.coarseCount = limit * 9
  c.bake(parent, hair, color)
}

function find(ends, target) {
  let lo = 0,
    hi = ends.length
  while (lo < hi) {
    const mid = (lo + hi) >> 1
    if (ends[mid] <= target) lo = mid + 1
    else hi = mid
  }
  return lo
}
