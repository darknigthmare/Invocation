import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { frameGeometry, createFrames } from './src/framing.js'
import { paneState } from './src/pane-fall.js'
import { acceptsImpact, strike } from './src/impacts.js'

test('All three cells share one deterministic set of closed stone and oak fragments', () => {
  const mesh = frameGeometry()
  const { position, anatomy, flight, centre, normal } = mesh.attributes
  assert.equal(position.count, 3 * 63 * 40)
  assert.equal(mesh.index.count, 3 * 63 * 20 * 3)
  assert.ok(mesh.index.array.every((v) => v < position.count))
  const bands = [0, 0, 0]
  for (let i = 0; i < position.count; i += 40) {
    assert.equal(anatomy.getX(i), Math.floor(i / (63 * 40)))
    bands[anatomy.getY(i)]++
    assert.ok(Math.abs(flight.getY(i)) < 2)
    assert.ok(flight.getZ(i) > 2.14 && flight.getZ(i) < 3.21)
    assert.ok(centre.getY(i) > anatomy.getZ(i))
    assert.ok(normal.getZ(i) < -0.999 && normal.getZ(i + 4) > 0.999)
    for (let n = i; n < i + 40; ++n) {
      const size = new T.Vector3().fromBufferAttribute(normal, n).length()
      assert.ok(Math.abs(size - 1) < 1e-5)
      assert.equal(flight.getW(i), flight.getW(n))
      assert.equal(centre.getY(i), centre.getY(n))
    }
  }
  assert.deepEqual(bands, [24, 96, 69])
  const second = frameGeometry()
  assert.deepEqual(second.attributes.flight.array, flight.array)
  assert.deepEqual(second.attributes.position.array, position.array)
  mesh.dispose()
  second.dispose()
})

test('Glass and supporting fragments restore from the same three marks, reset on error and settle on load', () => {
  const state = paneState()
  const room = 'wood'
  const broken = (progress) => ({ room, breach: { aggravated: true, progress } })
  const initial = state({ room }, 0.016, true)
  assert.deepEqual(initial.bands, [0, 0, 0])
  const hit = state(broken(0), 0.016, true)
  assert.equal(hit.elapsed, 0)
  assert.deepEqual(hit.bands, [1, 1, 1])
  assert.deepEqual(state(broken(1), 0.2, true).bands, [0.6, 1, 1])
  assert.deepEqual(state(broken(1), 2, true).bands, [0, 1, 1])
  assert.deepEqual(state(broken(2), 0.5, true).bands, [0, 0, 1])
  assert.deepEqual(state(broken(0), 0.5, true).bands, [1, 1, 1])
  assert.deepEqual(paneState()(broken(2), 0, true), { bands: [0, 0, 1], elapsed: 2, visible: true })
  assert.deepEqual(state({ room }, 0.5, true).bands, [0, 0, 0])
  assert.deepEqual(state(broken(0), 0, false), { bands: [1, 1, 1], elapsed: 2, visible: true })
  assert.deepEqual(state({ ...broken(1), room: 'other' }, 0, true).bands, [0, 1, 1])
})

test('A seen opening releases bounded dust. Reloads and motion reduction do not replay the burst', () => {
  const root = new T.Group()
  const update = createFrames(root, [new T.Color(), new T.Color(), new T.Color()])
  const [frame, dust] = root.children
  assert.ok(frame.isMesh && dust.isPoints)
  assert.equal(dust.geometry.attributes.position.count, 270)
  const pane = paneState()
  const room = 'spectral'
  const broken = { room, breach: { aggravated: true, progress: 0 } }
  const step = (slot, dt, motion = true) => update(0, slot, pane(slot, dt, motion), motion)
  step(broken, 0.01)
  assert.ok(!dust.visible)
  step({ room }, 1)
  step(broken, 0.02)
  assert.ok(dust.visible)
  step(broken, 1.8)
  assert.ok(!dust.visible)
  step({ room }, 1)
  step(broken, 0.01, false)
  assert.ok(!dust.visible)
  assert.deepEqual(frame.material.uniforms.broken.value[0].toArray(), [1, 1, 1])
  for (const node of root.children) {
    node.geometry.dispose()
    node.material.dispose()
  }
})

test('Splitting timber, stone rubble and rebuilding use different, finite envelopes under one second', () => {
  const profiles = new Set()
  for (const material of ['timber', 'rubble', 'rebuild']) {
    assert.ok(acceptsImpact(material, 0.8))
    assert.ok(!acceptsImpact(material, 0))
    const events = []
    const record = (...v) => events.push(v)
    strike(material, 0.8, record, record)
    assert.ok(events.length <= 6)
    for (const values of events) {
      const [delay, duration, start, end, level, attack] = values
      assert.ok(values.every(Number.isFinite))
      assert.ok(attack > 0 && duration > attack && delay >= 0 && delay + duration <= 1)
      assert.ok(start > 0 && end > 0 && level > 0 && level < 1)
    }
    profiles.add(JSON.stringify(events))
  }
  assert.equal(profiles.size, 3)
})
