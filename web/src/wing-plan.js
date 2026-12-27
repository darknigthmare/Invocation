// Slots run west to east, starting at the back of the model.
// The optional glass laboratory can connect two otherwise separate wings.
export function adjacent(a, b) {
  return Math.abs((a % 3) - (b % 3)) + Math.abs(Math.floor(a / 3) - Math.floor(b / 3)) === 1
}
export function roomAt(rooms, slot) {
  return Object.keys(rooms).find((key) => rooms[key] === slot)
}
export function targets(rooms, room) {
  if (!['store', 'dome', 'lab'].includes(room)) return []
  const allowed = []
  for (let slot = 0; slot < 9; slot++) {
    if (slot === rooms.gate || slot === rooms[room]) continue
    const other = roomAt(rooms, slot)
    if (other && !Object.hasOwn(rooms, room)) continue
    const proposal = { ...rooms, [room]: slot }
    if (other) proposal[other] = rooms[room]
    if (Object.keys(proposal).every((id) => id === 'gate' || nextStep({ rooms: proposal, at: 'gate' }, id)))
      allowed.push(slot)
  }
  return allowed
}

export function nextStep({ at, rooms }, end) {
  if (at === end) return null
  const queue = [[at]]
  const seen = new Set([at])
  for (const path of queue) {
    for (const id of Object.keys(rooms).sort()) {
      if (seen.has(id) || !adjacent(rooms[path.at(-1)], rooms[id])) continue
      if (id === end) return path[1] || id
      queue.push([...path, id])
      seen.add(id)
    }
  }
  return null
}

export function veinIndex({ harvests }, { veins }) {
  return veins[harvests % veins.length]
}
