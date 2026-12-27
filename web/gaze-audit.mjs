import * as T from 'three'
import { createCreature } from './src/creatures.js'
import { littoral } from './src/nacre.js'
import { attachmentPosition } from './src/sockets.js'

// Use the anatomical forward vector, not the turntable. When the creature
// looks up or away, the observer follows its head. Count the eye only if
// the very first triangle on that ray is in the cornea's UV tile.
const ray = new T.Raycaster()
const origin = new T.Vector3(),
  v = new T.Vector3()
const camera = new T.PerspectiveCamera(42, 1.3, 0.01, 40)
camera.position.set(0, 1.28, 4)
camera.updateMatrixWorld()
const frames = Number(process.env.EYE_FRAMES || 12)
const report = { subjects: 0, poses: 0, tests: 0, blocked: 0, bySpecies: {} }
for (const family of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(littoral)) {
  for (const eyes of [2, 6]) {
    const anatomy = {
      eyes,
      arms: eyes === 2 ? 2 : 4,
      legs: 0,
      tail: 'tendril',
      head: eyes === 2 ? 'none' : 'cluster',
      scale_percent: eyes === 2 ? 75 : 150,
    }
    const actor = createCreature('amorphous', 42, anatomy, family)
    report.subjects++
    const meshes = []
    actor.group.traverse((g) => {
      if (g.isMesh && g.material.depthWrite && g.name !== 'Ground contact') meshes.push(g)
    })
    for (let j = 0; j < frames; j++) {
      const name = ['idle', 'playing', 'friendly', 'feeding', 'sleeping', 'agitated'][j % 6]
      actor.update((j * 16.27) / frames, 0.29, name)
      actor.detail(camera, [1, 0.75, 0.55][j % 3], j % 3 === 0)
      actor.group.updateMatrixWorld(true)
      const head = actor.sockets.head[0].joint
      origin.set(0, 0.039, 3).applyMatrix4(head.matrixWorld)
      report.poses++
      for (const eye of actor.sockets.eyes) {
        attachmentPosition(eye, v)
        ray.set(origin, v.sub(origin).normalize())
        const [hit] = ray.intersectObjects(meshes, false)
        report.tests++
        if (hit?.object.material.isMeshBasicMaterial && hit.uv?.x >= 2 && hit.uv.x <= 3) continue
        const record = (report.bySpecies[family] ??= {})
        const key = (hit?.object.parent.name || 'none') + ':' + eyes
        record[key] = (record[key] || 0) + 1
        report.blocked++
      }
    }
    actor.dispose()
  }
}
console.log(JSON.stringify(report, null, 2))
if (report.blocked) process.exitCode = 1
