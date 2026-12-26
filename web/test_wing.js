import test from 'node:test'
import assert from 'node:assert/strict'
import { adjacent, roomAt, targets, nextStep, veinIndex } from './src/wing-plan.js'

// Independent reference grid. No horizontal wrap and no diagonal shortcuts.
const exits = [
  [1, 3],
  [0, 2, 4],
  [1, 5],
  [0, 4, 6],
  [1, 3, 5, 7],
  [2, 4, 8],
  [3, 7],
  [4, 6, 8],
  [5, 7],
]
function connected(cells) {
  if (new Set(cells).size !== 3) return false
  const found = new Set([7])
  for (const i of found) for (const j of exits[i]) if (cells.includes(j)) found.add(j)
  return found.size === 3
}

test('A walkway only links neighbouring slots', () => {
  for (let a = 0; a < 9; ++a) for (let b = 0; b < 9; ++b) assert.equal(adjacent(a, b), exits[a].includes(b))
})

test('All valid placements offer exactly the safe destinations and a way home', () => {
  for (let dome = 0; dome < 9; ++dome)
    for (let store = 0; store < 9; ++store) {
      if (!connected([7, dome, store])) continue
      const rooms = { gate: 7, dome, store }
      assert.deepEqual(targets(rooms, 'gate'), [])
      for (const id of ['store', 'dome']) {
        const other = id === 'store' ? dome : store
        const valid = Array.from({ length: 9 }, (_, i) => i).filter(
          (i) => i !== rooms[id] && (i === other || connected([7, other, i])),
        )
        assert.deepEqual(targets(rooms, id), valid)
      }
      for (const at of Object.keys(rooms)) {
        assert.equal(roomAt(rooms, rooms[at]), at)
        for (const end of Object.keys(rooms)) {
          const first = nextStep({ rooms, at }, end)
          if (at === end) assert.equal(first, null)
          else {
            assert.ok(exits[rooms[at]].includes(rooms[first]))
            if (first !== end) assert.equal(nextStep({ rooms, at: first }, end), end)
          }
        }
      }
    }
})

test('The highlighted mineral follows the cycle defined by the game', () => {
  const rules = { veins: [8, 1, 6] }
  assert.deepEqual(
    [0, 1, 2, 3, 4].map((harvests) => veinIndex({ harvests }, rules)),
    [8, 1, 6, 8, 1],
  )
})
