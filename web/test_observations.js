import test from 'node:test'
import assert from 'node:assert/strict'
import { guide } from './src/tide-rules.js'
import {
  capacity,
  decode,
  encode,
  format,
  inputs,
  observe,
  scenarios,
  sealSample,
  signs,
  startRun,
  tally,
} from './src/observations.js'

const check = (row) => ({ ...row, origin: 'check' })
const roundtrip = (entries) => decode(encode(entries))

test('The requested symbol is independent from its measured reading. Guided drawings stay apart.', () => {
  const entries = signs.flatMap((s) => inputs.map((input) => check(sealSample(s, input, guide(s)))))
  const path = guide('eight')
  entries.push(check(sealSample('trefoil', 'mouse', path)), check(sealSample('ring', 'keyboard', [[30, 19]])))
  path[0][0] = 2001
  const sample = roundtrip(entries)
  assert.deepEqual(tally(sample).matrix.trefoil, { ring: 0, eight: 1, trefoil: 4, reject: 0 })
  assert.deepEqual(tally(sample, 'guide').matrix.trefoil, { ring: 0, eight: 0, trefoil: 1, reject: 0 })
  assert.deepEqual(tally(sample, 'keyboard').matrix.ring, { ring: 1, eight: 0, trefoil: 0, reject: 1 })
  assert.equal(tally(sample).free, 14)
  assert.equal(tally(sample).guided, 3)
})

test('Decoding checks points, device, classification, source, structure and capacity', () => {
  const row = check(sealSample('ring', 'touch', guide('ring')))
  for (const changes of [
    { origin: 'anon' },
    { input: 'keyboard1' },
    { read: 'eight' },
    { expected: '' },
    { save: {} },
    { path: [[1.3, 4]] },
    { path: [[-1, 0]] },
    { path: Array(257).fill([0, 2]) },
  ]) {
    assert.throws(() => encode([{ ...row, ...changes }]), /illisible/)
  }
  assert.throws(() => decode(JSON.stringify({ format, entries: [row], nickname: 'test' })))
  for (const bad of ['{', '[3]', 'null', '', 'false', null, ' '.repeat(1600001)])
    assert.throws(() => decode(bad))
  assert.equal(roundtrip(Array(capacity).fill(row)).length, capacity)
  assert.throws(() => encode(Array(capacity + 1).fill(row)))
})

const shift = (hours = 0, aggravated = false, assists = 0, pending = ['spectral'], claimed = []) => ({
  cycles: hours,
  breaches: { spectral: { aggravated } },
  wing: { scout: { assists } },
  relief: { pending },
  claimed,
})
test('All eight shifts record only the first order and transitions of broken glass. A win freezes the report.', () => {
  assert.equal(new Set(scenarios.map((s) => JSON.stringify(s))).size, 8)
  for (const i of [-1, 8, '3', 'length']) assert.throws(() => startRun(i))
  const entries = scenarios.map((_, i) => {
    const run = startRun(i)
    const start = shift()
    const s = shift(i, i > 0)
    observe(run, null, 'new', {}, start)
    observe(run, start, 'tick', {}, s)
    assert.equal(run.first, null)
    observe(run, s, 'set_power', {}, s)
    const later = shift(i + 2, true, 1, [])
    observe(run, s, 'tick', {}, later)
    observe(run, later, 'press_symbol', {}, later)
    assert.equal(run.done, false)
    run.help = i % 2 === 0
    observe(run, later, 'claim', {}, shift(i + 2, true, 1, [], ['warden']))
    observe(run, later, 'wing_patrol', {}, shift(150))
    assert.deepEqual([run.first, run.hours, run.orders, run.broken, run.done], [i, i + 2, 2, 1, true])
    return check({ ...run, firstPlay: true })
  })
  entries.push(check({ ...startRun(0), firstPlay: false }))
  const { shifts } = tally(roundtrip(entries))
  for (const [i, s] of shifts.entries()) {
    assert.deepEqual(s, { n: i === 0 ? 2 : 1, completed: 1, broken: 1, alone: i % 2, orders: [i] })
  }
  assert.throws(() => encode([{ ...entries[0], first: 5 }]))
})

function play(route) {
  const run = startRun('prism')
  let state = {
    cycles: 0,
    dream: {
      prism: 0,
      nests: [{ started: 0, hours: [], step: 0 }, null, { started: 0, hours: [], step: 0 }],
    },
  }
  function act(key, args, effect) {
    const before = structuredClone(state)
    effect(state.dream)
    observe(run, before, key, args, state)
  }
  for (const orientation of route) {
    act('dream_turn', {}, (d) => (d.prism = orientation))
    act('tick', {}, (d) => {
      state.cycles++
      for (const i of [0, 2]) {
        const nest = d.nests[i]
        if (nest && [[0, 2, 1], null, [2, 1, 0]][i][nest.step] === orientation) {
          nest.step++
          nest.hours.push(state.cycles)
        }
      }
    })
    for (const i of [0, 2])
      if (state.dream.nests[i]?.step === 3) act('dream_hatch', { index: i }, (d) => (d.nests[i] = null))
  }
  return check(run)
}
test('Both exposure routes work, simultaneous advances count together, hatches are distinct', () => {
  const a = play([0, 2, 1, 0])
  const b = play([2, 1, 0, 2, 1])
  const c = play([0, 2, 2, 0])
  assert.deepEqual(roundtrip([a, b, c]), [a, b, c])
  assert.deepEqual(
    a.lights.map((l) => l.nests),
    [[0], [0, 2], [0, 2], [2]],
  )
  assert.deepEqual(a.hatches, [0, 2])
  assert.deepEqual(b.hatches, [2, 0])
  assert.deepEqual([a.done, b.done, c.done, a.switches, b.switches], [true, true, false, 1, 1])
  assert.equal(tally([a, b, c]).prism.complete, 2)
  for (const changes of [
    { last: null },
    { hatches: [0, 0] },
    { turns: 1 },
    { hours: 0 },
    { switches: 5 },
    { done: false },
    { lights: [{ hour: 1, nests: [0], prism: 1 }, ...a.lights.slice(1)] },
    { lights: [...a.lights, a.lights[1]] },
  ]) {
    assert.throws(() => encode([{ ...a, ...changes }]))
  }
})
