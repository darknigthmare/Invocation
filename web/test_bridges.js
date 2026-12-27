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

import { hint, inaccessible, passable } from './src/oaths.js'

test('West circle and east star have a reversible assignment for every five-light constellation', () => {
  for (const links of [
    [19, 7, 14, 28, 25],
    [13, 26, 21, 11, 22],
  ]) {
    for (let lit = 0; lit < 32; lit++) {
      const path = hint({ lit, links })
      assert.equal(
        path.reduce((state, key) => state ^ links[key], lit),
        31,
      )
      assert.equal(path.length, new Set(path).size)
      for (let i = 0; i < 5; i++) assert.ok(hint({ lit: lit ^ links[i], links }).length >= path.length - 1)
    }
  }
})

test('The oath closes the far shore to walking, assistance and a restored pose on the wrong side', () => {
  for (const side of [1, 2]) {
    const trip = { collected: [], fork: { side } }
    const done = inaccessible(trip, { open: true })
    assert.deepEqual(inaccessible(trip, { open: false }), [1, 2])
    assert.equal(route({ x: 0, z: 7 }, nodes, done).at(-1), nodes[side])
    for (const i of [1, 2]) {
      const { x, z } = nodes[i]
      for (let k = 0; k <= 100; k++) {
        const d = k / 100
        const a = x * d,
          b = -2 + (z + 2) * d
        assert.ok(canWalk(a, b))
        if (d >= 0.3) assert.equal(passable(a, b, trip.fork, true), i === side)
        if (d >= 0.3) assert.equal(passable(a, b, trip.fork, false), false)
        if (i === side) assert.equal(passable(a, b, trip.fork, true), true)
        assert.ok(passable(a, b, null, false))
      }
    }
    trip.collected = [side]
    assert.deepEqual(route(nodes[side], nodes, inaccessible(trip, { open: true })), [])
  }
})
