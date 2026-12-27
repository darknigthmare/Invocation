// Sockets follow the rim clockwise, starting with the upper left cradle.
// Local Y points up. All turns are clockwise quarter turns.
const { hypot, atan2, cos, sin, PI } = Math
export const centre = 2.354
export const side = 0.777
export const radius = 0.56
export const directions = ['Haut', 'Droite', 'Bas', 'Gauche']
export const spots = ['Haut gauche', 'Haut droite', 'Bas droite', 'Bas gauche']
export const points = [
  [-side, side],
  [side, side],
  [side, -side],
  [-side, -side],
]
export const rack = [
  [-2.462, 0.821],
  [-2.462, -0.821],
  [2.462, 0.821],
  [2.462, -0.821],
]
export const values = [0, 1, 2, 3]
export const shell = ['#ffaf72', '#92eaff', '#cfaaef', '#aee795']
export const rotation = (n) => ((n % 4) + 4) % 4
export const delta = (old, n) => rotation(n - old + 2) - 2
export const direction = (n) => [0, 1, 0, -1][rotation(n)]
export function contact([x, y], bearing, r) {
  return [x + direction(bearing) * r, y + direction(bearing + 1) * r]
}
export function location(b, p) {
  const pos = b.seats.indexOf(p)
  return pos === -1 ? rack[p] : points[pos]
}
export function holder(board, p, config) {
  const i = config.order.indexOf(p)
  return { part: p, seat: config.path[i], angle: config.inlets[i], turn: i === 1 || i === 2 ? 3 : 2 }
}
export function trace(board, config) {
  const active = []
  for (const [j, part] of config.order.entries()) {
    if (board.seats[config.path[j]] !== part || board.turns[part] !== config.inlets[j]) break
    active.push(part)
  }
  return active
}
export function instruction(b, config, names, extra = false) {
  const active = trace(b, config)
  if (active.length === 4) return 'Circuit fermé · Vérifiez le spécimen avant l’allumage'
  const part = config.order[active.length]
  const { seat, angle } = holder(b, part, config)
  const name = names[part]
  if (b.seats[seat] !== part)
    return name + ' · ' + (extra ? spots[seat].toLowerCase() : 'logement ' + (seat + 1))
  const n = delta(b.turns[part], angle)
  if (!extra) return name + ' · Entrée vers ' + ['le haut', 'la droite', 'le bas', 'la gauche'][angle]
  return (
    name +
    ' · ' +
    (n === -2 ? 'un demi-tour' : n > 0 ? 'un quart de tour à droite' : 'un quart de tour à gauche')
  )
}
export function identify(x, y) {
  for (const k of values) {
    for (const [row, key] of [
      [points, 'seat'],
      [rack, 'rack'],
    ]) {
      const [u, v] = row[k]
      const r = hypot(x - u, y - v)
      if (r <= 0.701) return { key, k, r }
    }
  }
  return null
}
export function grab(point, b, selected) {
  if (!point.every(Number.isFinite)) return null
  const [x, y] = point
  const target = identify(x, y)
  if (!target) return null
  const { key, k, r } = target
  const seat = key === 'seat'
  if (!seat && b.seats.includes(k)) return null
  const part = seat ? b.seats[k] : k
  if (part === null) return { key: 'place', seat: k, part: selected, x, y }
  const [u, v] = location(b, part)
  return {
    key: seat && r > 0.365 ? 'spin' : 'move',
    part,
    x,
    y,
    seat: seat ? k : -1,
    offset: [x - u, y - v],
    swept: 0,
    angle: atan2(y - v, x - u),
    dragged: false,
  }
}
export function travel(hand, position) {
  const [x, y] = position
  const base = hypot(x - hand.x, y - hand.y)
  const dragged = hand.dragged || base > 0.087
  if (!position.every(Number.isFinite) || hand.cancelled) return { ...hand, cancelled: true }
  if (hand.key === 'place') return { ...hand, cancelled: base > 0.416 }
  if (hand.key === 'spin') {
    const [u, v] = points[hand.seat]
    const len = hypot(x - u, y - v)
    if (len < 0.167 || len > 1.47) return { ...hand, cancelled: true }
    const angle = atan2(y - v, x - u)
    const gap = hand.angle - angle
    const swept = hand.swept + atan2(sin(gap), cos(gap))
    return { ...hand, angle, swept, dragged }
  }
  const hit = identify(x, y)
  return {
    ...hand,
    dragged,
    tip: [x - hand.offset[0], y - hand.offset[1]],
    target: hit?.key === 'seat' ? hit.k : hit?.key === 'rack' ? -1 : null,
  }
}
export function outcome(hand) {
  if (!hand || hand.cancelled) return null
  const { part, key, seat, target, dragged } = hand
  if (key === 'place') return ['seat', part, seat]
  if (!dragged) return ['pick', part]
  if (key === 'spin') {
    const n = delta(0, Math.round((2 * hand.swept) / PI))
    return n ? ['turn', part, n] : null
  }
  return target != null && seat !== target ? ['seat', part, target] : null
}
