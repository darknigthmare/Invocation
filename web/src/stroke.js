// The square overlay has 100 drawing units per metre on the ritual plane.
export const runes = [
  ['origin', 290, 139, 'Origine', 'Flame'],
  ['form', 421, 366, 'Forme', 'Dna'],
  ['stability', 159, 366, 'Stabilité', 'Shield'],
]

// Project each rune onto the segment, so even sparse pointer events can pass
// through two seals. Sort along the direction of travel, not the DOM order.
export function glyphs(path) {
  const order = []
  for (let i = 0; i < path.length && order.length < runes.length; i++) {
    const [x, y] = path[i - 1] || path[i]
    const dx = path[i][0] - x,
      dy = path[i][1] - y
    const hits = []
    for (const [id, nx, ny] of runes) {
      if (order.includes(id)) continue
      const u = Math.max(0, Math.min(1, ((nx - x) * dx + (ny - y) * dy) / (dx * dx + dy * dy || 1)))
      if (Math.hypot(x + u * dx - nx, y + u * dy - ny) < 48) hits.push({ id, u })
    }
    for (const hit of hits.sort((a, b) => a.u - b.u)) order.push(hit.id)
  }
  return order
}

export function extend(path, point) {
  const last = path.at(-1)
  if (last && Math.hypot(point[0] - last[0], point[1] - last[1]) < 2) return
  path.push(point)
  if (path.length <= 300) return
  // Keep the first point, the exact resumption point and the rune sequence.
  // Prefer removing a sample in a straight line over removing a corner.
  const order = glyphs(path).join()
  const costs = []
  for (let i = 1; i < path.length - 1; i++) {
    const [ax, ay] = path[i - 1],
      [bx, by] = path[i],
      [cx, cy] = path[i + 1]
    costs.push({ i, cost: (2 * bx - ax - cx) ** 2 + (2 * by - ay - cy) ** 2 })
  }
  for (const { i } of costs.sort((a, b) => a.cost - b.cost)) {
    const [removed] = path.splice(i, 1)
    if (glyphs(path).join() === order) return
    path.splice(i, 0, removed)
  }
  // A pathological stroke can zigzag around unvisited glyphs so densely
  // that every shortcut would activate one. Keep the last valid draft.
  path.pop()
}
