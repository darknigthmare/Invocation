// Each key is an involution. Since the keys commute, an optimal continuation
// never needs a second touch of the same handle. Examine at most 32 subsets.
export function hint({ lit, links }) {
  if (!links.length || lit === 31) return []
  let best = null
  for (let subset = 1; subset < 32; subset++) {
    const order = []
    let lamp = lit
    for (let i = 0; i < 5; i++)
      if (subset & (1 << i)) {
        order.push(i)
        lamp ^= links[i]
      }
    if (lamp === 31 && (!best || order.length < best.length)) best = order
  }
  return best ?? []
}

export function inaccessible({ collected, fork }, panel) {
  if (!fork) return collected
  if (!panel?.open) return [1, 2]
  return collected.length ? [0, 1, 2] : [0, 3 - fork.side]
}

// Both arms begin at (0,-2). Past the common island the only walkable
// ground to the north belongs to a specific causeway, including its shore.
export function passable(x, z, fork, open) {
  if (!fork || z > -2 || Math.hypot(x, z + 2) <= 3.06) return true
  return !!open && (x < 0 ? 1 : 2) === fork.side
}
