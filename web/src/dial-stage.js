import * as T from 'three'
import { createCreature } from './creatures.js'
import { lightRig } from './belfry-detail.js'
import { switchLights, cabinets } from './dial-vault.js'
import { apparatus } from './dial-phone.js'
import { crank, position, reach } from './dial-rules.js'
import { anomalies } from './dial-anomalies.js'

const { PI, sin } = Math
const smooth = (f) => T.MathUtils.smoothstep(f, 0, 1)

function fit(camera, r, w, h) {
  const px = Math.max(0.1, Math.min(r.width / 6.839, r.height / 4.697))
  camera.position.set(0, 4.076, 10.545)
  camera.lookAt(0, 2.067, 0)
  camera.fov = (Math.atan(h / (2 * 10.767 * px)) * 360) / PI
  camera.setViewOffset(w, h, (w - r.width) / 2 - r.x, (h - r.height) / 2 - r.y, w, h)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
export function centralStage(_, wake) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.05, 110),
    picture = camera.clone()
  const { m, key, arc } = switchLights(scene)
  let seed = 858
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const time = { value: 0 }
  const hall = new T.Group()
  scene.add(hall)
  cabinets(hall, m, time, rand)
  const phone = apparatus(hall, m)
  const detail = lightRig(hall)
  const effects = anomalies(scene, m, rand)
  const dais = new T.Group()
  scene.add(dais)
  dais.position.set(1.551, 0.778, 0.024)
  dais.scale.setScalar(1.067)
  let actor,
    current = null,
    family,
    age = 1,
    feedback = null,
    drag = null,
    w,
    h,
    previous = 0
  function place(next, event = null) {
    previous = current?.up ? 1 : 0
    current = next
    feedback = event
    age = event ? 0 : 1
    drag = null
    if (family !== next.family) {
      if (actor) {
        actor.group.removeFromParent()
        actor.dispose()
      }
      family = next.family
      const guest = next.guest
      const seed = Number(BigInt(guest.genome) % 4294967296n)
      actor = createCreature('articulated_object', seed, guest.anatomy, family)
      dais.add(actor.group)
      actor.update(0.32, 0.23, 'idle')
    }
    if (event) actor.attention(-0.3, 0.14, event.correct ? 'accept' : 'point', 1)
    phone.read(next.digits, next.up, next.stamps)
    wake()
  }
  function update(t, q, dt) {
    if (!current) return
    time.value = t
    age = dt ? Math.min(1, age + 1.178 * dt) : 1
    const pulse = sin(age * PI)
    const ring = current.waiting
    const f = smooth(age * 2.83)
    const v = T.MathUtils.lerp(previous, current.up ? 1 : 0, f)
    phone.lift(v + (ring && dt ? 0.026 * Math.max(0, sin(3 * t)) * sin(t * 39) : 0))
    let rotation = drag ?? 0
    if (drag === null && feedback?.digit !== undefined) {
      const winding = feedback.hand ? 1 : smooth(age / 0.28)
      const release = 1 - smooth((age - (feedback.hand ? 0 : 0.28)) / (feedback.hand ? 0.39 : 0.43))
      rotation = crank(feedback.digit) * winding * release
    }
    phone.drum.rotation.z = -rotation
    const active = current.up || feedback?.correct
    const phase =
      age < 0.98 && feedback?.correct
        ? 'playing'
        : feedback?.miss && age < 1
          ? 'agitated'
          : ring
            ? 'friendly'
            : 'idle'
    actor.update(t, dt, phase)
    const reduced = dt === 0
    const incident = current.case
    dais.position.y = 0.778 + (active && incident === 5 ? 0.235 + (reduced ? 0 : 0.134 * sin(3 * t)) : 0)
    dais.rotation.y = -0.298 + (active && incident === 0 ? 0.146 * sin(t * 4.01) : 0.069 * sin(t * 0.71))
    const accent =
      feedback?.miss && age < 1
        ? 0xff4431
        : feedback?.correct && age < 1
          ? 0xffd871
          : active
            ? 0x43f3d9
            : 0x62acff
    arc.color.setHex(accent)
    arc.intensity = 1.647 + 0.34 * sin(t * 3.14) + 3.99 * pulse
    m.signal.emissive.copy(arc.color)
    m.signal.emissiveIntensity = 0.651 + 0.543 * pulse + 0.196 * sin(t * 3.14)
    effects(t, q, reduced, active ? incident : -1, pulse, arc.color)
  }
  const point = new T.Vector3(),
    normal = new T.Vector3(0, 0, 1)
  const plane = new T.Plane(),
    ray = new T.Raycaster()
  function project(x, y) {
    point.set(x, y, 0.135)
    phone.plate.localToWorld(point).project(camera)
    return { x: ((1 + point.x) * w) / 2, y: ((1 - point.y) * h) / 2 }
  }
  function local(x, y) {
    phone.plate.updateWorldMatrix(true, false)
    plane.set(normal, -0.135).applyMatrix4(phone.plate.matrixWorld)
    ray.setFromCamera({ x: (x / w) * 2 - 1, y: 1 - (y / h) * 2 }, camera)
    if (!ray.ray.intersectPlane(plane, point)) return [NaN, NaN]
    phone.plate.worldToLocal(point)
    return [point.x, point.y]
  }
  function anchor(d) {
    return project(...position(d))
  }
  function resize(box, width = innerWidth, height = innerHeight) {
    w = width
    h = height
    fit(camera, box, w, h)
    fit(picture, { x: 0, y: 0, width: w, height: h }, w, h)
    wake()
  }
  function pull(v) {
    drag = v
    feedback = null
    wake()
  }
  return {
    scene,
    camera,
    picture,
    place,
    resize,
    update,
    pull,
    local,
    anchor,
    hook() {
      phone.hook.localToWorld(point.set(0, 0.176, 0)).project(camera)
      return { x: ((1 + point.x) * w) / 2, y: ((1 - point.y) * h) / 2 }
    },
    receiver(x, y) {
      ray.setFromCamera({ x: (x / w) * 2 - 1, y: 1 - (y / h) * 2 }, camera)
      phone.hook.updateWorldMatrix(true, true)
      return ray.intersectObject(phone.hook, true).length !== 0
    },
    begin(x, y) {
      return reach(...local(x, y))
    },
    title: 'Standard',
    dispose() {
      actor?.group.removeFromParent()
      actor?.dispose()
      detail.dispose()
      key.shadow.dispose()
      const pool = new Set([...Object.values(m), scene.environment, ...phone.maps])
      scene.traverse((n) => {
        if (n.isInstancedMesh) n.dispose()
        if (n.geometry && !n.isSprite) pool.add(n.geometry)
        if (n.material) pool.add(n.material)
      })
      for (const obj of pool) obj?.dispose()
      scene.clear()
    },
  }
}
