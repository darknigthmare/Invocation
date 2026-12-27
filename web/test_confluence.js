import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import * as T from 'three'
import { createCreature } from './src/creatures.js'
import { crossingPaths, separate, walkingRig, shoal, rayCount } from './src/confluence-rules.js'

const roster = JSON.parse(
  execFileSync(
    'python',
    [
      '-B',
      '-c',
      `
import json
from cli import new_world, G
roster=[]
for family, seed in [("INF-3", 1),("INF-4", 6),("INF-3",0),("INF-4",0)]:
 w=new_world()
 w.inventory={"MIN-001":2}
 e=w.entities[w.summon(G,{"MIN-001":1},seed,experimental=True,archetype=family)]
 roster.append(dict(anatomy=e.anatomy,genome=dict(family=family,seed=str(e.genome.seed),rig=e.genome.rig)))
print(json.dumps(roster))
`,
    ],
    { cwd: new URL('../prototype/', import.meta.url) },
  ),
)

test('Opposing movement conserves the requested side and shares the correction', () => {
  let count = 0
  for (const a of [0.71, 1.53, 2.1])
    for (const b of [0.8, 1.33, 2.14])
      for (const side of [-1, 1])
        for (let i = -500; i <= 500; i++) {
          const dx = i / 54,
            dz = Math.sin(i) * 0.67
          const [z, w] = separate(dx, dz, a, b, side, 0.24)
          assert.ok(Math.hypot(dx, dz + z - w) >= a + b + 0.24 - 1e-8)
          assert.ok(Math.abs(a * z + b * w) < 1e-8)
          assert.ok(z * side >= 0)
          count++
        }
  assert.equal(count, 18018)
})

function model({ anatomy, genome: g }) {
  const actor = createCreature(g.rig, Number(BigInt(g.seed) % 4294967296n), anatomy, g.family)
  const walk = walkingRig(actor)
  const previous = new Map()
  const p = new T.Vector3(),
    body = new T.Box3(),
    wings = new T.Box3()
  let plants = 0,
    maxSlip = 0,
    bottom = Infinity,
    air = 0
  function move(pose, t, dt, reply) {
    walk(pose, t, dt, reply)
    actor.group.updateMatrixWorld(true)
    body.makeEmpty()
    wings.makeEmpty()
    let supports = 0
    actor.group.traverseVisible((mesh) => {
      if (!mesh.isMesh || mesh.name === 'Ground contact') return
      const leg = mesh.isSkinnedMesh
      const wing = mesh.parent.name.startsWith('Wing:')
      let lowest = Infinity
      const vertices = mesh.geometry.attributes.position
      for (let j = 0; j < vertices.count; j++) {
        mesh.getVertexPosition(j, p)
        p.applyMatrix4(mesh.matrixWorld)
        body.expandByPoint(p)
        if (wing) wings.expandByPoint(p)
        if (leg) lowest = Math.min(lowest, p.y)
      }
      if (!leg) return
      bottom = Math.min(bottom, lowest)
      if (lowest > 0.015 * pose.size) air++
      const planted = lowest < 0.00101 * pose.size
      if (planted) {
        supports++
        plants++
        // The entire paw is rigid below 9 cm. Track the bone transform
        // in world space. Exclude transition frames at takeoff.
        const bone = mesh.skeleton.bones[2]
        const anchor = bone.getWorldPosition(p).clone()
        const prior = previous.get(mesh)
        if (prior && prior.phase + 0.3 > pose.phase)
          maxSlip = Math.max(maxSlip, prior.anchor.distanceTo(anchor))
        previous.set(mesh, { anchor, phase: pose.phase })
      } else previous.delete(mesh)
    })
    assert.ok(supports >= (g.rig === 'biped' ? 1 : 2), g.family + ' unsupported ' + pose.phase + ' ' + bottom)
    return { body, wings }
  }
  function report() {
    actor.dispose()
    assert.ok(air > 0 && bottom > 0)
    return { plants, air, bottom, maxSlip }
  }
  return { move, report }
}

test('Walking paths in both directions. Check every sole, full wing and ray on every sampled frame', () => {
  const frames = Number(process.env.WALK_FRAMES || 75)
  for (let row = 0; row < 2; row++) {
    const pair = roster.slice(row * 2, row * 2 + 2)
    assert.deepEqual(
      pair.map((e) => e.anatomy.scale_percent),
      row ? [75, 150] : [150, 75],
    )
    const path = crossingPaths(pair, row ? -1 : 1)
    const team = pair.map(model)
    let gap = Infinity,
      wingGap = Infinity,
      schoolGap = Infinity,
      rayGap = Infinity
    const p = new T.Vector3()
    for (let f = 0; f <= frames; f++) {
      const u = f / frames
      const poses = path(u)
      const [a, b] = team.map((m, i) => m.move(poses[i], u * 10, 10 / frames, u > 0.46 ? i === 0 : null))
      const separation = (x, y) =>
        Math.max(x.min.x - y.max.x, y.min.x - x.max.x, x.min.z - y.max.z, y.min.z - x.max.z)
      gap = Math.min(gap, separation(a.body, b.body))
      assert.ok(!a.wings.isEmpty())
      wingGap = Math.min(wingGap, separation(a.wings, b.body))
      const school = []
      for (let j = 0; j < rayCount; j++) {
        const { x, y, z } = shoal(j, u, poses, u * 10, !!row)
        p.set(x, y, z)
        for (const q of school) schoolGap = Math.min(schoolGap, q.distanceTo(p) - 0.76)
        school.push(p.clone())
        for (const box of [a.body, b.body, a.wings]) rayGap = Math.min(rayGap, box.distanceToPoint(p) - 0.38)
      }
    }
    const metrics = team.map((m) => m.report())
    console.log('Route', row, frames + 1, 'poses', metrics, { gap, wingGap, rayGap, schoolGap })
    assert.ok(schoolGap > 0 && gap > 0 && wingGap > 0 && rayGap > 0)
    for (const feet of metrics) assert.ok(feet.maxSlip < 0.002)
  }
})

import { rayGeometry } from './src/moonrays.js'

test('All 24 ray instances fit the protective envelope at peak fin and tail deflection', () => {
  const geometry = rayGeometry()
  const point = new T.Vector3(),
    position = geometry.attributes.position
  let peak = 0
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i)
    const x = Math.abs(point.x)
    const tail = 0.048 * T.MathUtils.smoothstep(-point.z, 0.15, 0.34)
    const fin = 0.106 * (x * 3) ** 1.67
    peak = Math.max(peak, Math.hypot(x + tail, Math.abs(point.y) + fin, point.z))
  }
  assert.equal(rayCount, 24)
  console.log('Maximum radius', peak)
  assert.ok(peak <= 0.38)
  geometry.dispose()
})
