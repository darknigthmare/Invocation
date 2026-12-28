import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { production } from './guardian_mesh.mjs'
const [directory, ...flags] = process.argv.slice(2)
if (!directory || directory.startsWith('-') || flags.some((v) => v !== '--mobile')) {
  throw new Error('node unreal/Tools/export_guardians.mjs DOSSIER [--mobile]')
}
const reduced = flags.includes('--mobile')
mkdirSync(directory, { recursive: true })
for (const warm of [true, false]) {
  const filename = (warm ? 'Ambre' : 'Ecume') + (reduced ? '-mobile' : '') + '.glb'
  const out = production(warm, reduced)
  writeFileSync(join(directory, filename), out)
  console.log(filename, out.byteLength)
}
