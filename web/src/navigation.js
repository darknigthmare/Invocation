import { route } from './bridges.js'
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
  const target = () => rift.nodes.find((_, i) => !data().collected.includes(i))
  function cancel() {
    path = []
    steering = false
  }
  function toggle() {
    if (steering) return cancel()
    path = route(p, rift.nodes, data().collected)
    steering = !!path.length
  }
  function refresh() {
    cancel()
    rift.nodes.forEach(({ group }, i) => (group.visible = !data().collected.includes(i)))
    near = ''
    onFocus('')
  }
  function enter() {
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
      p.set(0, 1.65, 7)
      camera.rotation.set(0, 0, 0, 'YXZ')
    }
    refresh()
  }
  function steer(dt) {
    if (!steering) return 0
    const node = path[0]
    const remaining = distance(node)
    if (remaining < (path.length === 1 ? 2.05 : 0.001)) {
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
    const step = Math.min(remaining - (path.length === 1 ? 1.86 : 0), dt * 4.6)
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
    const hit = rift.nodes.findIndex((n, i) => !data().collected.includes(i) && distance(n) < 2.05)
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
        `translate(${p.x} ${p.z}) rotate(${(-camera.rotation.y * 180) / Math.PI})`,
      )
    const trail = document.querySelector('.trail')
    if (trail) {
      const label = document.getElementById('trail-label')
      if (label && !near && node) label.textContent = steering ? 'Arrêter la marche' : 'Suivre la piste'
      if (!node) trail.textContent = 'Traversée complète'
      else if (near) trail.textContent = 'Éclat à portée'
      else if (settings.hints) trail.textContent = `Prochain éclat · ${Math.ceil(distance(node))} m`
      else trail.textContent = ''
    }
    game.pose = { theme: data().theme, x: p.x, z: p.z, pitch: camera.rotation.x, yaw: camera.rotation.y }
  }
  enter()
  return { steer, cancel, toggle, hud, refresh }
}
