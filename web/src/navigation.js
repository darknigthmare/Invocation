import { inaccessible } from './oaths.js'
import { game, settings } from './game.js'

// Free movement and assisted movement share the collision map. Never put
// a restored camera outside the navigable surface, even after a level edit.
export function navigateRift(T, rift, camera, onFocus) {
  let path = [],
    near = '',
    steering = false
  const p = camera.position
  const data = () => game.state.expedition
  const distance = (point) => Math.hypot(point.x - p.x, point.z - p.z)
  let unavailable = []
  const target = () => rift.nodes.find((_, i) => !unavailable.includes(i))
  function cancel() {
    path = []
    steering = false
  }
  function toggle() {
    if (steering) return cancel()
    path = rift.level.route(p, rift.nodes, unavailable)
    steering = !!path.length
  }
  function refresh() {
    cancel()
    unavailable = inaccessible(data(), game.state.crossing)
    rift.gates?.sync(data().fork, game.state.crossing)
    rift.nodes.forEach(
      ({ group }, i) => (group.visible = !unavailable.includes(i) && (!data().fork || i !== 0)),
    )
    near = ''
    onFocus('')
  }
  function enter() {
    rift.gates?.sync(data().fork, game.state.crossing)
    const saved = game.pose
    if (
      saved &&
      saved.theme === data().theme &&
      [saved.x, saved.z, saved.yaw, saved.pitch].every(Number.isFinite) &&
      rift.canWalk(saved.x, saved.z)
    ) {
      p.set(saved.x, 1.65, saved.z)
      camera.rotation.set(T.MathUtils.clamp(saved.pitch, -1.47, 1.47), saved.yaw, 0, 'YXZ')
    } else {
      const [x, z] = rift.level.islands[0]
      p.set(x, 1.65, z)
      camera.rotation.set(0, rift.level.yaw, 0, 'YXZ')
    }
    refresh()
  }
  const reach = (node) => (data().fork && node === rift.nodes[0] ? 3.68 : 2.05)
  function steer(dt) {
    if (!steering) return 0
    const node = path[0]
    const remaining = distance(node)
    if (remaining < (path.length === 1 ? reach(node) : 0.001)) {
      path.shift()
      if (!path.length) cancel()
      return 0
    }
    const dx = node.x - p.x,
      dz = node.z - p.z
    const delta = Math.atan2(-dx, -dz) - camera.rotation.y
    const angle = Math.atan2(Math.sin(delta), Math.cos(delta))
    const turn = Math.min(1, dt * 6.2)
    camera.rotation.y += angle * turn
    camera.rotation.x += (-0.01 - camera.rotation.x) * turn
    if (Math.abs(angle) > 0.52) return 0
    const step = Math.min(remaining - (path.length === 1 ? reach(node) - 0.19 : 0), dt * 4.6)
    const x = p.x + (dx * step) / remaining,
      z = p.z + (dz * step) / remaining
    if (!rift.canWalk(x, z)) {
      cancel()
      return 0
    }
    p.x = x
    p.z = z
    return step
  }
  function hud() {
    const node = target()
    const hit = rift.nodes.findIndex((n, i) => !unavailable.includes(i) && distance(n) < reach(n))
    const key = hit === -1 ? '' : 'shard' + hit
    if (key !== near) {
      near = key
      if (near) cancel()
      onFocus(near)
    }
    const pin = document.getElementById('pin')
    if (pin)
      pin.setAttribute(
        'transform',
        `translate(${p.x} ${p.z}) rotate(${(-camera.rotation.y * 180) / Math.PI}) scale(${pin.dataset.scale || 1})`,
      )
    const trail = document.querySelector('.trail')
    if (trail) {
      const label = document.getElementById('trail-label')
      if (label && !near && node) label.textContent = steering ? 'Arrêter la marche' : 'Suivre la piste'
      if (!node) trail.textContent = 'Traversée complète'
      else if (near === 'shard0' && data().fork) trail.textContent = 'Carrefour des feux'
      else if (near) trail.textContent = 'Éclat à portée'
      else if (settings.hints) trail.textContent = `Prochain éclat · ${Math.ceil(distance(node))} m`
      else trail.textContent = ''
    }
    game.pose = { theme: data().theme, x: p.x, z: p.z, pitch: camera.rotation.x, yaw: camera.rotation.y }
  }
  enter()
  return {
    steer,
    cancel,
    toggle,
    hud,
    refresh,
    get active() {
      return steering
    },
  }
}
