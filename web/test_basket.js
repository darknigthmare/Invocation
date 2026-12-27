import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { basketState, basketHint, basketKey, soundPoint, stations } from './src/basket-rules.js'
import { detailCreatures } from './src/creature-detail.js'
import { createBasket } from './src/basket-view.js'
import { approach, deskFrame } from './src/basket-frame.js'

const world = () => ({
  plots: [null, null],
  entities: {
    a: { genome: { rig: 'biped', family: 'DLC08-A4', seed: '62' }, anatomy: {} },
    b: { genome: { rig: 'flying', family: 'CHI-2', seed: '45' }, anatomy: {} },
  },
  trail: { helpers: { a: 'Closed basket', b: null }, clean: [], rest: 0, echoes: {}, caught: [] },
})

test('Six positions, clockwise, each associated with its sound and a reachable landing', () => {
  assert.equal(stations.length, 6)
  for (let i = 0; i < 6; i++) {
    const [x, z] = stations[i]
    const [a, y, b] = approach(i)
    const [u, , v] = soundPoint(i)
    assert.equal(u, x)
    assert.equal(v, z)
    assert.ok(Math.hypot(a, b) > 0.98 && y > 0)
    assert.ok(Math.hypot(x - a, z - b) > 0.87)
    assert.ok(Math.abs(a * z - x * b) < 0.0001)
    const [nextX, nextZ] = stations[(i + 1) % 6]
    assert.ok(x * nextZ - z * nextX > 0)
  }
})

test('The current trail controls input, including a previous miss at index zero', () => {
  const s = world()
  assert.equal(basketState({}, 'b'), null)
  assert.ok(basketState(s).ready)
  assert.ok(basketState(s, 'a').blocked)
  s.basket = { serial: 2, outing: { uid: 'b', path: [0] } }
  s.trail.echoes = { 0: 2 }
  const m = basketState(s, 'a')
  assert.equal(m.uid, 'b')
  assert.match(basketHint(m, ['Encrier']), /deux pas/)
  assert.equal(m.site, 0)
  assert.equal(basketKey('Digit1', m), '')
  assert.equal(basketKey('Digit6', m), 'basket-search:5')
  assert.equal(basketKey('Digit0', m), '')
  s.trail.caught = [2, 3, 4]
  s.basket.outing.path.push(2, 3, 4)
  let done = basketState(s)
  assert.equal(basketKey('Digit1', done), 'basket-finish:gather')
  assert.equal(basketKey('Digit3', done), '')
  s.plots = [{ kind: 'star' }, { kind: 'star' }]
  s.trail.clean = ['Deck']
  done = basketState(s)
  assert.equal(basketKey('Digit2', done), '')
  assert.equal(basketKey('Digit3', done), 'basket-finish:wash')
  s.trail.blocked = 'Tired mascot'
  assert.equal(basketKey('Digit3', basketState(s)), '')
  s.basket.outing = null
  s.trail.rest = 6
  assert.equal(basketState(s).ready, false)
})
test('Hotspots lie inside the desktop at every tested aspect, with room for a thumb in portrait', () => {
  const camera = new T.PerspectiveCamera()
  for (const [w, h, top, bottom] of [
    [320, 688, 100, 161],
    [390, 844, 84, 120],
    [667, 320, 47, 82],
    [1120, 760, 82, 176],
    [1920, 1080, 110, 197],
  ]) {
    const f = deskFrame(camera, w / h, top / h, bottom / h)
    for (const [i, p] of f.entries()) {
      const [x, y] = p.label
      assert.ok(x * w >= 22 && (1 - x) * w >= 22 && y * h > top && (1 - y) * h > bottom)
      for (const q of f.slice(i + 1)) {
        const [a, b] = q.label
        assert.ok(Math.hypot((a - x) * w, (y - b) * h) >= 44, [w, h, i].join(' '))
      }
    }
  }
})
test('Two lighter geometry sets preserve chart boundaries. Photo mode restores the desk, and no move replays on resume.', () => {
  const stage = createBasket(),
    s = world()
  const pins = stage.resize(1.33, 0.115, 0.18)
  assert.deepEqual(stage.resize(1.33), pins)
  stage.sync(s, 'b', false, true)
  stage.update(0, 0.1, false, true)
  const actor = stage.scene.getObjectByName('Creature:CHI-2')
  assert.deepEqual(actor.position.toArray(), approach())
  const desk = stage.scene.getObjectByName('Writing desk')
  const levels = [],
    geometries = new Set()
  let retired = 0
  for (const [q, photo] of [
    [1, true],
    [0.75, false],
    [0.55, false],
    [0.55, true],
  ]) {
    detailCreatures(stage.scene, stage.camera, q, photo)
    let triangles = 0
    desk.traverse((node) => {
      if (!node.isMesh) return
      const g = node.geometry
      if (!geometries.has(g)) {
        geometries.add(g)
        g.addEventListener('dispose', () => retired++)
        for (const i of g.index?.array ?? []) assert.ok(i < g.attributes.position.count)
        for (const a of Object.values(g.attributes)) assert.ok(a.array.every(Number.isFinite))
      }
      triangles += ((g.index?.count ?? g.attributes.position.count) * (node.count ?? 1)) / 3
    })
    levels.push(triangles)
  }
  console.log('Writing desk triangles', levels)
  assert.equal(levels[0], levels[3])
  assert.ok(levels[1] < levels[0] && levels[1] > levels[2] && levels[2] < levels[0] * 0.6)
  s.basket = { serial: 1, outing: { uid: 'b', path: [] } }
  stage.sync(s, 'b')
  s.basket.outing.path.push(3)
  s.trail.caught = [3]
  stage.sync(s, 'b')
  const arch = stage.scene.getObjectByName('Willow')
  assert.ok(arch.rotation.x > -1)
  stage.update(0.139, 0.139, true, true)
  assert.ok(Math.abs(arch.rotation.x + Math.PI / 2) < 1e-6)
  assert.deepEqual(actor.position.toArray(), approach())
  stage.update(0.402, 0.263, true, true)
  assert.ok(actor.position.y > 1)
  stage.sync(s, 'b', true, true)
  stage.update(0.412, 0.01, true, true)
  const end = stage.scene.getObjectByName('Creature:CHI-2')
  assert.ok(end.position.distanceTo(new T.Vector3(...approach(3))) < 1e-6)
  stage.sync({ ...s, trail: undefined }, 'b')
  assert.equal(stage.scene.getObjectByName('Creature:CHI-2'), undefined)
  stage.dispose()
  assert.equal(geometries.size, retired)
})
