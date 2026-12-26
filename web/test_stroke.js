import test from 'node:test'
import assert from 'node:assert/strict'
import { extend, glyphs } from './src/stroke.js'

test('Sparse strokes visit each seal once in travel order', () => {
  assert.deepEqual(
    glyphs([
      [0, 366],
      [580, 366],
      [0, 366],
    ]),
    ['stability', 'form'],
  )
  assert.deepEqual(
    glyphs([
      [580, 366],
      [0, 366],
    ]),
    ['form', 'stability'],
  )
  assert.deepEqual(glyphs([[290, 139]]), ['origin'])
  assert.deepEqual(
    glyphs([
      [20, 0],
      [20, 580],
    ]),
    [],
  )
})

test('Bounded draft keeps its endpoints and previously touched seals after many samples', () => {
  const path = [
    [290, 139],
    [421, 366],
  ]
  for (let i = 0; i < 1200; i++) {
    extend(path, [420 + Math.round(70 * Math.cos(i / 6)), 290 + Math.round(70 * Math.sin(i / 6))])
    assert.ok(path.length <= 300)
  }
  extend(path, [557, 290])
  assert.deepEqual(path[0], [290, 139])
  assert.deepEqual(path.at(-1), [557, 290])
  assert.deepEqual(glyphs(path), ['origin', 'form'])
  extend(path, [159, 366])
  assert.deepEqual(glyphs(path), ['origin', 'form', 'stability'])
})
