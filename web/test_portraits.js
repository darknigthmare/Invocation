import { test } from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createCreature } from './src/creatures.js'
import { portraitStage } from './src/portrait-stage.js'
import { dermalField } from './src/dermis.js'
import { lamps, studioMap } from './src/portrait-light.js'
import { steps, settle, track, take } from './src/portrait-trial.js'
import { flexArm } from './src/creature-motion.js'

function meshes(actor) {
  const list = []
  actor.group.traverse((o) => {
    if (o.isMesh) list.push(o)
  })
  return list
}
test('A shared skin tile carries normals, unoccluded ridges, cavities and oil. Reflected light is HDR.', () => {
  const data = dermalField(128)
  assert.deepEqual(data, dermalField(128))
  for (let i = 0; i < 4; i++) {
    const plane = data.filter((_, k) => k % 4 === i)
    assert.ok(Math.max(...plane) - Math.min(...plane) > 100)
  }
  const environment = studioMap()
  assert.ok(environment.image.data.some((x) => T.DataUtils.fromHalfFloat(x) > 1))
  assert.ok(environment.image.data.every((x) => Number.isFinite(T.DataUtils.fromHalfFloat(x))))
  environment.dispose()
  const a = createCreature('biped', 42, {}, 'INF-3')
  const b = createCreature('floating', 42, {}, 'SPE-1')
  const tile = (actor) => meshes(actor).find((o) => o.material.normalMap).material.normalMap
  assert.equal(tile(a), tile(b))
  const calls = []
  tile(a).addEventListener('dispose', () => calls.push(true))
  a.dispose()
  assert.equal(calls.length, 0)
  b.dispose()
  assert.equal(calls.length, 1)
})

test('Breathing and brow deformations stay aligned with the luminous meshes at both resolutions', () => {
  for (const [family, rig] of [
    ['INF-3', 'biped'],
    ['INF-4', 'quadruped'],
  ]) {
    const actor = createCreature(rig, 721, {}, family)
    const all = meshes(actor)
    const eyes = all.filter((m) => m.morphTargetDictionary?.Socket != null)
    assert.equal(eyes.length, rig === 'biped' ? 1 : 3)
    const joints = all.filter(
      (m) => m.material.vertexColors && m.material.isMeshBasicMaterial && m.morphTargetInfluences,
    )
    assert.ok(joints.length > eyes.length)
    const camera = new T.PerspectiveCamera(42, 1, 0.04, 90)
    camera.position.z = 3
    for (const q of [1, 0.55]) {
      actor.detail(camera, q)
      for (let i = 0; i <= 30; i++) {
        actor.attention(0.32, 0.44, i < 15 ? 'accept' : 'refuse')
        actor.update(i / 15, 1 / 15, i % 3 ? 'playing' : 'agitated')
        for (const glow of joints) {
          const body = glow.parent.children.find((m) => m.material?.isMeshPhysicalMaterial)
          assert.ok(body)
          assert.equal(body.morphTargetInfluences[0], glow.morphTargetInfluences[0])
        }
      }
    }
    actor.dispose()
  }
})
test('The arm bulges between its insertions, the flex follows the elbow, distant coats shed individual fibres', () => {
  const geom = new T.BufferGeometry()
  const p = new T.Float32BufferAttribute([0, 0, 0, 0.1065, -0.1715, 0.079, 0.213, -0.343, -0.05], 3)
  geom.setAttribute('position', p)
  flexArm(geom)
  const flex = geom.morphAttributes.position[0]
  for (const k of [0, 2]) assert.equal(flex.getZ(k), p.getZ(k))
  assert.ok(flex.getZ(1) > p.getZ(1) + 0.018)
  const imp = createCreature('biped', 13, {}, 'INF-3')
  const arms = meshes(imp).filter((m) => m.morphTargetDictionary?.Biceps != null)
  assert.equal(arms.length, 2)
  imp.update(1.5, 1, 'feeding')
  assert.ok(arms.every((m) => m.morphTargetInfluences[m.morphTargetDictionary.Biceps] > 0.89))
  imp.dispose()
  const hound = createCreature('quadruped', 33, {}, 'INF-4')
  const count = () =>
    meshes(hound).reduce(
      (sum, m) => sum + m.geometry.attributes.uv.array.filter((n, i) => i % 2 && n >= 4).length,
      0,
    )
  const camera = new T.PerspectiveCamera(47, 1, 0.04, 90)
  const before = count()
  hound.detail(camera, 0.55)
  const after = count()
  assert.equal(after, 84 * 9)
  assert.equal(before - after, 10 * (3 * 18 * 11 + 30 * 15))
  hound.detail(camera, 0.55, true)
  assert.equal(count(), before)
  hound.dispose()
})
test('Three residents face all three studio lighting rigs. The close camera follows each eye line or faceless dial.', () => {
  const view = portraitStage(false)
  for (const [family, rig, anatomy] of [
    ['INF-3', 'biped', { arms: 2, head: 'masked', scale_percent: 125, palette: 'verdigris' }],
    ['INF-4', 'quadruped', { eyes: 6, scale_percent: 100, surface: 'scaled' }],
    ['SPE-1', 'floating', { eyes: 0, head: 'faceless', scale_percent: 150, surface: 'crystal' }],
  ]) {
    const specimen = { genome: { rig, family, seed: '42' }, anatomy }
    view.set(specimen)
    const extent = view.extent.clone()
    view.pose({ time: 0.6, dt: 1 / 30, yaw: 0.94, zoom: 0.42, w: 600, h: 400 })
    const actor = view.set(specimen)
    assert.deepEqual(view.extent, extent, 'a previous pose must not influence the second framing')
    const eyes = meshes(actor).find((m) => m.material.isMeshBasicMaterial && m.material.vertexColors).material
    const shader = { ...T.ShaderLib.basic, uniforms: {} }
    eyes.onBeforeCompile(shader)
    const rays = new Set()
    for (let angle = 0; angle < lamps.length; angle++) {
      for (let i = 0; i < 15; i++) {
        view.pose({
          angle,
          time: i / 12,
          dt: 1 / 12,
          mood: i % 5,
          zoom: 1,
          yaw: 0.33 * Math.cos(i),
          w: 1000,
          h: 700,
        })
        const pt = actor.portraitFocus(new T.Vector3()).project(view.camera)
        assert.ok(Math.hypot(pt.x, pt.y) < 0.00001 && pt.z > -1 && pt.z < 1)
        const ray = shader.uniforms.eyeLamp.value
        rays.add(
          ray
            .toArray()
            .map((x) => x.toFixed(5))
            .join('/'),
        )
        assert.ok(Math.abs(ray.length() - 1) < 1e-6)
      }
    }
    assert.equal(rays.size, 3)
  }
  view.dispose()
})
test('The two timed takes follow exactly the same camera. Warmup and the first missing interval are excluded.', () => {
  const paths = []
  for (let i = 0; i < 2; i++) {
    const path = []
    const probe = { measure: (fn) => fn(), report: () => ({}) }
    const shot = take({
      probe,
      render(pose) {
        path.push(pose)
        return i
      },
    })
    assert.throws(() => shot.finish())
    for (let j = 0; j < settle + steps; j++) assert.equal(shot.tick(j * 16), false)
    assert.equal(shot.tick((settle + steps) * 16), true)
    const data = shot.finish()
    assert.equal(data.p95Ms, 16)
    assert.equal(data.frames, steps)
    assert.equal(data.detail.length, steps)
    assert.equal(data.detail.at(-1), i)
    assert.ok(path[72].travel > 4.99)
    assert.equal(path.length, steps + settle)
    paths.push(path)
  }
  assert.deepEqual(paths[0], paths[1])
  assert.equal(track(0).travel, 1)
  assert.equal(track(119).travel, 1)
})

test('Three pairs of eyes blink independently and reflect the posed surface. Gemstones use a separate UV tile.', () => {
  const hound = createCreature('quadruped', 33, { eyes: 6 }, 'INF-4')
  const lamps = meshes(hound).filter((m) => m.material.vertexColors && m.material.isMeshBasicMaterial)
  const tiles = new Set()
  let facets = 0
  for (const mesh of lamps) {
    const uv = mesh.geometry.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      const x = uv.getX(i)
      if (x < -0.5) facets++
      if (x > 1.5) tiles.add(2 * Math.floor(0.5 * x + 0.12))
    }
  }
  assert.ok(facets >= 24)
  assert.deepEqual(tiles, new Set([2, 4, 6]))
  const shader = { ...T.ShaderLib.basic, uniforms: {} }
  lamps[0].material.onBeforeCompile(shader)
  const closed = new Set()
  for (let frame = 0; frame < 360; frame++) {
    hound.update(frame / 30, 1 / 30, 'idle')
    const lids = shader.uniforms.eyelids.value.toArray()
    if (lids.filter((x) => x > 0.75).length === 1) closed.add(lids.findIndex((x) => x > 0.75))
  }
  assert.deepEqual(closed, new Set([0, 1, 2]))
  hound.update(13, 1.5, 'sleeping')
  assert.ok(shader.uniforms.irisState.value.z > 0.98)
  hound.dispose()
})
