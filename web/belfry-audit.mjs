// Sweep the projection stage at both size limits. Vertex positions include
// skinning, jaw morphs and moving arms. Keep contact and shadow planes apart.
import * as T from 'three'
import { specimens, priorities } from './cast.mjs'
import { belfry } from './src/belfry.js'
import { detailCreatures } from './src/creature-detail.js'

const stage = belfry(
  null,
  () => {},
  () => new T.Texture(),
)
const dense = process.argv.includes('--dense')
const roles = process.argv
  .find((arg) => arg.startsWith('--rig='))
  ?.slice(6)
  .split(',')
const actors = specimens.filter(
  (s) => (!roles || roles.includes(s.rig)) && (!process.argv.includes('--sample') || priorities.has(s.id)),
)
const stats = { actors: 0, poses: 0, vertices: 0, failed: 0, hover: 0, feet: 0, minimum: {}, problems: {} }
const player = stage.scene.getObjectByName('Interprète')
const fixtures = [0, 1, 2].map((n) => stage.scene.getObjectByName('Bell ' + n))
const p = new T.Vector3(),
  instance = new T.Matrix4(),
  matrix = new T.Matrix4()
const bellBoxes = fixtures.map(() => new T.Box3())
const box = new T.Box3()
function evaluate(e, pose, still) {
  stage.scene.updateMatrixWorld(true)
  for (const [i, b] of fixtures.entries()) {
    const limits = bellBoxes[i].makeEmpty()
    b.traverseVisible((node) => {
      if (!node.isMesh || !node.material.depthWrite) return
      const geom = node.isInstancedMesh ? node : node.geometry
      if (!geom.boundingBox) geom.computeBoundingBox()
      limits.union(box.copy(geom.boundingBox).applyMatrix4(node.matrixWorld))
    })
  }
  const worst = { stage: 100, cloche: 100, cire: 100 }
  let sole = 1,
    outer = 0
  const foot =
    ['biped', 'quadruped', 'arachnid'].includes(e.rig) ||
    (e.rig === 'articulated_object' && e.anatomy.legs > 0)
  player.traverseVisible((node) => {
    if (!node.isMesh || !node.material.depthWrite || node.name === 'Ground contact') return
    if (node.isSkinnedMesh) {
      node.skeleton.update()
      if (still && node.name === 'Stilt') {
        node.skeleton.bones[2].getWorldPosition(p)
        outer = Math.max(outer, Math.hypot(p.x, p.z - 0.25))
      }
    }
    for (let i = 0; i < (node.isInstancedMesh ? node.count : 1); i++) {
      if (node.isInstancedMesh) {
        node.getMatrixAt(i, instance)
        matrix.multiplyMatrices(node.matrixWorld, instance)
      } else matrix.copy(node.matrixWorld)
      const n = node.geometry.attributes.position.count
      stats.vertices += n
      for (let j = 0; j < n; j++) {
        node.getVertexPosition(j, p).applyMatrix4(matrix)
        const { x, y, z } = p
        const local = x * x + (z - 0.25) ** 2
        const floor = y - (local <= 1.587 ** 2 ? 0.101 : local < 1.665 ** 2 ? 0.021 : 0)
        if (floor < worst.stage) worst.stage = floor
        if (foot && y < 0.156 && local <= 1.56 ** 2) sole = Math.min(sole, y - 0.101)
        if (y > 1.17 && z < 0.51) {
          for (const { min, max } of bellBoxes) {
            const d = Math.max(min.x - x, x - max.x, min.y - y, y - max.y, min.z - z, z - max.z)
            if (d < worst.cloche) worst.cloche = d
          }
        }
        if (y < 1.36 && z < -0.55) {
          const d = Math.max(Math.abs(Math.abs(x) - 1.453) - 0.369, Math.abs(z + 2.13) - 0.244, y - 1.231)
          if (d < worst.cire) worst.cire = d
        }
      }
    }
  })
  const record = { id: e.id, rig: e.rig, size: e.anatomy.scale_percent, pose }
  for (const [what, d] of Object.entries(worst))
    if (!stats.minimum[what] || d < stats.minimum[what].d) stats.minimum[what] = { ...record, d }
  if (Math.min(...Object.values(worst)) < -0.002) {
    stats.failed++
    stats.problems[e.id] ??= { ...record, ...worst }
  }
  if (foot && still) {
    stats.feet++
    if (sole > 0.046 || outer > 1.55) {
      stats.hover++
      stats.problems[e.id] ??= { ...record, sole, outer }
    }
  }
  stats.poses++
}
const m = dense ? 54 : 7
for (const e of actors) {
  const entity = { genome: { rig: e.rig, family: e.id, seed: e.seed }, anatomy: e.anatomy }
  for (let k = 0; k < 3; k++) {
    const pose = { lights: [2, 4, 5], wards: [2, 1, 0] }
    const hit = (k + 1) % 3
    const run = {
      ...pose,
      key: 'play',
      moves: [k + 6],
      waves: [[hit, 3, true]],
      powers: ['ABL-INF-2'],
      previous: pose,
      result: { loss: 1, cues: [] },
    }
    stage.resize({ x: 0, y: 0, width: 834, height: 676 }, 834, 676)
    stage.place(entity, run, { color: '#ffdabc' }, k, k + 6)
    for (let j = 0; j < m; j++) {
      const q = [1, 0.75, 0.55][j % 3]
      stage.update(3 * k + (j * 1.94) / (m - 1), q, 1.94 / m)
      detailCreatures(player, stage.camera, q, j % 4 === 0)
      evaluate(e, k * m + j, j === m - 1)
    }
  }
  if (++stats.actors % 50 === 0) console.error(stats.actors, stats.failed, stats.hover)
}
stage.dispose()
console.log(JSON.stringify(stats, null, 2))
if (stats.failed || stats.hover) process.exitCode = 1
