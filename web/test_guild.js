import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createCreature } from './src/creatures.js'
import { residentCaption, voiceBank } from './src/resident-voice.js'
import { blade } from './src/orchid.js'

test('String lengths follow the crossbar, shoulders, head and wrists at both extremes, in parent space', () => {
  const p = new T.Vector3(),
    q = new T.Vector3(),
    m = new T.Matrix4()
  for (const [scale_percent, arms, legs, head] of [
    [75, 0, 0, 'none'],
    [150, 2, 4, 'orb'],
    [100, 2, 2, 'mask'],
  ]) {
    const actor = createCreature(
      'articulated_object',
      33,
      { scale_percent, arms, legs, head, tail: 'cable' },
      'ART-101',
    )
    const root = actor.group
    const threads = root.getObjectByName('Marionette threads')
    assert.equal(threads.count, 3 + arms)
    let disposed = 0
    threads.addEventListener('dispose', () => disposed++)
    root.position.set(1, 2, -2)
    root.scale.set(0.9, 1.3, 1.8)
    const top = []
    for (let i = 0; i < 180; i++) {
      const t = i / 30
      root.rotation.y = Math.sin(t) * 1.8
      actor.attention(0.63 * Math.cos(t), -0.13, i < 90 ? 'accept' : 'refuse')
      actor.update(
        t,
        1 / 30,
        ['idle', 'friendly', 'sleeping', 'agitated', 'playing', 'patrolling'][Math.floor(t)],
      )
      root.updateMatrixWorld(true)
      for (let j = 0; j < threads.count; j++) {
        threads.getMatrixAt(j, m)
        for (const [id, y] of [
          ['foot', -0.5],
          ['top', 0.5],
        ]) {
          const anchor = root.getObjectByName('Thread ' + id + ':' + j)
          p.set(0, y, 0).applyMatrix4(m).applyMatrix4(threads.matrixWorld)
          q.setFromMatrixPosition(anchor.matrixWorld)
          assert.ok(p.distanceTo(q) < 0.000001, 'a cord lost its fastening')
        }
        if (!j) top.push(q.y)
      }
    }
    assert.ok(Math.max(...top) - Math.min(...top) > 0.24)
    actor.dispose()
    assert.equal(disposed, 1)
  }
})
test('Leaf borders remain continuous and the double whorl folds over the stamens during sleep', () => {
  const curve = blade(0.644, 0.226, 0.36, 0.54)
  for (let i = 0; i <= 24; i++)
    for (let j = 0; j <= 16; j++) {
      const p = curve(j / 16, i / 24)
      assert.ok(p.every(Number.isFinite))
      if (j === 8) assert.equal(p[0], 0)
      if (j) assert.ok(p[0] > curve((j - 1) / 16, i / 24)[0])
    }
  for (const [arms, eyes] of [
    [0, 0],
    [2, 2],
    [4, 6],
  ]) {
    const a = createCreature('amorphous', 11, { arms, eyes, tail: 'tendril' }, 'VEG-102')
    const petals = Array.from({ length: 8 }, (_, i) => a.group.getObjectByName('Petal:' + i))
    const bases = petals.map((x) => x.position.clone())
    a.update(0.45, 1.5, 'friendly')
    const open = petals.map((o) => o.rotation.x)
    a.update(0.45, 1.5, 'sleeping')
    petals.forEach((v, i) => {
      assert.deepEqual(v.position, bases[i])
      assert.ok(v.rotation.x - open[i] > 0.7)
      assert.ok(v.children.some((o) => o.geometry?.attributes.uv.array.some((x, k) => k % 2 && x >= 2)))
    })
    a.dispose()
  }
})
test('The silk fan closes behind the spinner, palpi move with opposite phases', () => {
  const a = createCreature('arachnid', 51, { arms: 2, eyes: 8, tail: 'stinger', head: 'masked' }, 'ARA-101')
  const part = (name) => a.group.getObjectByName(name)
  const web = part('Dew fan')
  a.update(2, 1.4, 'friendly')
  const open = web.rotation.x
  assert.ok(web.children.length === 2)
  assert.notEqual(part('Silk comb:-1').rotation.y, part('Silk comb:1').rotation.y)
  a.update(2, 1.4, 'sleeping')
  assert.ok(open - web.rotation.x > 0.6)
  a.dispose()
})
test('Nine named voices and nine reactions each. Check the peak, endpoints and audible energy of all clips.', () => {
  const bank = voiceBank({
    createBuffer: (channels, n, rate) => {
      assert.equal(channels, 1)
      const a = new Float32Array(n)
      return { getChannelData: () => a, duration: n / rate }
    },
  })
  const titles = new Set()
  for (const [family, rig] of [
    ['INF-3', 'biped'],
    ['INF-4', 'quadruped'],
    ['SPE-1', 'floating'],
    ['INS-105', 'flying'],
    ['AQU-105', 'serpentine'],
    ['REP-110', 'flying'],
    ['ARA-101', 'arachnid'],
    ['VEG-102', 'amorphous'],
    ['ART-101', 'articulated_object'],
  ]) {
    for (const action of 'feed care play transfer alert hatch apparition greet rest'.split(' ')) {
      const specimen = { genome: { rig, family, seed: '42' } }
      const b = bank(specimen, action),
        wave = b.getChannelData(0)
      assert.equal(wave[0], 0)
      assert.equal(wave.at(-1), 0)
      assert.ok(b.duration > 0.21 && b.duration < 1.46)
      let e = 0
      for (const n of wave) {
        e += n * n
        assert.ok(Math.abs(n) < 0.471)
      }
      assert.ok(Math.sqrt(e / wave.length) > 0.009)
      titles.add(residentCaption(specimen, action))
    }
  }
  assert.equal(titles.size, 81)
})

import { orbitDistance, orbitProfile } from './src/portrait-framing.js'
import { portraitBounds } from './src/portrait-stage.js'
test('The orbit fits extremities through a full turn at all three inclinations and four viewport shapes', () => {
  const rig = createCreature('arachnid', 42, { eyes: 8, tail: 'stinger', scale_percent: 150 }, 'ARA-101')
  const box = portraitBounds(rig.group)
  const profile = orbitProfile(rig.group, box)
  const aim = box.getCenter(new T.Vector3()).y * 0.992
  for (const elevation of [-0.056, 0.067, 0.577])
    for (const aspect of [0.44, 1, 1.42, 2.52]) {
      const f = Math.tan((16 * Math.PI) / 180)
      const distance = orbitDistance(profile, aim, f, aspect, elevation)
      const s = Math.sin(elevation),
        c = Math.cos(elevation)
      let maximum = 0
      for (const { lo, hi, r } of profile)
        for (const y of [hi - aim, lo - aim])
          for (let i = 0; i < 720; i++) {
            const a = (i * Math.PI) / 360,
              z = r * Math.cos(a),
              x = r * Math.sin(a)
            const depth = distance - s * y - c * z
            const xClip = x / (f * depth * aspect)
            const yClip = (y * c - z * s) / (f * depth)
            maximum = Math.max(maximum, Math.abs(xClip), Math.abs(yClip))
          }
      assert.ok(maximum <= 0.84001 && maximum > 0.839, 'tight with margin')
    }
  rig.dispose()
})

test('Long seeds give identical geometry in the Atelier and the Gallery, including each mutation and live sockets', async () => {
  const { portraitStage } = await import('./src/portrait-stage.js')
  const view = portraitStage(false)
  const seed = '18394203000000005957'
  for (const [family, rig, eyes, arms, legs, head, tail, wings] of [
    ['INF-4', 'quadruped', 2, 0, 4, 'canine', 'spined'],
    ['REP-106', 'quadruped', 6, 0, 4, 'reptilian', 'whip'],
    ['AQU-105', 'serpentine', 4, 2, 0, 'triple', 'long'],
    ['SPE-1', 'floating', 1, 0, 0, 'veil', 'mist'],
    ['INS-103', 'flying', 4, 0, 2, 'smooth', 'spined', 4],
    ['VEG-102', 'amorphous', 6, 4, 0, 'cluster', 'tendril'],
    ['MUT-4', 'amorphous', 0, 2, 0, 'none', 'none'],
    ['ART-101', 'articulated_object', 0, 0, 4, 'none', 'cable'],
    ['BIO-1', 'articulated_object', 2, 2, 2, 'mask', 'cable'],
    ['ARA-101', 'arachnid', 8, 2, 8, 'masked', 'stinger'],
    ['INF-1', 'biped', 4, 4, 2, 'smooth', 'none'],
  ]) {
    const anatomy = { eyes, arms, legs, head, tail, wings, scale_percent: 150 }
    const actor = view.set({ genome: { rig, family, seed }, anatomy })
    const standard = createCreature(rig, Number(BigInt(seed) % 4294967296n), anatomy, family)
    standard.update(0.42, 0.2, 'idle')
    for (const [kind, count] of Object.entries({
      eyes,
      arms,
      legs,
      mouth: 1,
      head: head === 'triple' || family === 'INF-4' ? 3 : 1,
      tail: Number(tail !== 'none'),
    }))
      assert.equal(actor.sockets[kind].length, count, family + ' ' + kind)
    assert.ok(actor.sockets.mouth[0].joint.children.some((o) => o.isPoints))
    const shape = (a) => {
      a.group.updateMatrixWorld(true)
      const g = []
      a.group.traverseVisible((o) => {
        if (o.isMesh && o.material.depthWrite)
          g.push(
            o.matrixWorld.toArray(),
            o.geometry.attributes.position.count,
            o.geometry.attributes.color?.array.slice(0, 30),
          )
      })
      return g
    }
    assert.deepEqual(shape(actor), shape(standard), family)
    standard.dispose()
  }
  view.dispose()
})
