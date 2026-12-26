import assert from 'node:assert/strict'
import test from 'node:test'
import {
  destinations,
  discoveries,
  gates,
  mirrorKey,
  passage,
  scanStroke,
  stages,
  symbols,
} from './src/mirror-rules.js'

test('A resident can return to its cell or reserve a compatible, unoccupied room', () => {
  const state = {
    entities: {
      A: { habitat: 'home', genome: { rig: 'biped' } },
      B: { habitat: 'full', genome: { rig: 'biped' } },
    },
    habitats: {
      off: ['biped'],
      full: ['biped'],
      ready: ['biped', 'floating'],
      home: ['biped'],
      pool: ['aquatic'],
    },
    power: { home: false, off: false, ready: true, full: true, pool: true },
  }
  assert.deepEqual(destinations(state, 'A'), ['home', 'ready', 'off'])
  assert.deepEqual(destinations(state, 'B'), ['full', 'ready', 'off'])
  assert.deepEqual(destinations(state, 'unknown'), [])
  state.entities.A.habitat = null
  assert.deepEqual(destinations(state, 'A'), ['ready', 'off', 'home'])
})
test('Sweep requires both sides of the field, in either direction', () => {
  const arc = [
    [0.37, 0.08],
    [0.5, 0.4],
    [0.63, 0.92],
  ]
  assert.ok(scanStroke(arc))
  assert.ok(scanStroke(arc.reverse()))
  for (const path of [
    [],
    [[0.7, 0.1]],
    [
      [0.4, 0.51],
      [0.9, 0.51],
    ],
    [
      [0.22, 0.07],
      [0.88, 0.5],
    ],
    [
      [0.2, 0.3],
      [0.7, 0.99],
    ],
  ]) {
    assert.equal(scanStroke(path), false)
  }
})
test('Evidence, keyboard choice and crossing are gated separately', () => {
  const m = { stage: 'scan', pulse: true, prism: false }
  assert.equal(mirrorKey('KeyQ', m), 'mirror-probe:prism')
  assert.equal(mirrorKey('KeyE', m), 'mirror-probe:pulse')
  assert.equal(mirrorKey('ArrowLeft', m), null)
  m.prism = true
  assert.equal(mirrorKey('ArrowLeft', m), 'mirror-choose:0')
  assert.equal(mirrorKey('ArrowRight', m), 'mirror-choose:1')
  for (const stage of ['clear', 'crossing']) {
    m.stage = stage
    assert.equal(mirrorKey('ArrowRight', m), null)
    assert.equal(mirrorKey('KeyE', m), 'mirror-advance')
    assert.equal(mirrorKey('KeyE', m, true), null)
  }
  assert.equal(mirrorKey('KeyE', null), null)
  assert.deepEqual(
    symbols.map(([symbol]) => symbol),
    ['Soleil', 'Lune', 'Étoile', 'Œil'],
  )
  assert.deepEqual(gates, ['Gauche', 'Droite'])
})
test('The carriage moves only between fully open doors and cannot reverse during a passage', () => {
  assert.equal(stages.length, 4)
  assert.deepEqual(passage(0), { open: 0, z: 0.65, intact: 1 })
  assert.deepEqual(passage(4), { open: 0, z: -3.14, intact: 0 })
  assert.deepEqual(passage(-1), passage(0))
  assert.deepEqual(passage(5), passage(4))
  for (let i = 1; i <= 400; i++) {
    const v = passage(i / 100),
      prev = passage((i - 1) / 100)
    assert.ok(v.z <= prev.z)
    assert.ok(v.intact <= prev.intact)
    if (v.z !== prev.z) assert.equal(v.open, 1)
    if (v.intact !== prev.intact) assert.equal(v.z, passage(4).z)
  }
})
test('First reports unlock three letters, with distinct rigs counted only once', () => {
  const state = { reports: {}, entities: {} }
  assert.deepEqual(discoveries(state), [false, false, false])
  for (const [id, rig] of ['biped', 'biped', 'quadruped'].entries()) {
    state.entities[id] = { genome: { rig } }
    state.reports[id] = { mistakes: 1 }
  }
  assert.deepEqual(discoveries(state), [true, false, false])
  state.entities[3] = { genome: { rig: 'aquatic' } }
  state.reports[3] = { mistakes: 0 }
  assert.deepEqual(discoveries(state), [true, true, true])
})
