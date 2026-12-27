import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { createCreature } from './src/creatures.js'
import { littoral } from './src/nacre.js'
import { masks } from './src/coral-face.js'
import { checkVoices } from './voice-check.mjs'

const catalog = JSON.parse(readFileSync(new URL('../data/creatures/rig_profiles.json', import.meta.url)))
const members = catalog.filter(({ id }) => id.startsWith('MUT-') || id.startsWith('DLC03-'))

test('Every member of the colony has a different facial structure, living ornament and voice', () => {
  assert.equal(members.length, 28)
  assert.deepEqual(Object.keys(littoral).sort(), members.map(({ id }) => id).sort())
  const used = new Set()
  for (const { id, rig } of members) {
    assert.equal(rig, 'amorphous')
    const [key] = littoral[id]
    const [crest, feeder] = masks[key]
    used.add(crest + '/' + feeder)
    const actor = createCreature(rig, 42, {}, id)
    const joint = actor.group.getObjectByName('Adaptation:' + key)
    assert.ok(joint, id)
    const changes = new Set(),
      jaws = new Set(),
      lids = new Set()
    const jaw = actor.group.getObjectByName('Palp:1')
    const lid = actor.group.getObjectByName('Sourcil:-1')
    for (let j = 0; j < 20; j++) {
      actor.update(0.2 + j / 10, 0.1, j < 10 ? 'friendly' : 'feeding')
      joint.updateMatrix()
      changes.add(joint.matrix.elements.map((v) => v.toFixed(5)).join('/'))
      jaws.add(jaw.rotation.z.toFixed(5))
      lids.add(lid.rotation.z.toFixed(5))
    }
    for (const poses of [changes, jaws, lids]) assert.ok(poses.size >= 18, id + ' ' + poses.size)
    actor.dispose()
  }
  assert.equal(used.size, 28)
  checkVoices(members)
})

test('All 28 bells articulate at 0, 2 and 4 arms. The inherited tail and 0, 2 or 6 corneas survive the detail switch', () => {
  let max = 0,
    maxTris = 0
  const camera = new T.PerspectiveCamera(42, 1.3, 0.01, 40)
  camera.position.set(0, 1.37, 4)
  camera.updateMatrixWorld()
  for (const { id, rig } of members) {
    for (const n of [0, 1, 2]) {
      const eyes = [0, 2, 6][n],
        arms = 2 * n,
        tail = n ? 'tendril' : 'none'
      const actor = createCreature(
        rig,
        42,
        { eyes, arms, legs: 0, tail, head: n ? 'cluster' : 'none', scale_percent: n === 2 ? 150 : 75 },
        id,
      )
      actor.update(0.713, 0.37, 'feeding')
      const dims = []
      for (const q of [1, 0.55, 1]) {
        actor.detail(camera, q, q === 1)
        for (const [key, value] of Object.entries({
          eyes,
          arms,
          tail: n ? 1 : 0,
          head: 1,
          mouth: 1,
          legs: 0,
        })) {
          assert.equal(actor.sockets[key].length, value, id + ' ' + key)
        }
        let calls = 0,
          triangles = 0,
          pearl = false
        actor.group.traverseVisible((mesh) => {
          if (!mesh.isMesh) return
          const g = mesh.geometry
          if (mesh.material.defines?.NACRE) pearl = true
          if (g.index) {
            assert.ok(g.index.count > 0)
            triangles += g.index.count / 3
          }
          calls++
        })
        assert.ok(!!pearl)
        max = Math.max(max, calls)
        maxTris = Math.max(maxTris, triangles)
        dims.push(triangles)
        assert.ok(actor.portraitFocus(new T.Vector3()).toArray().every(Number.isFinite))
      }
      assert.equal(dims[0], dims[2])
      assert.ok(dims[1] < dims[0])
      actor.dispose()
    }
  }
  console.log('Colony ceilings', max, maxTris)
  assert.ok(max <= 60)
  assert.ok(maxTris <= 65000)
})
