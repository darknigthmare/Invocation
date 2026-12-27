import * as T from 'three'
import { createCreature } from './creatures.js'
import { court } from './confluence-art.js'
import { crossingPaths, walkingRig } from './confluence-rules.js'
import { stations } from './encounter.js'

export function createConfluence() {
  const camera = new T.PerspectiveCamera(51, 1, 0.04, 110)
  const scene = new T.Scene()
  const room = court(scene)
  let team = [],
    key,
    paths,
    rows,
    side,
    high,
    angle = 0,
    zoom = 0,
    progress = 0,
    target = 0
  function clear() {
    for (const slot of team) slot.actor.dispose()
    team = []
  }
  function sync(walk, actors) {
    rows = actors
    high = walk.overhead
    target = stations[walk.stop]
    const stamp = JSON.stringify(rows.map(({ entity: e, uid }) => [uid, e.genome.seed, e.anatomy]))
    const changed = stamp !== key
    if (changed) {
      clear()
      key = stamp
      team = rows.map(({ entity: e }) => {
        const { genome: g } = e
        const actor = createCreature(g.rig, Number(BigInt(g.seed) % 4294967296n), e.anatomy, g.family)
        if (e.echo_of) actor.resonance.value = 0.29
        scene.add(actor.group)
        return { actor, move: walkingRig(actor) }
      })
    }
    if (changed || side !== walk.side) {
      side = walk.side
      paths = crossingPaths(
        rows.map((row) => row.entity),
        side,
      )
      angle = 0
      zoom = 0
    }
    if (changed || !target || target < progress) progress = target
  }
  function update(time, dt, motion, aspect) {
    // Batched controls still pass through the same contact poses.
    progress = motion ? Math.min(target, progress + dt * Math.max(0.108, (target - progress) * 0.38)) : target
    const poses = paths(progress)
    let height = 0
    const t = motion ? time : 0
    for (const [i, p] of poses.entries()) {
      const { signal, reply } = rows[i]
      team[i].move(p, t, motion ? dt : 0, progress > 0.352 ? reply : null, signal)
      height = Math.max(height, p.height)
    }
    room.update(t, progress, poses, side < 0)
    const { lerp, smoothstep } = T.MathUtils
    const narrow = 1 - smoothstep(aspect, 0.58, 1.35)
    const middle = 1 - smoothstep(Math.abs(progress - 0.5), 0, 0.41)
    const cross = smoothstep(progress, 0.331, 0.535) * (1 - smoothstep(progress, 0.56, 0.885))
    const pan = angle + (0.12 + narrow * 0.74) * (1 - middle) - 0.17 * middle - 0.96 * cross
    const yaw = high ? angle + 0.27 : pan * side
    const elevation = high ? 1.13 : lerp(0.17, 0.48, narrow) + middle * 0.16
    const radius = lerp(11.87, 7.95, middle) + zoom + narrow * lerp(high ? 12 : 6.46, 2.85, middle)
    const aim = lerp(1.21, height * 0.306, middle) - narrow * 0.76
    camera.fov = high ? 57 : 47 + 16 * narrow
    camera.aspect = aspect
    camera.position.set(
      Math.sin(yaw) * Math.cos(elevation) * radius,
      aim + Math.sin(elevation) * radius,
      Math.cos(yaw) * Math.cos(elevation) * radius,
    )
    camera.lookAt(0, aim, 0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  return {
    scene,
    camera,
    sync,
    update,
    pan(dx, dy) {
      angle = T.MathUtils.clamp(angle + dx * 0.32, -1.7, 1.7)
      zoom = T.MathUtils.clamp(zoom + dy, -3.3, 4)
    },
    dispose() {
      clear()
      room.dispose()
    },
  }
}
