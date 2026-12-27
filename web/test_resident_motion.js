import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { createCreature } from './src/creatures.js'
import { speciesForm, emblems } from './src/heraldry.js'
import { crestSurface } from './src/creature-anatomy.js'
import { floorHeight } from './src/creature-habitat.js'

const roster = JSON.parse(readFileSync(new URL('../data/creatures/rig_profiles.json', import.meta.url)))
const meshes = (actor) => {
  const list = []
  actor.group.traverse((o) => {
    if (o.isMesh) list.push(o)
  })
  return list
}
const named = (actor, key) => meshes(actor).filter((m) => Object.hasOwn(m.morphTargetDictionary ?? {}, key))

test('352 distinct parametric profiles, with an articulated surface on each of the eight body plans', () => {
  const keys = new Set(),
    rhythms = new Set(),
    kinds = new Set(),
    rigs = new Set()
  for (const { id, rig } of roster) {
    const form = speciesForm(id)
    assert.deepEqual(speciesForm(id), form)
    if (emblems.has(id)) {
      assert.equal(form, null)
      continue
    }
    const curve = crestSurface(rig, form, 1, 0)
    const fingerprint = [0.17, 0.54, 0.88].flatMap((v) => curve(0.18, v))
    assert.ok(fingerprint.every(Number.isFinite))
    keys.add(fingerprint.map((x) => Math.round(x * 1e4)).join('/'))
    rhythms.add(form.beat)
    kinds.add(form.kind)
    if (rigs.has(rig)) continue
    rigs.add(rig)
    const actor = createCreature(rig, 42, {}, id)
    const [crest] = named(actor, 'Crest')
    assert.ok(crest, id)
    const uv = crest.geometry.attributes.uv
    const slot = crest.morphTargetDictionary.Crest
    const flex = crest.geometry.morphAttributes.position[slot]
    const rest = crest.geometry.attributes.position
    let roots = 0,
      tips = 0
    for (let i = 0; i < uv.count; i++)
      if (uv.getX(i) >= 12) {
        const offset = flex.getZ(i) - rest.getZ(i)
        if (!uv.getY(i)) {
          assert.equal(offset, 0)
          roots++
        }
        if (uv.getY(i) === 1) {
          assert.ok(offset > 0.1)
          tips++
        }
      }
    assert.ok(roots >= form.pairs * 10 && tips === roots)
    const previous = crest.morphTargetInfluences[slot]
    actor.update(2, 0.3, 'playing')
    assert.notEqual(crest.morphTargetInfluences[slot], previous)
    actor.dispose()
  }
  assert.equal(keys.size, 352)
  assert.equal(rhythms.size, 352)
  assert.equal(kinds.size, 6)
  assert.equal(rigs.size, 8)
})

test('Each canine brow and the four ruffs animate independently, with roots fixed and material layers shared', () => {
  const actor = createCreature('quadruped', 42, { surface: 'scaled' }, 'INF-4')
  const hair = named(actor, 'Ruff'),
    faces = named(actor, 'Brow')
  assert.equal(hair.length, 4)
  assert.equal(faces.length, 3)
  for (const m of hair) {
    const uv = m.geometry.attributes.uv
    const target = m.geometry.morphAttributes.position[m.morphTargetDictionary.Ruff]
    const rest = m.geometry.attributes.position
    for (let i = 0; i < uv.count; i++) {
      const dz = target.getZ(i) - rest.getZ(i)
      if (uv.getY(i) <= 4) assert.equal(dz, 0)
      else if (uv.getY(i) === 5) assert.ok(dz > 0.02)
    }
  }
  const finish = hair[0].material
  assert.ok(finish.isMeshPhysicalMaterial && finish.clearcoat && finish.sheen)
  const shader = { ...T.ShaderLib.physical, uniforms: {} }
  finish.onBeforeCompile(shader)
  assert.match(shader.fragmentShader, /material\.clearcoat\*=glaze/)
  assert.match(shader.fragmentShader, /material\.sheenColor\*=fur/)
  const drive = (mood) => {
    actor.attention(0, 0, mood, 1)
    actor.update(1.52, 1, 'idle')
    return faces.map((m) => m.morphTargetInfluences[m.morphTargetDictionary.Brow])
  }
  assert.ok(drive('accept').every((x) => x > 0.6))
  assert.ok(shader.uniforms.expression.value.x > 0.9)
  assert.ok(drive('refuse').every((x) => x < -0.65))
  assert.ok(shader.uniforms.expression.value.y > 0.9)
  const weights = () => hair.map((m) => m.morphTargetInfluences[m.morphTargetDictionary.Ruff])
  const active = weights()
  assert.ok(new Set(active).size >= 3)
  actor.update(1.52, 0, 'idle')
  assert.deepEqual(weights(), active)
  actor.dispose()
})

test('Gate-aware folds and planted claws follow the real step and incline at both scale extremes', () => {
  const p = new T.Vector3()
  for (const [rig, family] of [
    ['biped', 'INF-3'],
    ['quadruped', 'INF-4'],
  ]) {
    for (const scale_percent of [75, 150]) {
      const actor = createCreature(rig, 42, { scale_percent, tail: 'spined' }, family)
      const limbs = named(actor, 'Tuck')
      assert.equal(limbs.length, rig === 'biped' ? 3 : 1)
      const legs = meshes(actor).filter((m) => m.isSkinnedMesh)
      let tilted = false,
        raised = false
      for (const room of ['hall', 'gallery']) {
        actor.enclose(room)
        actor.group.scale.setScalar(room === 'gallery' ? Math.min(1, 103 / scale_percent) : 1)
        for (let i = 0; i <= 90; i++) {
          actor.update(i / 30, 1 / 30, 'patrolling')
          if (i % 9) continue
          actor.group.updateMatrixWorld(true)
          for (const m of limbs) {
            for (let k = 0; k < m.geometry.attributes.position.count; k += 3) {
              m.getVertexPosition(k, p)
              p.applyMatrix4(m.matrixWorld)
              if (room === 'hall') assert.ok(Math.hypot(p.x / 1.39, Math.min(p.z, 0) / 1.044) < 1)
              else assert.ok(p.z < 1.82 - 0.3 * p.x * p.x && Math.abs(p.x) < 1.88 && p.z > -1.72)
            }
          }
          if (room !== 'gallery') continue
          for (const m of legs) {
            const heel = m.skeleton.bones[2]
            tilted ||= Math.abs(heel.rotation.z) > 0.04
            const rest = m.geometry.attributes.position
            for (let k = 0; k < rest.count; k++) {
              if (rest.getY(k) > 0.09) continue
              m.getVertexPosition(k, p)
              p.applyMatrix4(m.matrixWorld)
              const floor = floorHeight(p.x)
              raised ||= floor > 0.1 && p.y - floor < 0.025
              assert.ok(p.y >= floor - 1e-4)
            }
          }
        }
      }
      assert.ok(raised && tilted, family + ' ' + scale_percent)
      const stage = actor.group.getObjectByName('Gallery step')
      let released = 0
      stage.geometry.addEventListener('dispose', () => released++)
      stage.material.addEventListener('dispose', () => released++)
      actor.enclose(null)
      actor.update(0, 0)
      assert.equal(released, 2)
      for (const leg of legs) {
        const { x, z } = leg.skeleton.bones[2].quaternion
        assert.ok(Math.abs(x) + Math.abs(z) < 1e-8)
      }
      assert.ok(limbs.every((m) => m.morphTargetInfluences[m.morphTargetDictionary.Tuck] === 0))
      actor.dispose()
    }
  }
})

test('A full greeting keeps the rearmost barb inside the hall at all three LODs', () => {
  const actor = createCreature(
    'quadruped',
    21721,
    {
      head: 'triple',
      arms: 0,
      legs: 4,
      eyes: 6,
      tail: 'spined',
      surface: 'smooth',
      palette: 'verdigris',
      scale_percent: 150,
    },
    'REP-104',
  )
  actor.enclose('hall')
  const camera = new T.PerspectiveCamera(54, 1, 0.04, 90)
  camera.position.z = 3
  const p = new T.Vector3(),
    levels = new Set()
  const tail = actor.group
    .getObjectByName('Barbed tail')
    .children.find((m) => m.morphTargetDictionary?.Tuck != null)
  for (let frame = 0; frame < 216; frame++) {
    const t = frame / 30
    const greeting = frame >= 144
    actor.attention(Math.sin(t * 1.125), Math.cos(1.48 * t), greeting ? 'accept' : 'watch', t < 3 ? 0 : 0.96)
    actor.update(
      t,
      1 / 30,
      greeting ? 'friendly' : ['idle', 'patrolling', 'exploring', 'playing'][Math.floor(frame / 36)],
    )
    if (!greeting) continue
    for (const q of [1, 0.75, 0.55]) {
      levels.add(actor.detail(camera, q, q === 1))
      actor.group.updateMatrixWorld(true)
      for (let i = 0; i < tail.geometry.attributes.position.count; i++) {
        tail.getVertexPosition(i, p).applyMatrix4(tail.matrixWorld)
        assert.ok(Math.hypot(p.x / 1.39, Math.min(p.z, 0) / 1.044) < 1)
      }
    }
  }
  assert.equal(levels.size, 3)
  actor.dispose()
})
