import { test } from 'node:test'
import assert from 'node:assert/strict'
import { charms, createConcord, whisperKey } from './src/concord.js'
import { createCharm } from './src/talismans.js'
import { Box3, Vector3 } from 'three'

test('Solo accepts one real object and ignores the other keyboard', () => {
  const vote = createConcord()
  assert.equal(vote.present(1, 'other'), 'ignore')
  assert.equal(vote.present(2, 'sun'), 'ignore')
  for (const id of charms) assert.equal(vote.present(1, id), 'offer')
})

test('All 18 pairs resolve exactly once in either order, repeated presses cannot confirm', () => {
  for (const who of [1, 2])
    for (const a of charms)
      for (const b of charms) {
        const vote = createConcord()
        vote.reset(true)
        assert.equal(vote.present(who, a), 'wait')
        assert.equal(vote.waiting, who)
        assert.equal(vote.present(who, b), 'ignore')
        assert.equal(vote.present(3 - who, b), a === b ? 'offer' : 'retry')
        assert.equal(vote.waiting, undefined)
      }
})

test('Closing, switching residents or saving never transfers an unfinished pair', () => {
  const vote = createConcord()
  vote.reset(true)
  vote.present(2, 'feather')
  vote.reset(true)
  assert.equal(vote.present(1, 'feather'), 'wait')
  vote.reset()
  assert.equal(vote.waiting, undefined)
  assert.equal(vote.team, false)
})

test('The two roles share no bindings and retain navigation in solo', () => {
  for (const [i, key] of ['Down', 'Right', 'Left'].entries()) {
    assert.equal(whisperKey('Digit' + (i + 1), true), 'present:' + charms[i])
    assert.equal(whisperKey('Arrow' + key, true), 'second:' + charms[i])
  }
  assert.equal(whisperKey('ArrowRight', false), 'listen:1')
  assert.equal(whisperKey('Digit0', true), undefined)
})

test('The three detailed meshes fit their selectable disk and their stand', () => {
  for (let i = 0; i < 3; i++) {
    const { seal, base } = createCharm(i)
    for (const mesh of [seal, base]) {
      const size = new Box3().setFromObject(mesh).getSize(new Vector3())
      assert.ok(size.x > 0.53 && size.x < 0.78)
      assert.ok(size.y > 0.26 && size.y < 0.68)
      assert.ok(mesh.children.length === 2)
      mesh.traverse((o) => {
        if (o.isMesh) {
          assert.ok(o.geometry.attributes.position.array.every(Number.isFinite))
          o.geometry.dispose()
          o.material.dispose()
        }
      })
    }
  }
})
