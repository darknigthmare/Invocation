import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCreature } from './src/creatures.js'
import { Vector3 } from 'three'
import { weavers } from './src/weavers.js'
import { effigies } from './src/effigies.js'

for (const [family, rig, legs] of [
  ['ARA-101', 'arachnid', 8],
  ...Object.keys(weavers).map((id) => [id, 'arachnid', 8]),
  ...Object.keys(effigies).flatMap((id) => [2, 4].map((legs) => [id, 'articulated_object', legs])),
  ['JOK-2', 'articulated_object', 2],
]) {
  test(family + ' (' + legs + ') keeps its supporting feet planted through the turn', () => {
    let contacts = 0
    const pad = rig === 'arachnid' ? (family === 'ARA-101' ? 0.013 : 0.019) : 0.056
    const p = new Vector3()
    for (const scale_percent of [75, 150]) {
      const actor = createCreature(rig, 42, { scale_percent, legs }, family)
      const limbs = []
      actor.group.traverse((g) => {
        if (!g.isSkinnedMesh) return
        const [a, b, c] = g.skeleton.bones
        limbs.push({
          a,
          b,
          c,
          upper: a.position.distanceTo(b.position),
          lower: b.position.distanceTo(c.position),
          last: new Vector3(),
        })
      })
      assert.equal(limbs.length, legs)
      for (const room of ['hall', 'gallery']) {
        actor.group.scale.setScalar(room === 'gallery' ? Math.min(1, 103 / scale_percent) : 1)
        actor.enclose(room)
        for (let i = 0; i < 600; i++) {
          let grounded = 0
          actor.update(i / 60, 1 / 60, 'patrolling')
          actor.group.updateMatrixWorld(true)
          for (const limb of limbs) {
            const { a, b, c, upper, lower, last } = limb
            assert.ok(Math.abs(a.position.distanceTo(b.position) - upper) < 1e-6)
            assert.ok(Math.abs(b.position.distanceTo(c.position) - lower) < 1e-6)
            const planted = Math.abs(c.position.y - pad) < 1e-8
            if (planted) {
              grounded++
              p.setFromMatrixPosition(c.matrixWorld)
              if (i && limb.planted) {
                assert.ok(Math.hypot(last.x - p.x, last.z - p.z) < 1e-6)
                contacts++
              }
              last.copy(p)
            }
            limb.planted = planted
          }
          assert.ok(grounded >= legs / 2)
        }
      }
      actor.dispose()
    }
    assert.ok(contacts > legs * 1100)
  })
}
