import * as T from 'three'

// Every station shares the same rails and keystones. Keep the two moving
// leaves separate from the fixed jambs, the carriage and the hall.
export function casting(root, additional = {}) {
  const pool = new Map()
  const dummy = new T.Object3D()
  const shapes = {
    ...additional,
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
