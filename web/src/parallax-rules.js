// The glass measures 12 sectors, seven heights and eight analyser phases.
// UI deltas are expressed in notches, independent of resolution and zoom.
// Keep the signed half-turn negative, matching the sky simulator.
const { atan2, cos, sin, PI, hypot, round, min, max } = Math
const clip = (x, r) => min(r, max(-r, x))
const wrap = (k, m) => ((k % m) + m) % m
export const bearing = (d, m) => wrap(d + m / 2, m) - m / 2
export const centre = 2.589
export const lens = 1.521
export const targetRadius = 1.093
export const wavelengths = [
  0xff9764, 0x6cf3ff, 0xa0e6ff, 0xf2bc59, 0xac99ff, 0xff661e, 0x89fbd1, 0xff8ccc, 0xffcb71, 0xc3b3ff,
  0x7bdfff, 0xf99262,
]
export function projected(db, drift, steps = [0, 0, 0]) {
  const [x, y, z] = db.wheels
  const [dx, dy, dp] = steps
  const phase = dp + dx * drift[0] + dy * drift[1]
  const [a, b, c] = db.needle
  const needle = [bearing(a - dx, 12), b - dy, bearing(c - phase, 8)]
  return {
    wheels: [wrap(x + dx, 12), y + dy, wrap(z + phase, 8)],
    needle,
    strength: 100 - 6 * Math.abs(needle[0]) - 5 * Math.abs(needle[1]) - 7 * Math.abs(needle[2]),
  }
}
export function spot(a, b) {
  const x = a / 6,
    y = b / 6
  const k = targetRadius / max(1, hypot(x, y))
  return [x * k, y * k]
}
export function gesture([x, y], start = null) {
  if (![x, y].every(Number.isFinite)) return null
  const r = hypot(x, y)
  if (!start) {
    if (r > 2.36) return null
    return { x, y, phase: r >= lens, angle: atan2(y, x), turn: 0, steps: [0, 0, 0], cancelled: false }
  }
  if (start.cancelled) return start
  if (start.phase) {
    if (r < 0.975 || r > 3.12) return { ...start, cancelled: true }
    const angle = atan2(y, x)
    const gap = start.angle - angle
    const turn = start.turn + atan2(sin(gap), cos(gap))
    return { ...start, turn, angle, steps: [0, 0, clip(round((turn * 4) / PI), 4)] }
  }
  if (r > 3.62) return { ...start, cancelled: true }
  return {
    ...start,
    steps: [
      clip(round(((x - start.x) * 6) / targetRadius), 6),
      clip(round(((y - start.y) * 6) / targetRadius), 6),
      0,
    ],
  }
}
export function notch(steps, y) {
  const clipped = steps.slice()
  clipped[1] = clip(steps[1] + y, 3) - y
  return clipped.some((v) => v !== 0) ? clipped : null
}
export function bearingText(needle, brief = false) {
  const labels = [
    ['gauche', 'droite'],
    ['bas', 'haut'],
    ['phase −', 'phase +'],
  ]
  const i = needle.findIndex((v) => v !== 0)
  if (i < 0) return 'Trois repères alignés'
  const step = Math.abs(needle[i])
  return (brief ? '' : step + (step > 1 ? ' crans · ' : ' cran · ')) + labels[i][needle[i] > 0 ? 1 : 0]
}
export function samePrint(a, b) {
  return a.length === b.length && a.every((k, j) => k === b[j])
}
export const collected = (db, v) => v.recipe.every((k) => db.relics.includes(k))
export const revealed = (db, spec) =>
  Object.keys(spec.visitors).filter((f) => spec.visitors[f].rank <= db.rank)
export function joinable(db, v, family) {
  return v.rank <= db.rank && !db.crossings[family] && collected(db, v) && samePrint(v.recipe, db.slate)
}
