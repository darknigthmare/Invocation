import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { readFileSync } from 'node:fs'
import { checkVoices } from './voice-check.mjs'
import { createCreature } from './src/creatures.js'
import { flights } from './src/flyers.js'

const catalog = JSON.parse(readFileSync(new URL('../data/creatures/rig_profiles.json', import.meta.url)))
const family = catalog.filter(({ id, rig }) => rig === 'flying' && Object.hasOwn(flights, id))
test('Les sept espèces volantes ont leur propre fréquence de battement et leurs 63 appels', () => {
  assert.equal(family.length, 7)
  const rates = new Set()
  for (const { id, rig } of family) {
    const [kind, , , , plan] = flights[id]
    rates.add(plan.rate)
    const actor = createCreature(rig, 91, { wings: 4 }, id)
    const root = actor.group.getObjectByName('Flight:' + kind)
    const fore = root.getObjectByName('Forewing:1')
    const left = root.getObjectByName('Forewing:-1')
    const hind = root.getObjectByName('Hindwing:1')
    const stagger = new Set()
    const tail = actor.sockets.tail[0].joint
    const pitches = new Set()
    for (let j = 0; j < 32; j++) {
      actor.update(j / 23, 1 / 23, j < 16 ? 'idle' : 'feeding')
      assert.equal(fore.rotation.z, -left.rotation.z)
      stagger.add((fore.rotation.z - hind.rotation.z).toFixed(5))
      pitches.add((tail.rotation.x + tail.rotation.y).toFixed(5))
    }
    assert.ok(stagger.size >= 29 && pitches.size >= 28, id)
    actor.dispose()
  }
  assert.equal(rates.size, 7)
  checkVoices(family)
})

test('Les poignets s’écartent hors du hall. Rémiges, nerfs et ocelles restent attachés après un changement de détail', () => {
  const camera = new T.PerspectiveCamera(42, 1.3, 0.01, 40)
  camera.position.set(0, 1.37, 4)
  camera.updateMatrixWorld()
  let max = 0,
    tris = 0
  for (const { id, rig } of family)
    for (const eyes of [2, 4])
      for (const wings of [2, 4]) {
        const arms = eyes - 2
        const actor = createCreature(
          rig,
          103,
          {
            eyes,
            arms,
            legs: 2,
            wings,
            head: eyes === 2 ? 'avian' : 'horned',
            tail: arms ? 'spined' : 'feathered',
            scale_percent: wings === 2 ? 75 : 150,
          },
          id,
        )
        const body = actor.group
        for (const [k, n] of Object.entries({ eyes, arms, wings, tail: 1, mouth: 1, legs: 2, head: 1 }))
          assert.equal(actor.sockets[k].length, n, id + ' ' + k)
        const levels = []
        for (const [room, q] of [
          [null, 1],
          ['hall', 0.75],
          ['hall', 0.55],
          ['gallery', 0.55],
          [null, 1],
        ]) {
          actor.enclose(room)
          actor.update(0.897, 0.187, 'playing')
          actor.detail(camera, q, q === 1)
          let calls = 0,
            total = 0
          body.traverseVisible((mesh) => {
            if (!mesh.isMesh) return
            calls++
            total += mesh.geometry.index.count / 3
            assert.ok(!mesh.geometry.attributes.position.array.some(Number.isNaN))
          })
          for (const wing of actor.sockets.wings) {
            const mesh = wing.joint.children.find((m) => m.isMesh)
            const weights = mesh.morphTargetInfluences
            assert.equal(weights.length, 2)
            assert.ok(Number.isFinite(weights[0]))
            assert.ok(
              room === 'hall'
                ? weights[1] > 0.93
                : room === 'gallery'
                  ? weights[1] > 0.4 && weights[1] < 0.5
                  : weights[1] === 0,
            )
          }
          max = Math.max(max, calls)
          tris = Math.max(tris, total)
          levels.push(total)
        }
        assert.ok(levels[2] < levels[1] && levels[1] <= levels[0])
        assert.equal(levels[0], levels[4])
        actor.dispose()
      }
  console.log('Volantes', max, tris)
  assert.ok(max <= 40 && tris <= 72000)
})
