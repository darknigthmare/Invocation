export const islands = [
  [0, 7],
  [0, -2],
  [-9, -8],
  [9, -8],
]
export const paths = [
  [0, 1],
  [1, 2],
  [1, 3],
].map(([from, to]) => {
  const [x, z] = islands[from],
    [tx, tz] = islands[to]
  const length = Math.hypot(tx - x, tz - z)
  return { x, z, tx, tz, dx: (tx - x) / length, dz: (tz - z) / length, length }
})
// Both geometry and collision use these centre lines, so even the diagonal
// crossings are reachable with ordinary movement in either direction.
export function canWalk(x, z) {
  // Leave a clear margin at the pillars of the two outer arches.
  if (Math.hypot(Math.abs(x) - 12.022, z + 8.307) < 0.66) return false
  if (platformAt(x, z)) return true
  return Boolean(bridgeAt(x, z))
}

function platformAt(x, z) {
  return islands.find(([cx, cz]) => Math.hypot(cx - x, cz - z) < 2.78)
}
function bridgeAt(x, z) {
  return paths.find((p) => {
    const a = x - p.x,
      b = z - p.z
    const along = a * p.dx + b * p.dz,
      across = a * p.dz - b * p.dx
    return along >= 0 && along <= p.length && Math.abs(across) < 1.23
  })
}

// A straight crossing is safe when both endpoints are on the same bridge.
// On the outer rim of an island, first return to its centre. That extra
// waypoint also makes assistance reliable after manual detours or a reload.
export function route(position, nodes, collected) {
  const target = nodes.find((_, i) => !collected.includes(i))
  if (!target) return []
  const hub = nodes[0]
  const onBridge = bridgeAt(position.x, position.z)
  const waypoints = []
  if (onBridge) {
    if (target.x === onBridge.tx && target.z === onBridge.tz) return [target]
  } else {
    const [x, z] = platformAt(position.x, position.z)
    if (x === target.x && z === target.z) return [target]
    if (x !== hub.x || z !== hub.z) waypoints.push({ x, z })
  }
  if (target !== hub) waypoints.push(hub)
  waypoints.push(target)
  return waypoints
}
