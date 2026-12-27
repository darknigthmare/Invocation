import * as T from 'three'
import { stations } from './basket-rules.js'

// Fit one continuous perspective projection between the two HUD bands.
// The same lens projects the physical targets back into screen coordinates.
export function deskFrame(camera, aspect, top = 0, bottom = 0) {
  camera.aspect = aspect
  camera.clearViewOffset()
  camera.fov = 52
  camera.position.set(0, 4.91, 5.43)
  camera.lookAt(0, 0.27, 0)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld(true)
  const v = new T.Vector3()
  const edges = new T.Box2()
  for (const [x, z] of stations) {
    for (const height of [0.008, 1.05])
      for (const side of [-1, 1])
        for (const sign of [-1, 1]) {
          v.set(x + side * 0.543, height, z + sign * 0.501).project(camera)
          edges.expandByPoint(v)
        }
  }
  const room = Math.max(0.31, 1 - top - bottom)
  const zoom = Math.min(
    0.925 / Math.max(-edges.min.x, edges.max.x),
    (1.85 * room) / (edges.max.y - edges.min.y),
  )
  const mid = (edges.max.y + edges.min.y) * zoom * 0.5
  camera.fov = 2 * T.MathUtils.radToDeg(Math.atan(Math.tan(T.MathUtils.degToRad(26)) / zoom))
  camera.setViewOffset(aspect, 1, 0, (bottom - top - mid) * 0.5, aspect, 1)
  camera.updateProjectionMatrix()
  const xy = (x, y, z) => {
    const point = v.set(x, y, z).project(camera)
    return [(point.x + 1) * 0.5, (1 - point.y) * 0.5]
  }
  return stations.map(([x, z]) => ({ label: xy(x, 0, z + 0.46), hot: xy(x, 0.34, z) }))
}

export function approach(index) {
  if (index == null) return [0, 0.284, 0]
  const [x, z] = stations[index]
  // A landing halfway between basket and cover. Avoid the handle and
  // leave a clearance around the ink well and each glass vessel.
  const inset = 1.136 / Math.hypot(x, z)
  return [x * inset, 0.019, z * inset]
}
