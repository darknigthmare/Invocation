import test from 'node:test'
import assert from 'node:assert/strict'
import { Group } from 'three'
import { wheelSpray } from './src/spray.js'
import { createTide } from './src/tide-view.js'
import { tideDraft } from './src/tide-rules.js'

function fixture() {
  const root = new Group()
  const emitter = wheelSpray(root)
  const [mesh] = root.children
  const launch = mesh.geometry.getAttribute('launch')
  return { emitter, mesh, launch }
}

test('Wet teeth release drops at the same points along a slow drag across frame rates', () => {
  function drag(fps) {
    const { emitter, mesh, launch } = fixture()
    // At 120 Hz, most frames have no emission at all.
    for (let i = 0; i < fps; i++) emitter.update((i * 3.14) / fps, ((i + 1) * 3.14) / fps, 1 / fps, 70)
    assert.equal(mesh.geometry.instanceCount, 31 * 3)
    assert.equal(launch.meshPerAttribute, 3)
    assert.ok(launch.getY(0) > 0)
    assert.ok(Math.abs(launch.getW(0) - 0.7) < 1e-6)
    return launch.array
  }
  assert.deepEqual(drag(120), drag(20))
})

test('A reversing wheel keeps existing drops and launches the next group backwards', () => {
  const { emitter, launch } = fixture()
  emitter.update(0, 0.2, 0.05, 30)
  emitter.update(0.2, 0, 0.05, 70)
  assert.ok(launch.getY(0) > 0 && launch.getY(2) < 0)
  assert.ok(launch.getZ(0) < launch.getZ(2))
  assert.ok(launch.getW(0) < launch.getW(2))
})

test('Rapid turns share one bounded batch which stops drawing after the final drop', () => {
  const { emitter, mesh, launch } = fixture()
  const data = launch.array
  assert.equal(mesh.visible, false)
  for (let i = 0; i < 100; i++) emitter.update(i, i + 1, 0.05, 50)
  assert.equal(mesh.visible, true)
  assert.ok(mesh.geometry.isInstancedBufferGeometry)
  assert.equal(mesh.geometry.instanceCount, 180)
  assert.equal(launch.array, data)
  assert.ok(data.every(Number.isFinite))
  const uploads = launch.version
  for (let i = 0; i < 12; i++) emitter.update(100, 100, 0.05, 50)
  assert.equal(launch.version, uploads)
  assert.equal(mesh.visible, false)
  assert.equal(mesh.geometry.instanceCount, 0)
})

test('The wheel sprays on input, never on a restored draft, during tracing or in reduced motion', () => {
  const view = createTide()
  const draft = { ...tideDraft(), turns: 4 }
  const mesh = view.scene.getObjectByName('wheel-spray')
  function frame(motion = true) {
    view.sync(draft, [], 'single')
    view.update(0, 0.05, motion)
    return mesh.visible
  }
  assert.equal(frame(), false)
  draft.turns++
  assert.equal(frame(), true)
  assert.equal(frame(false), false)
  assert.equal(frame(), false)
  view.gesture('dial', -0.22)
  view.update(0, 0.05, true)
  assert.equal(mesh.visible, true)
  draft.stage = 'trace'
  assert.equal(frame(), false)
  let releases = 0
  for (const resource of [mesh.material, mesh.geometry]) {
    resource.addEventListener('dispose', () => releases++)
  }
  view.dispose()
  assert.equal(releases, 2)
})
