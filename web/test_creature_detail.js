import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createCreature, detailCreatures } from './src/creatures.js'
import { speciesMark } from './src/heraldry.js'

function meshes(actor) {
  const out = []
  actor.group.traverse((o) => {
    if (o.isMesh) out.push(o)
  })
  return out
}

const vertices = (parts) => parts.reduce((n, m) => n + m.geometry.attributes.position.count, 0)
const triangles = (parts) => parts.reduce((n, m) => n + m.geometry.index.count / 3, 0)

test('Eight rigs preserve attribute correspondence and release each detail variant once', () => {
  const camera = new T.PerspectiveCamera(54, 1, 0.1, 80)
  camera.position.set(0, 1.1, 3)
  for (const [rig, family] of [
    ['biped', 'INF-3'],
    ['quadruped', 'INF-4'],
    ['floating', 'SPE-1'],
    ['flying', 'REP-110'],
    ['flying', 'INS-105'],
    ['serpentine', 'AQU-105'],
    ['arachnid', 'ARA-101'],
    ['amorphous', 'BIO-1'],
    ['articulated_object', 'ART-101'],
  ]) {
    const actor = createCreature(rig, 42, {}, family)
    const parts = meshes(actor),
      all = new Set()
    const originals = parts.map((m) => m.geometry)
    let tris = triangles(parts),
      count = vertices(parts)
    for (const [quality, level] of [
      [1, 0],
      [0.75, 1],
      [0.55, 2],
    ]) {
      assert.equal(actor.detail(camera, quality), level)
      actor.update(0.2, 1 / 30, 'patrolling')
      if (level) {
        assert.ok(triangles(parts) < 0.8 * tris, family)
        assert.ok(vertices(parts) < 0.85 * count, family)
        tris = triangles(parts)
        count = vertices(parts)
      }
      for (const part of parts) {
        const g = part.geometry
        all.add(g)
        const n = g.attributes.position.count
        assert.ok(g.index.array.every((v) => v < n))
        for (const attr of [...Object.values(g.attributes), ...Object.values(g.morphAttributes).flat()]) {
          assert.equal(attr.count, n)
          assert.ok(attr.array.every(Number.isFinite))
        }
      }
    }
    const coarse = parts.map((m) => m.geometry)
    assert.equal(actor.detail(camera, 0.55, true), 0)
    parts.forEach((m, i) => assert.equal(m.geometry, originals[i]))
    actor.detail(camera, 0.55)
    parts.forEach((m, i) => assert.equal(m.geometry, coarse[i]))
    let released = 0
    for (const g of all) g.addEventListener('dispose', () => released++)
    actor.dispose()
    assert.equal(released, all.size)
  }
})

test('Nested habitats use angular size, hysteresis, visibility and the photo override', () => {
  const scene = new T.Scene(),
    room = new T.Group()
  const actor = createCreature('biped', 4)
  scene.add(room)
  room.add(actor.group)
  const camera = new T.PerspectiveCamera(54, 1, 0.1, 80)
  camera.position.set(0, 1.1, 3)
  const count = () => vertices(meshes(actor))
  const original = count()
  camera.position.z = 7
  detailCreatures(scene, camera, 1)
  const middle = count()
  assert.ok(middle < original)
  camera.position.z = 6
  detailCreatures(scene, camera, 1)
  assert.equal(count(), middle)
  camera.position.z = 15
  room.visible = false
  detailCreatures(scene, camera, 1)
  assert.equal(count(), middle)
  room.visible = true
  detailCreatures(scene, camera, 1)
  assert.ok(count() < middle)
  detailCreatures(scene, camera, 0.55, true)
  assert.equal(count(), original)
  camera.zoom = 4
  camera.updateProjectionMatrix()
  detailCreatures(scene, camera, 1)
  assert.equal(count(), original)
  actor.dispose()
})

test('Two-link legs keep their lengths, plant level pads and contract during swing at every LOD', () => {
  for (const [rig, family, n] of [
    ['biped', 'INF-3', 2],
    ['quadruped', 'INF-4', 4],
    ['quadruped', 'BIO-1', 4],
  ]) {
    const camera = new T.PerspectiveCamera()
    const actor = createCreature(rig, 42, { scale_percent: 125 }, family)
    const legs = meshes(actor).filter((m) => m.isSkinnedMesh)
    assert.equal(legs.length, n)
    const paw = actor.group.getObjectByName('Ground contact').material.uniforms.paws.value
    const chest = meshes(actor).find(
      (m) => m.morphTargetInfluences && !m.isSkinnedMesh && !m.parent.name.startsWith('Wing:'),
    )
    const breathing = new Set()
    const rigData = legs.map((m) => {
      const [hip, joint, heel] = m.skeleton.bones.map((b) => b.position)
      return { upper: hip.distanceTo(joint), lower: joint.distanceTo(heel), first: heel.clone() }
    })
    let support = 0,
      air = 0
    for (let i = 0; i < 120; i++) {
      if (i % 40 === 0) actor.detail(camera, [1, 0.75, 0.55][i / 40])
      actor.update(i / 60, 1 / 60, 'patrolling')
      actor.group.updateMatrixWorld(true)
      breathing.add(chest.morphTargetInfluences[0])
      legs.forEach((m, index) => {
        const [hip, joint, heel] = m.skeleton.bones.map((b) => b.position)
        const data = rigData[index]
        assert.ok(Math.abs(hip.distanceTo(joint) - data.upper) < 1e-6)
        assert.ok(Math.abs(joint.distanceTo(heel) - data.lower) < 1e-6)
        assert.ok(Math.abs(heel.y - data.first.y - paw[index].z) < 1e-6)
        const q = m.skeleton.bones[2].quaternion
        assert.ok(Math.abs(q.x) + Math.abs(q.z) < 1e-8 && Math.abs(1 - q.length()) < 1e-8)
        const world = heel.clone().applyMatrix4(m.matrixWorld)
        if (heel.y === data.first.y && data.last?.distanceTo(world) < 1e-6) support++
        if (paw[index].z > 0.07 && m.morphTargetInfluences[0] > 0.58) air++
        data.last = world
        if (i % 40 === 0) {
          const { skinWeight: w, position } = m.geometry.attributes
          for (let k = 0; k < w.count; k++) {
            assert.ok(Math.abs(w.getX(k) + w.getY(k) + w.getZ(k) - 1) < 1e-6)
            if (position.getY(k) < 0.15) assert.equal(w.getZ(k), 1)
          }
        }
      })
    }
    assert.ok(support > n * 15)
    assert.ok(air > n * 10)
    assert.ok(breathing.size > 80)
    actor.dispose()
  }
})

test('Ink follows the lineage while fur and wet corneas stay inside existing draws', () => {
  const shader = (material, lib) => {
    const source = { ...T.ShaderLib[lib], uniforms: {} }
    material.onBeforeCompile(source)
    return source
  }
  for (const [family, rig] of [
    ['INF-1', 'biped'],
    ['KAW-2', 'biped'],
    ['DLC01-A1', 'biped'],
    ['ART-101', 'articulated_object'],
    ['SPE-2', 'floating'],
    ['INF-4', 'quadruped'],
  ]) {
    const actor = createCreature(rig, 42, {}, family)
    const parts = meshes(actor)
    const skin = parts.find((m) => m.material.isMeshStandardMaterial).material
    const eyes = parts.find((m) => m.material.isMeshBasicMaterial && m.material.vertexColors).material
    const body = shader(skin, 'standard')
    const eye = shader(eyes, 'basic')
    assert.match(eye.fragmentShader, /reflect\(-view,n\)/)
    assert.match(eye.vertexShader, /#include <morphnormal_vertex>[\s\S]*eyeCurve=transformedNormal/)
    assert.match(eye.vertexShader, /#include <project_vertex>[\s\S]*eyeView=-mvPosition.xyz/)
    const mark = speciesMark(family)
    if (mark) {
      assert.ok(
        parts.some(
          (m) =>
            m.material === skin &&
            m.geometry.attributes.uv.array.some((v, i) => i % 2 === 0 && (v < 1.5 || (v >= 8 && v < 9.5))),
        ),
        family,
      )
      assert.equal(body.uniforms.lineageInk.value.getHex(), mark.color)
      assert.deepEqual(body.uniforms.lineageShape.value.toArray(), [
        mark.motif,
        mark.count,
        mark.length,
        mark.phase,
      ])
      assert.match(body.fragmentShader, /vec3 pigment=/)
    } else {
      assert.equal(body.uniforms.lineageInk, undefined)
      const hair = parts.filter(
        (m) => m.material === skin && m.geometry.attributes.uv.array.some((v, i) => i % 2 && v >= 4),
      )
      assert.equal(hair.length, 4)
    }
    actor.dispose()
  }
})
