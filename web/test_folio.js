import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { selection, keepPage } from './src/folio.js'

import { wards } from './src/wards.js'
import { ritualFamily } from './src/ritual-clock.js'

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

test('All 64 theme combinations keep the same cards, selection and live gallery subjects', () => {
  const themes = Object.values(catalog.filters)
  const byId = Object.fromEntries(catalog.creatures.map((c) => [c.id, c]))
  const form = { ward: 'physical' }
  const state = { habitats: {}, entities: {}, power: {}, breaches: {} }
  for (let mask = 0; mask < 2 ** themes.length; mask++) {
    const excluded = new Set(themes.flatMap(({ packs }, i) => (mask & (1 << i) ? packs : [])))
    const game = { catalog, rig, byId, active: active.filter((p) => !excluded.has(p)), form, state }
    const { rows } = selection(catalog, game.active, rig, form)
    const shown = new Set(rows.map((c) => c.id))
    for (const { id, pack } of catalog.creatures) {
      const expected = !excluded.has(pack)
      assert.equal(shown.has(id), expected)
      form.folio = id
      state.entities = { test: { habitat: form.ward, genome: { family: id, rig: rig[id] } } }
      const { current } = wards(game)
      assert.ok(current.occupied)
      assert.equal(current.uid, expected ? 'test' : null)
      assert.equal(current.resident, expected ? state.entities.test : null)
      if (!expected) {
        keepPage(game)
        assert.ok(shown.has(form.folio))
      }
    }
  }
})

test('All 15 mascot portraits keep the harmless chibi manifestation even alongside adult packs', () => {
  let count = 0
  for (const { id, pack } of catalog.creatures) {
    const family = ritualFamily({ genome: { family: id, rig: rig[id] } })
    if (pack === 'DLC08') {
      assert.equal(family, 'chibi', id)
      count++
    } else assert.notEqual(family, 'chibi', id)
  }
  assert.equal(count, 15)
})

test('Masking an individual card keeps the cell occupied without any preview, including CORE', () => {
  const byId = Object.fromEntries(catalog.creatures.map((c) => [c.id, c]))
  for (const { id } of catalog.creatures) {
    const state = {
      masked_families: [id],
      habitats: {},
      power: {},
      breaches: {},
      entities: { alpha: { habitat: 'physical', genome: { family: id } } },
    }
    const form = { ward: 'physical', folio: id }
    const game = { catalog, rig, byId, active, state, form }
    const { rows } = selection(catalog, active, rig, form, state.masked_families)
    assert.equal(rows.length, 357)
    assert.ok(!rows.some((r) => r.id === id))
    keepPage(game)
    assert.notEqual(form.folio, id)
    const { current } = wards(game)
    assert.ok(current.occupied)
    assert.equal(current.uid, null)
    assert.equal(current.resident, null)
    state.masked_families = []
    assert.equal(wards(game).current.uid, 'alpha')
  }
  const state = { masked_families: Object.keys(byId) }
  const form = { ward: 'physical', folio: 'INF-3' }
  keepPage({ catalog, rig, byId, active, state, form })
  assert.equal(form.folio, '')
})
