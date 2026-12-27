import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { finishMaps, carved } from './src/engraving.js'
import { chips } from './src/mortar-physics.js'

test('Basalt, brass and horn share correlated maps with linear, normalized tangent normals', () => {
  const keys = ['basalt', 'brass', 'horn']
  const swatches = keys.map((k) => finishMaps(k, 434, 64))
  for (const [i, s] of swatches.entries()) {
    assert.equal(s.map.colorSpace, T.SRGBColorSpace)
    assert.equal(s.normalMap.colorSpace, T.NoColorSpace)
    assert.equal(s.metalnessMap, s.roughnessMap)
    assert.equal(s.aoMap, s.metalnessMap)
    assert.equal(s.aoMap.wrapT, T.RepeatWrapping)
    const normal = s.normalMap.image.data
    const metal = s.aoMap.image.data
    let min = 255,
      max = 0
    for (let k = 0; k < normal.length; k += 4) {
      const t = Math.hypot(normal[k] / 127.5 - 1, normal[k + 1] / 127.5 - 1, normal[k + 2] / 127.5 - 1)
      assert.ok(Math.abs(t - 1) < 0.008)
      min = Math.min(min, metal[k])
      max = Math.max(max, metal[k])
      assert.ok(i === 1 ? metal[k + 2] > 110 : metal[k + 2] < 10)
    }
    assert.ok(max - min > 60)
    assert.deepEqual(s.map.image.data, finishMaps(keys[i], 434, 64).map.image.data)
    assert.notDeepEqual(s.map.image.data, swatches[(i + 1) % 3].map.image.data)
  }
  const m = carved('horn')
  let freed = 0
  for (const key of ['map', 'normalMap', 'aoMap']) m[key].addEventListener('dispose', () => freed++)
  m.dispose()
  assert.equal(freed, 3)
})

test('All 57 fragments stay inside the mill, bounce and settle identically at different frame rates', () => {
  const coarse = chips(),
    fine = chips()
  for (let stage = 1; stage <= 4; stage++) {
    coarse.strike(stage, 3, true)
    fine.strike(stage, 3, true)
    assert.equal(fine.bodies.length, 3 * (7 + stage * 3))
    let maxY = 0
    for (let f = 0; f < 36; f++) {
      coarse.update(1 / 30, 0.12)
      for (let j = 0; j < 4; j++) fine.update(1 / 120, 0.12)
      assert.deepEqual(coarse.bodies, fine.bodies)
      for (const b of fine.bodies) {
        const d = Math.hypot(b.x, b.z)
        maxY = Math.max(maxY, b.y)
        assert.ok(b.y >= b.r && d + b.r <= 0.862)
      }
    }
    assert.ok(maxY > 0.3)
    assert.ok(fine.bodies.every((b) => b.y <= b.r + 0.012))
  }
})

test('A restored partial stroke and reduced motion never throw fragments', () => {
  const pile = chips()
  pile.strike(2, 2, false)
  const snapshot = structuredClone(pile.bodies)
  for (let i = 0; i < 64; i++) assert.equal(pile.update(1 / 30, 0.21), false)
  assert.deepEqual(pile.bodies, snapshot)
  pile.strike(0, 0, false)
  assert.equal(pile.bodies.length, 0)
})
