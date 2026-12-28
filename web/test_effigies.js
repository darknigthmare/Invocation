import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { readFileSync } from 'node:fs'
import { createCreature } from './src/creatures.js'
import { effigies } from './src/effigies.js'
import { checkVoices } from './voice-check.mjs'

const catalog = JSON.parse(readFileSync(new URL('../data/creatures/rig_profiles.json', import.meta.url)))
const family = catalog.filter(({ id, rig }) => rig === 'articulated_object' && Object.hasOwn(effigies, id))

test('Une charpente et neuf appels pour chacun des dix-huit automates', () => {
  assert.equal(family.length, 18)
  checkVoices(family)
  const volumes = new Set()
  for (const { id, rig } of family) {
    const [kind, , , , plan] = effigies[id]
    volumes.add([plan.radius, plan.depth, plan.rise, plan.shoulder].join('/'))
    const actor = createCreature(rig, 425, { tail: 'cable', eyes: 2, arms: 2, legs: 4 }, id)
    const base = actor.group.getObjectByName('Chassis:' + kind)
    const jaw = actor.group.getObjectByName('Reed')
    assert.ok(actor.sockets.mouth[0].joint.parent === jaw, id)
    let link = actor.group.getObjectByName('Tail:4')
    for (let i = 4; i >= 0; i--) {
      assert.equal(link.name, 'Tail:' + i)
      link = link.parent
    }
    assert.ok(link === base, id)
    const poses = new Set()
    for (let j = 0; j < 20; j++) {
      actor.update(j / 20, 0.05, 'feeding')
      actor.group.updateMatrixWorld(true)
      poses.add(jaw.position.y.toFixed(5))
    }
    assert.ok(poses.size >= 16, id)
    actor.dispose()
  }
  assert.equal(volumes.size, 18)
})

test('Un rotor ou des pieds verrouillés, des masques muets et les trois niveaux de détail des machines', () => {
  const camera = new T.PerspectiveCamera(42, 1.31, 0.01, 40)
  camera.position.set(0, 1.54, 4)
  camera.updateMatrixWorld()
  let max = 0,
    triangles = 0
  const lanes = new Set()
  for (const { id, rig } of family)
    for (const legs of [0, 2, 4]) {
      const head = legs === 4 ? 'mask' : legs ? 'orb' : 'none'
      const eyes = legs ? 2 : 0
      const arms = legs === 2 ? 0 : 2
      const actor = createCreature(
        rig,
        42,
        { arms, legs, head, eyes, tail: legs ? 'cable' : 'none', scale_percent: legs ? 150 : 75 },
        id,
      )
      for (const [k, n] of Object.entries({ arms, legs, head: 1, eyes, mouth: 1, tail: legs ? 1 : 0 }))
        assert.equal(actor.sockets[k].length, n, id + ' ' + k)
      const governor = actor.group.getObjectByName('Governor')
      assert.equal(Boolean(governor), legs === 0)
      const levels = []
      for (const q of [1, 0.75, 0.55, 1]) {
        actor.detail(camera, q, q === 1)
        actor.update(0.735, 0.12, 'playing')
        actor.group.updateMatrixWorld(true)
        let calls = 0,
          total = 0,
          knees = 0
        actor.group.traverseVisible((m) => {
          if (!m.isMesh) return
          calls++
          total += m.geometry.index.count / 3
          assert.ok(m.matrixWorld.elements.every(Number.isFinite), id)
          if (m.isSkinnedMesh) knees++
          if (m.material.defines?.EFFIGY) {
            const uv = m.geometry.attributes.uv
            for (let j = 0; j < uv.count; j++) lanes.add(Math.floor((uv.getX(j) + 0.35) * 0.5))
          }
        })
        assert.equal(knees, legs)
        max = Math.max(max, calls)
        triangles = Math.max(triangles, total)
        levels.push(total)
      }
      assert.ok(levels[2] < levels[1] && levels[1] <= levels[0], id)
      assert.equal(levels[0], levels[3])
      actor.dispose()
    }
  for (let i = 11; i <= 16; i++) assert.ok(lanes.has(i), 'UV ' + i)
  console.log('Automates', max, triangles)
  assert.ok(max <= 61 && triangles <= 58000)
})

test('Le manomètre, le régulateur, les pistons et les soufflets poursuivent leur propre mouvement', () => {
  for (const [family, joint] of [
    ['BIO-1', 'Ventricle'],
    ['BIO-2', 'Cloister'],
    ['BIO-102', 'Gauge'],
    ['BIO-103', 'Ram:-1:0'],
    ['BIO-104', 'Flywheel'],
    ['ART-102', 'Bellow:1'],
    ['ART-105', 'Wick:-1:0'],
    ['ART-106', 'Rosette'],
    ['ART-107', 'Key:1'],
    ['ART-110', 'Bellows'],
  ]) {
    const actor = createCreature('articulated_object', 78, { legs: 0 }, family)
    const g = actor.group.getObjectByName(joint)
    const rotor = actor.group.getObjectByName('Governor')
    const readouts = new Set()
    const spin = new Set()
    for (let i = 0; i < 27; i++) {
      actor.update(i / 16, 0.0625, 'agitated')
      const target = joint.startsWith('Ram:') ? g.children[0] : g
      target.updateMatrix()
      readouts.add(target.matrix.elements.map((x) => x.toFixed(5)).join('/'))
      spin.add(rotor.rotation.y.toFixed(5))
    }
    assert.ok(readouts.size > 12, family + ' ' + joint)
    assert.equal(spin.size, 27)
    actor.dispose()
  }
})
