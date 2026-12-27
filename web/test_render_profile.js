import test from 'node:test'
import assert from 'node:assert/strict'
import { gpuTimer, createRenderProbe } from './src/render-profile.js'
import { profile, statistics } from './src/performance.js'

function webgl() {
  const queries = []
  const deleted = []
  const ext = { GPU_DISJOINT_EXT: 1, TIME_ELAPSED_EXT: 2 }
  const gl = {
    queries,
    deleted,
    current: null,
    disjoint: false,
    lost: false,
    QUERY_RESULT_AVAILABLE: 3,
    QUERY_RESULT: 4,
    CURRENT_QUERY: 5,
    isContextLost: () => gl.lost,
    getParameter(p) {
      assert.equal(p, 1)
      return gl.disjoint
    },
    createQuery() {
      const q = { ready: false, ns: 3500000 }
      queries.push(q)
      return q
    },
    deleteQuery(q) {
      assert.ok(!deleted.includes(q))
      deleted.push(q)
    },
    getExtension(name) {
      assert.equal(name, 'EXT_disjoint_timer_query_webgl2')
      return ext
    },
    beginQuery(t, q) {
      assert.equal(t, 2)
      assert.equal(gl.current, null)
      gl.current = q
    },
    endQuery(t) {
      assert.equal(t, 2)
      assert.ok(gl.current)
      gl.current = null
    },
    getQuery(t, p) {
      assert.deepEqual([t, p], [2, 5])
      return gl.current
    },
    getQueryParameter(q, p) {
      if (p === 3) return q.ready
      assert.ok(q.ready, 'must never block before the result is available')
      assert.equal(p, 4)
      return q.ns
    },
  }
  return gl
}

test('Frame P95 is the nearest rank from 20 samples. Reset on a changed render target.', () => {
  assert.equal(statistics(Array(19).fill(17)).p95Ms, null)
  assert.equal(statistics([100, ...Array(19).fill(14)]).p95Ms, 14)
  const m = profile()
  for (let i = 0; i < 101; i++) assert.equal(m.record(i * 10, 'hall', 580, 300, 0.8), !i)
  assert.equal(m.report().p95Ms, 10)
  assert.ok(m.record(2000, 'hall', 580, 302, 0.8))
  assert.equal(m.report(), null)
})

test('Query results arrive asynchronously, obey the queue limit and never consume another timer', () => {
  const gl = webgl()
  const values = []
  const t = gpuTimer(gl, (x) => values.push(x), 2)
  for (let i = 0; i < 3; i++) {
    t.begin()
    t.end()
  }
  assert.equal(gl.queries.length, 2)
  assert.equal(t.status().dropped, 1)
  gl.queries[1].ready = true
  t.poll()
  assert.deepEqual(values, [])
  gl.queries[0].ready = true
  gl.queries[0].ns = 1560000
  t.poll()
  assert.deepEqual(values, [1.56, 3.5])
  assert.equal(gl.deleted.length, 2)
  gl.current = { thirdParty: true }
  t.begin()
  t.end()
  assert.ok(gl.current.thirdParty)
  assert.equal(gl.queries.length, 2)
})
test('Losing the context, disjoint timing and a scene change each discard outstanding work', () => {
  const gl = webgl()
  const t = gpuTimer(gl, () => assert.fail())
  for (const flag of ['disjoint', 'lost']) {
    t.begin()
    t.end()
    gl.queries.at(-1).ready = true
    gl[flag] = true
    t.poll()
    gl[flag] = false
  }
  assert.equal(t.status().interruptions, 2)
  assert.equal(t.status().dropped, 2)
  t.begin()
  t.end()
  t.reset()
  assert.equal(gl.deleted.length, 3)
  assert.deepEqual(t.status(), { available: true, pending: 0, dropped: 0, interruptions: 0 })
})
test('Without GPU support, preserve honest nulls, render counts and restore autoReset after a failing pass', () => {
  const renderer = {
    getContext: () => ({ getExtension: () => null }),
    info: {
      autoReset: true,
      reset() {
        this.render = { calls: 0, triangles: 0, lines: 0, points: 0 }
      },
    },
  }
  const ticks = [0, 5, 8, 11, 20, 45]
  const probe = createRenderProbe(renderer, 2, () => ticks.shift())
  function render() {
    const info = renderer.info
    assert.equal(info.autoReset, false)
    info.render.calls += 10
    info.render.triangles += 500
    return true
  }
  for (let i = 0; i < 2; i++) assert.equal(probe.measure(render), true)
  assert.throws(() =>
    probe.measure(() => {
      render()
      render()
      throw Error('pass')
    }),
  )
  assert.equal(renderer.info.autoReset, true)
  const { gpu, submit, primitives } = probe.report()
  assert.deepEqual(submit.samplesMs, [3, 25])
  assert.equal(gpu.available, false)
  assert.equal(gpu.medianMs, null)
  assert.equal(primitives.triangles.mean, 750)
  assert.deepEqual(primitives.calls, { min: 10, max: 20, mean: 15 })
  probe.reset()
  assert.equal(probe.report().primitives.triangles, null)
})
