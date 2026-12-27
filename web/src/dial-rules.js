// Wind the plate clockwise to the stop. A spring carries it back. Work in the tilted dial plane throughout.
const { PI, atan2, cos, sin, hypot } = Math
export const ringRadius = 0.821
export const stop = -PI * 0.234
export const digits = [1, 2, 3, 4, 5, 6, 7, 8, 9, 0]
export const crank = (digit) => (PI / 6) * (digit || 10)
export function position(digit, r = ringRadius) {
  const a = stop + crank(digit)
  return [r * cos(a), r * sin(a)]
}
export function reach(x, y) {
  let next,
    cost = 0.223
  for (const digit of digits) {
    const [u, v] = position(digit)
    const gap = hypot(x - u, y - v)
    if (gap < cost) {
      next = digit
      cost = gap
    }
  }
  if (next !== undefined)
    return {
      digit: next,
      angle: atan2(y, x),
      turn: 0,
      limit: crank(next),
      start: [x, y],
      radius: 0,
      moved: 0,
      invalid: false,
    }
  return null
}

export function follow(hand, x, y) {
  const r = hypot(x, y)
  if (hand.invalid || !Number.isFinite(r) || r < 0.372 || r > 1.764) return { ...hand, invalid: true }
  const angle = atan2(y, x)
  // atan2 of the cross and dot products unwraps the branch at ±π.
  const diff = atan2(sin(hand.angle - angle), cos(hand.angle - angle))
  const turn = Math.min(hand.limit, Math.max(0, hand.turn + diff))
  return {
    ...hand,
    angle,
    turn,
    radius: Math.max(hand.radius, hypot(x - hand.start[0], y - hand.start[1])),
    moved: hand.moved + Math.abs(diff),
  }
}
export function isTap(hand) {
  return hand.moved < 0.118 && hand.radius < 0.133
}
export function release(hand) {
  if (!hand || hand.invalid) return null
  if (isTap(hand) || hand.turn >= hand.limit - 0.117) return hand.digit
  return null
}
