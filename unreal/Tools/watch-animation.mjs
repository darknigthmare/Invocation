import { createHash } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import * as T from '../../web/node_modules/three/build/three.module.js'
import { GLTFExporter } from '../../web/node_modules/three/examples/jsm/exporters/GLTFExporter.js'
import { inhabit, sectionsFor } from './watch-model.mjs'
import { armature, body, joints } from './watch-armature.mjs'
import { HZ, KEYS, HANDLE, takes, visitTake } from './watch-motion.mjs'

const times = Array.from({ length: KEYS + 1 }, (_, i) => i / HZ)
function close(curve) {
  return times.map((_, i) => {
    const value = curve[i]
    if (i >= HANDLE) return value
    const end = curve[i + KEYS],
      t = T.MathUtils.smoothstep(i, 0, HANDLE)
    return typeof end === 'number'
      ? T.MathUtils.lerp(end, value, t)
      : end.isQuaternion
        ? end.clone().slerp(value, t)
        : end.clone().lerp(value, t)
  })
}

function capture(take, profile, rig, shapes) {
  const transforms = rig.entries.map(() => ({ position: [], quaternion: [], scale: [] }))
  const influences = shapes.map(() => [])
  let chain
  visitTake(profile, take, (tick, parts) => {
    if (!tick) chain = joints(parts)
    rig.sample(chain)
    for (const [i, { bone }] of rig.entries.entries()) {
      for (const [key, curve] of Object.entries(transforms[i])) curve.push(bone[key].clone())
    }
    for (const [i, { index, k }] of shapes.entries())
      influences[i].push(parts[index].morphTargetInfluences[k])
  })
  const tracks = []
  for (const [i, record] of transforms.entries()) {
    if (!i) continue
    const { bone } = rig.entries[i]
    for (const [key, curve] of Object.entries(record)) {
      const values = close(curve)
      const rotation = key === 'quaternion'
      if (rotation)
        for (let j = 1; j < values.length; j++) {
          const q = values[j]
          if (q.dot(values[j - 1]) < 0) q.set(-q.x, -q.y, -q.z, -q.w)
        }
      const Track = rotation ? T.QuaternionKeyframeTrack : T.VectorKeyframeTrack
      const track = new Track(
        bone.name + '.' + key,
        times,
        values.flatMap((v) => v.toArray()),
      )
      tracks.push(track.optimize())
    }
  }
  return { name: take.name, tracks, curves: influences.map(close) }
}

// A blink and its socket, or mirrored shapes driven by the very same
// channel, share one track. Split signed weights into two positive
// targets so importers that clamp to [0,1] preserve both directions.
function morphs(mesh, shapes, clips) {
  const channels = new Map()
  const names = new Set()
  for (const [i, shape] of shapes.entries()) {
    for (const sign of [1, -1]) {
      const weights = clips.map((c) => c.curves[i].map((v) => Math.max(0, v * sign)))
      if (!weights.some((row) => row.some((v) => v > 0))) continue
      const key = createHash('sha256')
        .update(Buffer.from(Float64Array.from(weights.flat()).buffer))
        .digest('hex')
      if (!channels.has(key)) {
        let name = shape.name + (sign === 1 ? '' : '_Reverse')
        if (names.has(name)) name += '_' + i
        names.add(name)
        channels.set(key, { name, weights, members: [] })
      }
      channels.get(key).members.push({ shape, sign })
    }
  }
  const geo = mesh.geometry
  const rows = [...channels.values()]
  for (const key of ['position', 'normal']) {
    geo.morphAttributes[key] = rows.map(({ name, members }) => {
      const delta = new Float32Array(geo.attributes.position.count * 3)
      for (const { shape, sign } of members) {
        const values = shape[key].array
        for (let i = 0; i < values.length; i++) delta[3 * shape.offset + i] += sign * values[i]
      }
      const attr = new T.BufferAttribute(delta, 3)
      attr.name = name
      return attr
    })
  }
  mesh.updateMorphTargets()
  for (const [i, clip] of clips.entries()) {
    const values = times.flatMap((_, j) => rows.map((row) => row.weights[i][j]))
    clip.tracks.push(new T.NumberKeyframeTrack(mesh.name + '.morphTargetInfluences', times, values))
  }
}

export async function animate(profile, directory) {
  const actor = inhabit(profile)
  const parts = sectionsFor(actor)
  const name = 'SK_Ritual_' + profile.id.replace('-', '_')
  const rig = armature(parts.flat(), profile.center)
  const { mesh, shapes } = body(name, parts, rig)
  const samples = takes.map((take) => capture(take, profile, rig, shapes))
  // Return the skeleton to its bind pose before writing.
  rig.sample(rig.entries, true)
  rig.root.updateMatrixWorld(true)
  morphs(mesh, shapes, samples)
  const animations = samples.map((s) => new T.AnimationClip(s.name, KEYS / HZ, s.tracks))
  const data = Buffer.from(await new GLTFExporter().parseAsync(mesh, { binary: true, animations, trs: true }))
  const file = name + '.glb'
  profile.animation = {
    file,
    sha256: createHash('sha256').update(data).digest('hex'),
    joints: rig.entries.length,
    shapes: mesh.morphTargetInfluences.length,
    clips: samples.map((s) => s.name),
    frames: times.length,
    hz: HZ,
  }
  writeFileSync(join(directory, file), data)
  console.log(file, profile.animation.joints, profile.animation.shapes, data.length)
  actor.dispose()
}
