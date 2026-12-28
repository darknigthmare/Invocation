import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { readFileSync } from 'node:fs'
import { checkVoices } from './voice-check.mjs'
import { createCreature } from './src/creatures.js'
import { swimmers } from './src/serpents.js'

const catalog = JSON.parse(readFileSync(new URL('../data/creatures/rig_profiles.json', import.meta.url)))
const family = catalog.filter(({ id, rig }) => rig === 'serpentine' && Object.hasOwn(swimmers, id))

test('Seize silhouettes aquatiques animées et 144 appels de nage, de soin et d’alerte', () => {
  assert.equal(family.length, 16)
  assert.deepEqual(Object.keys(swimmers).sort(), family.map((r) => r.id).sort())
  const distinct = new Set(),
    equipment = new Set()
  for (const { id, rig } of family) {
    const actor = createCreature(rig, 42, {}, id)
    const [kind, , , , plan] = swimmers[id]
    const chest = actor.group.getObjectByName('Thorax:' + kind)
    const jaw = actor.group.getObjectByName('Jaw')
    const pos = new Set(),
      bite = new Set()
    for (let i = 0; i < 24; i++) {
      actor.update(i / 8, 1 / 8, i < 12 ? 'playing' : 'feeding')
      pos.add(chest.position.x.toFixed(5))
      bite.add(jaw.rotation.x.toFixed(5))
    }
    assert.ok(pos.size > 20 && bite.size > 20, id)
    assert.equal(actor.sockets.tail.length, 1)
    assert.equal(actor.sockets.tail[0].joint.parent.name, 'Coils:' + kind)
    assert.equal(actor.sockets.head.length, kind === 'hydra' ? 3 : 1)
    distinct.add(chest.position.x.toFixed(5))
    equipment.add([plan.limb, plan.tail, plan.muzzle].join('/'))
    actor.dispose()
  }
  assert.equal(distinct.size, 16)
  assert.equal(equipment.size, 16)
  checkVoices(family)
})

test('Les deux ondes parcourent les anneaux et leurs photophores ensemble, avec zéro ou deux bras et un ou trois crânes', () => {
  const camera = new T.PerspectiveCamera(42, 1.3, 0.01, 40)
  camera.position.set(0, 1.37, 4)
  camera.updateMatrixWorld()
  let max = 0,
    tris = 0,
    luminous = 0
  for (const { id, rig } of family) {
    for (const head of ['hooded', 'triple'])
      for (const eyes of [2, 4]) {
        const arms = eyes - 2
        const actor = createCreature(
          rig,
          241,
          { head, eyes, arms, legs: 0, tail: arms ? 'spined' : 'long', scale_percent: eyes === 2 ? 75 : 150 },
          id,
        )
        const levels = []
        const parent = actor.sockets.tail[0].joint.parent
        const wave = parent.children.filter((m) => m.isMesh)
        assert.ok(wave.length > 0 && wave.every((m) => m.morphTargetDictionary?.Surge === 1))
        if (wave.length === 2) luminous++
        for (const q of [1, 0.75, 0.55, 1]) {
          actor.update(0.613 + q * 0.17, 0.21, 'playing')
          actor.detail(camera, q, q === 1)
          for (const [k, n] of Object.entries({
            eyes,
            head: id === 'REP-109' || head === 'triple' ? 3 : 1,
            mouth: 1,
            tail: 1,
            arms,
            legs: 0,
          }))
            assert.equal(actor.sockets[k].length, n, id + ' ' + k)
          let calls = 0,
            total = 0
          actor.group.traverseVisible((mesh) => {
            if (!mesh.isMesh) return
            calls++
            total += mesh.geometry.index.count / 3
          })
          for (const mesh of wave) {
            assert.deepEqual(mesh.morphTargetInfluences, wave[0].morphTargetInfluences)
            assert.ok(Math.hypot(...mesh.morphTargetInfluences) > 0.3)
            for (const attribute of ['position', 'normal']) {
              const targets = mesh.geometry.morphAttributes[attribute]
              assert.equal(targets.length, 2)
              for (const a of targets) assert.equal(a.count, mesh.geometry.attributes.position.count)
            }
          }
          max = Math.max(max, calls)
          tris = Math.max(tris, total)
          levels.push(total)
          assert.ok(actor.portraitFocus(new T.Vector3()).toArray().every(Number.isFinite))
        }
        assert.ok(levels[2] < levels[1] && levels[1] <= levels[0])
        assert.equal(levels[0], levels[3])
        actor.dispose()
      }
  }
  console.log('Nageurs', max, tris, luminous)
  assert.ok(luminous > 20)
  assert.ok(max <= 48 && tris <= 66000)
})
