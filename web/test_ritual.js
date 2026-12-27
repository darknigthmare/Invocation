import test from 'node:test'
import assert from 'node:assert/strict'
import { ritualClock, ritualFrame, ritualFamily } from './src/ritual-clock.js'
import { cueFor } from './src/foley.js'

test('Four phases line up on half-open intervals with continuous envelopes', () => {
  const edges = [0, 0.55, 1.45, 2.4, 3.6]
  for (const [phase, id] of ['anticipation', 'apparition', 'stabilisation', 'residu'].entries()) {
    const frame = ritualFrame(edges[phase])
    assert.equal(frame.phase, phase)
    assert.equal(frame.id, id)
    assert.equal(frame.progress, 0)
    const end = ritualFrame(edges[phase + 1] - 1e-8)
    assert.equal(end.phase, phase)
    assert.ok(end.progress > 0.99999)
    const next = ritualFrame(edges[phase + 1])
    assert.ok(Math.abs((next?.magic ?? 0) - end.magic) < 1e-5)
    assert.ok(Math.abs((next?.scale ?? 1) - end.scale) < 1e-5)
  }
  for (const t of [-1, 3.6, Infinity, NaN, null, '0']) assert.equal(ritualFrame(t), null)
})

test('All eight signatures have a voice for each stage, including the optional sets and echoes', () => {
  const groups = {
    infernal: ['INF-3', 'INF-4', 'DLC05-A1'],
    spectral: ['SPE-1'],
    cosmic: ['COS-1', 'DLC06-B4'],
    organic: ['NEC-4', 'VEG-1'],
    mechanical: ['CYB-1', 'BIO-1', 'ART-1', 'DLC09-A6'],
    kawaii: ['KAW-1', 'DLC07-A4'],
    chibi: ['CHI-1', 'DLC08-A4'],
    joke: ['JOK-2', 'DLC10-B3'],
  }
  for (const [family, ids] of Object.entries(groups)) {
    for (const id of ids) {
      const entity = { genome: { family: id } }
      assert.equal(ritualFamily(entity), family)
      assert.equal(ritualFamily({ ...entity, echo_of: 'original' }), 'spectral')
    }
    for (const time of [0, 0.55, 1.45, 2.4]) assert.ok(cueFor(ritualFrame(time).id, family))
  }
  assert.equal(ritualFamily({ genome: { family: 'LAB-3', rig: 'articulated_object' } }), 'mechanical')
})

test('Motion off is immediate and still. Reduced light retains timing and geometry', () => {
  let peak = 0
  for (let i = 0; i < 360; i++) {
    const normal = ritualFrame(i / 100),
      soft = ritualFrame(i / 100, 'infernal', true)
    const still = ritualFrame(i / 100, 'infernal', false, false)
    assert.equal(still.magic, 0)
    assert.equal(still.scale, 1)
    assert.equal(still.phase, normal.phase)
    assert.equal(soft.magic, normal.magic * 0.15)
    assert.equal(soft.scale, normal.scale)
    peak = Math.max(peak, normal.magic)
  }
  assert.ok(peak > 0.99 && peak <= 1)
})

test('Ten runs do not double-play frames. Suspension, clock reversal and skipped frames do not queue cues', () => {
  const events = []
  const clock = ritualClock(
    (f) => events.push(f.phase),
    () => events.push('end'),
  )
  for (let n = 0; n < 10; n++) {
    const t = n * 4000
    assert.equal(clock.active, false)
    clock.start(t, 'cosmic', {})
    assert.equal(clock.active, true)
    for (let i = -1; i <= 3700; i += 20) clock.sample(t + i)
    assert.deepEqual(events.splice(0), [0, 1, 2, 3, 'end'])
  }
  clock.start(0, 'cosmic', {})
  clock.sample(1550)
  clock.sample(850)
  clock.cancel()
  clock.cancel()
  assert.equal(clock.sample(2600), null)
  assert.equal(clock.active, false)
  clock.start(2700, 'organic', {})
  clock.start(2750, 'organic', {})
  clock.sample(7000)
  assert.deepEqual(events, [0, 2, 'end', 0, 'end', 0, 'end'])
})

test('A readable HUD stretches stalled frames, never bursts or revives an interrupted manifestation', () => {
  for (const motion of [true, false]) {
    const events = []
    const clock = ritualClock(
      (f) => events.push(f.id),
      () => events.push('end'),
      { readable: true },
    )
    clock.start(0, 'cosmic', { motion })
    assert.equal(clock.sample(4250).id, 'apparition')
    assert.equal(clock.sample(4600).id, 'apparition')
    assert.equal(clock.sample(9200).id, 'stabilisation')
    assert.equal(clock.sample(9600).id, 'stabilisation')
    assert.equal(clock.sample(19200).id, 'residu')
    assert.equal(clock.sample(19590).id, 'residu')
    assert.equal(clock.sample(21000), null)
    assert.deepEqual(events.splice(0), ['anticipation', 'apparition', 'stabilisation', 'residu', 'end'])
    clock.start(23000, 'spectral', { motion })
    clock.cancel()
    assert.equal(clock.sample(25000), null)
    assert.deepEqual(events, ['anticipation', 'end'])
    clock.start(30000, 'infernal', { motion })
    for (const ms of [180, 930, 1910, 2820, 3600]) clock.sample(30000 + ms)
    assert.deepEqual(events.slice(2), ['anticipation', 'apparition', 'stabilisation', 'residu', 'end'])
  }
})
