import test from 'node:test'
import assert from 'node:assert/strict'
import { discoveries, draft, validDraft, readCrown, sample } from './src/astral.js'

const points = [
  [120, 265],
  [290, 750],
  [500, 135],
  [710, 750],
  [880, 265],
]
const rules = { points, radius: 120, minimum: 20, target: 60, limit: 300, liquids: ['LIQ-001', 'LIQ-002'] }
const inspect = (path, dose = 60) => readCrown({ path, dose }, rules)
test('Crown follows one order, merging repeated samples and ignoring blank space', () => {
  const path = []
  for (const p of points) sample(path, p, rules.limit)
  assert(path.length > points.length)
  assert.deepEqual(inspect(path), {
    direction: 'forward',
    order: [0, 1, 2, 3, 4],
    wrong: false,
    score: 100,
    grade: 3,
    stability: 100,
  })
  assert.equal(inspect([...path].reverse()).direction, 'reverse')
  assert.equal(inspect([[0, 265], [0, 0], ...points]).score, 100)
  assert.equal(inspect([points[1], ...points]).wrong, true)
  assert.equal(inspect(points.slice(0, 4)).direction, undefined)
  assert.equal(inspect([...points, points[3]]).wrong, true)
})
test('Precision floors each distance before division and includes exact boundaries', () => {
  for (const [delta, score, grade] of [
    [13, 90, 3],
    [14, 89, 2],
    [37, 70, 2],
    [38, 69, 1],
    [120, 0, 1],
  ]) {
    const path = points.map(([x, y]) => [x, y + delta])
    const result = inspect(path, 20)
    assert.deepEqual([result.score, result.grade, result.stability], [score, grade, 30 + grade * 10])
  }
  assert.equal(inspect(points.map(([x, y]) => [x + 1, y + 120])).direction, undefined)
  assert.equal(inspect(points.map(([x, y]) => [x + 4, y + 13])).score, 90)
})
test('Freehand retains the first point, skips jitter and respects the sample budget', () => {
  const path = []
  sample(path, [0, 0], 300)
  sample(path, [5, 6], 300)
  assert.deepEqual(path, [[0, 0]])
  for (let i = 0; i < 20; i++) sample(path, [1000 * (i % 2), 300], 300)
  assert.equal(path.length, 300)
  assert(path.flat().every(Number.isInteger))
})
test('A portable draft accepts partial work but binds an arrival to its original recipe', () => {
  const recipe = { liquid: 'LIQ-001', seed: '18446744073709551615', dose: 60, path: points }
  const state = { entities: { dragon: { astral: recipe } } }
  const form = draft(recipe)
  const check = (patch) => validDraft({ ...form, ...patch }, state, rules)
  assert(check({ path: [] }))
  assert(validDraft(draft(), state, rules))
  assert(check({ seed: '-9223372036854775808' }))
  for (const patch of [
    { stage: 'other' },
    { dose: 19 },
    { liquid: 'LIQ-000' },
    { dose: 101 },
    { seed: 1 },
    { seed: '2.0' },
    { seed: '18446744073709551616' },
    { seed: '-9223372036854775809' },
    { path: [[1001, -1]] },
    { path: [[2.1, 3]] },
    { path: Array(301).fill([0, 0]) },
    { stage: 'arrived' },
    { uid: 'dragon' },
    { unsafe: 1 },
  ])
    assert(!check(patch))
  const arrival = { stage: 'arrived', uid: 'dragon' }
  assert(check(arrival))
  assert(!check({ ...arrival, uid: '__proto__' }))
  form.path[0][0] = 200
  assert(!check(arrival))
  assert.equal(recipe.path[0][0], 120)
})

test('The four pages count birth recipes independently of echoes and mutation', () => {
  const fire = { astral: { score: 90, dose: 60, direction: 'forward', liquid: 'LIQ-001' } }
  const small = { astral: { score: 69, dose: 49, direction: 'reverse', liquid: 'LIQ-001' } }
  const large = { astral: { score: 99, dose: 71, direction: 'forward', liquid: 'LIQ-002' } }
  const echo = { astral: null, echo_of: 'small', anatomy: { scale_percent: 150 } }
  assert.deepEqual(discoveries({ echo }), [false, false, false, false])
  assert.deepEqual(discoveries({ small, echo }), [false, false, false, false])
  assert.deepEqual(discoveries({ small, echo, fire }), [true, true, false, false])
  assert.deepEqual(discoveries({ small, echo, fire, large }), [true, true, true, true])
})
