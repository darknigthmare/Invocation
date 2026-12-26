import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createMimic } from './src/mimic.js'

function pose(actor, t, dt, anger) {
  actor.update(t, dt, anger)
  actor.group.updateMatrixWorld(true)
  const matrices = []
  actor.group.traverse((o) => matrices.push(...o.matrixWorld.elements))
  return matrices
}

test('The apparition is reproducible and leaves the platform in charge of placement', () => {
  const seed = '18446744073709551615'
  const a = createMimic(seed),
    b = createMimic(seed),
    c = createMimic(0)
  const frozen = pose(a, 0, 0, 0)
  const active = pose(a, 4, 1 / 60, 0.4)
  assert.notDeepEqual(active, frozen)
  assert.deepEqual(active, pose(b, 4, 1 / 30, 0.4))
  assert.notDeepEqual(active, pose(c, 4, 1 / 60, 0.4))
  assert.deepEqual(frozen, pose(a, 0, 0, 0))
  const veil = (actor) =>
    actor.group.getObjectsByProperty('isMesh', true).find((o) => o.material.transparent).geometry.attributes
      .position.array
  assert.deepEqual(veil(a), veil(b))
  assert.notDeepEqual(veil(a), veil(c))
  a.group.position.set(-1.42, 0.2, 0.65)
  a.group.rotation.y = 0.35
  a.group.scale.setScalar(0.81)
  const hand = a.group.getObjectByName('Claws')
  const rest = hand.getWorldPosition(new T.Vector3())
  pose(a, 0, 0, 1)
  assert.ok(hand.getWorldPosition(new T.Vector3()).y > rest.y)
  assert.deepEqual(a.group.position.toArray(), [-1.42, 0.2, 0.65])
  assert.equal(a.group.rotation.y, 0.35)
  assert.equal(a.group.scale.x, 0.81)
  for (const actor of [a, b, c]) actor.dispose()
})

test('Ramified horns, reaching claws and the full wave of the veil fit inside the carriage', () => {
  const bay = new T.Box3(new T.Vector3(-1.05, 0.05, -0.86), new T.Vector3(1.05, 2.48, 0.86))
  const point = new T.Vector3()
  for (const seed of [0, 42, 4294967295]) {
    const actor = createMimic(seed)
    const envelope = new T.Box3()
    for (let i = 0; i < 24; i++) {
      pose(actor, i * 0.7, 1 / 60, (i % 3) * 0.5)
      actor.group.traverse((o) => {
        if (!o.isMesh) return
        const { position, mimicSurface } = o.geometry.attributes
        for (let j = 0; j < position.count; j++) {
          point.fromBufferAttribute(position, j).applyMatrix4(o.matrixWorld)
          // Allow the GPU to push a strand both ways. The only parent rotation
          // for strands is the mantle's yaw (at most .076 rad).
          const w = mimicSurface.getY(j)
          const x = 0.067 * w,
            y = 0.036 * w,
            z = 0.07 * w
          point.x -= x
          point.y -= y
          point.z -= z
          envelope.expandByPoint(point)
          point.x += 2 * x
          point.y += 2 * y
          point.z += 2 * z
          envelope.expandByPoint(point)
        }
      })
    }
    assert.ok(bay.containsBox(envelope), JSON.stringify(envelope))
    actor.dispose()
  }
})

test('The mimic batches each part, shares finishes and releases every GPU resource', () => {
  const actor = createMimic()
  const scene = new T.Scene()
  scene.add(actor.group)
  const meshes = actor.group.getObjectsByProperty('isMesh', true)
  const materials = new Set(meshes.map((o) => o.material))
  assert.ok(meshes.length > 0 && meshes.length <= 12)
  assert.ok(meshes.reduce((sum, o) => sum + o.geometry.index.count / 3, 0) < 60000)
  assert.equal(materials.size, 2)
  const releases = new Map()
  for (const item of [...materials, ...meshes.map((o) => o.geometry)]) {
    releases.set(item, 0)
    item.addEventListener('dispose', () => releases.set(item, releases.get(item) + 1))
  }
  pose(actor, 1, 1 / 60, 1)
  actor.dispose()
  assert.equal(scene.children.length, 0)
  for (const count of releases.values()) assert.equal(count, 1)
})
