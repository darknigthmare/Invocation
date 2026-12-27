import { validSeed } from './astral.js'

export const tideDraft = (recipe, uid = null) => ({
  stage: uid ? 'arrived' : recipe ? 'trace' : 'blend',
  ichor: recipe?.ichor ?? 50,
  turns: recipe?.turns ?? 0,
  path: recipe?.path.map((pair) => pair.slice()) ?? [],
  seed: recipe?.seed ?? '42',
  uid,
})
function points(path) {
  return (
    Array.isArray(path) &&
    path.length <= 256 &&
    path.every(
      (p) => Array.isArray(p) && p.length === 2 && p.every((v) => Number.isInteger(v) && v >= 0 && v <= 1000),
    )
  )
}
export function validTide(a, state) {
  if (
    !a ||
    typeof a !== 'object' ||
    Array.isArray(a) ||
    Object.keys(a).some((k) => !Object.hasOwn(tideDraft(), k))
  )
    return false
  if (
    !['blend', 'trace', 'arrived'].includes(a.stage) ||
    !validSeed(a.seed) ||
    !points(a.path) ||
    !Number.isInteger(a.ichor) ||
    a.ichor < 20 ||
    a.ichor > 80 ||
    !Number.isInteger(a.turns) ||
    a.turns < 0 ||
    a.turns > 8
  )
    return false
  if (a.stage !== 'arrived') return a.uid === null
  const src = typeof a.uid === 'string' && Object.hasOwn(state.entities, a.uid) && state.entities[a.uid].tide
  return (
    !!src &&
    a.seed === src.seed &&
    a.ichor === src.ichor &&
    a.turns === src.turns &&
    JSON.stringify(a.path) === JSON.stringify(src.path)
  )
}
const probes = Array.from({ length: 24 }, (_, i) => [
  Math.round(500 + 300 * Math.cos((i * Math.PI) / 12)),
  Math.round(500 + 300 * Math.sin((i * Math.PI) / 12)),
])
export function guide(motif) {
  if (motif === 'trefoil')
    return Array.from({ length: 97 }, (_, i) => {
      const t = (i * Math.PI) / 96
      const r = 400 * Math.cos(3 * t)
      return [Math.round(500 + r * Math.cos(t)), Math.round(500 + r * Math.sin(t))]
    })
  return Array.from({ length: 65 }, (_, i) => [
    Math.round(500 + 400 * Math.cos((i * Math.PI) / 32)),
    Math.round(500 + 350 * Math.sin((i * Math.PI) / (motif === 'eight' ? 16 : 32))),
  ])
}
function winding(path, x, y) {
  let turns = 0
  for (let i = 0; i < path.length; i++) {
    const [ax, ay] = path.at(i - 1),
      [bx, by] = path[i]
    const cross = (bx - ax) * (y - ay) - (by - ay) * (x - ax)
    if (ay <= y && y < by && cross > 0) turns++
    if (by <= y && y < ay && cross < 0) turns--
  }
  return turns
}
export function strokeBounds(path) {
  if (!points(path) || !path.length)
    return { hint: 'Tracez un anneau, un huit ou trois boucles de même sens pour le trèfle.' }
  const xs = path.map((p) => p[0]),
    ys = path.map((p) => p[1])
  const x0 = Math.min(...xs),
    y0 = Math.min(...ys)
  const w = Math.max(...xs) - x0,
    h = Math.max(...ys) - y0,
    span = Math.max(w, h)
  const open = 10000 * ((xs[0] - xs.at(-1)) ** 2 + (ys[0] - ys.at(-1)) ** 2) > (26 * span) ** 2
  const hint =
    path.length < 7
      ? 'Continuez le geste pour former une boucle.'
      : span < 220
        ? 'Agrandissez le motif pour occuper davantage le disque.'
        : Math.min(w, h) * 7 < span * 2
          ? 'Élargissez le trait pour séparer les bords.'
          : open
            ? 'Rejoignez le point doré pour fermer le trait.'
            : ''
  return { x0, y0, w, h, open, hint }
}

export function traceAdvice(path) {
  if (path?.length === 256) return 'Trait trop long. Effacez pour recommencer.'
  return strokeBounds(path).hint || 'Évitez de repasser sur une boucle. Séparez les lobes autour du centre.'
}

// Keep probe positions, integer rounding and thresholds in step with
// prototype/tide_trace.py. Only the server can accept the final drawing.
export function recognise(path) {
  const { x0, y0, w, h, hint } = strokeBounds(path)
  if (hint) return null
  const pts = path.map(([x, y]) => [Math.floor(((x - x0) * 1000) / w), Math.floor(((y - y0) * 1000) / h)])
  let length = 0,
    area = 0
  for (let i = 0; i < pts.length; i++) {
    const [x, y] = pts[i],
      [a, b] = pts.at(i - 1)
    length += Math.abs(x - a) + Math.abs(y - b)
    area += a * y - b * x
  }
  if (length >= 3900 && length <= 5500 && Math.abs(area) >= 1120000 && Math.abs(area) <= 1890000) {
    if (
      [
        [500, 500],
        [230, 500],
        [770, 500],
        [500, 230],
        [500, 770],
      ].every(([x, y]) => winding(pts, x, y) === Math.sign(area))
    )
      return 'ring'
  }
  if (length >= 5650 && length <= 7950 && Math.abs(area) <= 745000) {
    for (const route of [pts, pts.map(([x, y]) => [y, x])]) {
      const left = winding(route, 220, 500)
      if (Math.abs(left) !== 1 || winding(route, 780, 500) !== -left) continue
      if (
        [335, 665].every((y) => winding(route, 220, y) === left && winding(route, 780, y) === -left) &&
        route.some(([x, y]) => x >= 320 && x <= 680 && y >= 320 && y <= 680)
      )
        return 'eight'
    }
  }
  if (length >= 4500 && length <= 7200 && Math.abs(area) >= 350000 && Math.abs(area) <= 900000) {
    const hits = probes.map(([x, y]) => Math.sign(area) * winding(pts, x, y))
    const starts = hits.flatMap((hit, i) => (hit && !hits.at(i - 1) ? [i] : []))
    const count = hits.filter(Boolean).length
    if (
      hits.every((v) => v === 0 || v === 1) &&
      count >= 5 &&
      count <= 13 &&
      starts.length === 3 &&
      starts.every((start, i) => {
        const gap = (start - starts.at(i - 1) + 24) % 24
        return gap >= 5 && gap <= 11
      })
    )
      return 'trefoil'
  }
  return petals(pts, length, area)
}

// Only reached when the historic readers refused the drawing. Count full
// hub-to-rim excursions using two radii, independent of the chosen seam.
function petals(pts, length, area) {
  let first = 0,
    last = 0,
    visits = 0
  for (const [x, y] of pts) {
    const r = (x - 500) ** 2 + (y - 500) ** 2
    const ring = r <= 235 ** 2 ? -1 : r >= 340 ** 2 ? 1 : 0
    if (!ring || ring === last) continue
    first ||= ring
    last = ring
    visits++
  }
  const lobes = (visits - Number(first !== 0 && first === last)) / 2
  const eight = lobes === 2 && length >= 4000 && length <= 8500 && Math.abs(area) <= 440000
  const trefoil =
    lobes === 3 && length >= 4500 && length <= 7650 && Math.abs(area) >= 280000 && Math.abs(area) <= 920000
  if (!eight && !trefoil) return null
  const hits = probes.map(([x, y]) => winding(pts, x, y))
  if (hits.some((h) => Math.abs(h) > 1)) return null
  const total = hits.filter(Boolean).length
  if (eight) {
    if (total < 6 || total > 20 || !hits.includes(1) || !hits.includes(-1)) return null
  } else if (total < 4 || total > 14 || hits.some((h) => area * h < 0)) return null
  const centres = []
  for (const [i, h] of hits.entries()) {
    if (!h || h === hits.at(i - 1)) continue
    let width = 1
    while (hits[(i + width) % 24] === h) width++
    if (eight ? width < 2 : width > 6) return null
    centres.push(2 * i + width - 1)
  }
  if (centres.length !== lobes) return null
  for (const [i, c] of centres.entries()) {
    const arc = (c - centres.at(i - 1) + 48) % 48
    if (eight ? arc < 18 || arc > 30 : arc < 7 || arc > 24) return null
  }
  return eight ? 'eight' : 'trefoil'
}
export function formula({ ichor, turns }) {
  const pollution = Math.abs(turns - 4) * 10
  return {
    pollution,
    coat: ichor < 45 ? 'Lagune' : ichor > 55 ? 'Corail' : 'Améthyste',
    spines: pollution >= 20,
  }
}
export const motifName = (key) => ({ ring: 'Anneau', eight: 'Huit', trefoil: 'Trèfle' })[key]
export const desc = (a) =>
  motifName(a.motif) +
  ' · ' +
  formula(a).coat +
  ' · ' +
  a.ichor +
  ' ml d’ichor · ' +
  (100 - a.ichor) +
  ' ml d’ectoplasme · ' +
  a.turns +
  ' tour' +
  (a.turns === 1 ? '' : 's')
export function tideFinds(entities) {
  const all = Object.values(entities).filter((e) => e.tide)
  return [
    all.some((e) => e.tide.motif === 'ring'),
    all.some((e) => e.tide.motif === 'eight'),
    all.some((e) => e.tide.turns === 4 && e.tidePlaced),
    new Set(all.map((e) => formula(e.tide).coat)).size === 3,
    all.some((e) => e.tide.motif === 'trefoil'),
  ]
}
export function shortage(state, a) {
  for (const [id, dose] of [
    ['LIQ-001', a.ichor],
    ['LIQ-002', 100 - a.ichor],
  ]) {
    const missing = dose - state.vials[id] - (state.inventory[id] || 0) * 100
    if (missing > 0) return 'Il manque ' + missing + ' ml d’' + (id === 'LIQ-001' ? 'ichor' : 'ectoplasme')
  }
  return state.inventory['MIN-001'] ? null : 'Obsidienne spectrale manquante'
}
// Continuous dial, with a dead zone at the hub. Crossing −π must not jump a turn.
export function angleStep(last, next) {
  if (last === null || next === null) return 0
  return Math.atan2(Math.sin(next - last), Math.cos(next - last))
}
// Allow 9 degrees at the end of the last turn for fingertip imprecision.
// Starting a new drag discards its predecessor's incomplete revolution.
export function dialTurns(initial, rotation) {
  const count = Math.floor(Math.abs(rotation) / (Math.PI * 2) + 1 / 40)
  return Math.max(0, Math.min(8, initial + Math.sign(rotation) * count))
}
export function tideKey(code, a, flask) {
  if (flask && a.stage === 'blend') {
    if (code === 'KeyE') return flask.dropped ? 'tide-pick' : 'tide-return'
    if (flask.dropped || !flask.left) return null
    if (code === 'ArrowUp') return 'tide-pour:' + Math.min(10, flask.left)
    if (code === 'ArrowRight') return 'tide-pour:1'
    return null
  }
  if (a.stage === 'blend') {
    return {
      ArrowLeft: 'tide-dose:-5',
      ArrowRight: 'tide-dose:5',
      ArrowUp: 'tide-turn:1',
      ArrowDown: 'tide-turn:-1',
      KeyE: 'tide-trace',
    }[code]
  }
  if (a.stage === 'trace') {
    if (code === 'KeyE') return recognise(a.path) ? 'tide-cast' : null
    return {
      Digit1: 'tide-guide:ring',
      Digit2: 'tide-guide:eight',
      Digit3: 'tide-guide:trefoil',
      Backspace: 'tide-clear',
    }[code]
  }
  return { ArrowLeft: 'tide-pan:-1', ArrowRight: 'tide-pan:1', KeyE: 'tide-zoom' }[code]
}
