import { priorities, specimens } from './cast.mjs'
import { createCreature } from './src/creatures.js'
import { floorHeight } from './src/creature-habitat.js'
import * as T from 'three'

const selected = process.argv
  .find((v) => v.startsWith('--only='))
  ?.slice(7)
  ?.split(',')
const dense = process.argv.includes('--dense')
const sample = process.argv.includes('--sample')
const camera = new T.PerspectiveCamera(54, 1, 0.04, 90)
camera.position.z = 3
const rows = selected
  ? specimens.filter((e) => selected.includes(e.id))
  : sample
    ? specimens.filter((e) => priorities.has(e.id))
    : specimens
const p = new T.Vector3(),
  m = new T.Matrix4(),
  instance = new T.Matrix4()
const results = {
  dense,
  testedSupport: 0,
  levels: [0, 0, 0],
  subjects: 0,
  poses: 0,
  vertices: 0,
  failed: 0,
  missed: 0,
  lines: {},
  worst: {},
  problems: {},
}
const kinds = [
  'idle',
  'patrolling',
  'playing',
  'agitated',
  'sleeping',
  'feeding',
  'friendly',
  'exploring',
  'hiding',
  'patrolling',
  'patrolling',
  'patrolling',
]
// A second pass integrates 14.4 seconds continuously at 30 Hz, with
// behaviour changes every 36 frames. The short pass sweeps every species.
const sequence = dense
  ? [
      'idle',
      'patrolling',
      'exploring',
      'playing',
      'friendly',
      'agitated',
      'resting',
      'hiding',
      'sleeping',
      'hungry',
      'feeding',
      'bored',
    ].flatMap((kind) => Array(36).fill(kind))
  : kinds
const skip = new Set(['Ground contact', 'Gallery step'])
function point(node, x, y, z) {
  return [
    node.name || node.parent.name || node.parent.parent?.name || '?',
    '(' + [x, y, z].map((v) => v.toFixed(3)).join(',') + ')',
  ].join(' ')
}
function check(specimen) {
  const { rig, seed, id, anatomy } = specimen
  const size = anatomy.scale_percent / 100
  const actor = createCreature(rig, seed, anatomy, id)
  const group = actor.group
  const pads = ['quadruped', 'biped'].includes(rig)
  const terrestrial = pads || rig === 'arachnid' || (rig === 'articulated_object' && anatomy.legs > 0)
  results.subjects++
  for (const room of ['hall', 'gallery']) {
    const hall = room === 'hall'
    const step = pads && !hall
    group.scale.setScalar(hall ? 1 : Math.min(1, 1.03 / size))
    actor.enclose(room)
    const key = rig + ' ' + room
    const record = (results.lines[key] ??= {
      poses: 0,
      hits: 0,
      support: 0,
      floor: Infinity,
      frame: Infinity,
      roof: Infinity,
    })
    for (const [j, kind] of sequence.entries()) {
      const t = dense ? j / 30 : j < 9 ? j * 0.48 : 4.32 + (j - 9) * 0.09
      if (dense)
        actor.attention(
          Math.sin(t * 1.125),
          Math.cos(1.48 * t),
          kind === 'agitated' ? 'refuse' : kind === 'friendly' ? 'accept' : 'watch',
          t < 3 || t > 9 ? 0 : 0.96,
        )
      else actor.attention(Math.sin(j), Math.cos(j), j === 3 ? 'refuse' : 'watch', 0.42)
      actor.update(t, dense ? 1 / 30 : j < 9 ? 0.36 : 0.09, kind)
      const level = actor.detail(camera, [1, 0.75, 0.55][j % 3], j % 4 === 0)
      results.levels[level]++
      group.updateMatrixWorld(true)
      let culprit, edge, lid
      let floor = Infinity,
        frame = Infinity,
        roof = Infinity
      group.traverseVisible((node) => {
        if (!node.isMesh || !node.material.depthWrite || skip.has(node.name)) return
        if (node.isSkinnedMesh) node.skeleton.update()
        const n = node.isInstancedMesh ? node.count : 1
        for (let i = 0; i < n; i++) {
          if (node.isInstancedMesh) {
            node.getMatrixAt(i, instance)
            m.multiplyMatrices(node.matrixWorld, instance)
          } else m.copy(node.matrixWorld)
          const count = node.geometry.attributes.position.count
          results.vertices += count
          for (let k = 0; k < count; k++) {
            node.getVertexPosition(k, p)
            p.applyMatrix4(m)
            const { x, y, z } = p
            const bottom = step && Math.abs(z) <= 1.11 && Math.abs(x) <= 1.11 ? floorHeight(x) : 0

            if (y - bottom < floor && y - bottom < -0.002) culprit = point(node, x, y, z)
            floor = Math.min(floor, y - bottom)
            const f = Math.min(
              frame,
              hall
                ? 1 - (x * x) / 1.39 ** 2 - Math.min(0, z) ** 2 / 1.044 ** 2
                : Math.min(1.82 - 0.3 * x * x - z, 1.88 - Math.abs(x), z + 1.72),
            )
            if (f < frame && f < -0.001) edge = point(node, x, y, z)
            frame = f
            if ((hall ? 3.34 : 4.02) - y < roof && y > (hall ? 3.341 : 4.021)) lid = point(node, x, y, z)
            roof = Math.min(roof, (hall ? 3.34 : 4.02) - y)
          }
        }
      })
      const data = { id, room, seed, size, kind, t, j, culprit, edge, lid }
      for (const [measure, value] of Object.entries({ floor, frame, roof })) {
        if (!Number.isFinite(value)) throw Error(JSON.stringify(data))
        record[measure] = Math.min(record[measure], value)
        if (!results.worst[measure] || value < results.worst[measure].value)
          results.worst[measure] = { ...data, value }
      }
      record.poses++
      results.poses++
      if (floor < -0.002 || frame < -0.001 || roof < -0.001) {
        record.hits++
        const problems = (results.problems[id + ' ' + room] ??= {})
        for (const [k, v] of Object.entries({ floor, frame, roof })) {
          if (v < -0.001 && (!problems[k] || problems[k].value > v)) problems[k] = { ...data, value: v }
        }
        results.failed++
        if (results.failed <= 4) console.error(JSON.stringify({ ...data, floor, frame, roof }))
      }
      if (terrestrial && ['idle', 'patrolling', 'feeding', 'sleeping'].includes(kind)) {
        results.testedSupport++
        if (floor <= 0.045) continue
        results.missed++
        record.support++
        const problems = (results.problems[id + ' ' + room] ??= {})
        if (!problems.hover || problems.hover.value < floor) problems.hover = { ...data, value: floor }
        if (!results.worst.hover || floor > results.worst.hover.value)
          results.worst.hover = { ...data, value: floor }
      }
    }
  }
  actor.dispose()
}
if (!rows.length || selected?.some((id) => !rows.some((r) => r.id === id))) throw Error('Unknown subject')
for (const row of rows) {
  check(row)
  if (results.subjects % (dense ? 10 : 50) === 0)
    console.error(results.subjects, results.failed, results.missed)
}
console.log(JSON.stringify(results, null, 2))
if (results.failed || results.missed) process.exitCode = 1
