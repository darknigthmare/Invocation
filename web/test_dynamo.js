import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { checkVoices } from './voice-check.mjs'
import { createCreature } from './src/creatures.js'
import { machineFor, machines } from './src/machine-finish.js'
const roster = JSON.parse(readFileSync(new URL('../data/creatures/rig_profiles.json', import.meta.url)))
const workshop = roster.filter((p) => p.pack === 'DLC09')

test('Fifteen cybernetic bodies with live couplings, moving parts and a seeded set of voices', () => {
  const moving = {
    bishop: 'Canines',
    haze: 'Pixel:1',
    wolf: 'Helmet:0:1',
    node: 'Rack:3',
    flock: 'Scout:0',
    doll: 'Cup:1',
    smelter: 'Beacon',
    prism: 'Crystal',
    shark: 'Pectoral:1',
    ember: 'Heart',
    loom: 'Emitter',
    sentry: 'Helm',
    split: 'Loss:1',
    fibre: 'Filament:1',
    wisp: 'Antenna',
  }
  assert.equal(workshop.length, 15)
  assert.deepEqual(Object.keys(machines).sort(), workshop.map((r) => r.id).sort())
  assert.deepEqual(
    Object.keys(moving).sort(),
    Object.values(machines)
      .map((a) => a[0])
      .sort(),
  )
  for (const { id, rig } of workshop) {
    assert.equal(machineFor(id, 'biped'), null)
    const [style] = machineFor(id, rig)
    const actor = createCreature(rig, 42, {}, id)
    const part = actor.group.getObjectByName(moving[style])
    assert.ok(part, id)
    const samples = new Set()
    for (let i = 0; i < 24; i++) {
      actor.update(i / 12, 1 / 12, 'friendly')
      part.updateMatrix()
      samples.add(part.matrix.elements.map((x) => x.toFixed(5)).join('/'))
    }
    assert.ok(samples.size >= 18, id + ' ' + samples.size)
    actor.dispose()
  }
  checkVoices(workshop)
})

test('All articulated frames respect a concealed gaze, a probe-free chassis and two, four or no supports', () => {
  for (const { id, rig } of workshop.filter((p) => p.rig === 'articulated_object')) {
    for (const n of [0, 1, 2]) {
      const eyes = n === 0 ? 0 : 2,
        arms = n === 1 ? 0 : 2,
        legs = 2 * n,
        tail = n === 0 ? 'none' : 'cable'
      const actor = createCreature(rig, 81, { eyes, arms, legs, tail, head: ['mask', 'none', 'orb'][n] }, id)
      const g = actor.group
      actor.update(0.51, 0.32, 'feeding')
      for (const [key, value] of Object.entries({ eyes, arms, legs, head: 1, mouth: 1, tail: n ? 1 : 0 })) {
        assert.equal(actor.sockets[key].length, value, id + ' ' + key)
      }
      assert.equal(actor.sockets.mouth[0].joint.name, 'Inlet')
      let solids = 0,
        feet = 0,
        draws = 0
      g.traverseVisible((o) => {
        if (!o.isMesh) return
        draws++
        assert.ok(o.geometry.index.count > 0)
        if (o.material.isMeshPhysicalMaterial) {
          solids++
          assert.equal(o.material.defines.INDUCTOR, 1)
        }
        if (o.isSkinnedMesh) feet++
      })
      assert.ok(solids && draws <= 48, id + ' ' + draws)
      assert.equal(feet, legs)
      assert.ok(actor.portraitFocus(new T.Vector3()).toArray().every(Number.isFinite))
      actor.dispose()
    }
  }
})

test('A mechanical Cerberus may close the lateral sockets, a network spider keeps all eight feet', () => {
  for (const { id, rig } of workshop.filter((p) => p.rig !== 'articulated_object')) {
    const spider = rig === 'arachnid'
    for (const eyes of spider ? [2, 6, 8] : [2, 6]) {
      const actor = createCreature(rig, 48, { eyes, arms: 0, legs: spider ? 8 : 4 }, id)
      actor.update(0.62, 0.117, 'patrolling')
      const p = actor.sockets
      assert.equal(p.head.length, spider ? 1 : 3)
      assert.equal(p.eyes.length, eyes)
      assert.equal(p.legs.length + p.arms.length, spider ? 8 : 4)
      let marked = false
      actor.group.traverseVisible((o) => {
        if (o.material?.defines?.INDUCTOR) marked = true
      })
      assert.ok(marked)
      actor.dispose()
    }
  }
})
