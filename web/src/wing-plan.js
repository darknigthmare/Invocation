// Slots run west to east, starting at the back of the model.
// A board always has three rooms and at most two edges.
export function adjacent(a, b) {
  return Math.abs((a % 3) - (b % 3)) + Math.abs(Math.floor(a / 3) - Math.floor(b / 3)) === 1
}
export function roomAt(rooms, slot) {
  return Object.keys(rooms).find((key) => rooms[key] === slot)
}
export function targets(rooms, room) {
  if (room !== 'dome' && room !== 'store') return []
  const other = room === 'dome' ? rooms.store : rooms.dome
  const allowed = []
  for (let slot = 0; slot < 9; slot++) {
    if (slot === rooms.gate || slot === rooms[room]) continue
    // Exchanging the two movable rooms always preserves the walkways.
    if (
      slot === other ||
      Number(adjacent(slot, rooms.gate)) +
        Number(adjacent(other, rooms.gate)) +
        Number(adjacent(slot, other)) ===
        2
    )
      allowed.push(slot)
  }
  return allowed
}

export function nextStep({ at, rooms }, end) {
  if (at === end) return null
  if (adjacent(rooms[at], rooms[end])) return end
  return Object.keys(rooms).find((key) => adjacent(rooms[key], rooms[at]) && adjacent(rooms[key], rooms[end]))
}

export function veinIndex({ harvests }, { veins }) {
  return veins[harvests % veins.length]
}
