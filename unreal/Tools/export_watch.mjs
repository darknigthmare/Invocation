// Bake the real watch rigs at their initial pose. A flat mesh avoids importing
// joints as independent Unreal assets. Keep separate skin and luminous sections.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createHash } from 'node:crypto'
import * as T from '../../web/node_modules/three/build/three.module.js'
import { mergeGeometries } from '../../web/node_modules/three/examples/jsm/utils/BufferGeometryUtils.js'
import { GLTFExporter } from '../../web/node_modules/three/examples/jsm/exporters/GLTFExporter.js'
import { createCreature } from '../../web/src/creatures.js'

globalThis.FileReader ??= class {
  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend()
  }
}

function freeze(part) {
  const geo = part.geometry
  const mesh = new T.BufferGeometry()
  const p = geo.attributes.position.clone()
  const n = geo.attributes.normal.clone()
  const c = geo.attributes.color.clone()
  const index = geo.index.clone()
  const point = new T.Vector3(), normal = new T.Vector3(), target = new T.Vector3()
  const transform = new T.Matrix3().getNormalMatrix(part.matrixWorld)
  for (let i = 0; i < p.count; i++) {
    part.getVertexPosition(i, point).applyMatrix4(part.matrixWorld)
    p.setXYZ(i, point.x, point.y, point.z)
    normal.fromBufferAttribute(n, i)
    for (const [k, attr] of (geo.morphAttributes.normal ?? []).entries()) {
      target.fromBufferAttribute(attr, i)
      if (!geo.morphTargetsRelative) target.sub(normal)
      normal.addScaledVector(target, part.morphTargetInfluences[k])
    }
    normal.applyNormalMatrix(transform)
    if (!normal.lengthSq()) normal.set(0, 1, 0)
    n.setXYZ(i, normal.x, normal.y, normal.z)
    point.fromBufferAttribute(c, i).clampScalar(0, 1)
    c.setXYZ(i, point.x, point.y, point.z)
  }
  // Opposite limbs share geometry with negative scale. Their winding
  // must be reversed when the scale is baked out of the transform.
  if (part.matrixWorld.determinant() < 0) {
    for (let i = 0; i < index.count; i += 3) {
      const first = index.getX(i)
      index.setX(i, index.getX(i + 1))
      index.setX(i + 1, first)
    }
  }
  mesh.setIndex(index)
  mesh.setAttribute('position', p)
  mesh.setAttribute('normal', n)
  mesh.setAttribute('color', c)
  mesh.setAttribute('uv', geo.attributes.uv.clone())
  return mesh
}

const directory = process.argv[2]
mkdirSync(directory, { recursive: true })
const profiles = JSON.parse(readFileSync(0, 'utf8'))
for (const profile of profiles) {
  const actor = createCreature(profile.rig, profile.seed, profile.anatomy, profile.id)
  actor.group.updateMatrixWorld(true)
  const sections = [[], []]
  let skin
  const bounds = new T.Box3()
  actor.group.traverseVisible(part => {
    if (!part.isMesh || part.material.transparent) return
    if (part.material.isMeshStandardMaterial) skin = part.material
    else if (!part.material.isMeshBasicMaterial) throw new Error('Unsupported watch material')
    const geo = freeze(part)
    sections[part.material.isMeshBasicMaterial ? 1 : 0].push(geo)
    geo.computeBoundingBox()
    bounds.union(geo.boundingBox)
  })
  const geometry = mergeGeometries(sections.map(parts => mergeGeometries(parts)), true)
  // Place the pivot at the old collision body's centre, in metres.
  const center = bounds.getCenter(new T.Vector3())
  geometry.translate(-center.x, -center.y, -center.z)
  const name = 'SM_Ritual_' + profile.id.replace('-', '_')
  const mesh = new T.Mesh(geometry, [
    new T.MeshStandardMaterial({ name: name + '_Skin', vertexColors: true, side: T.DoubleSide,
      roughness: skin.roughness, metalness: skin.metalness }),
    new T.MeshBasicMaterial({ name: name + '_Glow', vertexColors: true, side: T.DoubleSide }),
  ])
  mesh.name = name
  const data = Buffer.from(await new GLTFExporter().parseAsync(mesh, { binary: true }))
  Object.assign(profile, {
    file: name + '.glb', sha256: createHash('sha256').update(data).digest('hex'),
    parts: sections.flat().length, vertices: geometry.attributes.position.count,
    triangles: geometry.index.count / 3, center: center.toArray(),
    dimensions: bounds.getSize(new T.Vector3()).toArray(),
  })
  writeFileSync(join(directory, profile.file), data)
  console.log(profile.file, profile.triangles, profile.dimensions)
  actor.dispose()
}
writeFileSync(join(directory, 'manifest.json'), JSON.stringify({ version: 1, profiles }, null, 2) + '\n')
