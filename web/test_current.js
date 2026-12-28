import test from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import {
  candidates,
  choices,
  dest,
  gesture,
  identify,
  location,
  match,
  pairAt,
  positionAt,
  slideTime,
} from './src/current-rules.js'

function model(source) {
  return JSON.parse(
    execFileSync(process.env.PYTHON || 'python3', ['-B', '-c', source], {
      cwd: fileURLToPath(new URL('../prototype', import.meta.url)),
      maxBuffer: 16 * 1024 * 1024,
    }),
  )
}

test('Each reachable tide state has the same routes by pointer, keyboard and server', (t) => {
  const tables = model(`
import json
import currents as c
def graph(b):
    queue = [b["start"]]
    seen = {tuple(b["start"])}
    result = []
    for p in queue:
        row = []
        for cmd in range(8):
            r=c.push(b,p,cmd)
            row.append(None if r is None else r[cmd//4])
            if r is not None and tuple(r) not in seen:
                queue.append(r)
                seen.add(tuple(r))
        result.append((p,row))
    return result
print(json.dumps([(b,graph(b)) for b in c.TABLES]))
`)
  assert.equal(tables.length, 32)
  let valid = 0,
    all = 0
  for (const [grid, graph] of tables)
    for (const [pos, expected] of graph) {
      const board = { ...grid, pos, ready: pos.every((k, i) => k === grid.goal[i]) }
      for (const [cmd, k] of expected.entries()) {
        all++
        assert.equal(dest(board, cmd), k)
        if (k === null) continue
        valid++
        const who = cmd >> 2
        const start = location(pos[who])
        const end = location(k)
        assert.deepEqual(gesture(board, who, start, end), { move: cmd })
        // A touch on an occupied socket selects the bead on it.
        if (!pos.includes(k)) assert.deepEqual(gesture(board, who, end, end), { move: cmd })
      }
    }
  t.diagnostic(`${valid} legal slides across ${all / 8} states (${all} routes checked)`)
})

test('Selection at shared sources, rejected diagonal, outside and locked moves', () => {
  const board = { pos: [24, 24], rocks: [], goal: [3, 17] }
  for (let k = 0; k < 49; k++) assert.equal(identify(...location(k)), k)
  for (const p of [
    [4, 3],
    [NaN, 2],
    [0, Infinity],
    [0, -3],
  ])
    assert.equal(identify(...p), null)
  for (const who of [0, 1]) {
    assert.deepEqual(gesture(board, who, [0, 0], [0, 0]), { take: who })
    assert.deepEqual(gesture(board, who, [0.2, 0], [0.2, 1]), { move: 4 })
    assert.deepEqual(gesture(board, who, [-0.2, 0], [-0.2, 1]), { move: 0 })
    for (const to of [[1, -1], [-1, -1], [Infinity, 0], null])
      assert.equal(gesture(board, who, [0, 0], to), null)
    assert.equal(gesture({ ...board, full: true }, who, [0, 0], [0, 1]), null)
  }
  for (const cmd of [-1, 8, '3', null, 0.5, NaN]) assert.equal(dest(board, cmd), null)
})

test('Volume is preserved through impact, without overshoot or a late jump', () => {
  for (const [a, b] of [
    [0, 42],
    [48, 42],
    [3, 10],
    [14, 20],
    [20, 14],
    [31, 3],
    [5, 5],
  ]) {
    const duration = slideTime(a, b)
    let last = Infinity
    const [ex, ey] = location(b)
    for (let i = 0; i < 600; i++) {
      const p = positionAt(a, b, i / 600)
      const left = Math.hypot(p.x - ex, p.y - ey)
      assert.ok(left <= last + 1e-8)
      assert.ok(Math.abs(1 - p.sx * p.sy * p.sz) < 1e-8)
      if (i / 600 >= duration) assert.ok(left < 1e-8)
      if (i / 600 >= duration + 0.31) assert.equal(p.impact, 0)
      last = left
    }
  }
})

test('A bead leaves or enters a shared socket without touching the other shell', (t) => {
  let frames = 0,
    clearance = Infinity,
    maxStep = 0
  const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z)
  const radius = (p) => 0.31 * p.size * Math.max(p.sx, p.sy, p.sz)
  for (const [k, delta] of [
    [0, 1],
    [6, -1],
    [0, 7],
    [42, -7],
  ])
    for (let n = 1; n < 7; n++)
      for (const who of [0, 1]) {
        const together = [k, k],
          apart = [...together]
        apart[who] += n * delta
        for (const [a, b] of [
          [together, apart],
          [apart, together],
        ]) {
          let last = pairAt(a, b, 0)
          for (let j = 0; j <= 1640; j++) {
            const pair = pairAt(a, b, (0.8 * j) / 1640)
            const [u, v] = pair
            clearance = Math.min(clearance, distance(u, v) - radius(u) - radius(v))
            maxStep = Math.max(maxStep, distance(u, last[0]), distance(v, last[1]))
            last = pair
            frames++
          }
        }
      }
  t.diagnostic(`${frames} frames · clearance ${clearance} · step ${maxStep}`)
  assert.ok(clearance > 0)
  assert.ok(maxStep < 0.02)
})

test('First donor shortcut agrees with exhaustive search for every rig, filter and pairing', () => {
  const catalog = model(`
import json, anatomy, nacre
print(json.dumps(dict(modules=anatomy.MODULES,nacre=nacre.rules())))
`)
  const { modules, nacre } = catalog
  assert.equal(nacre.pairs.length, 28)
  for (const count of [1, 2, 7, 10, 57, 310])
    for (const filter of [0, 1, 2]) {
      const state = { nacre: { available: {}, paired: [] }, entities: {} }
      const game = {
        state,
        catalog,
        available: (id) => filter === 0 || (filter === 1 && id.startsWith('MUT-')),
      }
      for (let i = 0; i < count; i++) {
        const rig = Object.keys(modules)[(i * 5 + 6) % 8]
        const anatomy = Object.fromEntries(
          Object.entries(modules[rig]).map(([k, a]) => [k, a[Math.floor(i / 3) % a.length]]),
        )
        const id = 'id' + i
        state.entities[id] = {
          genome: { rig, family: i % 29 === 3 ? nacre.mascots[0] : 'ordinary' },
          anatomy,
        }
        state.nacre.available[id] = i % 19 === 7 ? 'rest' : i % 9 === 5 ? 'shelter' : ''
        if (i % 11 === 2) state.nacre.paired.push(id)
      }
      for (const kind of ['split', 'fuse', 'link', 'borrow']) {
        const pool = Object.keys(state.entities).filter(
          (a) => !state.nacre.available[a] && !(kind === 'link' && state.nacre.paired.includes(a)),
        )
        const legal = (a) => pool.filter((b) => a !== b && choices(game, kind, [a, b]).length)
        const leads = pool.filter((a) =>
          kind === 'split' ? choices(game, kind, [a]).length : legal(a).length,
        )
        assert.deepEqual(candidates(game, kind), leads)
        if (kind !== 'split')
          for (const a of leads.slice(0, 20)) assert.deepEqual(candidates(game, kind, a), legal(a))
        const draft = match(game, { kind, a: 'retired', b: 'absent', choice: 'missing' })
        assert.deepEqual(draft.first, leads)
        assert.equal(draft.a, leads[0])
        assert.equal(draft.choice, draft.possible[0])
      }
    }
})
