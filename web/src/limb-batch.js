import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { registerBatch } from './creature-detail.js'

// Pack rigid ornaments with independent pivots into one skeleton. Every
// vertex belongs to exactly one bone. Keep the original groups as controls
// for sockets and animation, even if they form a nested chain.
export function bindCluster(root, links, batches, materials) {
  const bones = [],
    parts = [[], []]
  const toRoot = new T.Matrix4(),
    transform = new T.Matrix4()
  root.updateWorldMatrix(true, true)
  toRoot.copy(root.matrixWorld).invert()
  for (const member of links) {
    const pieces = batches.get(member)
    if (!pieces) continue
    const bone = new T.Bone()
    member.add(bone)
    bone.updateWorldMatrix(true, false)
    const k = bones.push(bone) - 1
    transform.multiplyMatrices(toRoot, member.matrixWorld)
    for (const [i, pool] of pieces.entries())
      for (const geo of pool) {
        geo.applyMatrix4(transform)
        const n = geo.attributes.position.count
        const idx = new Uint16Array(n * 4),
          weights = new Float32Array(n * 4)
        for (let j = 0; j < n; j++) {
          idx[4 * j] = k
          weights[4 * j] = 1
        }
        geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(idx, 4))
        geo.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
        parts[i].push(geo)
      }
    batches.delete(member)
  }
  for (const [i, partsOfSkin] of parts.entries()) {
    if (!partsOfSkin.length) continue
    const geo = mergeGeometries(partsOfSkin)
    registerBatch(geo, partsOfSkin)
    const mesh = new T.SkinnedMesh(geo, materials[i])
    mesh.name = i ? 'Luminous attachments' : 'Moving attachments'
    mesh.userData.articulatedCluster = true
    mesh.castShadow = mesh.receiveShadow = !i
    root.add(mesh)
    mesh.bind(new T.Skeleton(bones), root.matrixWorld)
    // Enclose even a fully uncoiled link chain. The undeformed geometry
    // alone does not bound a rotating armature. No per-frame vertex scan.
    let reach = 0
    for (const bone of bones) {
      let r = 0
      for (let node = bone; node && node !== root; node = node.parent) r += node.position.length()
      reach = Math.max(reach, r)
    }
    geo.computeBoundingSphere()
    mesh.boundingSphere = new T.Sphere(
      new T.Vector3(),
      reach + geo.boundingSphere.center.length() + geo.boundingSphere.radius,
    )
  }
}
