import * as T from 'three'
import { createCreature } from './creatures.js'
import { flight, hinges, onSled, doorZ, commands } from './airlock-rules.js'
import { foundry } from './airlock-art.js'

// Aim slightly across the track at rest. In a crossing the trolley camera
// moves over the central rail to stay clear of both moving leaves.
export function follow(camera, pose, aspect, wide) {
  const { smootherstep, lerp, radToDeg } = T.MathUtils
  const side = 2 * pose.turn - 1
  const approach = Math.max(
    ...doorZ.map((plane, i) => pose.gates[i] * smootherstep((plane - pose.z) * side, -3.32, 1)),
  )
  // Slide inboard before extending through the arch. Reversing this curve
  // retracts the boom before it can hit the far jamb on the way back out.
  const offset = lerp(wide ? 5.04 : 4.7, 0.82, smootherstep(approach, 0, 0.62))
  const forward = lerp(wide ? 3.14 : 3.46, 6.65, smootherstep(approach, 0.47, 1))
  const height = lerp(wide ? 4.66 : 3.17, 4.76, Math.sin(approach * Math.PI))
  const bearing = Math.atan2(offset, forward) + pose.yaw
  const distance = Math.hypot(offset, forward)
  const depth = Math.hypot(distance, height - 2.1)
  camera.aspect = aspect
  camera.fov = Math.max(
    wide ? 60 : 54,
    radToDeg(2 * Math.atan(2.97 / depth)),
    radToDeg(2 * Math.atan(lerp(3.37, 2.54, pose.fold) / ((depth - 1.6) * aspect))),
  )
  camera.position.set(distance * Math.sin(bearing), height, pose.z + distance * Math.cos(bearing))
  camera.lookAt(0, 2.1, pose.z)
  camera.updateProjectionMatrix()
}

export function createAirlock(key, e, step) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(54, 1, 0.05, 110)
  const room = foundry(scene)
  const { genome, anatomy } = e
  const actor = createCreature(genome.rig, Number(BigInt(genome.seed) % 4294967296n), anatomy, genome.family)
  if (e.echo_of) actor.resonance.value = 0.29
  scene.add(actor.group)
  const wings = hinges(actor.group)
  let current = step,
    target = step,
    wide = false
  return {
    key,
    scene,
    camera,
    set(next) {
      if (next < target) current = next
      target = next
    },
    finish() {
      if (target < commands.length - 1) return false
      target = commands.length
      return true
    },
    switch() {
      wide = !wide
    },
    update(t, dt, motion, aspect) {
      // Preserve the sweep through an aperture even for successive fast
      // inputs. A repeated sync at the current target must not snap the pose.
      const speed = flight(current + 0.001).transit ? 0.78 : 1.55
      const fast = T.MathUtils.clamp((target - current) * 1.5, 1, 5)
      current = motion ? Math.min(target, current + Math.min(0.25, dt * speed * fast)) : target
      const pose = flight(current)
      room.update(pose, t)
      onSled(actor, wings, pose, t, dt)
      follow(camera, pose, aspect, wide)
      return current === commands.length
    },
    dispose() {
      actor.dispose()
      room.dispose()
    },
  }
}
