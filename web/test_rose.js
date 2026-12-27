import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import test from 'node:test'
import {
  amounts,
  audit,
  faceLinks,
  hits,
  ink,
  join,
  moveStone,
  newRose,
  problem,
  validRose,
  wheel,
} from './src/rose-rules.js'

const { catalog, jobs } = JSON.parse(
  execFileSync(
    process.env.PYTHON || 'python',
    [
      '-B',
      '-c',
      `
import json
from itertools import permutations
from server import catalog
from test_rose import trace
from knotwork import geometry
c=catalog()
out=[]
for k in range(8):
 for n,order in enumerate(permutations((1,2,3,4))):
    p=trace(k,order=order)
    a,b=p['nodes'][0],p['nodes'][order[0]]
    p['edges'][0][1].append([(a[0]+b[0])//2+n,(a[1]+b[1])//2-2*n])
    p['nodes'][1][2]=n%8
    try: result=geometry(p['nodes'],p['edges'])
    except ValueError: result=None
    out.append([p,result])
print(json.dumps(dict(catalog={k:c[k] for k in ('profiles','rose','rigs')},jobs=out)))`,
    ],
    { cwd: new URL('.', import.meta.url), maxBuffer: 4 * 1024 * 1024 },
  ),
)
const r = catalog.rose
const state = { active_packs: ['CORE'], inventory: { 'MIN-001': 2, 'POU-004': 1 } }
const build = () =>
  newRose(state, { archetype: 'INF-3', ingredients: { 'MIN-001': 1 }, seed: '42' }, r, { 'INF-3': 'biped' })

test('All 24 connection orders across all eight directions agree with the simulation', () => {
  let n = 0
  for (const [p, reference] of jobs) {
    const value = audit(p.nodes, p.edges, r)
    if (!reference) {
      assert.ok(value.error)
      continue
    }
    n++
    assert.deepEqual(value, reference)
    const draft = { ...build(), plan: p }
    assert.ok(validRose(draft, catalog))
    assert.equal(problem(p, state, catalog), '')
  }
  assert.equal(jobs.length, 192)
  assert.ok(n > 174)
})
test('A complete circuit survives hundreds of pen samples, interrupted strokes and every turn of the dial', () => {
  for (let k = 0; k < 8; k++) {
    let draft = build()
    draft.plan.nodes = wheel(k)
    draft.tool = 'trace'
    for (let i = 0; i < 6; i++) {
      const a = draft.plan.nodes[i],
        b = draft.plan.nodes[(i + 1) % 6]
      for (let j = 1; j <= 145; j++) {
        const point = [0, 1].map((m) => Math.round(a[m] + ((b[m] - a[m]) * j) / 160))
        const x = ink(draft, point, r)
        assert.ok(!x.error, x.error)
        if (j === 72) {
          assert.ok(draft.stroke.length >= 16 && draft.stroke.length <= r.samples)
          draft = JSON.parse(JSON.stringify(draft))
          assert.ok(validRose(draft, catalog))
        }
        if (x.written) break
      }
      assert.equal(draft.plan.edges.length, i + 1)
    }
    const p = draft.plan
    assert.deepEqual(amounts(p), { 'MIN-001': 1 })
    assert.equal(audit(p.nodes, p.edges, r).sector, k)
    assert.equal(problem(p, state, catalog), '')
    assert.ok(validRose(draft, catalog))
    assert.deepEqual(ink(draft, [0, 0], r), { done: true })
  }
})
test('Fast drags cannot cross a third stone silently. Rejected moves do not detach a stroke', () => {
  const draft = build(),
    p = draft.plan
  assert.ok(hits([100, 300], [900, 300], [500, 360]))
  assert.ok(!hits([100, 300], [900, 300], [500, 361]))
  assert.ok(join(draft, 5, r))
  assert.equal(join(draft, 1, r), '')
  const before = JSON.stringify(draft)
  assert.ok(moveStone(p, 1, p.nodes[2], false, r))
  assert.equal(JSON.stringify(draft), before)
  assert.equal(moveStone(p, 1, [510, 120], true, r), '')
  for (const i of [2, 3, 4, 5, 0]) assert.equal(join(draft, i, r), '')
  p.nodes[0][2] = (p.nodes[0][2] + 4) % 8
  assert.ok(audit(p.nodes, p.edges, r).focus < 100)
  faceLinks(p)
  assert.equal(audit(p.nodes, p.edges, r).focus, 100)
  p.bowls[1] = ['MIN-001', 2]
  assert.deepEqual(amounts(p), { 'MIN-001': 3 })
  assert.match(problem(p, state, catalog), /réserve/)
})
test('F2 rejects forged names, impossible cups, malformed lines, a substituted target and stale extra fields', () => {
  const good = build()
  assert.ok(validRose(good, catalog))
  for (const spoil of [
    (d) => (d.slot = '1'),
    (d) => d.plan.nodes[2].push(8),
    (d) => (d.plan.bowls[4] = ['MIN-X', 2]),
    (d) => (d.plan.bowls[0][1] = true),
    (d) => (d.plan.seed = '<x>'),
    (d) => (d.plan.target = 'REP-110'),
    (d) => d.plan.edges.push([3, [[0, 0]]]),
    (d) => (d.plan.extra = 0),
    (d) => d.stroke.push([500, 500]),
    (d) => (d.plan.nodes[5][0] = NaN),
    (d) => (d.plan.mode = 'direct'),
  ]) {
    const draft = structuredClone(good)
    spoil(draft)
    assert.ok(!validRose(draft, catalog))
  }
})
test('A dense unfinished line is bounded, valid and retains the actual endpoint', () => {
  const draft = build()
  draft.tool = 'trace'
  for (let n = 0; n < 600; n++)
    ink(draft, [400 + Math.round(48 * Math.cos(n)), 400 + Math.round(48 * Math.sin(n))], r)
  ink(draft, [470, 490], r)
  assert.deepEqual(draft.stroke.at(-1), [470, 490])
  assert.equal(draft.stroke.length, r.samples)
  assert.ok(validRose(draft, catalog))
})
