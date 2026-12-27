import { execFileSync } from 'node:child_process'
import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { retortStage } from './src/retort-stage.js'
import {
  reading,
  nextStep,
  handles,
  actionFor,
  canLoad,
  preview,
  beginDrag,
  drag,
} from './src/retort-rules.js'
import { laboratory, noises } from './src/retort-sound.js'
const py = (code, input) =>
  JSON.parse(execFileSync(process.env.PYTHON || 'python', ['-B', '-c', code], { input }))
const { plans, recipes } = py(`
import server,json
import retort
print(json.dumps(dict(plans=retort.patterns(),recipes=server.catalog()['recipes'])))
`)
const key = 'morphogenic_gel'
const mix = recipes.find((r) => r.id === key)
const first = reading(mix, plans[key])
const solve = (v, command) => {
  const { move, part, amount } = command
  if (move === 'load') return { ...v, phase: 'pour' }
  const temp = preview(v, command)
  if (move === 'pour' && temp.fill.every((n) => n === 100)) temp.phase = 'work'
  if (move === 'tune') temp.gear = temp.gear.map((n) => (n + 8) % 8)
  if (move === 'release' || (move === 'join' && temp.gear[1] === 100)) {
    temp.gear = [temp.gear[0] + 1, 0]
  }
  if (move === 'draw') return { ...temp, phase: 'end' }
  const mock = { revision: v.revision + 1, products: {}, active: { [v.station]: temp } }
  return reading({ id: v.recipe, station: v.station }, plans[v.recipe], mock)
}
function sequence(row) {
  let v = reading(row, plans[row.id])
  const turns = []
  for (let i = 0; i < 15 && v.phase !== 'end'; i++) {
    const c = nextStep(v)
    const next = solve(v, c)
    turns.push([v, c, next])
    v = next
  }
  assert.equal(v.phase, 'end')
  return turns
}
test('The accessible route completes all 52 recipes in the real simulation and matches the quick bench', () => {
  const routes = recipes.map((r) => sequence(r).map(([v, c], revision) => actionFor({ ...v, revision }, c)))
  assert.equal(routes.length, 52)
  const total = py(
    `
from server import World
import json,sys,retort
count=0
for path in json.load(sys.stdin):
    key=path[0]["recipe"]
    w=World(retort.recipes()[key]["inputs"].copy())
    other=World(w.inventory.copy())
    other.transform(key,experimental=True)
    for act in path:
        retort.turn(w,key,act["revision"],act["move"],act.get("part"),act.get("amount"))
    assert not w.workbench["active"] and w.workbench["products"]=={key:1}
    assert w.inventory==other.inventory
    count+=1
print(count)
`,
    JSON.stringify(routes),
  )
  assert.equal(total, 52)
})
test('The assisted tuning sequence converges in at most three moves from every possible dial position', () => {
  const stations = recipes.filter((r) => r.station === 'resonator')
  let paths = 0
  for (const row of stations) {
    const base = reading(row, plans[row.id])
    for (let i = 0; i < 512; i++) {
      const gear = [i & 7, (i >> 3) & 7, i >> 6]
      let v = { ...base, gear, phase: 'work', fill: [100, 100] }
      for (let j = 0; j < 3; j++) {
        const c = nextStep(v)
        if (!c || c.move === 'draw') break
        assert.notEqual(c.amount, 0)
        v = solve(v, c)
      }
      assert.deepEqual(v.gear, v.target)
      paths++
    }
  }
  assert.equal(paths, 9728)
})
test('Liquid budget recognises exactly the clean part of a flask and refuses a missing solid', () => {
  const state = {
    inventory: { 'LIQ-001': 0, 'ORG-002': 1 },
    flask: { liquid: 'LIQ-001', poured: 27, left: 67, dropped: false },
    vials: { 'LIQ-001': 5 },
  }
  assert.equal(canLoad(first, state, true), false)
  state.vials['LIQ-001']++
  assert.equal(canLoad(first, state, true), true)
  assert.equal(canLoad(first, state), false)
  state.inventory['ORG-002'] = 0
  assert.equal(canLoad(first, state, true), false)
})
test('Drag unwrapping handles both directions, valve stops, each guide, pressure and tuning', () => {
  for (const k of [1, -1]) {
    const turn = beginDrag({ move: 'stir', amount: k * 360 }, { x: 0, y: 0 }, 60, 0, 100)
    for (let i = 1; i <= 128; i++) {
      const a = (i * k * Math.PI) / 64
      const value = drag(turn, 60 * Math.cos(a), 60 * Math.sin(a))
      if (i >= 2) assert.equal(value.amount, k * Math.round((i * 360) / 128))
    }
    assert.equal(drag(turn, 0, k * 64).amount, k * 360)
  }
  const pull = (move, part, x, y, amount = 100, start = 0) =>
    drag(beginDrag({ move, part, amount, start }, { x: 0, y: 0 }, 0, 0, 100), x, y)
  assert.equal(pull('pour', 0, 0, 11).amount, 11)
  assert.equal(pull('pour', 1, 0, 201, 23).amount, 23)
  assert.equal(pull('draw', 0, 120, 51).amount, 51)
  assert.equal(pull('tune', 2, -47, 0).amount, -2)
  assert.equal(pull('pump', null, 0, -12, 45, 43).amount, 31)
  for (const [part, x, y] of [
    [0, 0, 71],
    [1, -71, 0],
    [2, 0, -71],
    [3, 71, 0],
  ]) {
    assert.equal(pull('join', part, x, y).amount, 100)
    assert.equal(pull('join', part, -x, -y), null)
  }
})
test('Each mechanical gesture has a bounded, captioned effect with no invalid rates or stereo positions', () => {
  const events = new Set()
  function effect(t, len, x, y, gain, attack, pan) {
    assert.ok(
      t >= 0 &&
        t + len < 1.6 &&
        len > attack &&
        x > 0 &&
        y > 0 &&
        gain > 0 &&
        gain < 0.4 &&
        Math.abs(pan) < 0.9,
    )
  }
  const samples = recipes.flatMap(sequence)
  for (const [before, gesture, after] of [
    ...samples,
    [first, { move: 'return' }, first],
    [first, { move: 'siphon' }, { ...first, fill: [69, 0] }],
  ]) {
    let layers = 0
    function play(...args) {
      effect(...args)
      layers++
    }
    laboratory(play, play, gesture, after)
    assert.ok(layers >= 2 && layers <= 20)
    assert.ok(noises[gesture.move])
    events.add(gesture.move)
  }
  assert.equal(events.size, 10)
})
test('The controls project inside the scene at three sizes and keep the last released fluid level', () => {
  const stage = retortStage(
    null,
    () => {},
    () => new T.Texture(),
  )
  const rows = ['morphogenic_gel', 'infernal_ash', 'spectral_essence', 'ALC-8-1'].map((id) =>
    recipes.find((r) => r.id === id),
  )
  const cuve = stage.scene.getObjectByName('Cuve de verre')
  for (const row of rows) {
    for (const [v, c, after] of sequence(row)) {
      stage.place(v)
      stage.update(0.12, 0.55, 0)
      for (const [width, height] of [
        [390, 261],
        [1120, 755],
        [320, 179],
      ]) {
        stage.resize({ x: 0, y: 0, width, height }, width, height)
        for (const h of handles(v)) {
          const { x, y } = stage.anchor(h)
          assert.ok(x > 17 && x < width - 17 && y > 15 && y < height - 15, [h.move, x, y])
        }
      }
      if (c.move === 'pour') {
        const prior = cuve.material.uniforms.level.value
        stage.pull({ ...c, amount: 50 })
        stage.update(0.14, 0.55, 0)
        assert.ok(cuve.material.uniforms.level.value > prior)
        stage.pull(null)
        stage.update(0.16, 0.55, 0)
        assert.equal(cuve.material.uniforms.level.value, prior)
      }
      stage.place(after, c)
      for (let j = 0; j < 4; j++) stage.update(0.17 + j * 0.1, 0.55, 0.1)
      stage.update(2.1, 1, 0)
      if (after.phase === 'end') assert.equal(cuve.material.uniforms.level.value, 0)
    }
  }
  stage.dispose()
  assert.equal(stage.scene.children.length, 0)
})
