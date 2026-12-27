import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { registerBatch, detailRig } from './creature-detail.js'

// Small batches of castings on the same axle can share a draw. Repeated
// links, architectural members and the lit counters stay instanced.
export function lightRig(root) {
  const pools = new Map()
  root.traverse((node) => {
    if (!node.isMesh || !node.material.isMeshStandardMaterial) return
    const geo = node.geometry
    if (geo.index) registerBatch(geo, [geo])
    if (!node.isInstancedMesh || node.count > 16 || node.instanceColor || !geo.index) return
    const key = node.parent.id + '-' + node.material.id
    if (!pools.has(key)) pools.set(key, [])
    pools.get(key).push(node)
  })
  const matrix = new T.Matrix4()
  for (const rows of pools.values()) {
    if (rows.length < 2) continue
    const { parent, material } = rows[0]
    const parts = []
    for (const node of rows) {
      for (let i = 0; i < node.count; i++) {
        node.getMatrixAt(i, matrix)
        parts.push(node.geometry.clone().applyMatrix4(matrix))
      }
      node.dispose()
      parent.remove(node)
      node.geometry.dispose()
    }
    const geometry = mergeGeometries(parts)
    registerBatch(geometry, parts)
    const mesh = new T.Mesh(geometry, material)
    mesh.castShadow = mesh.receiveShadow = true
    parent.add(mesh)
  }
  return detailRig(root, 2.25)
}
