import * as T from 'three'
import { createCreature } from './creatures.js'
import { lightRig } from './belfry-detail.js'
import { detailRig } from './creature-detail.js'
import { casting } from './metalwork.js'
import { lamplight, firmament, colonnade, flotilla } from './meridian-hall.js'
import { sextant } from './parallax-lens.js'
import { evidence } from './parallax-relics.js'
import { centre, wavelengths, projected } from './parallax-rules.js'

const { PI, sin, cos } = Math
function fit(cam, rect, w, h) {
  const px = Math.max(0.1, Math.min(rect.height / 5.624, rect.width / 6.615))
  cam.position.set(0, 3.051, 9.81)
  cam.lookAt(0, centre - 0.056, 0)
  cam.fov = (360 / PI) * Math.atan(h / (2 * 9.826 * px))
  cam.setViewOffset(w, h, (w - rect.width) / 2 - rect.x, (h - rect.height) / 2 - rect.y, w, h)
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
}
const relicSlot = (k) => {
  const a = (k * PI) / 6
  return [2.41 * sin(a), centre + 1.903 * cos(a), 0.3]
}
function bezels(root, m) {
  const g = new T.Group()
  const { put, finish } = casting(g)
  for (let i = 0; i < 12; i++) {
    const [x, y, z] = relicSlot(i)
    put('rib', m.night, x, y, z - 0.19, 0.754, 0.101, 0.754, PI / 2)
    put('circ', m.brass, x, y, z - 0.131, 0.371, 0.371, 2.411)
    put('circ', m.gold, x, y, z - 0.123, 0.326, 0.326, 0.81)
    put('pin', m.brass, x, y - 0.365, z - 0.106, 0.113, 0.141, 0.032)
  }
  finish()
  root.add(g)
  return g
}

// All modes use the same physical aperture and a second, centred camera
// for photographs. Coordinates for pointer input always use the live view.
export function parallaxStage(_, wake) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.05, 110),
    picture = camera.clone()
  const clock = { value: 0 }
  const { m, key, lit } = lamplight(scene)
  let seed = 180061
  function rand() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  firmament(scene, clock)
  const root = new T.Group()
  root.name = 'Nef'
  scene.add(root)
  colonnade(root, m)
  const globe = sextant(root, m, clock)
  const dust = flotilla(root, clock, rand)
  const frames = bezels(root, m)
  const detail = lightRig(root)
  const relics = new T.Group()
  scene.add(relics)
  const items = wavelengths.map((_, k) => evidence(k))
  relics.add(...items)
  const shelf = detailRig(relics, 1.937)
  let actor,
    guest,
    dial,
    age = 1,
    burst = false,
    width,
    height,
    twist = 0,
    live = null
  const base = new T.Group()
  scene.add(base)
  base.position.set(0, 0.451, 0.026)
  function release() {
    actor?.group.removeFromParent()
    actor?.dispose()
    actor = null
    guest = null
  }
  function place(next, event) {
    if (
      dial?.tab !== next.tab ||
      (next.tab === 1 && dial?.item !== next.item) ||
      (next.tab === 2 && next.family !== dial?.family)
    )
      twist = 0
    dial = next
    live = null
    const { tab, family, visitor } = dial
    if (tab !== 2 || !visitor) release()
    else if (guest !== family) {
      release()
      guest = family
      const n = Number(BigInt(visitor.genome) % 4294967296n)
      actor = createCreature('biped', n, visitor.anatomy, family)
      actor.group.scale.setScalar((1.462 * 100) / visitor.anatomy.scale_percent)
      base.add(actor.group)
      actor.update(0.662, 0.18, 'idle')
    }
    age = event ? 0 : 1
    burst = event === 'capture' || event === 'stamp'
    if (event === 'stamp' || event === 'call') actor?.attention(-0.19, 0.114, 'accept', 1)
    globe.group.visible = tab === 0
    frames.visible = tab === 1
    wake()
  }
  function update(t, q, dt) {
    if (!dial) return
    const { tab, db, item, drift, visitor } = dial
    const instant = dt ? t : 1.482
    const reading = projected(db, drift, live ?? undefined)
    clock.value = instant
    age = dt ? Math.min(1, age + 1.393 * dt) : 1
    const pulse = sin(PI * age)
    dust.geometry.setDrawRange(0, q >= 1 ? 1184 : q > 0.55 ? 773 : 408)
    const selection = tab === 2 ? (visitor?.recipe[0] ?? 0) : tab === 1 ? item : db.focus
    lit.color.setHex(wavelengths[selection])
    lit.intensity = 3.179 + pulse * (burst ? 6 : 1.33) + 0.471 * sin(instant * 1.692)
    const exposed = reading.strength === 100
    globe.pose(reading, selection, pulse, exposed)
    if (actor) {
      base.rotation.y = twist + 0.091 * sin(instant * 0.939)
      actor.update(instant, dt, age < 1 ? 'friendly' : 'idle')
    }
    for (const [k, piece] of items.entries()) {
      const slot = db.slate.indexOf(k)
      const focus = k === selection
      let scale = 0,
        x = 0,
        y = centre,
        z = 0,
        angle = 0.263 * sin(instant * 0.697 + k)
      if (tab === 0 && focus && exposed) {
        scale = 1.374 + 0.124 * pulse
        y += 0.029 * sin(instant * 2.351)
        z = 0.616
        angle += pulse * 0.648
      } else if (tab === 1 && db.relics.includes(k)) {
        if (focus) {
          scale = 2.011
          y += 0.068 * sin(instant * 1.673)
          z = 0.097
          angle += twist
        } else {
          scale = 0.386
          ;[x, y, z] = relicSlot(k)
        }
      } else if (tab === 2 && slot !== -1) {
        scale = 0.571
        x = 2.112
        z = 0.605
        y = 3.773 - slot * 1.182 + 0.03 * sin(instant * 2.519 + slot)
        angle += 0.37 * pulse
      }
      piece.visible = scale > 0
      if (!scale) continue
      piece.scale.setScalar(scale)
      piece.position.set(x, y, z)
      piece.rotation.set(0.061 * sin(instant * 1.723), angle, 0.041 * cos(instant * 1.661))
    }
  }
  const point = new T.Vector3(),
    ray = new T.Raycaster()
  const plane = new T.Plane(new T.Vector3(0, 0, 1), -0.133)
  function resize(rect, w = innerWidth, h = innerHeight) {
    width = w
    height = h
    fit(camera, rect, w, h)
    fit(picture, { x: 0, y: 0, width: w, height: h }, w, h)
    wake()
  }
  function local(x, y) {
    ray.setFromCamera({ x: (x * 2) / width - 1, y: 1 - (y * 2) / height }, camera)
    if (!ray.ray.intersectPlane(plane, point)) return [NaN, NaN]
    return [point.x, point.y - centre]
  }
  function project(x, y, z = 0.133) {
    point.set(x, y, z).project(camera)
    return [((1 + point.x) * width) / 2, ((1 - point.y) * height) / 2]
  }
  function slot(k) {
    return project(...relicSlot(k))
  }
  function pick(px, py) {
    const hits = items
      .map((_, i) => {
        const [x, y] = slot(i)
        return [i, Math.hypot(x - px, y - py)]
      })
      .sort((a, b) => a[1] - b[1])
    const [x, y] = relicSlot(hits[0][0])
    const radius = project(x + 0.414, y, 0.3)[0] - project(x, y, 0.3)[0]
    return hits[0][1] <= radius ? hits[0][0] : null
  }
  return {
    title: 'Parallaxes',
    scene,
    camera,
    picture,
    place,
    resize,
    update,
    local,
    slot,
    pick,
    centre: () => project(0, centre),
    edge: () => project(1.711, centre),
    drag(steps) {
      live = steps
      wake()
    },
    pivot(angle) {
      twist += angle
      wake()
    },
    dispose() {
      release()
      detail.dispose()
      shelf.dispose()
      key.shadow.dispose()
      const pool = new Set([...Object.values(m), scene.environment])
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
