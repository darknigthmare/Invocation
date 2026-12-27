import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { selection, keepPage } from './src/folio.js'

// Read the server's real table. No duplicated species fixtures here.
const catalog = JSON.parse(
  execFileSync('python', ['-B', '-c', 'import json,server; print(json.dumps(server.catalog()))'], {
    cwd: new URL('.', import.meta.url),
    encoding: 'utf8',
  }),
)
const rig = Object.fromEntries(catalog.rigs.map((r) => [r.id, r.rig]))
const active = catalog.packs.map((p) => p.id)
test('Every harvested resource is searchable, with disjoint results across all 358 cards', () => {
  const { counts, total } = selection(catalog, active, rig, {})
  assert.equal(total, 358)
  assert.equal(counts.size, 8)
  const ids = new Set()
  for (const [yieldId, count] of counts) {
    assert.ok(catalog.ingredients.some((c) => c.id === yieldId))
    const { rows } = selection(catalog, active, rig, { yieldId })
    assert.equal(rows.length, count)
    for (const { id } of rows) {
      assert.ok(!ids.has(id))
      assert.equal(catalog.byproducts[rig[id]], yieldId)
      ids.add(id)
    }
  }
  assert.equal(ids.size, total)
})
test('Switching off each expansion replaces hidden bookmarks and retains a valid filter', () => {
  const core = selection(catalog, ['CORE'], rig, {})
  assert.equal(core.total, 212)
  for (const { id, pack } of catalog.creatures) {
    const game = {
      catalog,
      rig,
      active: ['CORE', pack],
      form: { folio: id, yieldId: catalog.byproducts[rig[id]] },
    }
    keepPage(game)
    assert.equal(game.form.folio, id)
    game.active = ['CORE']
    keepPage(game)
    assert.ok(core.rows.some((r) => r.id === game.form.folio))
    if (pack === 'CORE') assert.equal(game.form.folio, id)
    if (core.counts.has(catalog.byproducts[rig[id]]))
      assert.equal(game.form.yieldId, catalog.byproducts[rig[id]])
  }
  const game = { catalog, rig, active: ['CORE'], form: { folio: 'missing', yieldId: 'not-available' } }
  keepPage(game)
  assert.deepEqual(game.form, { folio: core.row.id, yieldId: '' })
})
