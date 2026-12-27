import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { cellCentres, throughGlass, transmission } from './src/glass-sound.js'
import { resonance } from './src/resonance.js'
import { paneState } from './src/pane-fall.js'

test('Reciprocal sound paths hit the arch at the rendered heights and do not muffle the walkway', () => {
  const panes = cellCentres.map(() => ({ elapsed: 2, bands: [0, 0, 0] }))
  for (const [i, cx] of cellCentres.entries()) {
    for (let j = 0; j <= 96; j++) {
      const x = -1.85 + (3.7 * j) / 96
      const z = 1.82 - 1.17 * (x / 1.98) ** 2
      const inside = [cx, 1.3, 0]
      const outside = [cx + x * 3, 1.3, z * 3]
      const p = throughGlass(outside, inside, panes)
      assert.equal(p.i, i)
      assert.ok(Math.abs(p.t - 1 / 3) < 1e-8 && Math.abs(p.hit - x) < 1e-8)
      assert.deepEqual(p, throughGlass(inside, outside, panes))
      assert.equal(p.glass, 1)
      assert.ok(transmission(p, 20000)[0] <= 2680)
    }
    assert.equal(throughGlass([cx, 2, 4], [cx, 1.6, 1.86], panes), null)
    assert.equal(throughGlass([cx, 1, 1], [cx, 1.4, 0], panes), null)
    const high = throughGlass([cx, 4.8, 4], [cx, 4.8, 0.1], panes)
    assert.equal(high.stone, 1)
    assert.ok(transmission(high, 20000)[0] < 750)
  }
})
test('Damage opens a path from bottom to top in phase with each of the ninety-six falling pieces', () => {
  const state = paneState()
  const slot = { room: 'sommet' }
  const read = (height, p) => throughGlass([0, height, 4], [0, height, 0], [null, p, null]).glass
  assert.equal(read(1, state(slot, 0.1, true)), 1)
  slot.breach = { aggravated: true, progress: 0 }
  assert.equal(read(1, state(slot, 0.1, true)), 1)
  const moving = read(1, state(slot, 0.15, true))
  assert.ok(moving > 0 && moving < 1)
  for (let n = 0; n < 4; n++) {
    slot.breach.progress = n
    const sample = state(slot, 1, true)
    for (const [i, y] of [0.8, 2.25, 3.6].entries()) assert.equal(read(y, sample), Number(i < n))
  }
})
test('One triggered volume pass for three cells, with no emission on a reload or a change of aisle', () => {
  const root = new T.Group()
  const fx = resonance(root)
  const slots = [{ room: 'first' }, { room: 'second', breach: { aggravated: true } }, null]
  const step = (motion = true, age = 2) =>
    slots.forEach((s, i) => fx.step(i, s, { elapsed: age }, 0.05, motion))
  step()
  assert.equal(root.children.length, 0)
  fx.signal(0, true)
  step(false)
  assert.equal(root.children.length, 0)
  fx.signal(0, false)
  step(true, 0)
  const plume = root.children[0]
  assert.equal(plume.count, 21)
  assert.equal(plume.material.uniforms.fogBank.value.isData3DTexture, true)
  assert.deepEqual(fx.kind.toArray(), [1, 3, 0])
  for (let i = 0; i < 36; i++) step()
  assert.ok(!plume.visible)
  fx.signal(0, true)
  step()
  assert.equal(fx.kind.x, 2)
  assert.ok(plume.visible)
  slots[0] = { room: 'fourth' }
  step()
  assert.ok(!plume.visible)
  assert.equal(root.children.length, 1)
  fx.dispose()
  plume.material.uniforms.fogBank.value.dispose()
  plume.material.dispose()
  plume.geometry.dispose()
})
