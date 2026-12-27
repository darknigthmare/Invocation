import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { pocket, patternFor } from './src/pocket.js'
import { createCreature } from './src/creatures.js'
import { residentCaption, voiceBank } from './src/resident-voice.js'
const roster = JSON.parse(readFileSync(new URL('../data/creatures/rig_profiles.json', import.meta.url)))
const toys = roster.filter((row) => /^(CHI-|DLC08-)/.test(row.id))

test('Fifteen pocket patterns match the saved catalogue, including the two extra lids on the hydra', () => {
  assert.equal(toys.length, 15)
  assert.deepEqual(Object.keys(pocket).sort(), toys.map((t) => t.id).sort())
  const distinct = new Set()
  const counts = [2, 4, 6]
  for (const { id, rig } of toys) {
    const [base, pattern] = patternFor(id, rig)
    assert.equal(base, rig)
    assert.equal(patternFor(id, 'floating'), null)
    distinct.add(pattern)
    for (const eyes of counts) {
      if (
        (rig === 'quadruped' && eyes === 4) ||
        (rig === 'serpentine' && eyes === 6) ||
        (rig === 'flying' && eyes === 6)
      )
        continue
      const arms = rig === 'biped' ? 4 : rig === 'quadruped' ? 0 : 2
      const legs = rig === 'quadruped' ? 4 : rig === 'serpentine' ? 0 : 2
      const wings = rig === 'flying' ? 4 : 0
      const heads = id === 'CHI-1' || id === 'DLC08-A2' ? 3 : 1
      const actor = createCreature(rig, 27, { head: 'horned', arms, legs, eyes, wings, tail: 'spined' }, id)
      for (const [key, n] of Object.entries({ arms, legs, eyes, wings, tail: 1, mouth: 1, head: heads })) {
        assert.equal(actor.sockets[key].length, n, id + ' ' + key)
      }
      assert.equal(actor.group.name, 'Creature:' + id)
      const head = actor.group.getObjectByName('Head')
      const lid = head.getObjectByName('Lids:0')
      assert.ok(lid.children.some((o) => o.isMesh))
      actor.update(0.2, 1, 'idle')
      actor.update(1.3, 1, 'sleeping')
      assert.ok(lid.scale.y < 0.14, id)
      actor.attention(-0.6, 0.25, 'accept', 1)
      actor.update(2.4, 1, 'friendly')
      assert.ok(lid.scale.y > 0.62, id)
      assert.ok(actor.portraitFocus(new T.Vector3()).toArray().every(Number.isFinite))
      const body = actor.group.getObjectByName('Pinafore')
      assert.ok(body.children.some((o) => o.material?.defines?.WOVEN === 1))
      actor.dispose()
    }
  }
  assert.equal(distinct.size, 15)
})

test('Breathing, greetings and games drive each accessory through a local joint', () => {
  for (const [id, part] of [
    ['DLC08-A3', 'Brow plate'],
    ['DLC08-A4', 'Pileus'],
    ['DLC08-A5', 'Lid'],
    ['DLC08-B1', 'Elytron:-1'],
    ['DLC08-B2', 'Squall'],
    ['DLC08-B4', 'Tambourine'],
    ['DLC08-B6', 'Seedling'],
    ['CHI-3', 'Orrery'],
    ['DLC08-B5', 'Wing:-1:0'],
  ]) {
    const rig = pocket[id][0]
    const actor = createCreature(rig, 42, {}, id)
    const joint = actor.group.getObjectByName(part)
    assert.ok(joint, id)
    const movement = new Set()
    for (let i = 0; i < 24; i++) {
      actor.update(i / 12, 0.083, 'playing')
      actor.group.updateMatrixWorld(true)
      movement.add(
        joint.matrixWorld
          .toArray()
          .map((n) => n.toFixed(5))
          .join('/'),
      )
    }
    assert.equal(movement.size, 24, id)
    actor.dispose()
  }
})

test('135 pocket voice clips have a silent join, bounded amplitude, energy and individual captions', () => {
  const bank = voiceBank({
    createBuffer: (channels, n, rate) => {
      const a = new Float32Array(n)
      return { getChannelData: () => a, duration: n / rate }
    },
  })
  const captions = new Set()
  for (const { id: family, rig } of toys) {
    const e = { genome: { rig, family, seed: '42' } }
    for (const reaction of 'feed care play transfer alert hatch apparition greet rest'.split(' ')) {
      const clip = bank(e, reaction)
      const wave = clip.getChannelData(0)
      assert.equal(wave[0], 0)
      assert.equal(wave.at(-1), 0)
      let power = 0,
        peak = 0
      for (const v of wave) {
        power += v * v
        peak = Math.max(peak, Math.abs(v))
      }
      assert.ok(peak < 0.471 && power / wave.length > 0.000081, family + ' ' + reaction)
      captions.add(residentCaption(e, reaction))
    }
  }
  assert.equal(captions.size, 135)
})
