import test from 'node:test'
import assert from 'node:assert/strict'
import { digits, position, reach, follow, release, crank, ringRadius, stop } from './src/dial-rules.js'
import { jack } from './src/dial-phone.js'
import { lineNoise, dialCaption } from './src/dial-sound.js'
const { cos, sin, PI } = Math

function winding(d, ratio = 1, frames = 48, phase = 0) {
  const turn = crank(d)
  const point = (n) => {
    const a = stop + turn - (turn * ratio * n) / frames + phase
    const radius = ringRadius + 0.107 * sin((PI * n) / frames)
    return [radius * cos(a), radius * sin(a)]
  }
  let hand = reach(...point(0))
  for (let i = 1; i <= frames; i++) hand = follow(hand, ...point(i))
  return hand
}
test('Every notch, including zero and the π branch, accepts either a tap or a complete arc', () => {
  let checked = 0
  for (const d of digits) {
    assert.equal(release(reach(...position(d))), d)
    for (const n of [4, 6, 8, 10, 12, 16, 24, 30, 44, 55, 72, 120])
      for (const offset of [-0.125, -0.072, 0, 0.053, 0.138]) {
        assert.equal(release(winding(d, 1, n, offset)), d)
        assert.equal(release(winding(d, 0.51, n, offset)), null)
        assert.equal(release(winding(d, -0.81, n, offset)), null)
        assert.equal(release(winding(d, 1.04, n, offset)), d)
        checked += 4
      }
  }
  assert.equal(checked, 2400)
})
test('Dragging radially, leaving the dial and sweeping through the pivot do not select a digit', () => {
  for (const d of digits) {
    const hand = reach(...position(d))
    assert.equal(release(follow(hand, ...position(d, 1.131))), null)
    for (const point of [
      [0, 0],
      [1, 1.987],
      [Infinity, 0],
      [NaN, NaN],
    ]) {
      const bad = follow(hand, ...point)
      assert.equal(release(follow(bad, ...position(d))), null)
    }
  }
  assert.equal(reach(0, 0), null)
  assert.equal(reach(1.678, 0.84), null)
  assert.equal(release(null), null)
})
test('The coil end follows the earpiece during the complete lift', () => {
  let worst = 0
  for (let i = 0; i <= 200; i++) {
    const u = i / 200
    const active = jack(u)
    const limit = jack(1)
    const flex = jack(0).map((v, j) => v + (limit[j] - v) * u)
    worst = Math.max(worst, Math.hypot(...flex.map((v, j) => v - active[j])))
  }
  assert.ok(worst < 0.003)
})
test('The mechanical pulse count mirrors the numeral and respects the effects budget', () => {
  for (const [event, d] of [
    ...Object.keys(dialCaption).map((key) => [key, null]),
    ...digits.map((n) => ['dial', n]),
  ]) {
    const scores = []
    const voice = (...args) => scores.push(args)
    lineNoise(voice, voice, event, d)
    assert.ok(scores.length > 0 && scores.length <= 24)
    if (d !== null) assert.equal(scores.length, 2 * (d || 10) + 3)
    for (const [t, length, f0, f1, amplitude, attack, side] of scores) {
      assert.ok(t >= 0 && t + length < 1)
      assert.ok(attack > 0 && attack < length)
      assert.ok(f0 > 0 && f1 > 0 && amplitude > 0 && amplitude < 0.2 && Math.abs(side) < 1)
    }
  }
})
