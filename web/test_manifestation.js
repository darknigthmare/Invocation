import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createManifestation } from './src/manifestation.js'
import { ritualFrame, ritualFamily } from './src/ritual-clock.js'

const entity = { genome: { rig: 'floating' } }

function setup() {
  const scene = new T.Scene()
  // Only the glyph texture needs a canvas during construction.
  const calls = ['save', 'restore', 'translate', 'beginPath', 'moveTo', 'lineTo', 'stroke']
  const context = Object.fromEntries(calls.map((name) => [name, () => {}]))
  globalThis.document = { createElement: () => ({ getContext: () => context }) }
  try {
    const { update } = createManifestation(scene)
    const group = scene.children[0]
    return { update, group, uniforms: group.children[0].material.uniforms }
  } finally {
    delete globalThis.document
  }
}

test('All phases and families reuse three draws and the original body-plan hue', () => {
  const { update, group, uniforms } = setup()
  assert.equal(group.visible, false)
  assert.equal(group.children.length, 3)
  const meshes = group.children.map(({ geometry, material }) => [geometry, material])
  for (const [, material] of meshes) {
    assert.equal(material.uniforms, uniforms)
    assert.equal(material.forceSinglePass, true)
    assert.equal(material.depthWrite, false)
    assert.equal(material.blending, T.AdditiveBlending)
  }
  const signatures = new Set()
  const prefixes = ['INF', 'SPE', 'COS', 'NEC', 'CYB', 'DLC07', 'DLC08', 'DLC10']
  for (const prefix of prefixes) {
    const family = ritualFamily({ genome: { family: prefix + '-1' } })
    for (const seconds of [0.2, 1, 1.8, 3.2]) {
      const frame = ritualFrame(seconds, family)
      update(20, frame.magic, entity, frame)
      assert.ok(group.visible)
      assert.equal(uniforms.age.value, frame.age)
      assert.equal(uniforms.cue.value, frame.phase + frame.progress)
      assert.equal(uniforms.hue.value.getHex(), 0x42ffde)
      assert.equal(uniforms.strength.value, 1)
      signatures.add(uniforms.family.value)
      const sample = uniforms.time.value
      update(60, frame.magic, entity, frame)
      assert.equal(uniforms.time.value, sample)
    }
    update(60, 0, entity, ritualFrame(3.6, family))
    assert.equal(group.visible, false)
  }
  assert.equal(signatures.size, prefixes.length)
  assert.equal(group.children.length, meshes.length)
  group.children.forEach(({ geometry, material }, i) => {
    assert.equal(geometry, meshes[i][0])
    assert.equal(material, meshes[i][1])
  })
})

test('Reduced flashes, disabled movement and cancellation leave no state in legacy effects', () => {
  const { update, group, uniforms } = setup()
  for (const family of ['organic', 'kawaii', 'chibi', 'joke']) {
    update(9, 1, entity, ritualFrame(1, family, true))
    assert.ok(group.visible && uniforms.strength.value > 0 && uniforms.strength.value < 0.3)
    update(10, 1, entity, ritualFrame(1, family, false, false))
    assert.equal(group.visible, false)
  }
  update(12, 0.25, null)
  assert.ok(group.visible)
  assert.equal(uniforms.cue.value, -1)
  assert.equal(uniforms.age.value, 0.75)
  assert.equal(uniforms.time.value, 12)
  assert.equal(uniforms.strength.value, 1)
  assert.equal(uniforms.hue.value.getHex(), 0xff5322)
  update(13, 0, null)
  assert.equal(group.visible, false)
})
