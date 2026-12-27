import test from 'node:test'
import assert from 'node:assert/strict'
import {
  guide,
  recognise,
  formula,
  angleStep,
  dialTurns,
  tideDraft,
  validTide,
  shortage,
  tideFinds,
  tideKey,
} from './src/tide-rules.js'

test('All three seals may start anywhere and turn either way', () => {
  for (const id of ['ring', 'eight', 'trefoil']) {
    const path = guide(id).slice(0, -1)
    for (let i = 0; i < path.length; i++) {
      const shift = path.slice(i).concat(path.slice(0, i + 1))
      assert.equal(recognise(shift), id)
      assert.equal(recognise(shift.reverse().map(([x, y]) => [120 + Math.floor(y * 0.52), 1000 - x])), id)
    }
  }
})
test('Open seals, scribbles, tiny loops and out-of-frame data cannot be cast', () => {
  const path = guide('ring')
  for (const p of [
    [],
    [[1, 1]],
    path.slice(2, 30),
    path.concat(path),
    path.map(([x, y]) => [Math.floor(x / 5), Math.floor(y / 5)]),
    path.concat([[1001, 500]]),
    path.concat([[900, 0.5]]),
    [null],
    { length: 9 },
    null,
    Array(257).fill([0, 0]),
  ]) {
    assert.equal(recognise(p), null)
  }
})
test('Draft and arrived stages preserve exactly one specimen and its 64-bit recipe', () => {
  const first = tideDraft()
  const recipe = {
    ichor: 72,
    turns: 5,
    motif: 'eight',
    pollution: 10,
    seed: '18446744073709551615',
    path: guide('eight'),
  }
  const s = { entities: { a: { tide: recipe } } }
  assert.ok(validTide(first, s))
  const edit = tideDraft(recipe)
  const arrived = tideDraft(recipe, 'a')
  assert.ok(validTide(edit, s))
  assert.ok(validTide(arrived, s))
  edit.path.pop()
  assert.ok(validTide(edit, s))
  assert.equal(arrived.path.length, 65)
  for (const patch of [
    { stage: 'unknown' },
    { seed: '18446744073709551616' },
    { uid: null },
    { uid: 'b' },
    { ichor: 70 },
    { turns: 4 },
    { path: edit.path },
    { extra: 1 },
  ]) {
    assert.ok(!validTide({ ...arrived, ...patch }, s))
  }
  for (const patch of [
    { turns: -1 },
    { turns: 9 },
    { turns: 2.2 },
    { ichor: 19 },
    { ichor: 81 },
    { path: [['50', 1]] },
  ]) {
    assert.ok(!validTide({ ...first, ...patch }, s))
  }
})
test('The dial crosses its seam continuously and the keyboard can finish both seals', () => {
  assert.ok(Math.abs(angleStep(Math.PI - 0.01, -Math.PI + 0.01) - 0.02) < 1e-10)
  assert.equal(angleStep(null, 1), 0)
  const a = tideDraft()
  assert.equal(tideKey('ArrowLeft', a), 'tide-dose:-5')
  assert.equal(tideKey('ArrowUp', a), 'tide-turn:1')
  a.stage = 'trace'
  assert.equal(tideKey('KeyE', a), null)
  for (const [code, id] of [
    ['Digit1', 'ring'],
    ['Digit2', 'eight'],
    ['Digit3', 'trefoil'],
  ]) {
    assert.equal(tideKey(code, a), 'tide-guide:' + id)
    a.path = guide(id)
    assert.equal(tideKey('KeyE', a), 'tide-cast')
  }
})
test('Shared vial remainders count in the price without being spent during editing', () => {
  const state = { inventory: { 'MIN-001': 1, 'LIQ-002': 1 }, vials: { 'LIQ-001': 45, 'LIQ-002': 0 } }
  const a = tideDraft()
  assert.equal(shortage(state, a), 'Il manque 5 ml d’ichor')
  a.ichor = 45
  assert.equal(shortage(state, a), null)
  state.inventory['MIN-001'] = 0
  assert.equal(shortage(state, a), 'Obsidienne spectrale manquante')
  assert.equal(state.vials['LIQ-001'], 45)
})
test('All dose and turn boundaries match the birth chart. Only originals unlock the atlas.', () => {
  const entities = {}
  for (let ichor = 20; ichor <= 80; ichor++) {
    for (let turns = 0; turns <= 8; turns++) {
      const preview = formula({ ichor, turns })
      assert.equal(preview.pollution, 10 * Math.abs(turns - 4))
      assert.equal(preview.spines, turns < 3 || turns > 5)
      assert.equal(preview.coat, ichor <= 44 ? 'Lagune' : ichor >= 56 ? 'Corail' : 'Améthyste')
    }
  }
  entities.a = { tide: { motif: 'ring', turns: 4, ichor: 50 } }
  entities.echo = { echo_of: 'a', tide: null }
  assert.deepEqual(tideFinds(entities), [true, false, false, false, false])
  entities.a.tidePlaced = true
  entities.b = { tide: { motif: 'eight', turns: 1, ichor: 70 } }
  entities.c = { tide: { motif: 'eight', turns: 2, ichor: 30 } }
  assert.deepEqual(tideFinds(entities), [true, true, true, true, false])
})

test('The wheel needs full revolutions in either direction and ignores separate half-turns', () => {
  const tau = 2 * Math.PI
  let turns = 0
  for (let i = 0; i < 4; i++) turns = dialTurns(turns, (tau * 200) / 360)
  assert.equal(turns, 0)
  for (const sign of [-1, 1]) {
    assert.equal(dialTurns(4, sign * tau * 0.96), 4)
    assert.equal(dialTurns(4, sign * tau * 0.99), 4 + sign)
    assert.equal(dialTurns(4, sign * tau * 2.8), 4 + 2 * sign)
    assert.equal(dialTurns(4, sign * tau * 5), 4 + 4 * sign)
  }
  assert.equal(dialTurns(4, tau - tau), 4)
})

test('A hand-held flask has independent controls and cannot overfill', () => {
  const draft = tideDraft()
  const flask = { left: 3, poured: 94, lost: 3, dropped: true }
  assert.equal(tideKey('KeyE', draft, flask), 'tide-pick')
  assert.equal(tideKey('ArrowUp', draft, flask), null)
  flask.dropped = false
  assert.equal(tideKey('ArrowUp', draft, flask), 'tide-pour:3')
  assert.equal(tideKey('ArrowRight', draft, flask), 'tide-pour:1')
  assert.equal(tideKey('KeyE', draft, flask), 'tide-return')
  assert.ok(tideFinds({ a: { tide: { motif: 'trefoil' } } }).at(-1))
})

import { traceAdvice, strokeBounds } from './src/tide-rules.js'

test('Seal advice uses the same bounds, centre and closure as the reader', () => {
  const ring = guide('ring')
  assert.match(traceAdvice(ring.slice(0, 5)), /Continuez/)
  assert.match(traceAdvice(ring.map(([x, y]) => [x >> 3, y >> 3])), /Agrandissez/)
  assert.match(traceAdvice(ring.map(([x, y]) => [x >> 3, y])), /Élargissez/)
  assert.match(traceAdvice(ring.slice(0, 37)), /doré/)
  assert.match(traceAdvice(ring.concat(ring)), /repasser/)
  assert.equal(strokeBounds(ring).hint, '')
  assert.equal(strokeBounds(ring).open, false)
})
