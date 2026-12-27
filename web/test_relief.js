import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { speciesMark, emblems } from './src/heraldry.js'
import { glassFragments, paneState } from './src/pane-fall.js'
import { ritualFamily } from './src/ritual-clock.js'
import { residentCaption } from './src/resident-voice.js'
const roster = JSON.parse(readFileSync(new URL('../data/creatures/rig_profiles.json', import.meta.url)))
test('Every active or optional archetype has either a unique stable mark or an individual emblem', () => {
  const keys = new Set()
  assert.equal(roster.length, 358)
  for (const { id, rig } of roster) {
    const m = speciesMark(id)
    assert.equal(!m, emblems.has(id), id)
    const entity = { genome: { rig, family: id } }
    assert.ok(ritualFamily(entity))
    assert.ok(residentCaption(entity, 'greet'))
    if (!m) continue
    assert.deepEqual(m, speciesMark(id))
    assert.ok(m.color >= 0 && m.color <= 0xffffff && m.motif >= 0 && m.motif < 6 && m.label)
    assert.ok(m.count >= 3 && m.count <= 10 && m.length >= 0.75 && m.length <= 1.25)
    const key = [m.color, m.motif, m.count].join('/')
    assert.ok(!keys.has(key), id)
    keys.add(key)
  }
  assert.equal(keys.size, 352)
})
test('Unsupported families do not receive a generated mark', () => {
  for (const id of [
    'INF-3',
    'SPE-1',
    'DLC01-A0',
    'INF-99',
    'DLC10-1',
    'TMP-01',
    '__proto__',
    null,
    42,
    '',
    'DLC12-A2',
  ])
    assert.equal(speciesMark(id), null)
})
test('One curved pane separates into three equal bands of non-degenerate triangles', () => {
  const geo = glassFragments()
  const { position, centre, flight } = geo.attributes
  assert.equal(position.count, 96 * 3)
  const totals = [0, 0, 0]
  for (let i = 0; i < position.count; i += 3) {
    totals[flight.getW(i)]++
    for (const axis of ['getX', 'getY', 'getZ']) {
      const [a, b, c] = [0, 1, 2].map((j) => position[axis](i + j))
      assert.ok(Math.abs((a + b + c) / 3 - centre[axis](i)) < 1e-5)
    }
    const a = position.getX(i + 1) - position.getX(i),
      b = position.getX(i + 2) - position.getX(i)
    const c = position.getY(i + 1) - position.getY(i),
      d = position.getY(i + 2) - position.getY(i)
    assert.ok(a * d - b * c > 0)
  }
  assert.deepEqual(totals, [32, 32, 32])
  geo.dispose()
})
test('Only a late isolation breaks glass, reloads settle it and each glyph repairs one section', () => {
  const update = paneState()
  const slot = { room: 'spectral', breach: { progress: 0, aggravated: false } }
  assert.equal(update(slot, 0.1, true).visible, false)
  slot.breach.aggravated = true
  assert.equal(update(slot, 0.1, true).elapsed, 0)
  assert.equal(paneState()(slot, 0, true).elapsed, 2)
  assert.deepEqual(update(slot, 0, false).bands, [1, 1, 1])
  slot.breach.progress = 2
  assert.deepEqual(update(slot, 0.25, true).bands, [0.5, 0.5, 1])
  assert.deepEqual(update(slot, 0.25, true).bands, [0, 0, 1])
  slot.breach.progress = 0
  assert.deepEqual(update(slot, 0.02, false).bands, [1, 1, 1])
  assert.equal(update({ room: 'wood' }, 0, true).visible, false)
  slot.breach = null
  assert.equal(update(slot, 0, false).visible, false)
})
