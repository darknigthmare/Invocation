import { roster, specimens, priorities } from './cast.mjs'
import { createCreature } from './src/creatures.js'
import { attachmentPosition } from './src/sockets.js'
import { voiceBank } from './src/resident-voice.js'
import * as T from 'three'

const selected = process.argv
  .find((v) => v.startsWith('--only='))
  ?.slice(7)
  ?.split(',')
const sample = process.argv.includes('--sample')
const camera = new T.PerspectiveCamera(42, 1, 0.04, 90)
camera.position.set(0, 1.3, 3)
const shapes = new Set(),
  actions = new Set(),
  sounds = new Set()
const bank = voiceBank({
  createBuffer: (c, n) => {
    const a = new Float32Array(n)
    return { getChannelData: () => a }
  },
})
const report = {
  roster: roster.length,
  subjects: 0,
  types: {},
  sizes: {},
  checks: 0,
  frames: 0,
  contacts: 0,
  maxGap: {},
  visible: 0,
  motion: 0,
  voice: 0,
  errors: [],
}

const p = new T.Vector3(),
  v = new T.Vector3(),
  box = new T.Box3()
const tolerance = {
  head: 0.3,
  mouth: 0.245,
  eyes: 0.091,
  legs: 0.24,
  wings: 0.205,
  arms: 0.23,
  crest: 0.122,
  tail: 0.244,
}
function fail(specimen, reason) {
  const { id, rig, seed } = specimen
  report.errors.push({ id, rig, seed, reason })
  if (report.errors.length < 21) console.error(id, seed, reason)
}
function geometry(root) {
  const meshes = []
  root.traverseVisible((node) => {
    if (!node.isMesh || node.isInstancedMesh || !node.material.depthWrite || node.name === 'Ground contact')
      return
    if (node.isSkinnedMesh) node.skeleton.update()
    meshes.push(node)
  })
  return meshes
}
function nearest(meshes, position) {
  let nearest = Infinity
  for (const mesh of meshes) {
    const g = mesh.geometry
    if (!g.boundingBox) g.computeBoundingBox()
    if (
      !mesh.isSkinnedMesh &&
      box.copy(g.boundingBox).applyMatrix4(mesh.matrixWorld).distanceToPoint(position) > nearest
    )
      continue
    const n = g.attributes.position.count
    let squared = nearest * nearest
    for (let j = 0; j < n; j++) {
      mesh.getVertexPosition(j, v)
      v.applyMatrix4(mesh.matrixWorld)
      squared = Math.min(squared, position.distanceToSquared(v))
    }
    nearest = Math.sqrt(squared)
  }
  return nearest
}

function verify(entry) {
  const { id, rig, seed, anatomy } = entry
  const actor = createCreature(rig, seed, anatomy, id)
  const sockets = actor.sockets
  const size = anatomy.scale_percent / 100
  report.subjects++
  report.sizes[anatomy.scale_percent] = (report.sizes[anatomy.scale_percent] ?? 0) + 1
  report.types[rig] = (report.types[rig] ?? 0) + 1
  const expected = {
    eyes: anatomy.eyes,
    arms: anatomy.arms,
    legs: anatomy.legs,
    mouth: 1,
    head:
      anatomy.head === 'triple' || ['INF-4', 'CHI-1', 'CYB-3', 'REP-109', 'DLC08-A2'].includes(id) ? 3 : 1,
    tail: Number(anatomy.tail !== 'none'),
  }
  if (rig === 'flying') expected.wings = anatomy.wings
  for (const [key, n] of Object.entries(expected))
    if (sockets[key].length !== n) fail(entry, key + ' ' + sockets[key].length + ' expected ' + n)
  const root = actor.group
  const history = new Set()
  for (const [j, name] of ['idle', 'feeding', 'friendly', 'sleeping', 'agitated', 'playing'].entries()) {
    actor.attention(Math.cos(j), Math.sin(j), j === 2 ? 'accept' : j === 4 ? 'refuse' : 'watch', 0.74)
    actor.update(0.7 * j, 0.36, name)
    const level = actor.detail(camera, [1, 0.75, 0.55][j % 3], j === 0)
    root.updateMatrixWorld(true)
    report.frames++
    const meshes = geometry(root)
    for (const [key, list] of Object.entries(sockets)) {
      for (const link of list) {
        const point = attachmentPosition(link, p)
        let next = link.joint
        while (next.parent) next = next.parent
        if (next !== root || !point.toArray().every(Number.isFinite) || point.length() > size * 5.2)
          fail(entry, 'orphan ' + key + ' at ' + j)
        if (!j || j === 2) {
          const gap = nearest(meshes, point) / size
          if (!Number.isFinite(gap) || gap > tolerance[key])
            fail(entry, key + ' gap ' + gap.toFixed(5) + ' on detail ' + level)
          if (!report.maxGap[key] || gap > report.maxGap[key].value) report.maxGap[key] = { id, value: gap }
          report.contacts++
        }
        report.checks++
      }
    }
    history.add(
      root
        .getObjectByName('Head')
        .matrixWorld.elements.map((x) => Math.round(x * 1e4))
        .join(','),
    )
  }
  if (history.size < 4) fail(entry, 'static head')
  actor.dispose()
}
function identify({ id, rig }) {
  const specimen = { genome: { rig, family: id, seed: '42' } }
  const actor = createCreature(rig, 42, {}, id)
  const bounds = new T.Box3()
  actor.group.updateMatrixWorld(true)
  const shape = []
  for (const mesh of geometry(actor.group)) {
    const g = mesh.geometry
    if (!g.boundingBox) g.computeBoundingBox()
    bounds.copy(g.boundingBox).applyMatrix4(mesh.matrixWorld)
    shape.push(
      g.index?.count ?? g.attributes.position.count,
      ...bounds.min.toArray(),
      ...bounds.max.toArray(),
    )
  }
  shapes.add(shape.map((x) => Math.round(x * 1e4)).join(','))
  const motion = []
  for (let i = 0; i < 8; i++) {
    actor.update(i / 4, 0.25, i < 4 ? 'idle' : 'playing')
    actor.group.updateMatrixWorld(true)
    const head = actor.group.getObjectByName('Head')
    motion.push(...head.matrixWorld.elements)
    actor.group.traverse((o) => {
      if (o.morphTargetInfluences) motion.push(...o.morphTargetInfluences)
    })
  }
  actions.add(motion.map((x) => Math.round(x * 1e4)).join(','))
  actor.dispose()
  const audio = bank(specimen, 'greet').getChannelData(0)
  let energy = 0,
    peak = 0
  for (const x of audio) {
    energy += x * x
    peak = Math.max(peak, Math.abs(x))
  }
  if (!(peak <= 0.471 && energy / audio.length > 0.0001)) fail(specimen.genome, 'voice outside range')
  sounds.add(
    Array.from({ length: 64 }, (_, i) => Math.round(32767 * audio[Math.floor((i * audio.length) / 64)])).join(
      ',',
    ),
  )
}
let n = 0
for (const row of roster) {
  if (selected ? !selected.includes(row.id) : sample && !priorities.has(row.id)) continue
  identify(row)
  for (const specimen of specimens) if (specimen.id === row.id) verify(specimen)
  if (++n % 25 === 0) console.error(n, 'profiles', report.errors.length, 'failures')
}
report.visible = shapes.size
report.motion = actions.size
report.voice = sounds.size
console.log(JSON.stringify(report, null, 2))
if (
  (selected && new Set(selected).size !== n) ||
  report.errors.length ||
  n !== shapes.size ||
  n !== actions.size ||
  n !== sounds.size ||
  report.subjects !== 2 * n
)
  process.exitCode = 1
