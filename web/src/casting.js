import * as T from 'three'

// Six planar panels with a constant-radius bevel, shared UVs per face and
// analytical normals where the fillet crosses the edge. Keep an index buffer
// so stationery, brass trim and enamel can be cast in the same vertex batch.
export function die(width, height, depth, fillet = 0.024, steps = 2) {
  const box = new T.BoxGeometry(1, 1, 1, 2 * steps + 1, 2 * steps + 1, 2 * steps + 1)
  const { position, normal, uv } = box.attributes
  const size = [width, height, depth]
  const r = Math.min(fillet, ...size.map((s) => s * 0.497))
  const p = new T.Vector3(),
    n = new T.Vector3()
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    for (let k = 0; k < 3; k++) {
      const v = p.getComponent(k)
      const band = Math.round(Math.abs(v) * (2 * steps + 1) - 0.5)
      n.setComponent(k, (Math.sign(v) * band) / steps)
      p.setComponent(k, Math.sign(v) * (size[k] * 0.5 - r))
    }
    n.normalize()
    p.addScaledVector(n, r)
    position.setXYZ(i, p.x, p.y, p.z)
    normal.setXYZ(i, n.x, n.y, n.z)
    const face = Math.floor(i / (2 * steps + 2) ** 2)
    const [a, b] = face < 2 ? [2, 1] : face < 4 ? [0, 2] : [0, 1]
    uv.setXY(
      i,
      0.5 + ((face === 0 || face === 5 ? -1 : 1) * p.getComponent(a)) / size[a],
      0.5 + ((face === 2 ? -1 : 1) * p.getComponent(b)) / size[b],
    )
  }
  return box
}
