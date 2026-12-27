import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import * as T from 'three'
import { flight, hinges, onSled, doorZ, halfDoor, commands } from './src/airlock-rules.js'
import { follow } from './src/airlock-view.js'
import { createCreature } from './src/creatures.js'

test('All 17 poses agree with the signed dossier. Reversing never opens both doors', () => {
  const stops = JSON.parse(
    execFileSync(
      'python',
      ['-B', '-c', 'import json,mirror;print(json.dumps([mirror.flight(i) for i in range(17)]))'],
      { cwd: new URL('../prototype/', import.meta.url) },
    ),
  )
  assert.equal(commands.length, 16)
  for (const [step, p] of stops.entries()) {
    const pose = flight(step)
    assert.equal(Math.round(pose.z * 10), p.z)
    assert.equal(+p.folded, pose.fold)
    assert.equal(+p.returning, pose.turn)
    assert.deepEqual(pose.gates, [Number(p.gate === 'A'), Number(p.gate === 'B')])
  }
  for (let i = 0; i < 1600; i++) {
    const p = flight(i / 100),
      next = flight((i + 1) / 100)
    assert.ok(p.gates[0] * p.gates[1] === 0)
    if (p.z !== next.z) {
      assert.equal(p.fold, 1)
      assert.equal(
        p.gates.reduce((a, b) => a + b),
        1,
      )
      assert.deepEqual(p.gates, next.gates)
    }
  }
})

test('Clearance over real animated geometry at the largest size, both ways', () => {
  const anatomy = {
    head: 'avian',
    arms: 2,
    legs: 2,
    eyes: 2,
    tail: 'spined',
    wings: 4,
    surface: 'smooth',
    palette: 'violet',
    scale_percent: 150,
  }
  const samples = Number(process.env.AIRLOCK_FRAMES || 6)
  const box = new T.Box3()
  const camera = new T.PerspectiveCamera()
  for (const family of ['REP-110', 'INS-105', 'INS-103']) {
    const actor = createCreature('flying', Number(4509875220605768298n % 4294967296n), anatomy, family)
    const wings = hinges(actor.group)
    assert.equal(wings.length, 4)
    let margin = Infinity,
      span = 0,
      passes = 0,
      intersects = false
    for (let i = 0; i <= 16 * samples; i++) {
      const t = i / samples,
        pose = flight(t)
      onSled(actor, wings, pose, t, 1 / samples)
      actor.group.updateMatrixWorld(true)
      box.setFromObject(actor.group, true)
      assert.ok(actor.group.scale.equals(new T.Vector3(1, 1, 1)))
      span = Math.max(span, box.max.x - box.min.x)
      let near = false
      for (const [n, z] of doorZ.entries()) {
        if (box.min.z > z + 0.56 || box.max.z < z - 0.56) continue
        near = true
        assert.equal(pose.gates[n], 1, family + ' at ' + t)
        assert.equal(pose.fold, 1)
        const gap = Math.min(halfDoor - Math.max(-box.min.x, box.max.x), 5.31 - box.max.y)
        margin = Math.min(margin, gap)
        assert.ok(gap > 0, family + ' at ' + t + ' margin ' + gap)
      }
      if (near && !intersects) passes++
      intersects = near
      for (const wide of [false, true]) {
        follow(camera, pose, i % 2 ? 390 / 844 : 16 / 9, wide)
        assert.ok(camera.projectionMatrix.elements.every(Number.isFinite))
        for (const [n, z] of doorZ.entries()) {
          if (Math.abs(camera.position.z - z) < 0.57)
            assert.ok(
              camera.position.y < 5.2 && Math.abs(camera.position.x) < pose.gates[n] * halfDoor - 0.12,
              'camera in door frame at ' + t + ' wide ' + wide + ' point ' + camera.position.toArray(),
            )
        }
      }
    }
    assert.equal(passes, 4)
    if (family === 'REP-110') assert.ok(span > halfDoor * 2)
    console.log(family, 16 * samples + 1, 'frames', span.toFixed(3), 'span', margin.toFixed(3), 'clearance')
    actor.dispose()
  }
})
