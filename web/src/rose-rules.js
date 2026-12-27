// Integer dial, mirrored in prototype/knotwork.py. Each stroke owns only
// intermediate points. Moving a stone always leaves both ends attached.
const C = [500, 500]
const directions = [
  [0, -1000],
  [707, -707],
  [1000, 0],
  [707, 707],
  [0, 1000],
  [-707, 707],
  [-1000, 0],
  [-707, -707],
]
export const stones = ['Origine', 'Forme', 'Pigment', 'Énergie', 'Ancrage', 'Sceau']
const number = (n, l = 0, h = 1000) => Number.isInteger(n) && n >= l && n <= h
const fields = (o, k) =>
  !!o &&
  typeof o === 'object' &&
  !Array.isArray(o) &&
  Object.keys(o).length === k.length &&
  k.every((id) => Object.hasOwn(o, id))
const point = (p) =>
  Array.isArray(p) && p.length === 2 && p.every((n) => number(n)) && distance2(C, p) <= 480 ** 2
const d = (a, b) => Math.floor(Math.sqrt(distance2(a, b)))
export const distance2 = (a, b) => (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2
export function bearing(a, b) {
  const values = directions.map(([x, y]) => x * (b[0] - a[0]) + y * (b[1] - a[1]))
  return values.indexOf(Math.max(...values))
}
export function hits(a, b, p, r = 60) {
  const x = b[0] - a[0],
    y = b[1] - a[1],
    u = p[0] - a[0],
    v = p[1] - a[1]
  const dot = x * u + y * v,
    length = x * x + y * y
  if (dot <= 0) return distance2(a, p) <= r * r
  if (dot >= length) return distance2(b, p) <= r * r
  return (x * v - y * u) ** 2 <= r * r * length
}
export function wheel(sector = 0) {
  const nodes = stones.map((_, i) => {
    const a = 2 * Math.PI * ((i - 1) / 6 + sector / 8)
    return [Math.round(500 + 325 * Math.sin(a)), Math.round(500 - 325 * Math.cos(a)), 0]
  })
  nodes.forEach((v, i) => (v[2] = bearing(v, nodes[(i + 1) % 6])))
  return nodes
}
export function newRose(state, form, rules, rigs) {
  const initial = rules.rigs.indexOf(rigs[form.archetype])
  const nodes = wheel(Math.max(0, initial))
  const bowls = stones.map(() => null)
  let ids = Object.keys(form.ingredients).filter((k) => form.ingredients[k] > 0 && state.inventory[k])
  if (!ids.length)
    ids = Object.keys(state.inventory)
      .filter((k) => state.inventory[k] > 0)
      .slice(0, 1)
  ids
    .slice(0, 6)
    .forEach((k, i) => (bowls[i] = [k, Math.min(state.inventory[k], form.ingredients[k] || 1, 3)]))
  return {
    plan: { nodes, edges: [], bowls, mode: 'free', target: null, seed: form.seed || '42' },
    tool: 'place',
    slot: 1,
    snap: false,
    stroke: [],
  }
}
export const lastStone = (p) => p.edges.at(-1)?.[0] ?? 0
export const chord = (plan, i) => [
  plan.nodes[i === 0 ? 0 : plan.edges[i - 1][0]],
  ...plan.edges[i][1],
  plan.nodes[plan.edges[i][0]],
]
export function allowed(p) {
  if (p.edges.length >= 6) return []
  if (p.edges.length === 5) return [0]
  if (p.edges.length === 4) return [5]
  return [1, 2, 3, 4].filter((i) => !p.edges.some((e) => e[0] === i))
}
export function audit(nodes, edges, rules) {
  const bad = (error) => ({ error })
  if (!Array.isArray(nodes) || nodes.length !== 6 || !Array.isArray(edges) || edges.length > 6)
    return bad('Il faut six pierres.')
  let radial = 0,
    neat = 0,
    facing = 0
  for (const [i, n] of nodes.entries()) {
    if (
      !Array.isArray(n) ||
      n.length !== 3 ||
      !number(n[0]) ||
      !number(n[1]) ||
      !number(n[2], 0, 7) ||
      distance2(n, C) < rules.min ** 2 ||
      distance2(n, C) > rules.max ** 2
    )
      return bad('Gardez la pierre dans la couronne.')
    if (nodes.slice(0, i).some((b) => distance2(n, b) < rules.spacing ** 2))
      return bad('Laissez de la place entre les pierres.')
    radial += Math.max(0, 100 - Math.abs(d(n, C) - rules.radius))
  }
  const order = [0]
  for (const [i, edge] of edges.entries()) {
    if (!Array.isArray(edge) || edge.length !== 2) return bad('Liaison inconnue.')
    const [dest, points] = edge,
      start = order.at(-1)
    if (!number(dest, 0, 5) || !allowed({ edges: edges.slice(0, i) }).includes(dest))
      return bad('Passez par les quatre pierres avant de rejoindre le Sceau.')
    if (!Array.isArray(points) || points.length > rules.samples || !points.every(point))
      return bad('Le fil doit rester sur le disque.')
    const track = chord({ nodes, edges }, i)
    let len = 0
    for (let j = 1; j < track.length; j++) {
      const left = track[j - 1],
        right = track[j]
      for (const [k, stone] of nodes.entries()) {
        if (k !== start && k !== dest && hits(left, right, stone, rules.hit))
          return bad('Contournez la pierre ' + stones[k] + '.')
      }
      len += d(left, right)
    }
    const a = nodes[start],
      b = nodes[dest],
      direct = d(a, b)
    if (len > direct * 3) return bad('Ce détour est trop long.')
    neat += Math.min(100, Math.floor((100 * direct) / Math.max(1, len)))
    const delta = Math.abs(bearing(a, b) - a[2])
    facing += Math.max(0, 100 - 50 * Math.min(delta, 8 - delta))
    order.push(dest)
  }
  const n = edges.length
  return {
    sector: bearing(C, nodes[1]),
    order,
    accuracy: n === 6 ? Math.floor((radial + 2 * facing + neat) / 24) : null,
    focus: n ? Math.floor(facing / n) : 0,
    ink: n ? Math.floor(neat / n) : 0,
    orbit: Math.floor(radial / 6),
  }
}

export function validRose(draft, catalog) {
  if (
    !fields(draft, ['plan', 'tool', 'slot', 'snap', 'stroke']) ||
    !number(draft.slot, 0, 5) ||
    typeof draft.snap !== 'boolean' ||
    !['place', 'supply', 'trace', 'bind'].includes(draft.tool)
  )
    return false
  const p = draft.plan
  if (
    !fields(p, ['nodes', 'edges', 'bowls', 'mode', 'target', 'seed']) ||
    typeof p.seed !== 'string' ||
    !/^-?[0-9]{0,20}$/.test(p.seed)
  )
    return false
  if (!['free', 'wild', 'target'].includes(p.mode)) return false
  const { rose, profiles, rigs } = catalog
  const result = audit(p.nodes, p.edges, rose)
  if (
    result.error ||
    !Array.isArray(draft.stroke) ||
    draft.stroke.length > rose.samples ||
    !draft.stroke.every(point)
  )
    return false
  if (draft.stroke.length && (p.edges.length === 6 || draft.tool !== 'trace')) return false
  if (
    p.target !== null &&
    !(
      p.mode === 'target' &&
      typeof p.target === 'string' &&
      rigs.some((r) => r.id === p.target && r.rig === rose.rigs[result.sector])
    )
  )
    return false
  return (
    Array.isArray(p.bowls) &&
    p.bowls.length === 6 &&
    p.bowls.every(
      (v) =>
        v === null ||
        (Array.isArray(v) &&
          v.length === 2 &&
          number(v[1], 1, rose.capacity) &&
          profiles.some((k) => k.id === v[0])),
    )
  )
}
export const amounts = (plan) => {
  const out = {}
  for (const b of plan.bowls) if (b) out[b[0]] = (out[b[0]] ?? 0) + b[1]
  return out
}
export function problem(p, state, catalog) {
  const geo = audit(p.nodes, p.edges, catalog.rose)
  if (geo.error) return geo.error
  if (p.edges.length !== 6) return 'Fermez les six liaisons.'
  if (!/^-?[0-9]{1,20}$/.test(p.seed) || BigInt(p.seed) < -(2n ** 63n) || BigInt(p.seed) >= 2n ** 64n)
    return 'Entrez une graine entière sur 64 bits.'
  const used = Object.entries(amounts(p))
  if (!used.length) return 'Remplissez un godet.'
  if (used.some(([key, n]) => n > (state.inventory[key] || 0))) return 'Il manque une mesure en réserve.'
  if (
    p.mode === 'target' &&
    !catalog.rigs.some(
      (row) =>
        row.id === p.target &&
        !state.masked_families?.includes(row.id) &&
        row.rig === catalog.rose.rigs[geo.sector] &&
        (state.active_packs || state.enabled_packs).includes(row.pack),
    )
  )
    return 'Choisissez une cible disponible.'
  return ''
}

export function moveStone(p, index, point, snap, rules) {
  let [x, y] = point
  const a = Math.atan2(y - 500, x - 500)
  const length = snap ? 325 : Math.max(rules.min + 1, Math.min(rules.max - 1, Math.hypot(y - 500, x - 500)))
  x = Math.round(500 + length * Math.cos(a))
  y = Math.round(500 + length * Math.sin(a))
  const nodes = p.nodes.slice()
  nodes[index] = [x, y, p.nodes[index][2]]
  const { sector, error } = audit(nodes, p.edges, rules)
  if (error) return error
  if (sector !== bearing(C, p.nodes[1])) p.target = null
  p.nodes = nodes
  return ''
}
export function faceLinks(p) {
  let from = 0
  for (const [to] of p.edges) {
    p.nodes[from][2] = bearing(p.nodes[from], p.nodes[to])
    from = to
  }
}
export function join(draft, dest, rules) {
  const p = draft.plan
  if (!allowed(p).includes(dest))
    return (
      'Prochaine pierre · ' +
      allowed(p)
        .map((i) => stones[i])
        .join(' ou ')
    )
  const edges = [...p.edges, [dest, draft.stroke]]
  const result = audit(p.nodes, edges, rules)
  if (result.error) return result.error
  p.edges = edges
  draft.slot = dest
  draft.stroke = []
  return ''
}

// Both a sparse pen and a fast mouse must meet the first crossed stone.
// The radius is smaller than half the minimum distance between centers.
export function ink(draft, next, rules) {
  const p = draft.plan
  if (p.edges.length === 6) return { done: true }
  if (!point(next)) return { error: 'Restez dans le cercle.' }
  let written = 0
  while (p.edges.length < 6) {
    const from = lastStone(p)
    const previous = draft.stroke.at(-1) ?? p.nodes[from]
    let hit = -1,
      distance = Infinity
    for (const [k, n] of p.nodes.entries()) {
      if (k === from || !hits(previous, next, n, rules.hit)) continue
      const gap = distance2(n, previous)
      if (gap < distance) {
        hit = k
        distance = gap
      }
    }
    if (hit < 0) {
      // Ignore jitter. At capacity, merge the least significant turn,
      // keeping the last sample as the handle for the next input.
      if (distance2(previous, next) >= 6 ** 2) {
        const points = draft.stroke
        points.push(next)
        if (points.length > rules.samples) {
          let index = 0,
            loss = Infinity
          for (let j = 0; j < points.length - 1; j++) {
            const a = j ? points[j - 1] : p.nodes[from],
              b = points[j],
              c = points[j + 1]
            const diff = d(a, b) + d(b, c) - d(a, c)
            if (diff < loss) {
              loss = diff
              index = j
            }
          }
          points.splice(index, 1)
        }
      }
      break
    }
    const error = join(draft, hit, rules)
    if (error) return { error, written }
    written++
    if (distance2(next, p.nodes[hit]) <= rules.hit ** 2) break
  }
  return { written, done: p.edges.length === 6 }
}
