import { test } from 'node:test'
import assert from 'node:assert/strict'
import { levels, levelFor, openSides, survey, PACE } from './src/levels.js'
import { readFileSync } from 'node:fs'
import * as junction from './src/bridges.js'

const worlds = ['void', 'inferno', 'frost']
const nodesOf = (level) => level.shards.map(([x, z]) => ({ x, z }))
const gap = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])

test('Each dimension owns a distinct plan, the oath keeps the original junction', () => {
  const shapes = new Set(worlds.map((id) => JSON.stringify(levelFor(id).islands)))
  assert.equal(shapes.size, 3)
  for (const id of worlds) {
    assert.equal(levelFor(id, true), levels.junction)
    assert.equal(levelFor(id).shards.length, 3)
    assert.deepEqual(levelFor(id).islands[0], [0, 7])
  }
  assert.equal(levelFor('toString'), levels.void)
  assert.deepEqual(junction.islands, levels.junction.islands)
})

test('Islands, bridges and beacons leave every crossing legible and unobstructed', () => {
  for (const id of worlds) {
    const level = levelFor(id)
    const { islands, paths } = level
    islands.forEach((a, i) => {
      islands.slice(i + 1).forEach((b) => assert.ok(gap(a, b) > 9.5, `${id} islands overlap`))
      const exits = paths.flatMap((p) =>
        p.from === i ? [Math.atan2(p.dz, p.dx)] : p.to === i ? [Math.atan2(-p.dz, -p.dx)] : [],
      )
      assert.ok(exits.length, `${id} island ${i} is cut off`)
      exits.forEach((u, k) =>
        exits.slice(k + 1).forEach((v) => {
          const turn = Math.abs(Math.atan2(Math.sin(u - v), Math.cos(u - v)))
          assert.ok(turn > (70 * Math.PI) / 180, `${id} island ${i} bridges pinch`)
        }),
      )
    })
    for (const p of paths) {
      assert.ok(p.length >= 9.5 && p.length <= 20, `${id} bridge of ${p.length} m`)
      for (const [k, c] of islands.entries()) {
        if (k === p.from || k === p.to) continue
        const t = Math.max(0, Math.min(p.length, (c[0] - p.x) * p.dx + (c[1] - p.z) * p.dz))
        assert.ok(gap(c, [p.x + t * p.dx, p.z + t * p.dz]) > 5, `${id} bridge grazes island ${k}`)
      }
    }
  }
})

test('Arches frame the walk without standing on it', () => {
  for (const id of worlds) {
    const level = levelFor(id)
    for (const [x, z, w, , , angle] of level.arches)
      for (const side of [-1, 1])
        for (const reach of [1, 1.36, 1.63]) {
          const px = x + Math.cos(angle) * w * side * reach,
            pz = z - Math.sin(angle) * w * side * reach
          for (let a = 0; a < 16; a++) {
            const r = w * 0.134 * 1.57 + 0.1
            const t = (a * Math.PI) / 8
            assert.ok(!level.canWalk(px + r * Math.cos(t), pz + r * Math.sin(t)), `${id} arch ${x},${z}`)
          }
        }
  }
})

test('Assistance reaches any shard from any walkable point, always over ground', () => {
  for (const id of worlds) {
    const level = levelFor(id),
      nodes = nodesOf(level)
    let count = 0
    for (let x = -18; x <= 18; x += 0.5)
      for (let z = -34; z <= 11; z += 0.5) {
        if (!level.canWalk(x, z)) continue
        for (let i = 0; i < 3; i++) {
          const path = level.route(
            { x, z },
            nodes,
            [0, 1, 2].filter((j) => j !== i),
          )
          assert.equal(path.at(-1), nodes[i])
          let p = { x, z }
          for (const q of path) {
            for (let s = 0; s <= 60; s++)
              assert.ok(
                level.canWalk(p.x + ((q.x - p.x) * s) / 60, p.z + ((q.z - p.z) * s) / 60),
                `${id} gap from ${x},${z}`,
              )
            p = q
          }
          count++
        }
      }
    assert.ok(count > 1500)
    assert.deepEqual(level.route({ x: 0, z: 7 }, nodes, [0, 1, 2]), [])
  }
})

test('The guided order is the shortest tour and each realm lasts longer than the old one', () => {
  const old = survey(levels.junction)
  assert.ok(Math.abs(old.guided - 41.45) < 0.1)
  for (const id of worlds) {
    const s = survey(levelFor(id))
    assert.ok(s.guided <= s.shortest + 1e-6, `${id}: ${s.guided} > ${s.shortest}`)
    assert.ok(s.shortest > 1.25 * old.shortest, `${id} too short`)
    assert.ok(s.guided / PACE.walk < 30, `${id} walk too long`)
    assert.ok(s.first / PACE.walk < 9, `${id} first shard too far`)
  }
})

test('From the crossroads of the void, no scenery stands before the second shard', () => {
  const level = levelFor('void')
  const [hub, goal] = [level.islands[1], level.shards[1]]
  for (const { x, z, angle } of openSides(level))
    for (const r of [3.3, 5, 6.7]) {
      const px = x + r * Math.cos(angle),
        pz = z + r * Math.sin(angle)
      const between = pz < hub[1] && pz > goal[1]
      assert.ok(!between || Math.abs(px) > 3, `scenery at ${px},${pz}`)
    }
  assert.equal(openSides(levelFor('inferno')).length, 5)
})

test('The level design sheet quotes the lengths of the shipped plans', () => {
  const sheet = readFileSync(new URL('../docs/systems/LEVEL_DESIGN.md', import.meta.url), 'utf8')
  const fr = (n) => n.toFixed(1).replace('.', ',')
  const names = {
    junction: 'Y d’origine (Carrefour)',
    void: 'Îles du Néant',
    inferno: 'Forges écarlates',
    frost: 'Givre éternel',
  }
  for (const [id, name] of Object.entries(names)) {
    const s = survey(levels[id])
    const row = `| ${name} | ${s.islands} | ${s.bridges} | ${fr(s.guided)} m | ${fr(s.guided / PACE.walk)} s | ${fr(s.guided / PACE.run)} s | ${fr(s.longest)} m |`
    assert.ok(sheet.includes(row), row)
  }
})
