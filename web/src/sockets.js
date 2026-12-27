import * as T from 'three'
import { crestRoot } from './creature-anatomy.js'

// Local offsets belong to their joint. Resolve them after animation with the
// current world matrices. No display coordinate is written to a save.
export function attachmentList(root, feeding, eyes, rig, crest, form) {
  const groups = { head: [], mouth: [], eyes: [], arms: [], legs: [], wings: [], crest: [], tail: [] }
  const attach = (key, joint, offset = new T.Vector3()) => groups[key].push({ joint, offset })
  root.traverse((node) => {
    if (!node.isGroup) return
    if (/^Head(:|$)/.test(node.name)) attach('head', node)
    if (/^(?:Arm|Foreleg|Forefin):/.test(node.name)) attach('arms', node)
    if (/^(?:Leg|Hindleg):/.test(node.name)) attach('legs', node)
    if (/^(?:Wing|Forewing|Hindwing):/.test(node.name)) attach('wings', node)
    if (/^(?:Caudal:0|Abdomen:0|Tail:0|Barbed tail|Tail mount)$/.test(node.name)) attach('tail', node)
  })
  attach('mouth', feeding)
  for (const eye of eyes) attach('eyes', eye.g, eye.point)
  if (crest && form)
    for (const side of [-1, 1])
      for (let i = 0; i < form.pairs; i++)
        attach('crest', crest, new T.Vector3(...crestRoot(rig, form, side, i)))
  return groups
}
export function attachmentPosition({ joint, offset }, point) {
  return point.copy(offset).applyMatrix4(joint.matrixWorld)
}
