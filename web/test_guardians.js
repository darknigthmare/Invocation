import { Group, BoxGeometry, MeshStandardMaterial, InstancedMesh, Matrix4 } from 'three'
import { arrange, envelope } from './src/current-fit.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { sculpture, pulsePose, positionOf } from './src/current-sculpt.js'
import { guardian } from './src/current-guardians.js'
import { droplets } from './src/current-sound.js'
import { evaluatePose } from './guardian-audit.mjs'

test('Closed seams move with the same amplitude and phase at both resolutions', (t) => {
  let count = 0
  for (const warm of [true, false])
    for (const small of [true, false]) {
      for (const { pos, signals, seams, index, uv } of sculpture(warm, small)) {
        assert.equal(pos.length * 2, uv.length * 3)
        assert.equal(pos.length * 4, signals.length * 3)
        assert.ok(index.every((n) => n < pos.length / 3))
        for (let j = 0; j < seams.length; j += 2) {
          const a = seams[j],
            b = seams[j + 1]
          for (let l = 0; l < 3; l++) assert.ok(Math.abs(pos[3 * a + l] - pos[3 * b + l]) < 1e-5)
          assert.equal(signals[a * 4 + 1], signals[b * 4 + 1])
          if (signals[a * 4 + 1]) assert.ok(Math.cos(signals[a * 4 + 2] - signals[b * 4 + 2]) > 1 - 1e-6)
          count++
        }
      }
    }
  t.diagnostic(`${count} seams`)
})

test('All mantle vertices stay within the rotation envelope, clear of the second animal', (t) => {
  const frames = Number(process.env.NACRE_FRAMES || 16)
  assert.ok(Number.isInteger(frames) && frames > 0)
  let count = 0,
    clearance = Infinity,
    margin = 1
  for (const small of [true, false]) {
    const pair = []
    for (const warm of [true, false]) {
      const parts = sculpture(warm, small)
      let radius = 0,
        lip = 0
      for (let frame = 0; frame < frames; frame++) {
        const pose = pulsePose(warm, frame / 12, (frame % 12) / 12)
        for (const part of parts)
          evaluatePose(part, pose, null, (_, x, y, z) => {
            const r = Math.hypot(x, z)
            radius = Math.max(radius, r)
            lip = Math.max(lip, Math.abs(y) + 0.327 * r)
            count++
          })
      }
      for (const solo of [true, false]) {
        const layout = positionOf(warm, solo)
        const pad = layout.scale * radius,
          near = 10.63 - layout.z
        const h = (Math.abs(layout.x) + Math.sqrt(1 + 0.325 ** 2) * pad) / (0.325 * near)
        const v = (Math.abs(layout.y) + layout.scale * lip) / (0.327 * near)
        margin = Math.min(margin, 1 - h, 1 - v)
        if (!solo) pair.push({ ...layout, pad })
      }
    }
    const [a, b] = pair
    clearance = Math.min(clearance, b.x - a.x - a.pad - b.pad)
  }
  t.diagnostic(`${count} moving vertices · minimum clearance ${clearance} · framing margin ${margin}`)
  assert.ok(clearance > 0.12)
  assert.ok(margin > 0.06)
})

test('Reduced motion settles the eyes and mantle, switching detail reuses each mesh', () => {
  for (const warm of [true, false]) {
    const actor = guardian(warm)
    const snapshot = () => {
      let vertices = 0,
        phase,
        attention
      const poses = []
      actor.group.updateMatrixWorld(true)
      actor.group.traverseVisible((mesh) => {
        if (!mesh.geometry) return
        vertices += mesh.geometry.attributes.position.count
        poses.push(mesh.matrixWorld.toArray())
        phase = mesh.material.uniforms.seconds.value
        attention = mesh.material.uniforms.answer.value
      })
      return { poses, phase, attention, vertices }
    }
    actor.update(7, 1, 0)
    const still = snapshot()
    actor.call()
    actor.update(0, 0.5, 0.5)
    const moving = snapshot()
    assert.ok(still.vertices > moving.vertices)
    assert.equal(moving.attention, 1)
    actor.update(0, 1, 0)
    assert.deepEqual(snapshot(), still)
    const instances = []
    actor.group.traverse((m) => {
      if (m.geometry) instances.push(m.geometry)
    })
    for (let i = 0; i < 10; i++) actor.update(i, i % 2 ? 0.48 : 1, 0.016)
    const unique = new Set(instances)
    actor.group.traverse((m) => {
      if (m.geometry) assert.ok(unique.has(m.geometry))
    })
    unique.forEach((g) => g.addEventListener('dispose', () => unique.delete(g)))
    actor.dispose()
    assert.equal(unique.size, 0)
  }
})

test('Droplets cross the stereo field and the two calls are distinct', () => {
  const sound = (move, target = false) => {
    const layers = []
    const add = (...args) => layers.push(args)
    droplets(add, add, move, -0.7, 0.7, 0.32, target)
    assert.ok(layers.length > 1)
    for (const [delay, time, lo, hi, volume, attack, pan] of layers) {
      assert.ok(delay >= 0 && time > 0 && time + delay < 1.4)
      assert.ok(Math.min(lo, hi) > 20 && Math.max(lo, hi) < 10000)
      assert.ok(volume > 0 && volume < 0.25 && attack > 0 && attack <= time)
      assert.ok(Math.abs(pan) <= 1)
    }
    return layers
  }
  const ordinary = sound('surge')
  assert.ok(ordinary.some((l) => l[6] === 0.7 && l[0] === 0.32))
  assert.ok(ordinary.some((l) => l[6] === -0.7 && l[0] === 0))
  assert.ok(sound('surge', true).length > ordinary.length)
  assert.notDeepEqual(sound('gold'), sound('blue'))
  for (const move of ['begin', 'undo', 'reset', 'cancel', 'untie', 'finish']) sound(move)
})

test('The same viewing scale preserves unequal siblings and their rear fins during rotation', () => {
  const geometry = new BoxGeometry(2, 2, 2),
    material = new MeshStandardMaterial()
  const actors = [0.75, 1.25].map((size) => {
    const mesh = new InstancedMesh(geometry, material, 2)
    mesh.setMatrixAt(1, new Matrix4().makeTranslation(1, 2, -1))
    mesh.scale.setScalar(size)
    const group = new Group()
    group.add(mesh)
    const { radius, height } = envelope(group)
    assert.equal(height, 4 * size)
    assert.ok(Math.abs(radius - size * Math.sqrt(8)) < 1e-6)
    return { group }
  })
  arrange(actors)
  const [a, b] = actors.map((it) => it.group)
  assert.equal(a.scale.x, b.scale.x)
  assert.ok(a.position.x + 0.75 * Math.sqrt(8) * a.scale.x < b.position.x - 1.25 * Math.sqrt(8) * b.scale.x)
  for (const g of [a, b]) g.children[0].dispose()
  geometry.dispose()
  material.dispose()
})
