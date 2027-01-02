// Plans of the dimensions, in metres. This file has no Three.js dependency, so
// collision, assistance, the minimap, masonry and tests all read one source.
// islands[0] is the threshold. `shards` lists the islands holding loot I, II
// and III, in the order suggested by the trail. Saves only store these three
// indices, never a coordinate of the plan.
export const PACE = { walk: 2.9, run: 4.7, assisted: 4.6 }
const PLATFORM = 2.78
const BRIDGE = 1.23

const plans = {
  // The crossroads of the oaths. Its gates are modelled for this exact shape.
  junction: {
    islands: [
      [0, 7],
      [0, -2],
      [-9, -8],
      [9, -8],
    ],
    links: [
      [0, 1],
      [1, 2],
      [1, 3],
    ],
    loot: [1, 2, 3],
    yaw: 0,
    // Footings of the two outer arches.
    pillars: [
      [12.022, -8.307, 0.66],
      [-12.022, -8.307, 0.66],
    ],
    arches: [
      [0, 0.48, 2.64, 3.45, true, 0],
      [9.34, -9.41, 2.9, 3.87, false, -0.39],
      [-9.34, -9.41, 2.9, 3.87, false, 0.39],
    ],
    vista: -18,
  },
  // A ring. Shard II faces the crossroads across the gap before either way
  // around is known, and neither direction requires walking back.
  void: {
    islands: [
      [0, 7],
      [0, -3],
      [-11, -8],
      [0, -20],
      [11, -8],
    ],
    links: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 1],
    ],
    loot: [2, 3, 4],
    yaw: 0,
    // No scenery behind the crossroads, the view to shard II is the clue.
    vistas: [1],
    arches: [
      [0, 2, 2.64, 3.45, true, 0],
      [0, -20, 4.9, 6.1, false, 0],
    ],
    vista: -31,
  },
  // A nave. The furnace heart closes a straight axis, two side chapels
  // alternate left and right and ask for a detour off that axis.
  inferno: {
    islands: [
      [0, 7],
      [0, -4],
      [-11, -4],
      [0, -16],
      [11, -16],
      [0, -28],
    ],
    links: [
      [0, 1],
      [1, 2],
      [1, 3],
      [3, 4],
      [3, 5],
    ],
    loot: [2, 4, 5],
    yaw: 0,
    arches: [
      [0, 1.5, 2.64, 3.45, true, 0],
      [0, -10, 2.64, 4.1, false, 0],
      [0, -22, 2.64, 4.7, false, 0],
    ],
    vista: -39,
  },
  // A climb in hairpins. One wide loop opens at the fourth island, the long
  // west bridge is exposed and the east one is its counterpart.
  frost: {
    islands: [
      [0, 7],
      [9, -1],
      [-3, -9],
      [-12, -17],
      [3, -28],
      [12, -21],
    ],
    links: [
      [0, 1],
      [1, 2],
      [2, 3],
      [3, 4],
      [4, 5],
      [5, 2],
    ],
    loot: [1, 3, 5],
    yaw: -0.42,
    arches: [
      [3, -5, 2.64, 3.8, true, Math.atan2(12, 8)],
      [-4.5, -22.5, 2.64, 4.4, true, Math.atan2(-15, 11)],
    ],
    vista: -39,
  },
}

function build(id, plan) {
  const { islands, pillars = [] } = plan
  const paths = plan.links.map(([from, to]) => {
    const [x, z] = islands[from],
      [tx, tz] = islands[to]
    const length = Math.hypot(tx - x, tz - z)
    return { from, to, x, z, tx, tz, dx: (tx - x) / length, dz: (tz - z) / length, length }
  })
  const platformAt = (x, z) => islands.findIndex(([cx, cz]) => Math.hypot(cx - x, cz - z) < PLATFORM)
  // Both geometry and collision use these centre lines, so even the diagonal
  // crossings are reachable with ordinary movement in either direction.
  const bridgeAt = (x, z) =>
    paths.find((p) => {
      const a = x - p.x,
        b = z - p.z
      const along = a * p.dx + b * p.dz,
        across = a * p.dz - b * p.dx
      return along >= 0 && along <= p.length && Math.abs(across) < BRIDGE
    })
  function canWalk(x, z) {
    if (pillars.some(([px, pz, r]) => Math.hypot(x - px, z - pz) < r)) return false
    return platformAt(x, z) !== -1 || !!bridgeAt(x, z)
  }
  // Distance from every island to `target`, and the next island on the way.
  function distances(target) {
    const cost = islands.map((_, i) => (i === target ? 0 : Infinity)),
      next = islands.map(() => -1)
    for (let pass = 1; pass < islands.length; pass++)
      for (const { from, to, length } of paths)
        for (const [a, b] of [
          [from, to],
          [to, from],
        ])
          if (cost[b] + length < cost[a] - 1e-9) {
            cost[a] = cost[b] + length
            next[a] = b
          }
    return { cost, next }
  }
  const fields = islands.map((_, i) => distances(i))
  // Islands are always crossed through their centre. That extra waypoint
  // keeps assistance reliable after a manual detour or a reload.
  function route(position, nodes, collected) {
    const index = nodes.findIndex((_, i) => !collected.includes(i))
    if (index === -1) return []
    const goal = plan.loot[index]
    const { cost, next } = fields[goal]
    const here = platformAt(position.x, position.z)
    let at = here
    if (here === -1) {
      const bridge = bridgeAt(position.x, position.z)
      if (!bridge) return []
      const total = (i) =>
        cost[i] + Math.hypot(position.x - islands[i][0], position.z - islands[i][1])
      at = total(bridge.from) < total(bridge.to) ? bridge.from : bridge.to
    }
    const points = []
    const centred = here !== -1 && position.x === islands[at][0] && position.z === islands[at][1]
    if (at !== goal && !centred) points.push({ x: islands[at][0], z: islands[at][1] })
    while (at !== goal) {
      at = next[at]
      if (at !== goal) points.push({ x: islands[at][0], z: islands[at][1] })
    }
    points.push(nodes[index])
    return points
  }
  const xs = islands.map((p) => p[0]),
    zs = islands.map((p) => p[1])
  return Object.freeze({
    id,
    ...plan,
    paths,
    shards: plan.loot.map((i) => islands[i]),
    bounds: [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)],
    canWalk,
    route,
    span: (from, to) => fields[to].cost[from],
    // Clearance for scenery which has no collision of its own.
    clear: (x, z, margin) =>
      islands.every(([cx, cz]) => Math.hypot(cx - x, cz - z) > 3.2 + margin) &&
      paths.every((p) => {
        const t = Math.max(0, Math.min(p.length, (x - p.x) * p.dx + (z - p.z) * p.dz))
        return Math.hypot(p.x + t * p.dx - x, p.z + t * p.dz - z) > 1.6 + margin
      }),
  })
}

export const levels = Object.fromEntries(Object.entries(plans).map(([id, plan]) => [id, build(id, plan)]))

export function levelFor(theme, fork = false) {
  if (fork) return levels.junction
  return theme !== 'junction' && Object.hasOwn(levels, theme) ? levels[theme] : levels.void
}

// Centre-to-centre lengths of the three pickups, without puzzles or detours.
export function survey(level) {
  const tour = (order) =>
    order.reduce(([sum, at], i) => [sum + level.span(at, level.loot[i]), level.loot[i]], [0, 0])[0]
  const orders = [
    [0, 1, 2],
    [0, 2, 1],
    [1, 0, 2],
    [1, 2, 0],
    [2, 0, 1],
    [2, 1, 0],
  ]
  const lengths = orders.map(tour)
  return {
    id: level.id,
    islands: level.islands.length,
    bridges: level.paths.length,
    guided: lengths[0],
    shortest: Math.min(...lengths),
    longest: Math.max(...lengths),
    first: level.span(0, level.loot[0]),
  }
}

// Widest arc without a bridge around every island after the threshold.
export function openSides({ islands, paths, vistas = [] }) {
  const sides = islands.slice(1).map(([x, z], k) => {
    const exits = paths
      .flatMap((p) =>
        p.from === k + 1 ? [Math.atan2(p.dz, p.dx)] : p.to === k + 1 ? [Math.atan2(-p.dz, -p.dx)] : [],
      )
      .sort((a, b) => a - b)
    let best = { width: 0, angle: 0 }
    exits.forEach((a, i) => {
      const b = exits[i + 1] ?? exits[0] + 2 * Math.PI
      if (b - a > best.width) best = { width: b - a, angle: (a + b) / 2 }
    })
    return { x, z, ...best }
  })
  return sides.filter((_, k) => !vistas.includes(k + 1))
}
