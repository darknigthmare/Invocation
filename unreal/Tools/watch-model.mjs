import * as T from '../../web/node_modules/three/build/three.module.js'
import { createCreature } from '../../web/src/creatures.js'

export function inhabit({ rig, seed, anatomy, id }) {
  // Exactly the same 32 low bits as in the gallery, including 64-bit seeds.
  const actor = createCreature(rig, Number(BigInt(seed) % 4294967296n), anatomy, id)
  actor.group.updateMatrixWorld(true)
  return actor
}

export function sectionsFor(actor) {
  const sections = [[], []]
  actor.group.traverseVisible((part) => {
    if (!part.isMesh || part.material.transparent) return
    if (part.material.isMeshStandardMaterial) sections[0].push(part)
    else if (part.material.isMeshBasicMaterial) sections[1].push(part)
    else throw new Error('Unsupported watch material')
  })
  if (!sections.every((s) => s.length)) throw Error('Missing watch material')
  return sections
}

export function materialsFor(name, skin) {
  return [
    new T.MeshStandardMaterial({
      name: name + '_Skin',
      vertexColors: true,
      side: T.DoubleSide,
      roughness: skin.roughness,
      metalness: skin.metalness,
    }),
    new T.MeshBasicMaterial({ name: name + '_Glow', vertexColors: true, side: T.DoubleSide }),
  ]
}
