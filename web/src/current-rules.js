export const PITCH = 0.799
export const steps = [
  [0, -1],
  [1, 0],
  [0, 1],
  [-1, 0],
]
export const cardinals = ['haut', 'droite', 'bas', 'gauche']
export const symbols = ['Ambre', 'Écume']
export const labels = { fuse: 'Fusion', split: 'Division', borrow: 'Assimilation', link: 'Symbiose' }
export const location = (k) => [((k % 7) - 3) * PITCH, (3 - Math.floor(k / 7)) * PITCH]
export const seat = (k) => 'ABCDEFG'[k % 7] + (1 + Math.floor(k / 7))
export const vector = (a, b) => [(b % 7) - (a % 7), Math.floor(b / 7) - Math.floor(a / 7)]
export function dest(table, command) {
  if (!table?.pos || table.ready || table.full || !Number.isInteger(command) || command < 0 || command >= 8)
    return null
  const { goal, pos, rocks } = table
  const who = command >> 2
  const [dx, dy] = steps[command % 4]
  const n = pos[who]
  let last = n
  let x = n % 7,
    y = Math.floor(n / 7)
  while (true) {
    x += dx
    y += dy
    const k = x + 7 * y
    if (x < 0 || x >= 7 || y < 0 || y >= 7 || rocks.includes(k)) break
    if (k === pos[1 - who] && !(k === goal[0] && k === goal[1])) break
    last = k
    if (k === goal[who]) break
  }
  return last === n ? null : last
}
export function identify(x, y) {
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null
  const a = Math.round(3 + x / PITCH),
    b = Math.round(3 - y / PITCH)
  return a >= 0 && a < 7 && b >= 0 && b < 7 ? a + 7 * b : null
}
export function gesture(table, who, start, end) {
  if (!table?.pos || !start || !end || ![...start, ...end].every(Number.isFinite)) return null
  const k = identify(...start)
  if (k === null) return null
  const [x, y] = start
  const dx = end[0] - x,
    dy = end[1] - y
  const shared = table.pos[0] === k && table.pos[1] === k
  const gap = x - location(k)[0]
  // Either half can be picked explicitly. Preserve a keyboard selection in the middle.
  const p =
    shared && Math.abs(gap) > 0.091
      ? Number(gap > 0)
      : table.pos[who] === k
        ? who
        : table.pos[1 - who] === k
          ? 1 - who
          : who
  const direct = table.pos[p] === k
  if (Math.hypot(dx, dy) < PITCH * 0.312) {
    if (direct) return { take: p }
    for (let d = 0; d < 4; d++) if (dest(table, p * 4 + d) === k) return { move: p * 4 + d }
    return null
  }
  if (!direct || Math.abs(Math.abs(dx) - Math.abs(dy)) < PITCH * 0.109) return null
  const dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 1 : 3) : dy > 0 ? 0 : 2
  const move = p * 4 + dir
  return dest(table, move) === null ? null : { move }
}
export const describe = (db, move) =>
  symbols[move >> 2] +
  (move % 2 ? ' vers la ' : ' vers le ') +
  cardinals[move % 4] +
  ' · ' +
  seat(dest(db, move))
export function choices(game, kind, members) {
  const { modules, nacre } = game.catalog
  const [a, b] = members.map((k) => game.state.entities[k])
  if (!a || (kind !== 'split' && (!b || a === b))) return []
  if (kind === 'link') return ['current']
  if ([a, b].some((e) => e && nacre.mascots.includes(e.genome.family))) return []
  if (kind === 'fuse') {
    const [x, y] = [a.genome.rig, b.genome.rig]
    if (x === y) return []
    const school = nacre.pairs.find(({ rigs }) => rigs.includes(x) && rigs.includes(y))
    return school ? [school.core, school.wild].filter((id) => game.available(id)) : []
  }
  if (a.genome.rig !== 'amorphous') return []
  return kind === 'split'
    ? nacre.fields
    : nacre.fields.filter((k) => modules.amorphous[k].includes(b.anatomy[k]) && b.anatomy[k] !== a.anatomy[k])
}
export function candidates(game, kind, lead) {
  const { nacre: db, entities } = game.state
  const linked = new Set(db.paired)
  const list = Object.keys(db.available).filter(
    (uid) =>
      !db.available[uid] &&
      (kind === 'link'
        ? !linked.has(uid)
        : !game.catalog.nacre.mascots.includes(entities[uid].genome.family)),
  )
  if (kind === 'split') return list.filter((uid) => choices(game, kind, [uid]).length)
  if (lead) return list.filter((other) => other !== lead && choices(game, kind, [lead, other]).length)
  if (kind === 'link') return list.length >= 2 ? list : []
  if (kind === 'fuse') {
    // At most eight rigs, even in a multi-generation game.
    const rigs = [...new Map(list.map((uid) => [entities[uid].genome.rig, uid])).values()]
    return list.filter((a) => rigs.some((b) => choices(game, kind, [a, b]).length))
  }
  // An eligible donor has at least one differing, compatible trait.
  const offered = game.catalog.nacre.fields.map((k) => {
    const values = new Set(
      list
        .map((uid) => entities[uid].anatomy[k])
        .filter((v) => game.catalog.modules.amorphous[k].includes(v)),
    )
    return { k, values }
  })
  return list.filter(
    (a) =>
      entities[a].genome.rig === 'amorphous' &&
      offered.some(({ k, values }) => values.size > Number(values.has(entities[a].anatomy[k]))),
  )
}
export function match(game, draft) {
  const { kind } = draft
  const first = candidates(game, kind)
  const a = first.includes(draft.a) ? draft.a : first[0]
  const second = kind !== 'split' && a ? candidates(game, kind, a) : []
  const b = second.includes(draft.b) ? draft.b : second[0]
  const members = a ? (b ? [a, b] : [a]) : []
  const possible = members.length ? choices(game, kind, members) : []
  const choice = possible.includes(draft.choice) ? draft.choice : possible[0]
  return { ...draft, first, second, possible, choice, members, a, b }
}
export function slideTime(a, b) {
  const [dx, dy] = vector(a, b)
  return 0.177 + 0.102 * Math.sqrt(Math.abs(dx + dy))
}
// A body deforms at rest against the next tooth. Its centre cannot cross
// that tooth, even when the frame jumps over the contact time.
export function positionAt(a, b, t) {
  const [x, y] = location(a),
    [u, v] = location(b)
  if (a === b) return { x, y, sx: 1, sy: 1, sz: 1, impact: 0, after: 0 }
  const duration = slideTime(a, b),
    s = Math.max(0, Math.min(1, t / duration))
  const after = Math.max(0, t - duration)
  const stop = s * s * (2 - s)
  const impact =
    s === 1 && after < 0.31
      ? 1.64 * Math.exp(-16 * after) * Math.sin(45 * after) * Math.min(1, (0.31 - after) / 0.06)
      : 0
  const stretch = 0.186 * Math.sin(Math.PI * s) - 0.226 * impact
  const scale = 1 + stretch
  return {
    x: x + (u - x) * stop,
    y: y + (v - y) * stop,
    sx: x === u ? 1 / Math.sqrt(scale) : scale,
    sy: y === v ? 1 / Math.sqrt(scale) : scale,
    sz: 1 / Math.sqrt(scale),
    impact,
    after,
  }
}

// Two beads share the starting socket in division and the final one in
// fusion. The outside bead can roll over its neighbour when leaving in
// the opposite direction. All distances use board units.
export function pairAt(from, to, elapsed) {
  const bodies = from.map((k, i) => positionAt(k, to[i], elapsed))
  const shared = from[0] === from[1] || to[0] === to[1]
  const [a, b] = bodies
  const gap = Math.min(1, Math.hypot(a.x - b.x, a.y - b.y) / PITCH)
  const together = shared ? 1 - gap * gap * (3 - 2 * gap) : 0
  const size = 1 - 0.466 * together
  for (const [i, p] of bodies.entries()) {
    p.size = size
    p.x += (i ? 1 : -1) * together * 0.198
    p.z = 0.062 + 0.288 * size * p.sz
  }
  if (shared) {
    const moving = from[0] !== to[0] ? 0 : 1
    const [u, v] = vector(from[moving], to[moving])
    const across = u > 0 === (moving === (from[0] === from[1] ? 0 : 1))
    const rise = v !== 0 ? 0.553 : across ? 0.671 : 0
    bodies[moving].z += rise * Math.sin(Math.PI * gap)
  }
  return bodies
}
