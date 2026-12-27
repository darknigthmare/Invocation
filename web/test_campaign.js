import test from 'node:test'
import assert from 'node:assert/strict'
import { simulate } from '../tools/campagnes.mjs'
import { advanceCareer, rankOf, ranks, studies, validCareer } from './src/scholarship.js'

test('Real API paths survive empty stocks, bankruptcy and twelve portable checkpoints', () => {
  const cases = simulate()
  assert.equal(cases.length, 4)
  for (const sample of cases) {
    assert.equal(sample.cash, 500 + sample.received - sample.spent)
    assert.equal(sample.suspended.length, 3)
    assert.ok(sample.lowest >= 0)
    assert.equal(sample.ranks.length, ranks.length)
  }
  assert.equal(cases.find((c) => c.mode === 'faillite').lowest, 0)
  assert.ok(cases.find((c) => c.mode === 'rupture').market > 0)
  assert.ok(cases.find((c) => c.mode === 'disette').depleted >= 3)
})

test('All legacy achievements count. Fresh ledgers leave previous promotion dates unknown', () => {
  const completed = studies.slice(0, 10).map((row) => row[0])
  const state = { credits: 37, cycles: 53, wing: { scout: { rescues: 0 } }, contracts: [], relics: [] }
  const { career, studies: legacy } = advanceCareer(completed, null, null, 'load', null, { state })
  assert.deepEqual(completed, legacy)
  assert.ok(validCareer(career, state))
  assert.equal(rankOf(legacy.length).title, 'Maître des entités')
  assert.ok(career.dates.every((n) => n === null))
  for (const bad of [
    { received: -12 },
    { base: 55 },
    { begin: 54 },
    { spent: true },
    { dates: [[1, 0, 0]] },
    { emptyOffers: '2' },
  ])
    assert.equal(validCareer({ ...career, ...bad }, state), false)
})
