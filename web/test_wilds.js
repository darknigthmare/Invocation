import test from 'node:test'
import assert from 'node:assert/strict'
import { repertoire, variation } from './anatomy-check.mjs'
import { wilds } from './src/undergrowth.js'

test('Le sous-bois comprend quinze espèces et cent trente-cinq réponses sonores', () => {
  repertoire(wilds, 'amorphous', 15)
})

test('Les racines et les lèvres accompagnent la tige avec ou sans yeux, bras ou vrille', () => {
  const { meshes, triangles, charts, poses } = variation(
    wilds,
    'amorphous',
    [
      [0, 0, 0, 'none', 'none', 75],
      [2, 2, 0, 'none', 'tendril', 100],
      [6, 4, 0, 'cluster', 'tendril', 150],
    ],
    (actor, anatomy, id, kind) => {
      const base = actor.group.getObjectByName('Trunk:' + kind)
      const head = actor.sockets.head[0].joint
      const lobe = actor.group.getObjectByName('Mouth lobe:1')
      const roots = actor.group.getObjectByName('Rhizomes')
      assert.ok(roots.parent === base, id)
      assert.ok(head.parent === base, id)
      assert.ok(actor.sockets.mouth[0].joint.parent === lobe.parent, id)
      let flex = false
      roots.traverse((m) => {
        if (m.morphTargetDictionary?.Current !== undefined) flex = true
      })
      assert.ok(flex, id)
      const aperture = new Set()
      for (let i = 0; i < 32; i++) {
        actor.update(i / 32, 0.032, 'feeding')
        aperture.add(lobe.rotation.x.toFixed(5))
      }
      assert.ok(aperture.size > 27, id)
    },
  )
  for (const id of [11, 12, 13, 14, 15]) assert.ok(charts.has(id), 'UV ' + id)
  console.log('Sous-bois', meshes, triangles)
  assert.equal(poses, 180)
  assert.ok(meshes <= 54 && triangles <= 62500)
})
