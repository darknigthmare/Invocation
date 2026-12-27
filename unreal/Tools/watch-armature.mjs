// Match the heterogeneous Three.js actor (rigid groups plus individually
// skinned legs) with a single editable armature. No vertex caches.
import * as T from '../../web/node_modules/three/build/three.module.js'
import { mergeGeometries } from '../../web/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import { materialsFor } from './watch-model.mjs'

const vec = () => new T.Vector3()
const matrix = () => new T.Matrix4()

function nameFor(node, parent) {
  const [label, side] = node.name.split(':')
  const s = side === '-1' ? '_L' : side === '1' ? '_R' : ''
  if (node.isBone) {
    const limb = node.parent
    const position = limb.skeleton.bones.indexOf(node)
    return (
      ['Hip', 'Knee', 'Foot'][position] +
      (limb.name.includes('front') ? '_Fore' : '_Hind') +
      (limb.name.endsWith(':-1') ? '_L' : '_R')
    )
  }
  if (label === 'Barbed tail') return 'Tail'
  if (label) return label + s
  if (parent === 'Root') return 'Body'
  if (parent.startsWith('Arm')) return parent.replace('Arm', 'Elbow')
  if (parent.startsWith('Elbow')) return parent.replace('Elbow', 'Hand')
  if (parent.startsWith('Head')) return parent.replace('Head', 'Jaw')
  return 'Spine'
}

// Traverse only visible joint chains, keeping the three IK bones of
// each leg as siblings, exactly like the analytical stance solver.
export function joints(parts) {
  const entries = new Map()
  function add(node) {
    if (!node || entries.has(node)) return
    let parent = node.parent
    if (node.isBone) {
      // The Web legs pivot beneath a translated hip and its counter-pivot.
      // Keep IK coordinates directly in the body frame.
      if (!parent?.isSkinnedMesh) throw Error('Unsupported skeleton')
      parent = parent.parent
      while (parent && !parent.name.startsWith('Leg:')) parent = parent.parent
      if (!parent?.parent) throw Error('Missing leg attachment')
      parent = parent.parent
    }
    if (!node.isBone && !node.isGroup) throw Error('Expected group')
    if (!parent) {
      entries.set(node, { node, parent: -1 })
      return
    }
    add(parent)
    entries.set(node, { node, parent: entries.get(parent) })
  }
  for (const part of parts) {
    if (part.isSkinnedMesh) {
      for (const bone of part.skeleton.bones) add(bone)
    } else add(part.parent)
  }
  return [...entries.values()]
}

export function armature(parts, center) {
  const entries = joints(parts)
  const names = new Set()
  const bySource = new Map()
  const offset = matrix().makeTranslation(-center[0], -center[1], -center[2])
  for (const [index, entry] of entries.entries()) {
    const { node, parent } = entry
    const bone = new T.Bone()
    entry.index = index
    entry.bone = bone
    bySource.set(node, index)
    if (index === 0) {
      bone.name = 'Root'
      entry.basis = matrix()
      continue
    }
    bone.name = nameFor(node, parent.bone.name)
    if (names.has(bone.name)) bone.name += '_' + index
    names.add(bone.name)
    parent.bone.add(bone)
    // Fold handedness into the local basis, including reflected
    // shoulders. Avoid negative joint scales in the exported skeleton.
    const flip = node.matrixWorld.determinant() < 0 ? -1 : 1
    const scale = 1 / vec().setFromMatrixScale(node.matrixWorld).y
    entry.basis = matrix().makeScale(flip * scale, scale, scale)
  }
  const world = entries.map(() => matrix())
  function sample(sources, bind = false) {
    for (let i = 1; i < entries.length; i++) {
      const { parent, basis, bone } = entries[i]
      const node = sources[i].node
      const w = world[i].copy(offset)
      if (bind && node.isBone) {
        const part = node.parent
        const { bones, boneInverses } = part.skeleton
        w.multiply(part.matrixWorld)
          .multiply(part.bindMatrix.clone().invert())
          .multiply(boneInverses[bones.indexOf(node)].clone().invert())
      } else w.multiply(node.matrixWorld)
      w.multiply(basis)
      const local = matrix().copy(world[parent.index]).invert().multiply(w)
      local.decompose(bone.position, bone.quaternion, bone.scale)
      if (Math.min(...bone.scale) <= 0 || !Number.isFinite(bone.quaternion.w))
        throw Error('Invalid pose of ' + bone.name)
    }
  }
  sample(entries, true)
  const root = entries[0].bone
  root.updateMatrixWorld(true)
  const skeleton = new T.Skeleton(entries.map((e) => e.bone))
  return { entries, sample, root, bySource, offset, skeleton }
}

function shapesFor(part, name) {
  return Object.entries(part.morphTargetDictionary ?? {}).map(([target, k]) => {
    const label =
      target === '0' ? (part.isSkinnedMesh ? 'Flex' : name.startsWith('Wing') ? 'Fold' : 'Breath') : target
    return { name: label + '_' + name, k }
  })
}

function bakePart(part, rig) {
  const geo = part.geometry
  const transform = rig.offset.clone().multiply(part.matrixWorld)
  const normal = new T.Matrix3().getNormalMatrix(transform)
  const geometry = new T.BufferGeometry()
  const skinIndices = new T.Uint16BufferAttribute(geo.attributes.position.count * 4, 4)
  const skinWeights = new T.Float32BufferAttribute(geo.attributes.position.count * 4, 4)
  const skin = part.isSkinnedMesh
  const joints = skin ? part.skeleton.bones.map((b) => rig.bySource.get(b)) : [rig.bySource.get(part.parent)]
  if (joints.some((i) => i == null)) throw Error('Missing joint')
  const boneName = rig.entries[joints[0]].bone.name
  const p = geo.attributes.position.clone()
  const n = geo.attributes.normal.clone()
  const c = geo.attributes.color.clone()
  const targets = shapesFor(part, boneName).map(({ k, name }) => ({
    k,
    name,
    position: geo.morphAttributes.position[k].clone(),
    normal: geo.morphAttributes.normal[k].clone(),
  }))
  const pos = vec(),
    dir = vec(),
    delta = vec()
  const linear = new T.Matrix3().setFromMatrix4(transform)
  const indices = geo.attributes.skinIndex,
    weights = geo.attributes.skinWeight
  for (let i = 0; i < p.count; i++) {
    pos.fromBufferAttribute(p, i).applyMatrix4(transform)
    p.setXYZ(i, ...pos)
    dir.fromBufferAttribute(n, i).applyMatrix3(normal)
    const length = dir.length()
    if (!length) dir.set(0, 1, 0)
    n.setXYZ(i, ...dir.normalize())
    delta.fromBufferAttribute(c, i).clampScalar(0, 1)
    c.setXYZ(i, ...delta)
    if (skin) {
      for (let j = 0; j < 4; j++) {
        skinIndices.setComponent(
          i,
          j,
          weights.getComponent(i, j) === 0 ? 0 : joints[indices.getComponent(i, j)],
        )
        skinWeights.setComponent(i, j, weights.getComponent(i, j))
      }
    } else {
      skinIndices.setX(i, joints[0])
      skinWeights.setX(i, 1)
    }
    for (const target of targets) {
      delta.fromBufferAttribute(target.position, i)
      if (!geo.morphTargetsRelative) delta.sub(pos.fromBufferAttribute(geo.attributes.position, i))
      target.position.setXYZ(i, ...delta.applyMatrix3(linear))
      delta.fromBufferAttribute(target.normal, i)
      if (!geo.morphTargetsRelative) delta.sub(dir.fromBufferAttribute(geo.attributes.normal, i))
      target.normal.setXYZ(i, ...delta.applyMatrix3(normal).multiplyScalar(1 / (length || 1)))
    }
  }
  const index = geo.index.clone()
  if (transform.determinant() < 0) {
    for (let i = 0; i < index.count; i += 3) {
      const x = index.getX(i)
      index.setX(i, index.getX(i + 1))
      index.setX(i + 1, x)
    }
  }
  geometry.setIndex(index)
  for (const [key, attr] of Object.entries({
    position: p,
    normal: n,
    color: c,
    uv: geo.attributes.uv.clone(),
    skinIndex: skinIndices,
    skinWeight: skinWeights,
  }))
    geometry.setAttribute(key, attr)
  return { geometry, targets }
}

export function body(name, sections, rig) {
  const shapes = []
  let offset = 0,
    index = 0
  const batches = sections.map((parts) =>
    mergeGeometries(
      parts.map((part) => {
        const { geometry, targets } = bakePart(part, rig)
        for (const target of targets) shapes.push({ ...target, offset, index })
        index++
        offset += geometry.attributes.position.count
        return geometry
      }),
    ),
  )
  const geometry = mergeGeometries(batches, true)
  geometry.morphTargetsRelative = true
  const mesh = new T.SkinnedMesh(geometry, materialsFor(name, sections[0][0].material))
  mesh.name = name
  mesh.add(rig.root)
  mesh.bind(rig.skeleton)
  return { mesh, shapes }
}
