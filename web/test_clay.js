import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { blank, duplicate, journal, validSeed, variation, validModel } from './src/clay-rules.js'

const run = (code, input) =>
  JSON.parse(
    execFileSync(process.env.PYTHON || 'python', ['-B', '-c', code], {
      cwd: new URL('.', import.meta.url),
      input,
      maxBuffer: 4 * 1024 * 1024,
    }),
  )
const catalog = run(`
import json
from server import catalog
c=catalog()
print(json.dumps({k:c[k] for k in ['rigs','modules','loom','chapters','carillon']}))`)
const creative = { journey: { mode: 'creative' } }
test('All 358 variations survive Python import as unique editable 64-bit models', () => {
  const designs = catalog.rigs.map(({ id, rig }, index) => {
    const start = blank(catalog, id, rig)
    assert.ok(validModel(creative, catalog, start))
    const sample = variation(catalog, { ...start, seed: String(2n ** 64n - 1n - BigInt(index)) }, rig)
    assert.ok(validModel(creative, catalog, sample))
    return sample
  })
  const result = run(
    `
import sys,json
import server,chapters
w=server.start_game({'args':dict(scenario="journey",mode="creative",collection="chaos")})
ids=[chapters.imprint(w,dict(item,number=i)) for i,item in enumerate(json.load(sys.stdin))]
w=server.World.load(w.dump())
print(json.dumps([dict(genome=dict(family=e.genome.family,seed=str(e.genome.seed)),
  anatomy=e.anatomy,personality=e.personality) for e in (w.entities[uid] for uid in ids)]))`,
    JSON.stringify(designs),
  )
  assert.equal(designs.length, 358)
  assert.equal(new Set(designs.map((m) => m.seed)).size, 358)
  assert.deepEqual(result.map(duplicate), designs)
})
test('Studio drafts are only accepted for compatible families, chapters, seeds and categorical values', () => {
  const base = blank(catalog, 'INF-3', 'biped')
  for (const x of [true, '', 0, 1.3, 1n, [], {}, '-42', '00', '7.0', '1e6', '７', '0\n', String(2n ** 64n)])
    assert.equal(validSeed(x), false)
  for (const x of ['0', '42', String(2n ** 64n - 1n)]) assert.equal(validSeed(x), true)
  for (const x of [
    null,
    {},
    [],
    { ...base, meta: 1 },
    { ...base, seed: 42 },
    { ...base, family: 'REP-110' },
    { ...base, temper: 'rogue' },
    { ...base, anatomy: { ...base.anatomy, eyes: -2 } },
    { ...base, anatomy: { ...base.anatomy, surface: '<unsafe>' } },
  ])
    assert.equal(validModel(creative, catalog, x), false)
  assert.equal(validModel({ journey: { mode: 'sandbox' } }, catalog, base), false)
})
test('Thirty-two stored states, a bounded undo and a new editing branch', () => {
  const stack = journal({ x: 0 })
  for (let i = 1; i <= 200; i++) assert.ok(stack.push({ x: i }))
  assert.equal(stack.push({ x: 200 }), false)
  for (let i = 0; i < 50; i++) stack.go(-1)
  assert.equal(stack.value.x, 169)
  assert.equal(stack.undoable, false)
  assert.equal(stack.redoable, true)
  stack.go(1)
  stack.push({ x: 501 })
  assert.equal(stack.redoable, false)
  assert.equal(stack.go(1).x, 501)
  assert.equal(stack.go(-1).x, 170)
})
