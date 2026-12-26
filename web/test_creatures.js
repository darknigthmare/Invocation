import test from 'node:test'
import assert from 'node:assert/strict'
import { createCreature } from './src/creatures.js'

const rigs = [
  'biped',
  'quadruped',
  'floating',
  'flying',
  'arachnid',
  'serpentine',
  'amorphous',
  'articulated_object',
]

function animate(actor, x, y, mood, strength, frames = 60) {
  for (let i = 0; i < frames; i++) {
    actor.group.userData.attention(x, y, mood, strength)
    actor.update(i / 60, 1 / 60)
  }
  return actor.group.getObjectByName('Head').rotation.clone()
}

test('All eight rigs look left, right, up and down without moving their placement', () => {
  for (const rig of rigs) {
    const actor = createCreature(rig, 42, { scale_percent: 150, eyes: rig === 'floating' ? 0 : 2 })
    actor.group.position.set(1, 2, 3)
    const left = animate(actor, -1, 1, 'watch', 1)
    const right = animate(actor, 1, -1, 'watch', 1)
    assert.ok(left.y < -0.23 && right.y > 0.23, rig)
    assert.ok(left.x < -0.1 && right.x > 0.2, rig)
    assert.deepEqual(actor.group.position.toArray(), [1, 2, 3])
    actor.group.updateMatrixWorld(true)
    actor.group.traverse((part) => assert.ok(part.matrixWorld.elements.every(Number.isFinite)))
    actor.dispose()
  }
})

test('Cerberus follows a single target with all three heads and releases it', () => {
  const dog = createCreature('quadruped', 17)
  const sibling = createCreature('quadruped', 17)
  const heads = ['Head:-1', 'Head', 'Head:1'].map((name) => dog.group.getObjectByName(name))
  animate(dog, 1, 0, 'watch', 1)
  for (const head of heads) assert.ok(head.rotation.y > 0.38)
  animate(dog, -1, 0, 'watch', 1)
  for (const head of heads) assert.ok(head.rotation.y < -0.38)
  animate(dog, 0, 0, 'watch', 0, 180)
  for (let i = 0; i < 180; i++) sibling.update(i / 60, 1 / 60)
  for (const head of heads) {
    const other = sibling.group.getObjectByName(head.name)
    assert.ok(head.quaternion.angleTo(other.quaternion) < 0.001)
  }
  dog.dispose()
  sibling.dispose()
})

test('Acceptance nods and approaches, refusal shakes and withdraws', () => {
  const imp = createCreature('biped', 71)
  const head = imp.group.getObjectByName('Head')
  const chest = head.parent
  const yes = animate(imp, 0, 0, 'accept', 1, 18)
  const near = chest.parent.position.z
  const no = animate(imp, 0, 0, 'refuse', 1, 19)
  assert.ok(yes.x - no.x > 0.3)
  assert.ok(Math.abs(no.y - yes.y) > 0.2)
  assert.ok(near > 0 && chest.parent.position.z < 0)
  imp.dispose()
})
