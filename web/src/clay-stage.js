import * as T from 'three'
import { portraitStage } from './portrait-stage.js'
import { attachmentPosition } from './sockets.js'

// The composer uses the in-game renderer. Fit the actor to the free part of
// the screen, keeping a second centred lens ready for interface-free photos.
export function scaleView(w, h) {
  const pitch = Math.min(w / 7.7, h / 6.25)
  return { aim: 2.16, distance: 16.5, span: h / pitch, pitch }
}
export function studio(wake, rich) {
  const view = portraitStage(rich)
  const camera = view.camera.clone()
  const picture = view.camera.clone()
  const point = new T.Vector3()
  let rect = null,
    pulse = 0,
    look = [0, 0]
  const pose = { fixed: false, yaw: 0, tilt: 0, zoom: 0, angle: 0, mood: 0 }
  function update(time, q, dt) {
    if (!rect || !view.actor) return
    const { x, y, width: w, height: h } = rect
    const width = innerWidth,
      height = innerHeight
    const t = dt ? time + 0.42 : 0.42
    const gauge = pose.fixed ? scaleView(w, h) : null
    // Keep the ruler plane as clear as the regular portrait at the longer focal distance.
    view.scene.fog.density = gauge ? 0.31 / gauge.distance : 0.072
    view.pose({ ...pose, time: t, dt, look, w, h, quality: q, full: false, gauge })
    view.actor.resonance.value = dt ? Math.sin(pulse * Math.PI) * 0.46 : 0
    pulse = Math.max(0, pulse - dt * 1.52)
    camera.copy(view.camera)
    camera.zoom *= h / height
    camera.setViewOffset(width, height, (width - w) / 2 - x, (height - h) / 2 - y, width, height)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    picture.copy(view.camera)
    picture.aspect = width / height
    picture.zoom *= Math.min(1, picture.aspect / (w / h))
    picture.updateProjectionMatrix()
    picture.updateMatrixWorld()
  }
  return {
    title: 'Cabinet-de-sculpture',
    scene: view.scene,
    camera,
    picture,
    pose,
    set(entity, animate = true) {
      view.set(entity)
      pulse = animate ? 1 : 0
      wake()
    },
    size(box) {
      if (box.width > 0 && box.height > 0) rect = box
      wake()
    },
    turn(yaw, tilt) {
      pose.yaw += yaw
      pose.tilt = T.MathUtils.clamp(pose.tilt + tilt, -0.46, 0.64)
      wake()
    },
    gaze(x, y) {
      look = [x, y]
      wake()
    },
    reset() {
      pose.yaw = pose.tilt = pose.zoom = 0
      look = [0, 0]
      wake()
    },
    nearest(x, y, radius) {
      let selected
      if (!view.actor || !rect) return
      for (const key of ['eyes', 'head', 'arms', 'legs', 'tail', 'wings']) {
        for (const slot of view.actor.sockets[key]) {
          attachmentPosition(slot, point).project(camera)
          if (Math.abs(point.z) > 1) continue
          const d = Math.hypot(((1 + point.x) * innerWidth) / 2 - x, ((1 - point.y) * innerHeight) / 2 - y)
          if (d < radius) {
            selected = key
            radius = d
          }
        }
      }
      return selected
    },
    wake,
    update,
    dispose() {
      view.dispose()
    },
  }
}
