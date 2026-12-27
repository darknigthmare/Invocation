import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { company } from './src/cabaret.js'
import { die } from './src/casting.js'
import { checkVoices } from './voice-check.mjs'
import { createCreature } from './src/creatures.js'

const roster = JSON.parse(readFileSync(new URL('../data/creatures/rig_profiles.json', import.meta.url)))
const troupe = roster.filter((row) => /^(JOK-|DLC10-)/.test(row.id))

test('Stamping preserves the exact size and unit normals, including the thin edge of a ticket', () => {
  const p = new T.Vector3()
  for (const dimensions of [
    [0.102, 0.22, 0.102],
    [0.42, 0.51, 0.008],
    [0.51, 0.02, 0.72],
  ]) {
    const sheet = die(...dimensions, 0.042)
    sheet.computeBoundingBox()
    const size = sheet.boundingBox.getSize(p)
    assert.ok(size.distanceTo(new T.Vector3(...dimensions)) < 1e-6)
    const { normal, uv } = sheet.attributes
    for (let i = 0; i < normal.count; i++) {
      assert.ok(Math.abs(p.fromBufferAttribute(normal, i).length() - 1) < 1e-6)
      assert.ok(
        uv.getX(i) >= -1e-6 && uv.getX(i) <= 1 + 1e-6 && uv.getY(i) >= -1e-6 && uv.getY(i) <= 1 + 1e-6,
      )
    }
    sheet.dispose()
  }
})
test('Fifteen clockworks keep the eyes, arms, legs and cable of each saved mutation', () => {
  assert.equal(troupe.length, 15)
  assert.deepEqual(Object.keys(company).sort(), troupe.map((row) => row.id).sort())
  assert.equal(new Set(Object.values(company).map((c) => c[0])).size, 15)
  for (const { id, rig } of troupe) {
    assert.equal(rig, 'articulated_object')
    for (const n of [0, 1, 2]) {
      const eyes = n ? 2 : 0,
        arms = n === 1 ? 0 : 2,
        legs = n * 2
      const actor = createCreature(rig, 42, { eyes, arms, legs, tail: n ? 'cable' : 'none' }, id)
      for (const [key, count] of Object.entries({ eyes, arms, legs, mouth: 1, head: 1, tail: n ? 1 : 0 })) {
        assert.equal(actor.sockets[key].length, count, id + ' ' + key)
      }
      const head = actor.group.getObjectByName('Carving')
      assert.equal(actor.group.name, 'Creature:' + id)
      assert.ok(
        head.children.some((o) => o.material?.defines?.CABARET === 1),
        id,
      )
      actor.update(0.2, 1, 'idle')
      actor.attention(-0.6, 0.25, 'accept', 1)
      actor.update(1.3, 1, 'friendly')
      assert.ok(actor.portraitFocus(new T.Vector3()).toArray().every(Number.isFinite))
      actor.dispose()
    }
  }
})
test('Each signature action moves locally, including the former motionless roll and the bill of the duck', () => {
  const parts = [
    'Bill',
    'Toast:-1',
    'Stamp',
    'Arm:-1',
    'Tongue',
    'Vapour',
    'Equator',
    'Suction',
    'Top hat',
    'Spool',
    'Whistle',
    'Wormhole',
    'Note:0',
    'Bill',
    'Padlock',
  ]
  for (const [i, id] of Object.keys(company).entries()) {
    const actor = createCreature('articulated_object', 42, {}, id)
    const part = actor.group.getObjectByName(parts[i])
    assert.ok(part, id)
    const traces = new Set()
    for (let j = 0; j < 24; j++) {
      actor.update(j / 12, 1 / 12, 'feeding')
      part.updateMatrix()
      traces.add(part.matrix.elements.map((n) => n.toFixed(5)).join('/'))
    }
    assert.ok(traces.size >= 18, id + ' ' + traces.size)
    actor.dispose()
  }
})
test('135 mechanical reactions have an individual voice, bounded energy and their own caption', () => {
  checkVoices(troupe)
})
