import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { impediment, loomDraft, preview, validLoom } from './src/loom-rules.js'

const { catalog, jobs } = JSON.parse(
  execFileSync(
    process.env.PYTHON || 'python',
    [
      '-B',
      '-c',
      `
import json
from copy import deepcopy
from dataclasses import asdict
from server import catalog
from test_loom import couple,patterns,MODULES
c=catalog()
out=[]
for rig in MODULES:
 w,ids=couple(rig)
 rows=[]
 for i,arguments in enumerate(patterns(w,ids)):
    args=arguments.copy()
    args['seed']=[-(2**63),2**64-1,-1,0,42][i%5]
    copy=deepcopy(w)
    uid=copy.weave(**args)
    result=copy.entities[uid]
    args['seed']=str(args['seed'])
    genome=asdict(result.genome)
    genome['seed']=str(genome['seed'])
    del genome['stability']
    rows.append([args,dict(genome=genome,anatomy=result.anatomy,personality=result.personality)])
 out.append([json.loads(w.dump()),rows])
print(json.dumps(dict(catalog=dict(modules=c['modules'],loom=c['loom']),jobs=out)))`,
    ],
    { cwd: new URL('.', import.meta.url), maxBuffer: 1024 * 1024 * 3 },
  ),
)
test('Every preview matches the paid body, seed, temperament and archetype for the eight morphologies', () => {
  let count = 0
  for (const [state, cases] of jobs)
    for (const [draft, expected] of cases) {
      const { first, second, seed } = draft
      const original = JSON.stringify(state)
      const blank = loomDraft(state, first, second, seed)
      assert.ok(validLoom(state, catalog, blank))
      const { variable, left } = preview(state, catalog, blank)
      assert.equal(variable.length, left.length)
      assert.equal(variable.length, Object.keys(draft.choices).length)
      for (const thread of variable) {
        blank.choices[thread.key] = draft.choices[thread.key]
        assert.ok(validLoom(state, catalog, structuredClone(blank)))
      }
      const candidate = preview(state, catalog, draft)
      assert.deepEqual(candidate.actor, expected)
      assert.equal(candidate.left.length, 0)
      assert.equal(impediment(state, draft, catalog.loom.cost), '')
      assert.equal(original, JSON.stringify(state))
      count++
    }
  assert.equal(count, 440)
})
test('Import rejects stale parents, excess keys, forged donors and missing cuts without touching the old pair', () => {
  const [base, [[draft]]] = jobs[0]
  const { first, second } = draft
  const key = Object.keys(draft.choices)[0]
  const bad = [
    { seed: '-' },
    { seed: '-9223372036854775809' },
    { seed: '18446744073709551616' },
    { seed: 1 },
    { third: first },
    { second: first },
    { root: 'x' },
    { cuts: { [first]: 0 } },
    { choices: [] },
    { choices: { [key]: 'new' } },
    { choices: { extra: second } },
  ]
  for (const delta of bad) assert.equal(validLoom(base, catalog, { ...draft, ...delta }), false)
  for (const value of [false, null, {}, 2]) {
    assert.equal(validLoom(base, catalog, { ...draft, cuts: { [first]: 0, [second]: value } }), false)
  }
  const state = structuredClone(base)
  state.entities[first].mutations.push({})
  assert.equal(validLoom(state, catalog, draft), false)
  assert.equal(validLoom({ ...base, plates: { [second]: { departed: 0 } } }, catalog, draft), false)
  assert.equal(validLoom(base, catalog, draft), true)
})
test('Each unavailable donor and an insufficient stock explain exactly what to fix', () => {
  const [base, [[draft]]] = jobs[1]
  const state = structuredClone(base)
  const donor = state.entities[draft.second]
  const ready = () => impediment(state, draft, catalog.loom.cost)
  state.inventory['LIQ-003'] = 2
  assert.match(ready(), /1 gel\./)
  donor.stress = 40
  assert.match(ready(), /Apaisez B/)
  donor.energy = 49
  assert.match(ready(), /reposer/)
  state.power[donor.habitat] = false
  assert.match(ready(), /courant de B/)
  donor.habitat = null
  assert.match(ready(), /cellule/)
})

test('Both threads follow the true joints in three dimensions and a drag stays under the cursor', async () => {
  const { Scene, PerspectiveCamera, Group, Vector3 } = await import('three')
  const { instruments } = await import('./src/loom-art.js')
  const scene = new Scene()
  const camera = new PerspectiveCamera(32, 1, 0.04, 90)
  const arm = new Group()
  const socket = { joint: arm, offset: new Vector3(0, 0.15, 0.4) }
  scene.add(arm)
  const rig = instruments({
    camera,
    scene,
    extent: new Vector3(1, 2, 1),
    actor: { sockets: { arms: [socket] } },
  })
  const threads = []
  scene.traverse((o) => {
    if (o.isMesh && o.material.isShaderMaterial) threads.push(o.material.uniforms)
  })
  assert.equal(threads.length, 2)
  const point = new Vector3()
  for (const aspect of [0.44, 1, 1.77, 2.1]) {
    camera.position.set(0, 1.14, 3.8 / aspect)
    camera.lookAt(0, 1, 0)
    camera.aspect = aspect
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
    for (let i = 0; i < 120; i++) {
      const time = i / 32
      arm.rotation.set(time * 0.35, time, time * 0.09)
      arm.position.set(-0.3, 1 + 0.12 * Math.sin(time), 0.3)
      arm.updateMatrixWorld()
      rig.select('arms', 1)
      rig.update({ time, h: 520 })
      point.copy(socket.offset).applyMatrix4(arm.matrixWorld)
      for (const t of threads) assert.ok(t.end.value.distanceTo(point) < 1e-6)
      const x = Math.sin(time) * 0.78,
        y = Math.cos(time) * 0.38
      rig.drag(1, x, y)
      rig.update({ time, h: 520 })
      point.copy(threads[1].end.value).project(camera)
      assert.ok(Math.hypot(point.x - x, point.y - y) < 1e-6)
      assert.ok(threads[0].intensity.value > 0.8)
      rig.drag(null)
    }
  }
  rig.dispose()
  assert.deepEqual(
    scene.children.map((o) => o.uuid),
    [arm.uuid],
  )
})
