import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createCreature } from './src/creatures.js'

function shader(material) {
  const program = { ...T.ShaderLib.standard, uniforms: {} }
  material.onBeforeCompile(program)
  return program.fragmentShader
}

test('A wing batch keeps opaque ornaments apart from the light-transmitting panels', () => {
  const actor = createCreature('flying', 42, { wings: 4, surface: 'scaled' }, 'REP-110')
  let wings = 0
  actor.group.traverse((object) => {
    if (!object.parent?.name.startsWith('Wing:') || !object.material?.isMeshStandardMaterial) return
    const { index, attributes } = object.geometry
    const membrane = (i) => attributes.uv.getY(i) > 1.5
    let tissue = 0
    for (let i = 0; i < attributes.uv.count; i++) {
      const v = attributes.uv.getY(i) - (membrane(i) ? 2 : 0)
      assert.ok(v >= 0 && v <= 1)
      if (membrane(i)) tissue++
    }
    assert.ok(tissue > 0 && tissue < attributes.uv.count)
    // Interpolation across two tiles would paint a glowing metal seam.
    for (let i = 0; i < index.count; i += 3) {
      assert.equal(membrane(index.getX(i)), membrane(index.getX(i + 1)))
      assert.equal(membrane(index.getX(i)), membrane(index.getX(i + 2)))
    }
    wings++
  })
  assert.equal(wings, 4)
  actor.dispose()
})

test('Both faces of a manta fin share the same tapered rest thickness through a swim stroke', () => {
  const actor = createCreature('serpentine', 42, { surface: 'spectral' }, 'AQU-105')
  const { dorsal, uv } = actor.group.getObjectByName('Disc').geometry.attributes
  const row = uv.array.findIndex((u, i) => i % 2 === 0 && u > 0) / 2
  const mid = (uv.count - row) / 2
  assert.ok(dorsal.getY(mid + row / 4) > 0.5)
  for (let i = mid; i < dorsal.count; i += row) {
    for (let j = 1; j < row / 2; j++) {
      const width = dorsal.getY(i + j)
      assert.ok(width >= 0 && width <= 0.53)
      assert.ok(Math.abs(width - dorsal.getY(i + row - j)) < 1e-6)
      assert.equal(width, dorsal.getY(2 * mid - i + j))
      if (i > mid) assert.ok(width <= dorsal.getY(i - row + j))
    }
  }
  assert.equal(dorsal.getY(row / 4), 0)
  const rest = dorsal.array.slice()
  actor.update(1.7, 0.17, 'idle')
  assert.deepEqual(dorsal.array, rest)
  actor.dispose()
})

test('Only organic membranes extend the standard direct lighting stage, including on mixed rigs', () => {
  for (const [rig, family, surface, expected] of [
    ['flying', 'INS-105', 'crystal', 1],
    ['serpentine', 'AQU-105', 'spectral', 2],
    ['flying', 'REP-110', 'scaled', 1],
    ['flying', 'INS-104', 'chitin', 1],
    ['biped', undefined, 'smooth', 1],
    ['flying', 'INS-105', 'metal', 0],
    ['flying', 'REP-110', 'metal', 0],
    ['quadruped', undefined, 'scaled', 0],
  ]) {
    const actor = createCreature(rig, 42, { wings: 4, surface }, family)
    const materials = new Set()
    actor.group.traverse(({ material }) => {
      if (material?.isMeshStandardMaterial) materials.add(material)
    })
    let count = 0
    for (const material of materials) {
      const source = shader(material)
      if (!material.defines.THIN_MEMBRANE) {
        assert.doesNotMatch(source, /RE_Direct_Tissue/)
        continue
      }
      count++
      const wrapper = source.indexOf('#define RE_Direct RE_Direct_Tissue')
      const transmission = source.indexOf('tissueTransmission =')
      const lightLoop = source.indexOf('#include <lights_fragment_begin>')
      assert.ok(wrapper > 0 && wrapper < transmission && transmission < lightLoop)
      assert.match(source, /RE_Direct_Physical\(/)
    }
    assert.equal(count, expected, family ?? rig)
    actor.dispose()
  }
})
