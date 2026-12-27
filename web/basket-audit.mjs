// Sweep the 36 directed leaps for each of the 15 helpers at both genetic
// scale extremes. Use the same animated meshes and view as the browser.
import * as T from 'three'
import { specimens } from './cast.mjs'
import { createBasket } from './src/basket-view.js'
import { stations } from './src/basket-rules.js'
import { detailCreatures } from './src/creature-detail.js'

const stage = createBasket()
stage.resize(1.48)
const braid = stage.scene.getObjectByName('Willow')
const inverse = new T.Matrix4(),
  matrix = new T.Matrix4(),
  instance = new T.Matrix4()
const p = new T.Vector3(),
  local = new T.Vector3()
const stats = { actors: 0, jumps: 0, poses: 0, vertices: 0, failed: 0, minimum: {}, issues: {} }
let current, worst
function pose(actor, from, to, j) {
  stage.scene.updateMatrixWorld(true)
  inverse.copy(braid.matrixWorld).invert()
  worst = { floor: 1, rim: 1, handle: 1, stand: 1 }
  const errors = {}
  function observe(key, d, node) {
    if (d >= worst[key]) return
    worst[key] = d
    if (d < -0.002)
      errors[key] = {
        d,
        position: p.toArray(),
        mesh: node.name || node.parent?.name || node.parent?.parent?.name,
      }
  }
  actor.traverseVisible((node) => {
    if (!node.isMesh || !node.material.depthWrite || ['Ground contact', 'Gallery step'].includes(node.name))
      return
    if (node.isSkinnedMesh) node.skeleton.update()
    for (let i = 0; i < (node.isInstancedMesh ? node.count : 1); i++) {
      if (node.isInstancedMesh) {
        node.getMatrixAt(i, instance)
        matrix.multiplyMatrices(node.matrixWorld, instance)
      } else matrix.copy(node.matrixWorld)
      const count = node.geometry.attributes.position.count
      stats.vertices += count
      for (let k = 0; k < count; k++) {
        node.getVertexPosition(k, p)
        p.applyMatrix4(matrix)
        const { x, y, z } = p
        const r2 = x * x + z * z
        if (y < worst.floor) observe('floor', y, node)
        if (r2 < 0.68 ** 2 && y < 0.42) {
          const r = Math.sqrt(r2)
          // Concentric rings and tapering wicker. Cloth is compressible.
          observe('rim', Math.max(y - 0.37, r - 0.639, 0.457 - r), node)
        }
        if (r2 < 0.69 ** 2 && y < 1.38) {
          local.copy(p).applyMatrix4(inverse)
          if (local.y >= 0 && Math.abs(local.z) < 0.06) {
            const error = Math.sqrt((local.x / 0.603) ** 2 + (local.y / 0.93) ** 2) - 1
            observe('handle', Math.sqrt((0.598 * error) ** 2 + local.z ** 2) - 0.041, node)
          }
        }
        if (r2 > 1.45 ** 2 && y < 1.17) {
          for (const [a, b] of stations) {
            const gap = (x - a) ** 2 + (z - b) ** 2
            if (gap < 0.72 ** 2) observe('stand', Math.sqrt(gap) - 0.475, node)
          }
        }
      }
    }
  })
  stats.poses++
  for (const [k, d] of Object.entries(worst)) stats.minimum[k] = Math.min(d, stats.minimum[k] ?? 1)
  if (Object.keys(errors).length) {
    if (stats.failed++ < 3) console.error({ current, from, to, j, errors })
    for (const [k, detail] of Object.entries(errors)) {
      const label = current.id + ' ' + k
      if (!stats.issues[label] || stats.issues[label].d > detail.d)
        stats.issues[label] = { ...current, from, to, j, ...detail }
    }
  }
}
const s = { entities: {}, trail: { clean: [], helpers: { x: null }, echoes: {}, caught: [] }, plots: [null] }
let t = 0
const short = process.argv.includes('--sample')
for (const { rig, id, anatomy, seed } of specimens.filter((e) => /^(CHI-|DLC08-)/.test(e.id))) {
  current = { id, seed }
  const e = { genome: { rig, family: id, seed }, anatomy }
  s.entities.x = e
  stats.actors++
  s.basket = { serial: 0, outing: { uid: 'x', path: [] } }
  stage.sync(s, 'x', true, true)
  const actor = stage.scene.getObjectByName('Creature:' + id)
  for (let from = -1; from < 6; from++)
    for (let to = 0; to < 6; to++) {
      if (from === to || (short && from >= 0 && to !== (from + 3) % 6)) continue
      s.basket.serial++
      s.basket.outing.path = from < 0 ? [] : [from]
      stage.sync(s, 'x')
      stage.update((t += 0.38), 0.38, true, true)
      pose(actor, from, to, -1)
      s.basket.outing.path.push(to)
      stage.sync(s, 'x')
      stats.jumps++
      const rate = short ? 10 : 30
      for (let j = 0; j <= rate; j++) {
        const dt = j === 0 ? 0 : 1 / rate
        stage.update((t += dt), dt, true, true)
        detailCreatures(stage.scene, stage.camera, [0.55, 0.75, 1][j % 3], j % 4 === 0)
        pose(actor, from, to, j)
      }
    }
  console.error(id, seed, stats.failed)
}
stage.dispose()
console.log(JSON.stringify(stats, null, 2))
if (stats.failed) process.exitCode = 1
