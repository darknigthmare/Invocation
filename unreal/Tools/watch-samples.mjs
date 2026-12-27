// Positional witnesses for an independent importer. Use only indexed
// vertices: Blender is free to reorder points and to drop unused ones.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import * as T from '../../web/node_modules/three/build/three.module.js'
import { KEYS, HANDLE, takes, visitTake } from './watch-motion.mjs'

const [, , source, output] = process.argv
const { profiles } = JSON.parse(readFileSync(join(source, 'manifest.json')))
for (const profile of profiles) {
  const pos = new T.Vector3(),
    center = new T.Vector3().fromArray(profile.center)
  const data = new Float32Array(profile.vertices * 3)
  for (const take of takes) {
    visitTake(profile, take, (i, parts) => {
      if (i < HANDLE || i > KEYS || i % HANDLE) return
      let n = 0
      for (const part of parts) {
        const used = new Set(part.geometry.index.array)
        for (const v of used) {
          part.getVertexPosition(v, pos).applyMatrix4(part.matrixWorld).sub(center)
          // glTF Y-up to Blender Z-up, in metres.
          data[n++] = pos.x
          data[n++] = -pos.z
          data[n++] = pos.y
        }
      }
      writeFileSync(join(output, `${profile.id}_${take.name}_${i}.f32`), data.subarray(0, n))
    })
  }
}
