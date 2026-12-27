import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createCreature } from './src/creatures.js'
import { createManifestation } from './src/manifestation.js'
import { ritualFamily, ritualFrame } from './src/ritual-clock.js'
import { atmospherics } from './src/hall-surface.js'

const roster = [
  [
    'INF-3',
    'biped',
    { head: 'masked', surface: 'smooth', palette: 'verdigris', tail: 'spined', scale_percent: 125 },
    2,
    14,
  ],
  [
    'INF-4',
    'quadruped',
    { head: 'reptilian', surface: 'scaled', palette: 'violet', eyes: 6, scale_percent: 100 },
    4,
    17,
  ],
  [
    'SPE-1',
    'floating',
    { head: 'faceless', surface: 'crystal', palette: 'obsidian', eyes: 0, scale_percent: 150 },
    0,
    12,
  ],
]

test('Watch anatomy keeps the existing mesh counts, local contacts and distinct material lanes', () => {
  for (const [family, rig, anatomy, count, budget] of roster) {
    const actor = createCreature(rig, 42, anatomy, family)
    const shadow = actor.group.getObjectByName('Ground contact')
    const { paws, clearance } = shadow.material.uniforms
    assert.equal(paws.value.length, count)
    assert.equal(shadow.scale.x, anatomy.scale_percent / 100)
    assert.ok(paws.value.every((p) => p.z === 0))
    let meshes = 0
    const lanes = new Set()
    actor.group.traverse((o) => {
      if (!o.isMesh) return
      meshes++
      if (!o.material.defines?.WATCH) return
      const { uv } = o.geometry.attributes
      const lane = (i) => Math.floor((uv.getX(i) + 0.35) / 2)
      const idx = o.geometry.index.array
      for (let i = 0; i < idx.length; i += 3) {
        const id = lane(idx[i])
        if (lane(idx[i + 1]) !== id || lane(idx[i + 2]) !== id) assert.fail('Triangle crosses two materials')
        lanes.add(id)
      }
    })
    assert.equal(meshes, budget)
    assert.deepEqual([...lanes].sort(), count ? [0, 1, 2, 3] : [0, 1, 2, 3, 4])
    let lifted = false
    for (let i = 0; i < 45; i++) {
      actor.update(i / 30, 1 / 30, 'patrolling')
      if (count) lifted ||= paws.value.some((p) => p.z > 0.03)
      else lifted ||= clearance.value > 0.08
      assert.ok(paws.value.every((p) => Math.abs(p.x) < 1.5 && Math.abs(p.y) < 1.15 && p.z >= 0))
    }
    assert.ok(lifted)
    let disposed = 0
    shadow.material.addEventListener('dispose', () => disposed++)
    actor.dispose()
    assert.equal(disposed, 1)
  }
})

test('Wing fingertips follow the shoulder with a delayed fold and stable normals', () => {
  const actor = createCreature('biped', 42, roster[0][2], 'INF-3')
  const wings = [-1, 1].map((side) =>
    actor.group.getObjectByName('Wing:' + side).children.find((o) => o.isMesh),
  )
  for (const { geometry } of wings) {
    const { position, normal } = geometry.morphAttributes
    assert.equal(position[0].count, geometry.attributes.position.count)
    assert.equal(normal[0].count, position[0].count)
    assert.ok(position[0].array.every(Number.isFinite) && normal[0].array.every(Number.isFinite))
    const rest = geometry.attributes.position
    let tip = 0
    for (let i = 0; i < rest.count; i++)
      if (rest.getX(i) > 1.1) tip = Math.max(tip, Math.abs(rest.getZ(i) - position[0].getZ(i)))
    assert.ok(tip > 0.31)
  }
  const weights = () => wings.map((w) => w.morphTargetInfluences[0])
  actor.update(1, 0)
  const open = weights()
  actor.update(1, 0)
  assert.deepEqual(weights(), open)
  assert.notEqual(open[0], open[1])
  for (let i = 0; i < 60; i++) actor.update(i / 30, 1 / 30, 'sleeping')
  assert.ok(weights().every((w) => w > 0.7 && w <= 1))
  actor.dispose()
})

test('The three species reuse the inlaid seal and every shard settles before residue', () => {
  const scene = new T.Scene()
  const context = Object.fromEntries(
    ['save', 'restore', 'translate', 'beginPath', 'moveTo', 'lineTo', 'stroke'].map((k) => [k, () => {}]),
  )
  globalThis.document = { createElement: () => ({ getContext: () => context }) }
  let effect
  try {
    effect = createManifestation(scene)
  } finally {
    delete globalThis.document
  }
  const group = scene.children[0]
  assert.equal(group.children.length, 3)
  const floor = group.children[0]
  const { geometry, material } = floor
  const { launch } = geometry.attributes
  assert.equal(geometry.index.count, 6 + 42 * 8 * 3)
  const angles = new Set()
  for (let i = 4; i < launch.count; i++) {
    const start = launch.getY(i),
      speed = launch.getZ(i)
    assert.ok(start >= 0.55 && start < 0.84)
    assert.ok(start + ((2 * speed) / 9.81) * 1.24 < 2.4)
    angles.add(launch.getX(i))
  }
  assert.equal(angles.size, 42)
  for (const [index, [family, rig, anatomy]] of roster.entries()) {
    const e = { genome: { family, rig }, anatomy }
    for (const seconds of [0.42, 1.31, 1.8, 2.77]) {
      const cue = ritualFrame(seconds, ritualFamily(e), true)
      effect.update(seconds, cue.magic, e, cue)
      assert.equal(material.uniforms.species.value, index + 1)
      assert.equal(material.uniforms.stature.value, anatomy.scale_percent / 100)
      assert.equal(geometry.drawRange.count, geometry.index.count)
      assert.equal(material.uniforms.strength.value, 0.26)
    }
    effect.update(1, 1, e, ritualFrame(1, ritualFamily(e), false, false))
    assert.equal(group.visible, false)
    effect.update(1, 1, { ...e, echo_of: 'source' }, ritualFrame(1, 'spectral'))
    assert.equal(geometry.drawRange.count, 6)
    assert.equal(material.uniforms.species.value, 0)
    effect.update(4, 0, e, null)
    assert.equal(group.visible, false)
  }
})

test('Flame response shares the hall light signal and returns the original sprite buffer', () => {
  const scene = new T.Scene(),
    magic = { value: 0 }
  const air = atmospherics(scene, null, () => 0.5, { value: 0 }, magic)
  air.billboard(1, 1, 1, 0.1, 0.2, 0xffffff, 1, 4)
  const geometry = air.finish()
  const flame = scene.children[0]
  assert.equal(geometry, flame.geometry)
  assert.equal(geometry.index.count, 6)
  assert.equal(flame.material.uniforms.magic, magic)
  assert.match(flame.material.vertexShader, /if\(magic>0\.\)/)
})
