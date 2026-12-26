import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createCreature } from './src/creatures.js'

function butterfly(overrides = {}, seed = 42) {
  const anatomy = Object.freeze({
    wings: 4,
    legs: 2,
    arms: 2,
    eyes: 2,
    head: 'smooth',
    surface: 'crystal',
    palette: 'verdigris',
    scale_percent: 100,
    tail: 'feathered',
    ...overrides,
  })
  return createCreature('flying', seed, anatomy, 'INS-105')
}
const part = (actor, name) => actor.group.getObjectByName(name)
const wing = (actor, s = 1) => part(actor, 'Forewing:' + s).getObjectByName('Scales')
function uniforms(actor) {
  const shader = { ...T.ShaderLib.standard, uniforms: {} }
  wing(actor).material.onBeforeCompile(shader)
  return shader.uniforms
}
const ribbon = (actor, s = 1) => part(actor, 'Train:' + s).geometry.attributes.position

test('INS-105 has paired forewings, hindwings, ocelli, antennae and independent scales', () => {
  const ordinary = createCreature('flying', 42, {}, 'INS-104')
  assert.equal(part(ordinary, 'Butterfly'), undefined)
  ordinary.dispose()
  const colors = new Set()
  for (const [seal, palette] of ['verdigris', 'ember', 'violet'].entries()) {
    const actor = butterfly({ palette })
    assert.equal(actor.group.name, 'Creature:INS-105')
    const shader = uniforms(actor)
    colors.add(shader.tint.value.getHex())
    assert.equal(shader.seal.value, seal)
    assert.equal(shader.resonance, actor.resonance)
    for (const s of [-1, 1]) {
      assert.equal(part(actor, 'Train:' + s).parent, part(actor, 'Hindwing:' + s))
      assert.equal(part(actor, 'Antenna:' + s).parent, part(actor, 'Head'))
      assert.ok(part(actor, 'Arm:' + s) && part(actor, 'Leg:' + s))
      assert.equal(wing(actor, s).geometry.morphAttributes.normal.length, 2)
      assert.equal(
        wing(actor, s).geometry.attributes.wing.count,
        wing(actor, s).geometry.attributes.position.count,
      )
    }
    actor.dispose()
  }
  assert.equal(colors.size, 3)
})

test('Stationary portraits reproduce the same ribbon, seed and wing pose without drift', () => {
  const first = butterfly()
  const twin = butterfly()
  const other = butterfly({}, 43)
  const train = ribbon(first).array.slice()
  const pose = wing(first).morphTargetInfluences.slice()
  assert.deepEqual(train, ribbon(twin).array)
  assert.equal(uniforms(first).seed.value, uniforms(twin).seed.value)
  assert.notEqual(uniforms(first).seed.value, uniforms(other).seed.value)
  first.update(0.7, 0.1, 'idle')
  assert.notDeepEqual(train, ribbon(first).array)
  assert.notDeepEqual(pose, wing(first).morphTargetInfluences)
  first.update(0, 0, 'idle')
  assert.deepEqual(train, ribbon(first).array)
  assert.deepEqual(pose, wing(first).morphTargetInfluences)
  for (const a of [first, twin, other]) a.dispose()
})

test('Hinges mirror one another, the ribbons keep their length and the wings fold for sleep', () => {
  const actor = butterfly()
  const g = part(actor, 'Forewing:1')
  let span = 0
  const point = new T.Vector3(),
    prev = new T.Vector3()
  for (let n = 0; n < 18; n++) {
    actor.update(0.097 * n, 0.097, 'idle')
    actor.group.updateMatrixWorld(true)
    assert.equal(g.rotation.y, -part(actor, 'Forewing:-1').rotation.y)
    const size = new T.Box3().setFromObject(part(actor, 'Butterfly'), true).getSize(new T.Vector3())
    span = Math.max(span, size.x)
    for (const side of [-1, 1]) {
      const pos = ribbon(actor, side),
        uv = part(actor, 'Train:' + side).geometry.attributes.uv
      const row = Array.from(uv.array).findIndex((v, i) => i % 2 === 1 && v > 0) >> 1
      let len = 0
      for (let i = (row - 1) / 2; i < pos.count; i += row) {
        point.fromBufferAttribute(pos, i)
        if (i >= row) len += prev.distanceTo(point)
        prev.copy(point)
      }
      assert.ok(Math.abs(len - 0.654) < 1e-5)
      assert.ok(point.distanceTo(part(actor, 'Pendant:' + side).position) < 0.014)
    }
  }
  assert.ok(span > 3.1 && span < 3.65)
  actor.update(2, 1.3, 'sleeping')
  assert.ok(g.rotation.y > 0.95)
  actor.dispose()
})

test('Feeding and attention move the face and forelegs without moving the habitat anchor', () => {
  const actor = butterfly()
  const home = new T.Vector3(1, 0.7, 0.5)
  actor.group.position.copy(home)
  actor.resonance.value = 0.42
  const head = part(actor, 'Head')
  actor.attention(-1, -0.5, 'watch')
  actor.update(0.7, 1, 'idle')
  const left = head.rotation.y,
    hand = part(actor, 'Arm:1').rotation.clone()
  actor.attention(1, 0.5, 'watch')
  actor.update(1.7, 1, 'feeding')
  assert.ok(head.rotation.y > left)
  assert.notDeepEqual(hand, part(actor, 'Arm:1').rotation)
  assert.ok(head.getObjectByProperty('isPoints', true).visible)
  for (const state of [
    'resting',
    'sleeping',
    'playing',
    'exploring',
    'patrolling',
    'feeding',
    'friendly',
    'escaped',
    'hiding',
    'hungry',
    'bored',
  ]) {
    actor.update(3.21, 0.38, state)
    assert.deepEqual(actor.group.position, home)
    assert.equal(actor.resonance.value, 0.42)
    actor.group.updateMatrixWorld(true)
    actor.group.traverse((g) => assert.ok(g.matrixWorld.elements.every(Number.isFinite)))
  }
  actor.dispose()
})

test('Inherited flying anatomy retains beak, horns, eye count, missing limbs and body scale', () => {
  const horned = butterfly({ wings: 2, arms: 0, eyes: 4, head: 'horned', tail: 'spined', palette: 'ash' })
  const avian = butterfly({ head: 'avian', palette: 'ivory', scale_percent: 150 })
  assert.ok(part(avian, 'Beak'))
  assert.ok(!part(horned, 'Beak'))
  assert.equal(part(avian, 'Butterfly').parent.scale.x, 1.5)
  for (const s of [-1, 1]) {
    assert.ok(part(horned, 'Horn:' + s))
    assert.ok(!part(horned, 'Hindwing:' + s))
    assert.ok(!part(horned, 'Arm:' + s))
    assert.ok(!part(horned, 'Train:' + s))
    assert.ok(part(horned, 'Leg:' + s))
  }
  assert.equal(part(horned, 'Head').children.filter((o) => o.isSprite).length, 5)
  assert.equal(part(avian, 'Head').children.filter((o) => o.isSprite).length, 3)
  assert.equal(part(horned, 'Abdomen:6').parent.name, 'Abdomen:5')
  avian.dispose()
  horned.dispose()
})

test('A complete butterfly stays within its mesh budget and releases shared finishes once', () => {
  const scene = new T.Scene()
  const actor = butterfly()
  scene.add(actor.group)
  const disposed = new Map()
  let triangles = 0,
    objects = 0
  actor.group.traverse((o) => {
    if (!o.isMesh && !o.isPoints && !o.isSprite) return
    objects++
    if (o.isMesh) triangles += o.geometry.index.count / 3
    for (const asset of [o.isSprite ? null : o.geometry, o.material, o.material.map, o.material.bumpMap]) {
      if (!asset || disposed.has(asset)) continue
      disposed.set(asset, 0)
      asset.addEventListener('dispose', () => disposed.set(asset, disposed.get(asset) + 1))
    }
  })
  assert.ok(triangles < 48000 && objects < 54)
  actor.dispose()
  assert.deepEqual(scene.children, [])
  for (const count of disposed.values()) assert.equal(count, 1)
})
