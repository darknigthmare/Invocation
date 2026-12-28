import { Matrix4, Vector3 } from 'three'

// Record the radial envelope once, while loading a specimen. A frontal
// bounding box misses the corners of long fins when the player turns it.
export function envelope(root) {
  const pos = new Vector3(),
    transform = new Matrix4()
  let bottom = Infinity,
    top = -Infinity,
    radius2 = 0
  root.updateMatrixWorld(true)
  root.traverseVisible((mesh) => {
    if (!mesh.isMesh || mesh.name === 'Ground contact' || !mesh.material.depthWrite) return
    const n = mesh.isInstancedMesh ? mesh.count : 1
    for (let i = 0; i < n; i++) {
      if (mesh.isInstancedMesh) {
        mesh.getMatrixAt(i, transform)
        transform.premultiply(mesh.matrixWorld)
      } else transform.copy(mesh.matrixWorld)
      const attr = mesh.geometry.attributes.position
      for (let j = 0; j < attr.count; j++) {
        mesh.getVertexPosition(j, pos).applyMatrix4(transform)
        radius2 = Math.max(radius2, pos.x ** 2 + pos.z ** 2)
        bottom = Math.min(bottom, pos.y)
        top = Math.max(top, pos.y)
      }
    }
  })
  if (!Number.isFinite(bottom)) return { height: 2, radius: 1, center: 1 }
  return {
    height: Math.max(0.01, top - bottom),
    center: (bottom + top) / 2,
    radius: Math.max(0.01, Math.sqrt(radius2)),
  }
}

// Both offspring share the same camera scale. Their 75% / 125% difference
// must survive the framing of the projected siblings and the family record.
export function arrange(actors) {
  const pair = actors.length === 2
  const boxes = actors.map(({ group }) => envelope(group))
  const scale = Math.min(
    ...boxes.map((b) => Math.min((pair ? 1.17 : 2.316) / b.radius, (pair ? 3.58 : 4.181) / b.height)),
  )
  actors.forEach(({ group }, i) => {
    group.scale.setScalar(scale)
    group.position.set(pair ? (i - 0.5) * 2.558 : 0, -boxes[i].center * scale - 0.161, 0.331)
  })
}
