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

test('All four-room placements keep every shortest route and reject cuts', () => {
  const valid = (rooms) => {
    const slots = Object.values(rooms)
    if (new Set(slots).size !== 4) return false
    const seen = new Set([7])
    for (const i of seen) for (const j of exits[i]) if (slots.includes(j)) seen.add(j)
    return seen.size === 4
  }
  let plans = 0
  for (let store = 0; store < 9; store++)
    for (let dome = 0; dome < 9; dome++)
      for (let lab = 0; lab < 9; lab++) {
        const rooms = { gate: 7, store, dome, lab }
        if (connected([7, store, dome]))
          assert.equal(targets({ gate: 7, store, dome }, 'lab').includes(lab), valid(rooms))
        if (!valid(rooms)) continue
        plans++
        for (const at of Object.keys(rooms)) {
          for (const end of Object.keys(rooms)) {
            let from = at
            for (let limit = 3; from !== end; limit--) {
              assert.ok(limit > 0)
              const to = nextStep({ rooms, at: from }, end)
              assert.ok(exits[rooms[from]].includes(rooms[to]))
              from = to
            }
          }
          if (at === 'gate') continue
          const legal = targets(rooms, at)
          for (let i = 0; i < 9; i++) {
            const other = roomAt(rooms, i)
            const after = { ...rooms, [at]: i }
            if (other) after[other] = rooms[at]
            assert.equal(legal.includes(i), other !== 'gate' && other !== at && valid(after))
          }
        }
      }
  assert.equal(plans, 108)
})

test('Laboratory model has a separate powered rotor and releases its meshes', async () => {
  const { createWingModel } = await import('./src/wing-models.js')
  const model = createWingModel('lab')
  assert.equal(model.group.children.length, 2)
  const rotor = model.group.children[1]
  model.update(1, true, { power: true })
  assert.notEqual(rotor.rotation.z, 0)
  model.update(2, false, { power: true })
  assert.equal(rotor.rotation.z, 0)
  model.dispose()
  assert.equal(model.group.children.length, 0)
})
