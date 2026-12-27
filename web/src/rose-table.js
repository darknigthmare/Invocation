import * as T from 'three'
import { glowMap } from './hall-art.js'
import { bronze, carriages, lockRing } from './rose-engraving.js'
import { current, plume } from './rose-current.js'
import { bearing } from './rose-rules.js'

const DIAL = 0.0042,
  CRADLE = 0.274
const { PI, sin, cos, atan } = Math
export function crown(scene, wake) {
  const root = new T.Group()
  root.name = 'Rose des liens'
  scene.add(root)
  const lens = new T.PerspectiveCamera(52, 1, 0.05, 60)
  const picture = lens.clone()
  const work = bronze(root),
    carves = carriages(root, work, glowMap(true)),
    lock = lockRing(root, work)
  const flow = current(root),
    dust = plume(root, flow)
  const accent = new T.PointLight(0xffcc66, 2.1, 3.8, 2)
  const reflection = new T.PointLight(0x86edf8, 3.32, 5.25, 2)
  reflection.position.set(-1.64, 1.77, -1.69)
  root.add(accent, reflection)
  const world = new T.Vector3(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), -CRADLE)
  const pointer = new T.Raycaster()
  let tilt = 0.327,
    rect
  function aim(camera, width, height, space, left, top) {
    const dist = 5.342
    const radius = 2.61
    camera.aspect = width / height
    camera.position.set(0, CRADLE + cos(tilt) * dist, sin(tilt) * dist)
    camera.lookAt(0, CRADLE, 0)
    camera.fov = Math.min(151, (2 * atan(((height / space) * radius) / dist) * 180) / PI)
    camera.setViewOffset(width, height, left, top, width, height)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  function fit(bounds, flat = false) {
    rect = bounds
    tilt = flat ? 0.002 : 0.327
    const { x, y, width, height } = rect
    const size = Math.max(1, Math.min(width, height))
    aim(lens, innerWidth, innerHeight, size, (innerWidth - width) / 2 - x, (innerHeight - height) / 2 - y)
    aim(picture, innerWidth, innerHeight, Math.min(innerWidth, innerHeight), 0, 0)
    wake()
  }
  function locate(x, y) {
    pointer.setFromCamera({ x: (x * 2) / innerWidth - 1, y: 1 - (y * 2) / innerHeight }, lens)
    if (!pointer.ray.intersectPlane(plane, world)) return null
    return [Math.round(world.x / DIAL + 500), Math.round(world.z / DIAL + 500)]
  }
  function project(p) {
    world.set((p[0] - 500) * DIAL, CRADLE, (p[1] - 500) * DIAL).project(lens)
    return [((world.x + 1) * innerWidth) / 2 - rect.x, ((1 - world.y) * innerHeight) / 2 - rect.y]
  }
  function place(plan, slot, stroke = [], beats = null) {
    carves.forEach(({ set }, i) =>
      set(
        plan.nodes[i],
        plan.bowls[i],
        plan.edges.some(([to]) => to === i),
        i === slot,
      ),
    )
    const center = carves[slot].holder.position
    lock.select(center, bearing([500, 500], plan.nodes[1]), plan.edges.length === 6)
    flow.write(plan, stroke, beats)
    dust.visible = plan.edges.length === 6
    accent.position.set(center.x + 0.37, 1.26, center.z + 0.32)
    accent.color.copy(flow.spark.value)
    wake()
  }
  function update(t, q) {
    flow.now.value = t
    lock.update(t)
    accent.intensity = 2.38 + 0.48 * flow.charge.value + 0.15 * sin(t * 2.7)
    dust.geometry.setDrawRange(0, q >= 0.95 ? 512 : 192)
  }
  function dispose() {
    scene.remove(root)
    const surfaces = new Set(),
      shapes = new Set()
    root.traverse((obj) => {
      if (obj.geometry) shapes.add(obj.geometry)
      if (obj.material) surfaces.add(obj.material)
    })
    for (const shape of shapes) shape.dispose()
    for (const surface of surfaces) surface.dispose()
    root.clear()
  }
  return { camera: lens, picture, root, fit, project, locate, place, update, dispose }
}
