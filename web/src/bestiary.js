import { diver, trench } from './hadal.js'
import { plant, wilds } from './undergrowth.js'
import { effigy, effigies } from './effigies.js'
import { weavers, weaver } from './weavers.js'
import { flights, flyer } from './flyers.js'
import { swimmers, swimmer } from './serpents.js'
import { reptiles, reptile } from './reptiles.js'

// Keep the family and rig guard together. Historical saves and optional
// packs may still pass an unknown identity, which uses the generic rig.
const book = new Map()
function register(rig, builder, species) {
  for (const [id, [kind, skin, plate, light, shape]] of Object.entries(species)) {
    if (book.has(id)) throw new Error('Anatomie en double ' + id)
    book.set(id, { rig, kind, skin, plate, light, shape, builder })
  }
}
register('quadruped', reptile, reptiles)
register('serpentine', swimmer, swimmers)
register('flying', flyer, flights)
register('arachnid', weaver, weavers)
register('articulated_object', effigy, effigies)
register('amorphous', plant, wilds)
register('amorphous', diver, trench)

export function lookupBody(id, rig) {
  const anatomy = book.get(id)
  return anatomy && anatomy.rig === rig ? anatomy : null
}
