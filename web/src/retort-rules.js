// Distances on the glass controls are previewed locally. A release always
// asks the world to validate one move against the last committed revision.
export const stations = {
  mixer: 'Mélangeur',
  resonator: 'Résonateur',
  transmuter: 'Transmuteur',
  assembler: 'Assembleur',
}
export const pins = ['Lune', 'Étoile', 'Œil', 'Goutte']
const initial = { mixer: [0], resonator: [0, 0, 0], transmuter: [0, 0], assembler: [0, 0] }
export function reading(row, pattern, book) {
  const { station, id } = row
  const job = book?.active[station]
  const { target, inputs } = pattern
  const gear = job?.gear || initial[station]
  let complete = false
  if (station === 'mixer') complete = gear[0] === 720
  else if (station === 'resonator') complete = target.every((n, i) => n === gear[i])
  else complete = gear[0] === target.length
  const phase = !job ? 'load' : job.fill.some((n) => n < 100) ? 'pour' : complete ? 'draw' : 'work'
  return {
    ...pattern,
    recipe: id,
    station,
    phase,
    gear,
    fill: job?.fill || inputs.map(() => 0),
    cycle: job?.cycle,
    out: job?.out || 0,
    revision: book?.revision || 0,
    siphoned: job?.flask || 0,
    made: book?.products[id] || 0,
  }
}
export function filled(view) {
  return view.fill.reduce((a, b) => a + b, 0) / view.fill.length
}
export function canLoad(view, state, siphon = false) {
  if (view.phase !== 'load') return false
  const f = state.flask
  if (siphon && (!view.inputs.includes('LIQ-001') || !f || f.liquid !== 'LIQ-001' || f.dropped || !f.poured))
    return false
  return view.inputs.every((key) => {
    if ((state.inventory[key] || 0) > 0) return true
    return siphon && key === 'LIQ-001' && state.vials[key] + f.left + f.poured >= 100
  })
}
export function handles(v) {
  const { phase, station, target, gear } = v
  const [a, b] = gear
  if (phase === 'load') return []
  if (phase === 'pour')
    return v.fill.flatMap((n, i) => (n === 100 ? [] : [{ move: 'pour', part: i, amount: 100 - n }]))
  if (phase === 'draw') return [{ move: 'draw', amount: 100 - v.out }]
  if (station === 'mixer') return [{ move: 'stir', amount: (a < 360 ? 1 : -1) * (360 - (a % 360)) }]
  if (station === 'resonator')
    return target.map((n, i) => {
      const d = (n - gear[i] + 8) % 8
      return { move: 'tune', part: i, amount: d > 4 ? d - 8 : d }
    })
  if (station === 'transmuter') {
    const controls = [{ move: 'pump', amount: target[a], start: b }]
    if (Math.abs(target[a] - b) <= 3) controls.unshift({ move: 'release' })
    return controls
  }
  return [{ move: 'join', part: target[a], amount: 100 - b }]
}
export function nextStep(v) {
  if (v.phase === 'load') return { move: 'load' }
  return handles(v).find((h) => h.move !== 'tune' || h.amount)
}
export function actionFor(v, choice) {
  const { move, part, amount } = choice
  return { recipe: v.recipe, revision: v.revision, move, part, amount }
}
export function preview(v, c) {
  const { move, part: i, amount: n } = c
  const g = v.gear.slice(),
    fill = v.fill.slice()
  let out = v.out
  if (move === 'pour') fill[i] += n
  if (move === 'draw') out += n
  if (move === 'stir') g[0] += Math.abs(n)
  if (move === 'tune') {
    for (let k = i; k < Math.min(i + 2, 3); k++) g[k] += n
  }
  if (move === 'pump') g[1] = n
  if (move === 'join') g[1] += n
  return { ...v, fill, gear: g, out }
}
const clamp = (v, n, m) => Math.max(n, Math.min(m, v))
export function beginDrag(control, origin, x, y, unit) {
  return {
    control,
    origin,
    x,
    y,
    unit: Math.max(unit, 1),
    turned: 0,
    angle: Math.atan2(y - origin.y, x - origin.x),
    moved: false,
  }
}
export function drag(d, x, y) {
  const c = d.control
  const dx = x - d.x,
    dy = y - d.y
  let amount
  if (Math.hypot(dx, dy) > 4) d.moved = true
  if (!d.moved) return null
  const u = Math.max(64, d.unit)
  switch (c.move) {
    case 'stir': {
      const k = Math.sign(c.amount)
      const now = Math.atan2(y - d.origin.y, x - d.origin.x)
      const delta = now - d.angle
      d.angle = now
      // Unwrap over the -pi seam, ignoring samples through the hub.
      if (Math.hypot(x - d.origin.x, y - d.origin.y) > 0.15 * d.unit) {
        d.turned = clamp(
          d.turned + (k * Math.atan2(Math.sin(delta), Math.cos(delta)) * 180) / Math.PI,
          0,
          Math.abs(c.amount),
        )
      }
      amount = Math.round(d.turned + 1e-8) * k
      break
    }
    case 'tune':
      amount = clamp(Math.round((dx * 4.5) / u), -7, 7)
      break
    case 'pump':
      amount = clamp(c.start + Math.round((dy * 100) / u), 0, 100)
      return amount === c.start ? null : { ...c, amount }
    case 'join': {
      const along = [dy, -dx, -dy, dx][c.part]
      amount = clamp(Math.round((along * 100) / (u * 0.71)), 0, c.amount)
      break
    }
    case 'pour':
    case 'draw':
      amount = clamp(Math.round((dy * 100) / u), 0, c.amount)
      break
    default:
      return null
  }
  return amount ? { ...c, amount } : null
}
