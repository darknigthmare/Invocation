import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { readFileSync } from 'node:fs'
import { checkVoices } from './voice-check.mjs'
import { createCreature } from './src/creatures.js'
import { weavers } from './src/weavers.js'

const catalog = JSON.parse(readFileSync(new URL('../data/creatures/rig_profiles.json', import.meta.url)))
const family = catalog.filter(({ id, rig }) => rig === 'arachnid' && Object.hasOwn(weavers, id))

test('Les dix-sept carapaces et leurs 153 vocalisations existent dans le catalogue', () => {
  assert.equal(family.length, 17)
  const sections = new Set()
  for (const { id, rig } of family) {
    const [kind, , , , plan] = weavers[id]
    sections.add([plan.girth, plan.neck, plan.length, plan.limb].join('/'))
    const actor = createCreature(rig, 42, { arms: 2, tail: 'stinger' }, id)
    const abdomen = actor.group.getObjectByName('Abdomen:' + kind)
    const first = actor.group.getObjectByName('Tail:0')
    const last = actor.group.getObjectByName('Tail:5')
    assert.ok(first.parent === abdomen, id)
    assert.ok(actor.sockets.tail[0].joint === first, id)
    let segment = last
    for (let i = 5; i >= 0; i--) {
      assert.equal(segment.name, 'Tail:' + i)
      segment = segment.parent
    }
    const path = new Set()
    for (let j = 0; j < 20; j++) {
      actor.update(j / 20, 0.05, 'agitated')
      actor.group.updateMatrixWorld(true)
      const v = last.getWorldPosition(new T.Vector3())
      assert.ok(v.toArray().every(Number.isFinite))
      path.add(v.z.toFixed(5))
    }
    assert.ok(path.size >= 18)
    actor.dispose()
  }
  assert.equal(sections.size, 17)
  checkVoices(family)
})

test('Les huit articulations restent reliées aux appuis pour les formes à deux, six et huit yeux', () => {
  const camera = new T.PerspectiveCamera(42, 1.3, 0.01, 40)
  camera.position.set(0, 1.37, 4)
  camera.updateMatrixWorld()
  let max = 0,
    tris = 0
  for (const { id, rig } of family)
    for (const eyes of [2, 6, 8]) {
      const arms = eyes === 2 ? 0 : 2
      const actor = createCreature(
        rig,
        42,
        {
          eyes,
          arms,
          legs: 8,
          head: eyes === 6 ? 'cluster' : 'masked',
          tail: arms ? 'stinger' : 'none',
          scale_percent: eyes === 2 ? 75 : 150,
        },
        id,
      )
      const levels = []
      for (const q of [1, 0.75, 0.55, 1]) {
        actor.update(0.734, 0.27, 'feeding')
        actor.detail(camera, q, q === 1)
        for (const [k, n] of Object.entries({ eyes, arms, head: 1, tail: arms ? 1 : 0, mouth: 1, legs: 8 }))
          assert.equal(actor.sockets[k].length, n, id + ' ' + k)
        let calls = 0,
          total = 0,
          knees = 0
        actor.group.traverseVisible((mesh) => {
          if (!mesh.isMesh) return
          if (mesh.isSkinnedMesh) {
            knees++
            assert.equal(mesh.skeleton.bones.length, 3)
            assert.equal(mesh.geometry.attributes.skinWeight.count, mesh.geometry.attributes.position.count)
          }
          calls++
          total += mesh.geometry.index.count / 3
        })
        assert.equal(knees, 8)
        max = Math.max(max, calls)
        tris = Math.max(tris, total)
        levels.push(total)
      }
      assert.ok(levels[2] < levels[1] && levels[1] <= levels[0])
      assert.equal(levels[0], levels[3])
      actor.dispose()
    }
  console.log('Carapaces', max, tris)
  assert.ok(max <= 50 && tris <= 54000)
})

test('Les soies suivent les huit jambes et les poils de garde survivent à la réduction de détail', () => {
  const camera = new T.PerspectiveCamera(42, 1.3, 0.01, 40)
  camera.position.set(0, 1.37, 4)
  camera.updateMatrixWorld()
  for (const id of ['ARA-106', 'ARA-108']) {
    const actor = createCreature('arachnid', 42, { arms: 2, legs: 8, eyes: 6 }, id)
    const counts = []
    for (const q of [1, 0.75, 0.55, 1]) {
      actor.detail(camera, q, q === 1)
      let legs = 0,
        tufts = 0
      actor.group.traverse((g) => {
        if (!g.isMesh) return
        const { uv, skinWeight } = g.geometry.attributes
        if (!uv) return
        let n = 0
        for (let i = 0; i < uv.count; i++) {
          if (uv.getY(i) < 4) continue
          n++
          if (skinWeight)
            assert.ok(Math.abs(skinWeight.getX(i) + skinWeight.getY(i) + skinWeight.getZ(i) - 1) < 1e-5)
        }
        if (n && skinWeight) legs++
        assert.equal(n % 5, 0)
        tufts += n / 5
      })
      assert.equal(legs, 8)
      counts.push(tufts)
    }
    assert.deepEqual(counts, [5655, 1528, 1528, 5655])
    actor.dispose()
  }
})
