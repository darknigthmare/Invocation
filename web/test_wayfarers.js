import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { visitors } from './src/wayfarers.js'
import { checkVoices } from './voice-check.mjs'
import { createCreature } from './src/creatures.js'

const roster = JSON.parse(readFileSync(new URL('../data/creatures/rig_profiles.json', import.meta.url)))
const court = roster.filter((row) => /^(CAM-|DLC11-)/.test(row.id))

test('The fourteen travellers keep their anatomy and leave the exhibition on their own legs', () => {
  assert.equal(court.length, 14)
  assert.deepEqual(Object.keys(visitors).sort(), court.map((row) => row.id).sort())
  assert.equal(new Set(Object.values(visitors).map((v) => v[0])).size, 14)
  for (const { id, rig } of court) {
    assert.equal(rig, 'biped')
    for (const n of [0, 1, 2]) {
      const eyes = n * 2 + 2,
        arms = n ? 4 : 2
      const actor = createCreature(
        rig,
        42,
        { eyes, arms, head: ['masked', 'smooth', 'horned'][n], legs: 2, tail: n ? 'spined' : 'none' },
        id,
      )
      const g = actor.group
      assert.equal(g.name, 'Creature:' + id)
      for (const [k, v] of Object.entries({ eyes, arms, legs: 2, mouth: 1, head: 1, tail: n ? 1 : 0 }))
        assert.equal(actor.sockets[k].length, v, id + ' ' + k)
      const mouth = actor.sockets.mouth[0].joint
      assert.equal(mouth.parent, g.getObjectByName('Mandible'))
      let feet = 0,
        draws = 0
      actor.update(0.689, 0.03, 'feeding')
      g.traverseVisible((o) => {
        if (!o.isMesh) return
        draws++
        assert.ok(!o.userData.mould)
        if (o.isSkinnedMesh) {
          assert.equal(o.material.defines.VISITOR, 1)
          feet++
        }
      })
      assert.equal(feet, 2, id)
      assert.ok(draws <= 36, id + ' ' + draws)
      assert.ok(actor.portraitFocus(new T.Vector3()).toArray().every(Number.isFinite))
      actor.dispose()
    }
  }
})

test('All fourteen signatures and jaws are animated by the resident, independent of the camera', () => {
  const moving = [
    'Tine',
    'Bladder',
    'Keystone',
    'Tendril:0:1',
    'Brand',
    'Veil',
    'Fault:0',
    'Pendulum',
    'Watch',
    'Turbine',
    'Splinter:1',
    'Flower',
    'Page',
    'Crescent',
  ]
  for (const [i, id] of Object.keys(visitors).entries()) {
    const actor = createCreature('biped', 42, {}, id)
    const points = [actor.group.getObjectByName('Mandible'), actor.group.getObjectByName(moving[i])]
    const traces = [new Set(), new Set()]
    for (let j = 0; j < 24; j++) {
      actor.update(j / 12, 1 / 12, 'feeding')
      for (const [k, o] of points.entries()) {
        assert.ok(o, id)
        o.updateMatrix()
        traces[k].add(o.matrix.elements.map((v) => v.toFixed(5)).join('/'))
      }
    }
    assert.ok(
      traces.every((t) => t.size >= 18),
      id + ' ' + traces.map((t) => t.size),
    )
    actor.dispose()
  }
})
test('Returning visitors with obsolete rigs keep a functioning body and voice', () => {
  const actor = createCreature('quadruped', 42, { eyes: 2, legs: 4, arms: 0, tail: 'spined' }, 'CAM-1')
  assert.equal(actor.sockets.legs.length, 4)
  assert.equal(actor.sockets.arms.length, 0)
  assert.equal(actor.group.getObjectByName('Tine'), undefined)
  actor.dispose()
})
test('126 visitor reactions have independent calls, bounded energy and distinct captions', () => {
  checkVoices(court)
})

test('The mirror cavalier folds its vanes before walking in the round alcove and opens them outside', () => {
  const actor = createCreature(
    'biped',
    35758,
    { scale_percent: 150, tail: 'spined', eyes: 6, arms: 4 },
    'DLC11-B3',
  )
  for (const place of [null, 'hall', 'gallery', 'hall', null]) {
    actor.enclose(place)
    actor.update(9.1, 0.2, 'hiding')
    for (const s of [-1, 1]) {
      const fan = actor.group.getObjectByName('Splinter:' + s)
      assert.ok(fan.scale.x <= (place === 'hall' ? 0.65 : 1))
      assert.equal(fan.scale.y, 1)
      if (place !== 'hall') assert.equal(fan.scale.x, 1)
    }
  }
  actor.dispose()
})
