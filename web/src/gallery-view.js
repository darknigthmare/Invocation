import * as T from 'three'
import { cellCentres } from './glass-sound.js'
import { encounter } from './encounter.js'
import { createConfluence } from './confluence-view.js'
import { createWatch } from './watch.js'
import { createApparition } from './apparition.js'
import { createBreach } from './breach.js'
import { createCreature } from './creatures.js'
import { wards } from './wards.js'
import { game, settings } from './game.js'

// A separate lens follows a rail in the observation corridor. The side panel
// can frame one cell without modifying the player's position in other rooms.
export function createGallery() {
  const room = createWatch()
  const camera = new T.PerspectiveCamera(56, 1, 0.06, 80)
  room.scene.add(camera)
  const exhibits = cellCentres.map((x) => ({ x }))
  let court
  let apparition,
    testimony,
    slots,
    selected,
    narrow,
    detail = false,
    offset = 0,
    distance = 0
  function aim() {
    const close = detail || narrow
    const width = camera.aspect * Math.tan((camera.fov * Math.PI) / 360)
    const paired = close && apparition?.group.visible
    const x = close ? exhibits[selected].x + (paired ? 0.19 : 0) : 0
    const view = detail && innerWidth > 820 ? 1 - 480 / innerWidth - 0.03 : 1
    const minimum = paired ? Math.max(5.15, 2.16 + 1.25 / (view * width)) : 4.3
    const z = close ? Math.max(minimum, 1.94 / width) : Math.max(8.9, 7.3 / width)
    camera.position.set(
      T.MathUtils.clamp(x + offset, -5.7, 5.7),
      close ? 1.75 : 2.1,
      T.MathUtils.clamp(z + distance, 3.2, 12),
    )
    camera.lookAt(camera.position.x, close ? 1.65 : 1.92, 0)
    camera.updateMatrixWorld()
  }
  function resize() {
    narrow = innerWidth / innerHeight < 1.06
    camera.aspect = innerWidth / innerHeight
    camera.fov = narrow ? 66 : 56
    if (detail && innerWidth > 820) {
      const shift = (Math.min(480, innerWidth * 0.95) + innerWidth * 0.03) / 2
      camera.setViewOffset(innerWidth, innerHeight, -shift, 0, innerWidth, innerHeight)
    } else camera.clearViewOffset()
    camera.updateProjectionMatrix()
    if (slots) aim()
  }
  function sync() {
    if (game.form.walk) {
      court ??= createConfluence()
      court.sync(game.form.walk, encounter(game.state, game.form.walk).rows)
      return
    }
    court?.dispose()
    court = null
    const row = wards(game)
    slots = row.slots
    selected = row.current.index % 3
    testimony = game.state.voices?.groups[row.start / 3]
    if (testimony?.voices.length === 2 && !apparition) {
      apparition = createApparition()
      room.scene.add(apparition.group)
    }
    if (apparition) {
      apparition.group.visible = testimony?.voices.length === 2
      aim()
    }
    exhibits.forEach((pod, i) => {
      const slot = slots[i]
      const e = slot?.resident
      const key = e && JSON.stringify([slot.uid, e.genome.seed, e.anatomy, e.echo_of])
      if (key !== pod.key) {
        pod.model?.dispose()
        pod.model = null
        pod.reply = 0
        pod.key = key
        if (e) {
          const model = createCreature(
            e.genome.rig,
            Number(BigInt(e.genome.seed) % 4294967296n),
            e.anatomy,
            e.genome.family,
          )
          model.group.position.set(pod.x, 0.21, 0)
          model.enclose('gallery', room.stoneMaps)
          model.group.scale.setScalar(Math.min(1, 103 / (e.anatomy.scale_percent || 100)))
          if (e.echo_of) model.resonance.value = 0.29
          room.scene.add(model.group)
          pod.model = model
        }
      }
      if (slot?.breach && !pod.fx) {
        pod.fx = createBreach()
        pod.fx.group.position.set(pod.x, 0.2, 0)
        room.scene.add(pod.fx.group)
      }
    })
  }
  function frameCell(value) {
    detail = value
    offset = distance = 0
    sync()
    resize()
  }
  function pan(dx, dz) {
    if (court) return court.pan(dx, dz)
    offset = T.MathUtils.clamp(offset + dx, -10, 10)
    distance = T.MathUtils.clamp(distance + dz, -7, 7)
    aim()
  }
  const face = new T.Plane(new T.Vector3(0, 0, 1), 0)
  const point = new T.Vector3()
  function pick(ndc, raycaster) {
    if (court) return null
    raycaster.setFromCamera(ndc, camera)
    if (!raycaster.ray.intersectPlane(face, point) || point.y < 0.15 || point.y > 3.9) return null
    const i = exhibits.findIndex(({ x }) => Math.abs(point.x - x) < 2.05)
    return slots[i]?.index ?? null
  }
  function call(tap) {
    if (court || !settings.motion) return
    const pod = exhibits[selected]
    pod.reply = 1.4
    pod.tap = tap
    room.signal(selected, tap)
  }
  function update(t, dt) {
    const motion = settings.motion
    if (court) return court.update(t, dt, motion, camera.aspect)
    const time = motion ? t : 0
    room.update(time, dt, motion, slots)
    if (apparition?.group.visible) {
      const close = detail || narrow
      const x = close ? exhibits[selected].x + (narrow ? 0.65 : 0.87) : 1.94
      apparition.update(time, x, testimony.step)
    }
    exhibits.forEach((pod, i) => {
      const slot = slots[i]
      if (pod.model && pod.reply) {
        pod.reply = motion ? Math.max(0, pod.reply - dt) : 0
        const turn = Math.max(-1, Math.min(1, (camera.position.x - pod.x) * 0.65))
        pod.model.attention(turn, 0.15, pod.tap ? 'watch' : 'accept', Math.min(1, pod.reply * 1.55))
      }
      pod.model?.update(time, motion ? dt : 0, slot.resident.behavior)
      pod.fx?.update(time, motion, slot?.phase, slot?.breach?.progress || 0)
    })
  }
  function dispose() {
    court?.dispose()
    for (const pod of exhibits) {
      pod.model?.dispose()
      pod.fx?.group.removeFromParent()
      pod.fx?.dispose()
    }
    apparition?.dispose()
    room.dispose()
  }
  return {
    get scene() {
      return court?.scene || room.scene
    },
    get camera() {
      return court?.camera || camera
    },
    call,
    get glazing() {
      return court ? null : room.glazing
    },
    get speaker() {
      return court || !slots?.[selected] ? null : [exhibits[selected].x, 1.33, 0.16]
    },
    get walking() {
      return !!court
    },
    pan,
    resize,
    pick,
    frameCell,
    sync,
    update,
    dispose,
  }
}
