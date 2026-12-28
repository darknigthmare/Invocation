import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { readFileSync } from 'node:fs'
import { checkVoices } from './voice-check.mjs'
import { createCreature } from './src/creatures.js'
import { lookupBody } from './src/bestiary.js'
import { reptiles } from './src/reptiles.js'
import { binder } from './src/abyss-engine.js'

const catalog = JSON.parse(readFileSync(new URL('../data/creatures/rig_profiles.json', import.meta.url)))
const family = catalog.filter(({ id, rig }) => rig === 'quadruped' && id.startsWith('REP-'))
test('Sept reptiles, sept squelettes de poitrine et soixante-trois appels', () => {
  assert.equal(family.length, 7)
  const chests = []
  assert.deepEqual(Object.keys(reptiles).sort(), family.map((r) => r.id).sort())
  for (const { id, rig } of family) {
    assert.equal(lookupBody(id, 'floating'), null)
    const actor = createCreature(rig, 42, {}, id)
    const kind = lookupBody(id, rig).kind
    const base = actor.group.getObjectByName('Ribcage:' + kind)
    const jaw = actor.group.getObjectByName('Jaw')
    const swing = actor.sockets.tail[0].joint
    assert.ok(base && jaw && swing)
    // Two row grids can have identical tessellation and different profiles.
    const surface = base.children[0].geometry.getAttribute('position').array
    for (const other of chests) assert.notDeepEqual(surface, other)
    chests.push(surface)
    const opening = new Set(),
      tail = new Set()
    for (let i = 0; i < 20; i++) {
      actor.update(i / 8, 0.125, 'feeding')
      opening.add(jaw.rotation.x.toFixed(5))
      tail.add(swing.rotation.y.toFixed(5))
    }
    assert.ok(opening.size >= 18 && tail.size >= 18)
    assert.equal(actor.sockets.mouth[0].joint.parent, jaw)
    actor.dispose()
  }
  assert.equal(chests.length, 7)
  checkVoices(family)
})

test('Un ou trois crânes, deux ou six yeux, quatre appuis indépendants jusqu’au dernier détail', () => {
  const camera = new T.PerspectiveCamera(42, 1.3, 0.01, 40)
  camera.position.set(0, 1.37, 4)
  camera.updateMatrixWorld()
  let max = 0,
    tris = 0
  for (const { id, rig } of family) {
    for (const head of ['reptilian', 'triple'])
      for (const eyes of [2, 6]) {
        const actor = createCreature(
          rig,
          123,
          { head, eyes, arms: 0, legs: 4, tail: 'spined', scale_percent: eyes === 2 ? 75 : 150 },
          id,
        )
        actor.update(0.613, 0.21, 'playing')
        const levels = []
        for (const q of [1, 0.55, 1]) {
          actor.detail(camera, q, q === 1)
          for (const [k, n] of Object.entries({
            eyes,
            head: head === 'triple' ? 3 : 1,
            mouth: 1,
            tail: 1,
            arms: 0,
            legs: 4,
          }))
            assert.equal(actor.sockets[k].length, n, id + ' ' + k)
          let calls = 0,
            total = 0,
            contacts = 0
          actor.group.traverseVisible((mesh) => {
            if (!mesh.isMesh) return
            if (mesh.isSkinnedMesh && mesh.name.startsWith('Leg:')) contacts++
            calls++
            total += mesh.geometry.index.count / 3
          })
          assert.equal(contacts, 4)
          max = Math.max(max, calls)
          tris = Math.max(tris, total)
          levels.push(total)
          assert.ok(actor.portraitFocus(new T.Vector3()).toArray().every(Number.isFinite))
        }
        assert.ok(levels[1] < levels[0])
        assert.equal(levels[0], levels[2])
        actor.dispose()
      }
  }
  console.log('Reptiles', max, tris)
  assert.ok(max <= 36 && tris <= 51000)
})

test('Les yeux de créatures générées après un changement de style retrouvent leur programme en quittant Abîme', () => {
  const actor = createCreature('quadruped', 320, {}, 'REP-104')
  const bound = binder({}, true)
  const originals = new Map()
  actor.group.traverse((node) => {
    if (!node.material || originals.has(node.material)) return
    const m = node.material
    const k = m.userData.rock
    if (!['cornea', 'halo', 'skin'].includes(k)) return
    originals.set(m, m.onBeforeCompile)
    bound.attach(m)
    const shader = {
      ...T.ShaderLib[k === 'skin' ? 'physical' : k === 'halo' ? 'sprite' : 'basic'],
      uniforms: {},
    }
    m.onBeforeCompile(shader)
    assert.match(shader.fragmentShader, k === 'halo' ? /diffuseColor.a\*=\.093/ : /#define ABYSS_SURFACE/)
    if (k === 'cornea') assert.match(shader.fragmentShader, /vaultReflection\(reflected\)/)
    if (k === 'skin') assert.match(shader.fragmentShader, /float marginal=/)
  })
  assert.equal(originals.size, 3)
  bound.release()
  for (const [material, fn] of originals) assert.equal(material.onBeforeCompile, fn)
  actor.dispose()
})
