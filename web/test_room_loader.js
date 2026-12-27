import test from 'node:test'
import assert from 'node:assert/strict'
import { roomLoader } from './src/room-loader.js'

test('A requested room loads exactly once even when restore and a visit overlap', async () => {
  const calls = []
  const { art, prepare } = roomLoader({
    dome: () => {
      calls.push('dome')
      return { createDome: () => 42, createClock: () => 43, notArt: 24, createMist: 'wrong' }
    },
    attic: () => {
      calls.push('attic')
      return { createAttic: () => 44 }
    },
  })
  for (const name of ['hall', undefined, 'constructor', '__proto__', ['dome'], {}])
    assert.equal(prepare(name), undefined)
  const first = prepare('dome')
  assert.equal(first, prepare('dome'))
  assert.equal(art.createDome, undefined)
  await first
  assert.deepEqual(calls, ['dome'])
  assert.deepEqual(Object.keys(art), ['createDome', 'createClock'])
  assert.equal(prepare('dome'), undefined)
  assert.equal(art.createDome(), 42)
  await prepare('attic')
  assert.equal(art.createAttic(), 44)
  assert.equal(art.createClock(), 43)
  assert.deepEqual(calls, ['dome', 'attic'])
})

test('Unsuccessful imports do not leave partial rooms or poison later visits', async () => {
  let failed = true
  const load = new Error('fetch failed')
  const { art, prepare } = roomLoader({
    attic: () => ({ createAttic: () => 4 }),
    dome: async () => {
      if (failed) throw load
      return { createDome: () => 42 }
    },
  })
  await prepare('attic')
  await assert.rejects(prepare('dome'), (e) => e.cause === load && e.message.includes('rechargez'))
  assert.equal(art.createAttic(), 4)
  assert.equal(art.createDome, undefined)
  failed = false
  await prepare('dome')
  assert.equal(art.createDome(), 42)
})
