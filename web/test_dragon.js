import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createCreature } from './src/creatures.js'

const ember = {
  head: 'horned',
  arms: 2,
  legs: 2,
  eyes: 4,
  tail: 'spined',
  wings: 4,
  surface: 'scaled',
  palette: 'ember',
  scale_percent: 100,
}
const jade = { ...ember, arms: 0, eyes: 2, tail: 'feathered', palette: 'verdigris' }
const dragon = (anatomy) => createCreature('flying', 3692444375, anatomy, 'REP-110')

function parts(actor, prefix) {
  const found = []
  actor.group.traverse((g) => {
    if (g.name.startsWith(prefix)) found.push(g)
  })
  return found
}

test('Only REP-110 uses the dragon model, including its resolved mutations', () => {
  const ordinary = createCreature('flying', 1, ember)
  assert.equal(ordinary.group.name, 'Creature:flying')
  assert.equal(parts(ordinary, 'Jaw').length, 0)
  ordinary.dispose()
  for (const anatomy of [ember, jade, { ...jade, head: 'avian', wings: 2, arms: 2 }]) {
    const actor = dragon(Object.freeze(anatomy))
    assert.equal(parts(actor, 'Wing:').length, anatomy.wings)
    assert.equal(parts(actor, 'Hindleg:').length, anatomy.legs)
    assert.equal(parts(actor, 'Foreleg:').length, anatomy.arms)
    assert.equal(parts(actor, 'Tail:').length, 7)
    assert.equal(parts(actor, 'Jaw').length, 1)
    // Each cornea has one local glow. The other glow is the crest.
    const head = actor.group.getObjectByName('Head')
    assert.equal(head.children.filter((g) => g.isSprite).length, anatomy.eyes + 1)
    actor.dispose()
  }
})

test('The jaw, neck, wings and tail respond without mutating placement or the saved anatomy', () => {
  const scene = new T.Scene()
  const actor = dragon(Object.freeze(ember))
  scene.add(actor.group)
  const pose = () => {
    actor.group.updateMatrixWorld(true)
    const result = {}
    for (const name of ['Head', 'Neck', 'Wing:upper:1', 'Wing:lower:1', 'Jaw', 'Tail:6'])
      result[name] = actor.group.getObjectByName(name).rotation.clone()
    return result
  }
  actor.resonance.value = 0.29
  const rest = pose()
  for (let i = 0; i < 60; i++) {
    actor.attention(1, 0.7, 'watch', 1)
    actor.update(i / 60, 1 / 60, 'feeding')
  }
  const moving = pose()
  assert.ok(moving.Head.y > 0.37 && moving.Neck.y > 0.07)
  for (const name of Object.keys(rest)) assert.ok(!moving[name].equals(rest[name]), name)
  assert.equal(actor.resonance.value, 0.29)
  assert.equal(actor.group.position.length(), 0)
  actor.group.traverse((g) => assert.ok(g.matrixWorld.elements.every(Number.isFinite)))
  actor.dispose()
  assert.equal(scene.children.length, 0)
})

test('Draconic shape scales uniformly with its genome and replays the same seeded pose', () => {
  const extent = (scale) => {
    const actor = dragon({ ...jade, scale_percent: scale })
    actor.update(0.5, 1, 'idle')
    const box = new T.Box3()
    actor.group.updateMatrixWorld(true)
    actor.group.traverse((g) => {
      if (!g.isMesh || g.material.transparent) return
      g.geometry.computeBoundingBox()
      box.union(g.geometry.boundingBox.clone().applyMatrix4(g.matrixWorld))
    })
    actor.dispose()
    return box.getSize(new T.Vector3())
  }
  const small = extent(75)
  const large = extent(150)
  assert.ok(small.y > 1.5 && small.x > 2.7 && small.z > 1)
  assert.ok(small.multiplyScalar(2).distanceTo(large) < 0.00001)
  assert.deepEqual(extent(150), large)
})
