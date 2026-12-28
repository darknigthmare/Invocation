import test from 'node:test'
import assert from 'node:assert/strict'
import { repertoire, variation } from './anatomy-check.mjs'
import { trench } from './src/hadal.js'

test('Les dix espèces des fosses ont quatre-vingt-dix appels et des appellations distinctes', () => {
  repertoire(trench, 'amorphous', 10)
})

test('Les bras de prise restent indépendants des filaments, du leurre et des cloches de nage', () => {
  const { meshes, triangles, charts, poses } = variation(
    trench,
    'amorphous',
    [
      [0, 0, 0, 'none', 'none', 75],
      [2, 2, 0, 'none', 'tendril', 100],
      [6, 4, 0, 'cluster', 'tendril', 150],
    ],
    (actor, anatomy, id, kind) => {
      const base = actor.group.getObjectByName('Siphon:' + kind)
      const head = actor.sockets.head[0].joint
      const throat = actor.group.getObjectByName('Gullet')
      assert.ok(head.parent === base, id)
      assert.ok(actor.sockets.mouth[0].joint.parent === throat, id)
      assert.ok(throat.parent === head, id)
      assert.equal(
        base.children.filter((g) => g.name.startsWith('Streamer:')).length,
        trench[id][4].filaments,
        id,
      )
      const cord = kind === 'siphon' ? 'Nectophore:' : kind === 'annelid' ? 'Ring:' : null
      if (cord) {
        let parent = actor.group.getObjectByName(cord + '0')
        for (let j = 1; j < (kind === 'siphon' ? 9 : 11); j++) {
          const link = actor.group.getObjectByName(cord + j)
          assert.ok(link.parent === parent, id)
          parent = link
        }
      }
      const feeler = actor.group.getObjectByName('Streamer:0')
      const angles = new Set()
      for (let i = 0; i < 32; i++) {
        actor.update(i / 32, 0.032, 'feeding')
        angles.add(feeler.rotation.x.toFixed(5))
      }
      assert.ok(angles.size >= 26, id)
    },
  )
  for (const id of [11, 12]) assert.ok(charts.has(id), 'UV ' + id)
  console.log('Fosses', meshes, triangles)
  assert.equal(poses, 120)
  assert.ok(meshes <= 32 && triangles <= 58200)
})

import * as T from 'three'
import { bindCluster } from './src/limb-batch.js'
import { detailRig } from './src/creature-detail.js'

test('Le squelette commun garde les reflets et la chair sur leurs pivots imbriqués après réduction', () => {
  const scene = new T.Group(),
    root = new T.Group()
  root.position.set(0.131, 0.673, -0.214)
  root.rotation.set(-0.31, -0.42, 0.09)
  scene.add(root)
  const controls = [],
    batches = new Map(),
    locals = new Map()
  const a = new T.Vector3(),
    b = new T.Vector3()
  const colors = [new T.MeshStandardMaterial(), new T.MeshBasicMaterial()]
  let parent = root
  for (let k = 0; k < 11; k++) {
    const g = new T.Group()
    g.position.set(0.031, 0.123, 0.023)
    g.rotation.y = k * 0.194
    parent.add(g)
    const pair = [[new T.SphereGeometry(0.062, 17, 14)], [new T.TorusGeometry(0.117, 0.012, 8, 26)]]
    locals.set(
      g,
      pair.map(([geo]) => geo.getAttribute('position').clone()),
    )
    for (const [geo] of pair) {
      const ids = new Float32Array(geo.attributes.position.count)
      for (let j = 0; j < ids.length; j++) ids[j] = j
      geo.setAttribute('original', new T.BufferAttribute(ids, 1))
    }
    batches.set(g, pair)
    controls.push(g)
    parent = g
  }
  bindCluster(root, controls, batches, colors)
  assert.equal(batches.size, 0)
  const camera = new T.PerspectiveCamera(42, 1.3, 0.01, 40)
  const lod = detailRig(scene, 1)
  const meshes = root.children.filter((g) => g.isSkinnedMesh)
  assert.equal(meshes.length, 2)
  let measured = 0,
    maximum = 0
  for (let frame = 0; frame < 24; frame++) {
    const q = [1, 0.75, 0.55][frame % 3]
    lod.detail(camera, q, q === 1)
    scene.rotation.set(0.03, frame * 0.192, 0.06)
    scene.scale.setScalar(frame % 2 ? 1.5 : 0.75)
    for (const [i, g] of controls.entries()) {
      g.rotation.x = 0.114 * Math.sin(frame * 0.44 + i)
      g.rotation.z = 0.094 * Math.cos(frame * 0.621 - i)
      g.scale.y = 0.8 + 0.23 * Math.sin(frame * 0.641 - i * 0.4)
    }
    scene.updateMatrixWorld(true)
    for (const [i, m] of meshes.entries()) {
      const attr = m.geometry.attributes
      m.skeleton.update()
      for (let j = 0; j < attr.position.count; j++) {
        const control = controls[attr.skinIndex.getX(j)]
        a.fromBufferAttribute(locals.get(control)[i], attr.original.getX(j)).applyMatrix4(control.matrixWorld)
        m.getVertexPosition(j, b).applyMatrix4(m.matrixWorld)
        maximum = Math.max(maximum, a.distanceTo(b))
        measured++
      }
    }
  }
  console.log('Attaches', measured, maximum)
  assert.ok(maximum < 1e-6 && measured > 50000)
  lod.dispose()
  for (const m of meshes) {
    m.skeleton.dispose()
    m.geometry.dispose()
    m.material.dispose()
  }
})
