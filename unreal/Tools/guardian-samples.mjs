import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { evaluatePose } from '../../web/guardian-audit.mjs'
import { sculpture, eyeSurface, pulsePose } from '../../web/src/current-sculpt.js'

// Mirrors Blender's Y-up import conversion. This reference doesn't read the GLB.
const [, , output, draws] = process.argv
const frames = JSON.parse(draws)
for (const reduced of [true, false])
  for (const warm of [true, false]) {
    const label = (warm ? 'Ambre' : 'Ecume') + (reduced ? '-mobile' : '')
    const parts = [...sculpture(warm, reduced), eyeSurface(warm, -1, reduced), eyeSurface(warm, 1, reduced)]
    const data = new Float32Array(parts.reduce((n, p) => n + p.pos.length, 0))
    const indexed = parts.map((p) => new Set(p.index))
    for (const [clip, keys] of Object.entries(frames))
      for (const f of keys) {
        let n = 0
        const pose = pulsePose(warm, f / 60, clip === 'Appel' ? Math.max(0, 1 - f / 60) : 0)
        for (const [j, part] of parts.entries()) {
          evaluatePose(part, pose, j < 3 ? null : { side: j === 3 ? -1 : 1, warm }, (i, x, y, z) => {
            if (!indexed[j].has(i / 3)) return
            data[n++] = 0.1 * x
            data[n++] = -0.1 * z
            data[n++] = 0.1 * y
          })
        }
        writeFileSync(join(output, `${label}_${clip}_${f}.f32`), data.subarray(0, n))
      }
  }
