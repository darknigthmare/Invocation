import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { Scene, Vector3 } from 'three'
import { cargoModel } from './src/gantry-chest.js'
import { cargoMass, createDeck, launch } from './src/gantry-floor.js'

// Pull the very same plans the simulation accepts, independent of room order.
const py = (code, input) =>
  execFileSync(process.env.PYTHON || 'python', ['-B', '-c', code], {
    cwd: new URL('../prototype/', import.meta.url),
    input,
    maxBuffer: 16384 * 1024,
  })
const { plans, metrics } = JSON.parse(
  py(
    'from test_gantry import layouts,gantry,json;print(json.dumps(dict(metrics=gantry.METRICS,plans=list(layouts()))))',
  ),
)
const loads = [
  [{ quantity: 1 }, { quantity: 1 }],
  [{ quantity: 7 }, { quantity: 10 }, { quantity: 4 }],
]
const base = { gate: 7, dome: 3, store: 4 }

test('124 layouts, every real bridge in both directions. No blind passage between diagonal rooms', () => {
  let traversals = 0
  for (const plan of plans) {
    const deck = createDeck(plan, metrics)
    for (const id of deck.ids)
      for (const to of deck.ids) {
        const path = deck.itinerary(id, to)
        assert.ok(path.length > 0 && path.length <= 4)
        const point = { ...deck.centres[id] }
        for (const { x, z } of path.slice(1)) {
          assert.ok(Math.abs(Math.hypot(x - point.x, z - point.z) - deck.pitch) < 1e-8)
          const hit = deck.slide(point, x - point.x, z - point.z, deck.box)
          assert.equal(hit, 0)
          traversals++
          assert.ok(Math.hypot(x - point.x, z - point.z) < 1e-6)
        }
        assert.equal(deck.locate(point.x, point.z), to)
      }
  }
  assert.equal(plans.length, 124)
  const deck = createDeck(base, metrics)
  const point = { x: 0, z: 10 }
  assert.ok(deck.slide(point, -10, -10))
  assert.equal(deck.locate(point.x, point.z), 'gate')
  assert.equal(deck.locate(0, 5, deck.person, 'store'), 'store')
  assert.equal(deck.locate(NaN, 0), null)
  console.log(traversals, 'room transitions')
})
test('Drop, lob, rim collision, restitution and drag use fixed steps and respond to payload mass', () => {
  const deck = createDeck(base, metrics)
  const keeper = { x: 0, z: 9.11, yaw: 0, pitch: 0.16 }
  const start = deck.carry(keeper)
  const distances = []
  for (const orders of loads) {
    const poses = []
    for (const rate of [6, 25, 60, 144]) {
      const shot = launch(deck, start, keeper, orders, true)
      const effects = []
      let j = 0
      while (!shot.advance(1 / rate, (k) => effects.push(k))) assert.ok(j++ < 4 * rate)
      poses.push(deck.ground(shot.body))
      assert.ok(effects.includes('wood'))
      assert.equal(shot.body.y, 0)
      assert.ok(shot.advance(2, () => assert.fail()))
    }
    assert.ok(poses.every((p) => p.z === poses[0].z && p.turn === poses[0].turn))
    distances.push(keeper.z - poses[0].z / 1000)
  }
  assert.ok(distances[0] > distances[1] && cargoMass(loads[0]) < cargoMass(loads[1]))
  const aimed = { ...keeper, x: 1.55, yaw: -Math.PI * 0.5 }
  const shot = launch(deck, deck.carry(aimed), aimed, loads[0], true)
  const impacts = []
  assert.ok(shot.advance(3, (k, v) => impacts.push([k, v])))
  assert.equal(impacts[0][0], 'metal')
  assert.ok(impacts[0][1] > 0 && shot.body.x < deck.hall - deck.box)
  assert.equal(deck.ground(shot.body).room, 'gate')
})

test('All 124 floor plans retain the shipment, including corners, doors and half-bridge seams', () => {
  const check = []
  let count = 0
  for (const rooms of plans) {
    const deck = createDeck(rooms, metrics)
    const landings = []
    for (const id of deck.ids) {
      const { x, z } = deck.centres[id]
      for (const [u, v] of [
        [0, 0],
        [2.749, 2.749],
        [2.743, -2.61],
        [-2.23, -2.726],
        [1.178, -4.99],
        [-4.873, 1.176],
        [4.99, -1.167],
        [-1.169, 4.997],
      ]) {
        if (!deck.contains(id, x + u, z + v)) continue
        for (let i = 0; i < 8; i++) {
          const keeper = { x: x + u, z: z + v, pitch: ((i % 4) - 2) * 0.49, yaw: i * Math.PI * 0.25 }
          const held = deck.carry(keeper, 0.37)
          assert.ok(deck.locate(held.x, held.z, deck.box) && held.y >= 0.205)
          const shot = launch(deck, held, keeper, loads[i % 2], i !== 0)
          assert.ok(shot.advance(2.5))
          const pose = deck.ground(shot.body)
          assert.ok(pose.room === id || deck.links[id].includes(pose.room))
          landings.push(pose)
          count++
        }
      }
    }
    check.push([rooms, landings])
  }
  const n = py(
    `import json,sys,gantry
from types import SimpleNamespace
n=0
for rooms,poses in json.load(sys.stdin):
  w=SimpleNamespace(cargo=['A','B'],wing={'rooms':rooms})
  for p in poses:
    assert gantry.valid(w,p), (rooms,p)
    n+=1
print(n)`,
    JSON.stringify(check),
  )
  assert.equal(count, Number(n))
  console.log(count, 'cross-checked physical landings')
})

import { navigation, distance } from './src/gantry-walk.js'
test('Assisted carrying crosses only legal seams and resumes on the correct side at each acknowledgement', () => {
  let count = 0
  for (const rooms of plans) {
    const deck = createDeck(rooms, metrics)
    for (const start of deck.ids) {
      const state = { wing: { at: start, rooms, power: true }, cargo: ['a', 'b'] }
      const guide = navigation(deck, state, { x: 10, z: NaN, pitch: 1.55, yaw: 'no' })
      assert.equal(distance(guide.pose, deck.centres[start]), 0)
      function followTo(end, point = deck.centres[end]) {
        guide.follow(state)
        let ticks = 0
        while (guide.guided) {
          const result = guide.travel(state, 0, 0, ticks % 2 ? 0.067 : 0.283)
          if (result.pass) {
            assert.ok(deck.links[state.wing.at].includes(result.pass))
            state.wing.at = result.pass
            const resumed = navigation(deck, state, guide.pose)
            assert.ok(distance(resumed.pose, guide.pose) < 1e-6)
            count++
          }
          assert.ok(ticks++ < 211)
        }
        assert.equal(state.wing.at, end)
        assert.ok(distance(guide.pose, point) <= (state.crate ? 1.116 : 0.032))
      }
      followTo('store')
      state.wing.power = false
      followTo('gate')
      state.crate = {
        room: start,
        x: deck.centres[start].x * 1000 + 2269,
        z: deck.centres[start].z * 1000 - 2029,
        turn: 1140,
      }
      followTo(start, { x: state.crate.x * 0.001, z: state.crate.z * 0.001 })
      guide.follow(state)
      guide.travel(state, 1, 0, 0.142)
      assert.ok(!guide.guided)
    }
  }
  console.log(count, 'assisted seam crossings')
})
test('A crate resting on a bridge keeps a physical footprint. It does not trap a recovered player.', () => {
  const deck = createDeck(base, metrics)
  const state = {
    wing: { at: 'gate', rooms: base, power: true },
    cargo: ['q', 'v'],
    crate: { room: 'gate', x: 0, z: 7080, turn: 2731 },
  }
  const pose = { x: 0, z: 10, yaw: 0, pitch: 0 }
  const walk = navigation(deck, state, pose)
  for (let i = 0; i < 80; i++) walk.travel(state, 0, -1, 0.088, true)
  assert.ok(walk.pose.z >= 7.74 && walk.pose.z < 7.8)
  const under = navigation(deck, state, { ...pose, z: 7.08 })
  under.travel(state, 0, 1, 0.1)
  assert.ok(under.pose.z > 7.23)
  walk.follow(state)
  walk.travel(state, 0, 0, 0.2)
  assert.equal(walk.guided, false)
})

test('A closed or opening case clears the deck, fits the whole landing and releases every batch', () => {
  const parent = new Scene()
  const p = new Vector3()
  for (const lots of [2, 3]) {
    const chest = cargoModel(parent, lots)
    const gear = chest.frame.getObjectByName('Gauntlets')
    const dial = chest.frame.getObjectByName('Needle')
    const disposals = new Map()
    const watch = (asset) => {
      if (disposals.has(asset)) return
      disposals.set(asset, 0)
      asset.addEventListener('dispose', () => disposals.set(asset, disposals.get(asset) + 1))
    }
    chest.frame.traverse((o) => {
      if (o.isMesh) {
        watch(o.material)
        watch(o.geometry)
      }
    })
    const rest = { x: -10, y: 0, z: 10, yaw: 0.217 }
    for (let i = 0; i <= 24; i++) {
      const t = i / 24
      chest.update(rest, t, false, t, 0.523)
      parent.updateMatrixWorld(true)
      assert.equal(gear.visible, false)
      let radius = 0,
        sole = 1
      parent.traverseVisible((o) => {
        if (!o.isMesh) return
        const attr = o.geometry.getAttribute('position')
        for (let j = 0; j < attr.count; ++j) {
          p.fromBufferAttribute(attr, j).applyMatrix4(o.matrixWorld)
          radius = Math.max(radius, Math.hypot(p.x - rest.x, p.z - rest.z))
          sole = Math.min(sole, p.y)
        }
      })
      assert.ok(radius <= metrics.case / 1000 && radius > 0.38)
      assert.ok(sole >= 0 && sole < 0.01)
    }
    chest.update({ ...rest, y: 1 }, 0, true, 0, 0.704)
    assert.equal(gear.visible, true)
    assert.ok(Math.abs(dial.rotation.y + rest.yaw - 0.704) < 1e-8)
    chest.dispose()
    assert.equal(parent.children.length, 0)
    assert.ok(disposals.size >= 10)
    for (const n of disposals.values()) assert.equal(n, 1)
  }
})
