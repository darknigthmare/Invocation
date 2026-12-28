import * as T from 'three'

// Sweep the actual mesh around the vertical axis once, in horizontal bands.
// Eight box corners would include empty air beyond every outstretched wing.
// Work in studio space so a reflected side, root scale or an instanced cord
// uses the very same orbit. Shadow pads and bloom sprites never affect fit.
export function orbitProfile(root, bounds, count = 40) {
  const p = new T.Vector3(),
    instance = new T.Matrix4(),
    matrix = new T.Matrix4()
  const profile = []
  const rate = count / Math.max(0.0001, bounds.max.y - bounds.min.y)
  root.traverseVisible((node) => {
    if (!node.isMesh || !node.material.depthWrite || node.name === 'Ground contact') return
    const n = node.isInstancedMesh ? node.count : 1
    const pos = node.geometry.attributes.position
    for (let i = 0; i < n; i++) {
      if (node.isInstancedMesh) {
        node.getMatrixAt(i, instance)
        matrix.multiplyMatrices(node.matrixWorld, instance)
      } else matrix.copy(node.matrixWorld)
      for (let j = 0; j < pos.count; j++) {
        if (node.userData.articulatedCluster) node.getVertexPosition(j, p)
        else p.fromBufferAttribute(pos, j)
        p.applyMatrix4(matrix)
        const k = T.MathUtils.clamp(Math.floor((p.y - bounds.min.y) * rate), 0, count - 1)
        const slice = (profile[k] ??= { lo: Infinity, hi: -Infinity, r2: 0 })
        slice.lo = Math.min(slice.lo, p.y)
        slice.hi = Math.max(slice.hi, p.y)
        slice.r2 = Math.max(slice.r2, p.x * p.x + p.z * p.z)
      }
    }
  })
  return profile.filter(Boolean).map(({ lo, hi, r2 }) => ({ lo, hi, r: Math.sqrt(r2) }))
}

// At elevation a, a point at height y and depth z reaches towards the lens
// by c*z+s*y. Maximise that plus its projected extent over all azimuths.
// The resulting distance depends on framing and inclination, never on yaw.
export function orbitDistance(profile, target, f, aspect, elevation, margin = 0.84) {
  const s = Math.sin(elevation),
    c = Math.cos(elevation),
    yGain = 1 / (margin * f)
  const side = Math.hypot(c, yGain / aspect)
  const upper = Math.abs(c - s * yGain),
    lower = Math.abs(c + s * yGain)
  let distance = 0.1
  for (const { lo, hi, r } of profile) {
    const high = hi - target,
      low = lo - target
    distance = Math.max(
      distance,
      Math.max(high * s, low * s) + r * side,
      high * (s + c * yGain) + r * upper,
      low * (s - c * yGain) + r * lower,
    )
  }
  return distance
}
