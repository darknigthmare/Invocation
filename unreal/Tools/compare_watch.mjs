// Reload the delivered GLBs with Three.js, derive the reference measurements,
// and optionally compare them to the editor's RitualWatch.csv. No rendering.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as T from '../../web/node_modules/three/build/three.module.js'
import { GLTFLoader } from '../../web/node_modules/three/examples/jsm/loaders/GLTFLoader.js'
import { ritualFrame } from '../../web/src/ritual-clock.js'

const [, , directory, observed] = process.argv
if (!directory) throw new Error('Expected <Models directory> [RitualWatch.csv]')
const camera = new T.PerspectiveCamera(40, 16 / 9, 0.1, 100)
camera.position.set(0, 0, 8)
camera.lookAt(0, 0, 0)
const hfov = T.MathUtils.radToDeg(2 * Math.atan(camera.aspect * Math.tan(T.MathUtils.degToRad(camera.fov / 2))))
const header = 'id,seconds,phase,progress,age,light,scale,width_cm,height_cm,depth_cm,distance_cm,hfov,aspect'
const references = []
for (const id of ['INF-3', 'INF-4', 'SPE-1']) {
  const blob = readFileSync(join(directory, 'SM_Ritual_' + id.replace('-', '_') + '.glb'))
  const { scene } = await new GLTFLoader().parseAsync(
    blob.buffer.slice(blob.byteOffset, blob.byteOffset + blob.byteLength), '',
  )
  for (const t of [0.18, 0.93, 1.91, 2.82]) {
    const f = ritualFrame(t)
    scene.scale.setScalar(f.scale)
    scene.updateMatrixWorld(true)
    const size = new T.Box3().setFromObject(scene, true).getSize(new T.Vector3()).multiplyScalar(100)
    references.push([id, t, f.phase, f.progress, f.age, f.magic, f.scale,
      ...size.toArray(), camera.position.length() * 100, hfov, camera.aspect])
  }
}

if (!observed) {
  console.log(header)
  for (const row of references) console.log(row.join(','))
} else {
  const [columns, ...lines] = readFileSync(observed, 'utf8').trim().split(/\r?\n/)
  if (columns !== header || lines.length !== references.length) throw new Error('Unexpected measurement layout')
  const tolerances = [0, 0, 0, 1e-7, 1e-7, 1e-7, 1e-7, 0.1, 0.1, 0.1, 0.1, 1e-4, 1e-6]
  for (const [i, line] of lines.entries()) {
    const fields = line.split(',')
    if (fields.length !== tolerances.length) throw new Error('Unexpected column count')
    references[i].forEach((value, j) => {
      const field = fields[j]
      const invalid = j === 0 ? field !== value : !field.trim() || !Number.isFinite(+field) ||
        Math.abs(+field - value) > tolerances[j]
      if (invalid) {
        throw new Error(`Row ${i + 2}, ${header.split(',')[j]}: observed ${field}, expected ${value}`)
      }
    })
  }
  console.log('12 measurement rows match the Three.js reference.')
}
