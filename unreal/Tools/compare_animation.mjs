// Decode the actual GLBs from disk, including inverse bind matrices, then
// compare against the original per-limb skinning, expressions and IK.
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import * as T from '../../web/node_modules/three/build/three.module.js'
import { GLTFLoader } from '../../web/node_modules/three/examples/jsm/loaders/GLTFLoader.js'
import { HZ, KEYS, HANDLE, takes, visitTake } from './watch-motion.mjs'

const [, , directory, option] = process.argv
if (!directory || (option && option !== '--dense')) throw Error('Expected <Models directory> [--dense]')
const { profiles } = JSON.parse(readFileSync(join(directory, 'manifest.json')))
const dense = option === '--dense'
const reports = []
for (const profile of profiles) {
  const blob = readFileSync(join(directory, 'SK_Ritual_' + profile.id.replace('-', '_') + '.glb'))
  const { scene, animations } = await new GLTFLoader().parseAsync(new Uint8Array(blob).buffer, '')
  const sections = []
  scene.traverse((node) => {
    if (node.isSkinnedMesh) sections.push(node)
  })
  if (sections.length !== 2 || animations.length !== takes.length) throw Error('Incomplete file')
  const bounds = new T.Vector3().fromArray(profile.center)
  const source = new T.Vector3(),
    baked = new T.Vector3(),
    first = new T.Vector3()
  const actor = new T.AnimationMixer(scene)
  let frames = 0,
    vertices = 0,
    maximum = 0,
    seam = 0
  for (const [k, take] of takes.entries()) {
    const clip = animations[k]
    if (clip.name !== take.name || Math.abs(clip.duration - KEYS / HZ) > 1e-5) throw Error('Incorrect take')
    const action = actor.clipAction(clip).setLoop(T.LoopOnce, 1)
    action.clampWhenFinished = true
    action.play()
    const frameZero = new Float32Array(profile.vertices * 3)
    const moving = new Set()
    visitTake(profile, take, (tick, parts) => {
      // Only the first handle is blended. All subsequent frames are
      // measured against the actual, non-interpolated procedural pose.
      if (tick > KEYS || (tick !== 0 && (tick < HANDLE || (!dense && tick % 18 !== 0)))) return
      actor.setTime(tick === KEYS ? clip.duration : tick / HZ)
      scene.updateMatrixWorld(true)
      frames++
      let offset = 0
      for (const [i, part] of parts.entries()) {
        const mesh = sections[part.material.isMeshBasicMaterial ? 1 : 0]
        const count = part.geometry.attributes.position.count
        const step = dense ? 1 : Math.max(1, Math.floor(count / 80))
        for (let j = 0; j < count; j += step) {
          const index = offset + j
          mesh.getVertexPosition(index, baked).applyMatrix4(mesh.matrixWorld)
          if (!tick) {
            baked.toArray(frameZero, 3 * index)
            continue
          }
          first.fromArray(frameZero, 3 * index)
          const motion = baked.distanceTo(first)
          if (tick === KEYS) seam = Math.max(seam, motion)
          else if (motion > 0.0005) moving.add(i)
          part.getVertexPosition(j, source).applyMatrix4(part.matrixWorld).sub(bounds)
          const error = source.distanceTo(baked)
          if (!(error <= 0.00001))
            throw Error(`${profile.id} ${take.name} at ${tick} part ${i} vertex ${j}, gap ${error} m`)
          maximum = Math.max(maximum, error)
          vertices++
        }
        offset += count
      }
      if (offset !== profile.vertices) throw Error('Incompatible vertex order')
    })
    if (!moving.size || !(seam < 1e-5)) throw Error('Missing motion or open loop')
    action.stop()
  }
  reports.push({ id: profile.id, clips: animations.length, frames, vertices, max_m: maximum, seam_m: seam })
}
console.log(JSON.stringify(reports, null, 2))
