import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createCreature } from './src/creatures.js'

function ray(overrides = {}, seed = 42) {
  const anatomy = Object.freeze({
    head: 'hooded',
    tail: 'long',
    eyes: 2,
    arms: 0,
    legs: 0,
    surface: 'spectral',
    palette: 'verdigris',
    scale_percent: 100,
    ...overrides,
  })
  return createCreature('serpentine', seed, anatomy, 'AQU-105')
}

const part = (actor, name) => actor.group.getObjectByName(name)
const disc = (actor) => part(actor, 'Disc').geometry.attributes.position

test('AQU-105 has its own anatomy, including both seals and the contaminated tail', () => {
  const ordinary = createCreature('serpentine', 42, {}, 'AQU-104')
  assert.equal(part(ordinary, 'Disc'), undefined)
  ordinary.dispose()
  for (const palette of ['verdigris', 'ember', 'violet']) {
    const clean = ray({ palette })
    const changed = ray({ eyes: 4, tail: 'spined', palette, scale_percent: 125 })
    for (const [actor, count] of [
      [clean, 2],
      [changed, 4],
    ]) {
      assert.equal(actor.group.name, 'Creature:AQU-105')
      assert.equal(part(actor, 'Head').children.filter((o) => o.isSprite).length, count + 1)
      assert.equal(part(actor, 'Caudal:8').parent.name, 'Caudal:7')
      assert.ok(part(actor, 'Lobe:-1') && part(actor, 'Lobe:1'))
    }
    function keelVertices(actor) {
      return part(actor, 'Caudal:2')
        .children.filter((g) => g.isMesh)
        .reduce((sum, g) => sum + g.geometry.attributes.position.count, 0)
    }
    assert.ok(keelVertices(changed) > keelVertices(clean))
    const span = (actor) => {
      actor.group.updateMatrixWorld(true)
      return new T.Box3().setFromObject(part(actor, 'Disc'), true).getSize(new T.Vector3()).x
    }
    assert.ok(span(clean) > 3.4 && span(clean) < 3.7)
    // Hold the exact anatomy and swim phase fixed to isolate body scale.
    const large = ray({ palette, scale_percent: 125 })
    assert.ok(Math.abs(span(large) - span(clean) * 1.25) < 0.00001)
    large.dispose()
    clean.dispose()
    changed.dispose()
  }
})

test('The pectoral wave bends both sides of the disc together and keeps each section closed', () => {
  const actor = ray()
  const geom = part(actor, 'Disc').geometry
  const read = (i) => new T.Vector3().fromBufferAttribute(disc(actor), i)
  const row = Array.from(geom.attributes.uv.array).findIndex((u, i) => i % 2 === 0 && u > 0) / 2
  const last = disc(actor).count - row
  const rest = read(last)
  const uv = geom.attributes.uv.array.slice()
  const head = part(actor, 'Head').rotation.clone()
  const fin = part(actor, 'Caudal:6').rotation.clone()
  actor.attention(0.9, 0.55, 'watch', 1)
  actor.update(1.13, 1, 'feeding')
  assert.ok(rest.distanceTo(read(last)) > 0.4)
  assert.notDeepEqual(head, part(actor, 'Head').rotation)
  assert.notDeepEqual(fin, part(actor, 'Caudal:6').rotation)
  assert.deepEqual(geom.attributes.uv.array, uv)
  for (let i = 0; i < row; i++) {
    assert.ok(read(i).distanceTo(read(0)) < 0.00001)
    assert.ok(read(last + i).distanceTo(read(last)) < 0.00001)
  }
  for (let i = 0; i < last; i += row) {
    const l = read(i),
      r = read(last - i)
    assert.ok(l.distanceTo(r.setX(-r.x)) < 0.00001)
    assert.ok(l.distanceTo(read(i + row)) < 0.18)
  }
  for (const a of ['position', 'normal']) assert.ok(geom.attributes[a].array.every(Number.isFinite))
  actor.dispose()
})

test('A still portrait is deterministic, and the moving rig preserves placement and projection', () => {
  const actor = ray({ palette: 'violet', eyes: 4 })
  const staticPose = disc(actor).array.slice()
  actor.update(0, 0, 'idle')
  assert.deepEqual(disc(actor).array, staticPose)
  const home = new T.Vector3(1, 0.7, 0.5)
  actor.group.position.copy(home)
  actor.resonance.value = 0.29
  for (const state of [
    'idle',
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
    actor.update(0.47, 0.32, state)
    assert.deepEqual(actor.group.position, home)
    assert.equal(actor.resonance.value, 0.29)
    actor.group.updateMatrixWorld(true)
    actor.group.traverse((g) => assert.ok(g.matrixWorld.elements.every(Number.isFinite)))
  }
  const replica = ray({ palette: 'violet', eyes: 4 })
  assert.deepEqual(disc(replica).array, staticPose)
  actor.dispose()
  replica.dispose()
})

test('Shared finishes, swimming disc and buffers are released on removal', () => {
  const scene = new T.Scene()
  const actor = ray({ eyes: 4, tail: 'spined' })
  scene.add(actor.group)
  const disposed = new Map()
  let triangles = 0
  actor.group.traverse((o) => {
    if (!o.isMesh && !o.isPoints && !o.isSprite) return
    if (o.isMesh) triangles += o.geometry.index.count / 3
    for (const asset of [o.isSprite ? null : o.geometry, o.material, o.material.map, o.material.bumpMap]) {
      if (!asset || disposed.has(asset)) continue
      disposed.set(asset, 0)
      asset.addEventListener('dispose', () => disposed.set(asset, disposed.get(asset) + 1))
    }
  })
  assert.ok(triangles < 60000)
  actor.dispose()
  assert.deepEqual(scene.children, [])
  for (const count of disposed.values()) assert.equal(count, 1)
})

test('Serpentine mutations keep distinct heads, forefins and an animated gaze', () => {
  const trident = ray({ arms: 2, head: 'triple' })
  const snouted = ray({ head: 'reptilian' })
  assert.ok(part(snouted, 'Rostrum'))
  assert.ok(!part(trident, 'Rostrum'))
  for (const side of [-1, 1]) {
    const head = part(trident, 'Head:' + side)
    const limb = part(trident, 'Forefin:' + side)
    assert.ok(head && limb)
    trident.attention(-1, -0.5, 'watch')
    trident.update(1, 1, 'idle')
    const left = head.rotation.y,
      fold = limb.rotation.z
    trident.attention(1, 0.5, 'watch')
    trident.update(2, 1, 'feeding')
    assert.ok(head.rotation.y > left)
    assert.notEqual(fold, limb.rotation.z)
    assert.ok(!part(snouted, 'Head:' + side))
  }
  snouted.dispose()
  trident.dispose()
})
