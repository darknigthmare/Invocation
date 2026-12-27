import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import * as T from 'three'
import { armatureStage, spring } from './src/turbine-stage.js'
import {
  values,
  rack,
  points,
  centre,
  side,
  contact,
  rotation,
  instruction,
  holder,
  trace,
  grab,
  travel,
  outcome,
} from './src/turbine-rules.js'

const { profiles, parts, signatures } = JSON.parse(
  execFileSync(
    'python',
    [
      '-B',
      '-c',
      `
import json
from itertools import permutations, product
from armature import rules, connected
s=rules()
codes=[]
for family, motors in s['profiles'].items():
    for motor in range(3):
        data=[]
        for seats in permutations(range(4)):
            for angles in product(range(4),repeat=4):
                data.append(str(connected(dict(family=family,motor=motor,seats=seats,turns=angles))))
        codes.append(''.join(data))
print(json.dumps(dict(**s,signatures=codes)))
`,
    ],
    { cwd: new URL('../prototype/', import.meta.url), encoding: 'utf8' },
  ),
)

function* perms(a) {
  if (!a.length) yield []
  for (const x of a) for (const row of perms(a.filter((y) => y !== x))) yield [x, ...row]
}
function empty(family, motor) {
  return { family, motor, seats: [null, null, null, null], turns: profiles[family][motor].start.slice() }
}
test('276,480 closed and partial circuits predict the same first break as the simulation', () => {
  let n = 0
  for (const [family, motors] of Object.entries(profiles))
    for (const [motor, plan] of motors.entries()) {
      const b = empty(family, motor)
      const p0 = plan.order[0]
      assert.match(instruction(b, plan, parts), new RegExp('^' + parts[p0]))
      let bits = ''
      for (const seats of perms(values))
        for (let k = 0; k < 256; k++) {
          b.seats = seats
          b.turns = values.map((i) => (k >> (2 * (3 - i))) & 3)
          bits += trace(b, plan).length
        }
      assert.equal(bits, signatures[n++])
      assert.equal(bits.split('4').length, 2)
      for (let j = 0; j < 4; j++) {
        const part = plan.order[j]
        const { seat, angle, turn } = holder(b, part, plan)
        if (j < 3)
          assert.deepEqual(
            contact(points[seat], angle + turn, side),
            contact(points[plan.path[j + 1]], plan.inlets[j + 1], side),
          )
        b.turns[part] = angle
        b.seats[seat] = part
      }
      assert.match(instruction(b, plan, parts, true), /^Circuit fermé/)
    }
  assert.equal(n, 45)
})

test('All racks support tap, drop and crossed arcs. The centre, dead zone and cancellation never turn a wheel', () => {
  const b = empty('CYB-1', 0)
  assert.equal(grab([0, 0], b, 0), null)
  assert.equal(grab([NaN, 2], b, 0), null)
  for (const p of values) {
    for (const slot of values) {
      const start = grab(rack[p], b, 0)
      assert.deepEqual(outcome(start), ['pick', p])
      assert.deepEqual(outcome(grab(points[slot], b, p)), ['seat', p, slot])
      assert.deepEqual(outcome(travel(start, points[slot])), ['seat', p, slot])
      assert.equal(outcome(travel(start, [0, 0])), null)
      const board = structuredClone(b)
      board.seats[slot] = p
      assert.equal(grab(rack[p], board, 0), null)
      const moved = travel(grab(points[slot], board, p), rack[p])
      assert.deepEqual(outcome(moved), ['seat', p, -1])
      const [x, y] = points[slot]
      for (const theta of [-3.1, -0.002, 1.51, 2.371, 3.141]) {
        for (let turns = -5; turns <= 5; turns++) {
          const xy = (j) => [
            x + 0.51 * Math.cos(theta - (Math.PI * turns * j) / 48),
            y + 0.51 * Math.sin(theta - (Math.PI * turns * j) / 48),
          ]
          let hand = grab(xy(0), board, p)
          assert.equal(hand.key, 'spin')
          assert.equal(outcome(travel(hand, points[slot])), null)
          for (let j = 1; j <= 24; j++) hand = travel(hand, xy(j))
          const t = rotation(turns + 2) - 2
          assert.deepEqual(outcome(hand), !turns ? ['pick', p] : t ? ['turn', p, t] : null)
        }
      }
    }
  }
  assert.equal(spring(0), 0)
  assert.equal(spring(10), 1)
  assert.ok(spring(0.18) > 1 && spring(0.18) < 1.07)
})

function withDesk(fn) {
  const stage = armatureStage(null, () => {})
  try {
    fn(stage)
  } finally {
    stage.dispose()
  }
}
test('Hit targets agree with their projected positions through asymmetric insets, F8 and resizing', () =>
  withDesk((desk) => {
    for (const [w, h, x, y, width, height] of [
      [320, 720, 8, 47, 304, 230],
      [390, 844, 15, 46, 360, 318],
      [667, 320, 0, 40, 412, 230],
      [1440, 940, 22, 64, 1048, 810],
      [1120, 749, 0, 0, 1120, 749],
    ]) {
      desk.resize({ x, y, width, height }, w, h)
      for (const [u, v] of [...rack, ...points]) {
        const [px, py] = desk.screen(u, v)
        assert.ok(px >= x + 20 && px <= x + width - 20 && py >= y + 20 && py <= y + height - 20)
        const actual = desk.local(px, py)
        assert.ok(Math.hypot(u - actual[0], v - actual[1]) < 1e-8)
      }
      const p = new T.Vector3(0, centre, 0.246).project(desk.picture)
      assert.ok(Math.hypot(p.x, p.y) < 1e-10)
    }
  }))

test('Swaps and returns clear all four gears even when the pointer drops across the board', () =>
  withDesk((desk) => {
    const family = 'CYB-1',
      motor = 1
    const plan = profiles[family][motor]
    const roots = values.map((p) => desk.scene.getObjectByName('Module:' + p))
    function set(board, action) {
      desk.place({ board, plan, preview: false, selected: 0 }, action)
    }
    let shots = 0
    const point = new T.Vector3(),
      matrix = new T.Matrix4(),
      inverse = new T.Matrix4()
    function bounds(root) {
      root.updateWorldMatrix(true, true)
      inverse.copy(root.matrixWorld).invert()
      root.traverse((n) => {
        if (!n.isMesh) return
        matrix.multiplyMatrices(inverse, n.matrixWorld)
        const pos = n.geometry.attributes.position
        for (let i = 0; i < pos.count; i++) {
          point.fromBufferAttribute(pos, i).applyMatrix4(matrix)
          assert.ok(Math.hypot(point.x, point.y) < 0.59)
          assert.ok(point.z > -0.18 && point.z < 0.32)
        }
      })
    }
    function clear() {
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < i; j++) {
          const a = roots[i].position,
            b = roots[j].position
          assert.ok(
            Math.abs(a.z - b.z) > 0.5 || Math.hypot(a.x - b.x, a.y - b.y) > 1.18,
            'overlapping gears',
          )
        }
      shots++
    }
    function transition(before, after, moving = undefined) {
      set(before)
      desk.update(0, 1, 0)
      if (moving !== undefined) {
        const x = after.seats.indexOf(moving)
        desk.drag(travel(grab(rack[moving], before, moving), points[x]))
        desk.update(0.01, 1, 0.01)
        clear()
      }
      set(after, 'seat')
      for (let i = 1; i <= 49; i++) {
        desk.update(i / 120, 1, 1 / 120)
        clear()
      }
      for (let k = 0; k < 4; k++) {
        const index = after.seats.indexOf(k)
        const [x, y] = index < 0 ? rack[k] : points[index]
        const p = roots[k].position
        assert.ok(Math.hypot(p.x - x, p.y - y - centre) < 1e-8)
      }
    }
    set(empty(family, motor))
    for (const t of [0, 0.17, 0.22, 0.33, 0.41, 0.55, 0.72, 0.81, 0.97, 1.3, 1.521]) {
      desk.update(t, 1, 0.01)
      roots.forEach(bounds)
    }
    for (const seats of perms(values)) {
      const board = { ...empty(family, motor), seats }
      for (const i of values) {
        const loose = structuredClone(board)
        loose.seats[i] = null
        transition(board, loose)
        for (const j of values) {
          const occupied = structuredClone(board)
          ;[occupied.seats[i], occupied.seats[j]] = [occupied.seats[j], occupied.seats[i]]
          if (i !== j) transition(board, occupied)
          const target = structuredClone(loose)
          target.seats[j] = seats[i]
          transition(loose, target, seats[i])
        }
      }
    }
    assert.equal(shots, 38016)
  }))
