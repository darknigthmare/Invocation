import test from 'node:test'
import assert from 'node:assert/strict'
import {
  dreamDraft,
  validDream,
  forecast,
  beam,
  receives,
  lights,
  dreamKey,
  dreamFinds,
} from './src/dream-rules.js'

const routes = { moon: [0, 2, 1], sun: [1, 0, 2], star: [2, 2, 0] }
const trio = lights.map(({ kind }) => ({ kind, step: 0 }))

test('A mixed flight takes four hours. The tip does not change the simulation.', () => {
  const path = forecast(trio, routes, 0)
  assert.equal(path.length, 4)
  assert.equal(path[0], 0)
  assert.equal(trio.filter((n, i) => receives(n, i, 0, routes)).length, 3)
  assert.deepEqual(
    trio.map((n) => n.step),
    [0, 0, 0],
  )
  assert.deepEqual(forecast([null, null, null], routes, 2), [])
  assert.equal(beam(0, -1), 2)
})
test('Every nest layout can finish. Each suggestion is optimal even with empty slots and repeated signs.', () => {
  const choices = [null, ...lights.flatMap(({ kind }) => [0, 1, 2, 3].map((step) => ({ kind, step })))]
  const memo = new Map()
  function hours(nests) {
    const key = nests.map((n) => (n ? n.kind + n.step : '-')).join('/')
    if (memo.has(key)) return memo.get(key)
    if (nests.every((n) => !n || n.step === 3)) return 0
    const trials = []
    for (let p = 0; p < 3; p++) {
      const next = nests.map((n, i) =>
        n && routes[n.kind][n.step] === (i + p) % 3 ? { ...n, step: n.step + 1 } : n,
      )
      if (next.some((n, i) => n !== nests[i])) trials.push(1 + hours(next))
    }
    const best = Math.min(...trials)
    memo.set(key, best)
    return best
  }
  for (const a of choices)
    for (const b of choices)
      for (const c of choices)
        for (let prism = 0; prism < 3; prism++) {
          const nests = [a, b, c]
          const path = forecast(nests, routes, prism)
          assert.equal(path.length, hours(nests))
          const end = path.reduce(
            (slots, p) => slots.map((n, i) => (receives(n, i, p, routes) ? { ...n, step: n.step + 1 } : n)),
            nests,
          )
          assert.ok(end.every((n) => !n || n.step === 3))
        }
})
test('A saved view may only reopen a butterfly from its own nest and recipe', () => {
  const dream = { index: 1, kind: 'moon', seed: '18446744073709551615' }
  const state = { entities: { a: { dream } } }
  const d = dreamDraft(1, dream, 'a')
  assert.ok(validDream(d, state))
  assert.ok(validDream(dreamDraft(), state))
  for (const patch of [
    { index: 2 },
    { index: 3 },
    { index: false },
    { kind: 'star' },
    { uid: 'b' },
    { seed: '2' },
    { uid: null, seed: '18446744073709551616' },
    { bonus: 1 },
  ]) {
    assert.ok(!validDream({ ...d, ...patch }, state))
  }
  assert.deepEqual(dreamFinds(state.entities), [true, false, false, false])
})
test('Keyboard respects all three incubation states and portrait mode', () => {
  const state = { dream: { nests: [null, { step: 2 }, { step: 3 }] } }
  for (const [i, cmd] of ['weave', 'hour', 'hatch'].entries()) {
    const d = dreamDraft(i)
    assert.equal(dreamKey('Digit' + (i + 1), d, state), 'dream-slot:' + i)
    assert.equal(dreamKey('KeyE', d, state), 'dream-' + cmd)
  }
  assert.equal(dreamKey('KeyE', { uid: 'a' }, state, 'portrait'), 'dream-back')
})
