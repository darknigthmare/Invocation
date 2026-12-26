import test from 'node:test'
import assert from 'node:assert/strict'
import { rooms, wards, breachLabel } from './src/wards.js'

function game() {
  const state = {
    entities: {
      imp: { habitat: 'physical', genome: { family: 'INF-3' } },
      other: { habitat: 'spectral', genome: { family: 'optional' } },
    },
    habitats: { spectral: ['floating'], physical: ['biped'] },
    power: { physical: true, spectral: false },
    breaches: { spectral: { phase: 'isolated', progress: 2 } },
  }
  return {
    state,
    form: { ward: 'physical' },
    active: ['CORE'],
    byId: { 'INF-3': { pack: 'CORE' }, optional: { pack: 'DLC' } },
  }
}

test('Unused bays do not become rooms. Missing selection falls back to the enclosure', () => {
  const g = game()
  g.form.ward = 'deleted'
  const { slots, current } = wards(g)
  assert.equal(current.uid, 'imp')
  assert.equal(current.power, true)
  assert.equal(slots[2], null)
})
test('Switching off a pack hides the resident while leaving the seal and outage accessible', () => {
  const g = game()
  g.form.ward = 'spectral'
  const { current } = wards(g)
  assert.equal(current.power, false)
  assert.equal(current.occupied, true)
  assert.equal(current.resident, null)
  assert.equal(current.uid, null)
  assert.equal(breachLabel(current.breach), 'Isolée · 2 / 3')
  g.active.push('DLC')
  assert.equal(wards(g).current.uid, 'other')
})
test('Custom rooms are stable across reordering and selected by name across aisles', () => {
  const g = game()
  const habitats = Object.assign(g.state.habitats, { 3: ['biped'], Z: ['biped'], 10: ['floating'] })
  const order = rooms(g.state)
  g.state.habitats = Object.fromEntries(Object.entries(habitats).reverse())
  assert.deepEqual(rooms(g.state), order)
  g.form.ward = 'Z'
  const { start, slots, current } = wards(g)
  assert.equal(start, 3)
  assert.equal(slots[1], current)
  assert.equal(current.room, 'Z')
  assert.equal(slots[2], null)
})
test('Only a resident in the current room is shown after transfer or escape', () => {
  const g = game()
  g.state.habitats.toString = ['biped']
  g.state.entities.imp.habitat = 'toString'
  assert.equal(wards(g).current.occupied, false)
  g.form.ward = 'toString'
  assert.equal(wards(g).current.uid, 'imp')
  assert.equal(wards(g).current.breach, null)
  g.state.entities.imp.habitat = null
  assert.equal(wards(g).current.occupied, false)
})
