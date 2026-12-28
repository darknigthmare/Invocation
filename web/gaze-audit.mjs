import * as T from 'three'
import { createCreature } from './src/creatures.js'
import { readFileSync } from 'node:fs'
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
const registry = new Map(
  JSON.parse(readFileSync(new URL('../data/creatures/rig_profiles.json', import.meta.url))).map(
    ({ id, rig }) => [id, rig],
  ),
)
const frames = Number(process.env.EYE_FRAMES || 12)
// Only combinations that actually have eyes. Eyeless forms are covered
// by the socket and behaviour tests. The label records the resolved heads.
const profiles = {
  quadruped: [
    [2, 0, 4, 'reptilian', 'spined'],
    [6, 0, 4, 'reptilian', 'spined'],
    [2, 0, 4, 'triple', 'spined'],
    [6, 0, 4, 'triple', 'spined'],
  ],
  serpentine: [
    [2, 0, 0, 'reptilian', 'spined'],
    [4, 0, 0, 'reptilian', 'spined'],
    [2, 0, 0, 'triple', 'spined'],
    [4, 0, 0, 'triple', 'spined'],
  ],
  flying: [
    [2, 2, 2, 'avian', 'spined', 2],
    [4, 2, 2, 'horned', 'spined', 4],
  ],
  amorphous: [
    [2, 2, 0, 'none', 'tendril'],
    [6, 4, 0, 'cluster', 'tendril'],
  ],
  arachnid: [
    [2, 0, 8, 'masked', 'none'],
    [6, 2, 8, 'cluster', 'stinger'],
    [8, 2, 8, 'masked', 'stinger'],
  ],
  articulated_object: [
    [2, 2, 4, 'mask', 'cable'],
    [2, 0, 0, 'orb', 'none'],
  ],
  floating: [
    [1, 0, 0, 'orb', 'none'],
    [6, 2, 0, 'veil', 'mist'],
  ],
  biped: [
    [2, 2, 2, 'smooth', 'none'],
    [4, 2, 2, 'masked', 'spined'],
    [6, 4, 2, 'horned', 'spined'],
  ],
}
const report = { subjects: 0, poses: 0, tests: 0, blocked: 0, bySpecies: {} }
for (const family of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(littoral)) {
  const rig = registry.get(family)
  if (!rig) throw Error(family)
  for (const [eyes, arms, legs, head, tail, wings = 0] of profiles[rig]) {
    const anatomy = { eyes, arms, legs, head, tail, wings, scale_percent: eyes <= 2 ? 75 : 150 }
    const actor = createCreature(rig, 42, anatomy, family)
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
      report.poses++
      for (const eye of actor.sockets.eyes) {
        let head = eye.joint
        while (head && !/^Head(:|$)/.test(head.name)) head = head.parent
        origin.set(0, 0.039, 3).applyMatrix4((head || actor.sockets.head[0].joint).matrixWorld)
        attachmentPosition(eye, v)
        ray.set(origin, v.sub(origin).normalize())
        const [hit] = ray.intersectObjects(meshes, false)
        report.tests++
        if (hit?.object.material.isMeshBasicMaterial && hit.uv?.x >= 2 && hit.uv.x <= 3) continue
        const record = (report.bySpecies[family] ??= {})
        const key = (hit?.object.parent.name || 'none') + ':' + eyes + ':' + actor.sockets.head.length
        record[key] = (record[key] || 0) + 1
        report.blocked++
      }
    }
    actor.dispose()
  }
}
console.log(JSON.stringify(report, null, 2))
if (report.blocked) process.exitCode = 1
