import { test } from 'node:test'
import assert from 'node:assert/strict'
import { canWalk, route, islands } from './src/bridges.js'

const nodes = islands.slice(1).map(([x, z]) => ({ x, z }))

test('Assisted routes remain on the walkable surface after a detour', () => {
  let count = 0
  for (let x = -12; x <= 12; x += 0.25)
    for (let z = -11; z <= 10; z += 0.25) {
      if (!canWalk(x, z)) continue
      for (let i = 0; i < 3; i++) {
        const path = route(
          { x, z },
          nodes,
          [0, 1, 2].filter((j) => j !== i),
        )
        assert.equal(path.at(-1), nodes[i])
        let p = { x, z }
        for (const q of path) {
          for (let step = 0; step < 100; step++) {
            const a = p.x + ((q.x - p.x) * step) / 100,
              b = p.z + ((q.z - p.z) * step) / 100
            assert.ok(canWalk(a, b), `Gap from ${x},${z} near ${a},${b}`)
          }
          p = q
        }
        count++
      }
    }
  assert.ok(count > 5000)
})

test('Empty manifest, shuffled pickups and completed expeditions', () => {
  const origin = { x: 0, z: 7 }
  assert.deepEqual(route(origin, nodes, []), [nodes[0]])
  assert.deepEqual(route(origin, nodes, [2, 0]), [nodes[0], nodes[1]])
  assert.deepEqual(route(origin, nodes, [0, 1, 2]), [])
  assert.equal(canWalk(4, 4), false)
})
