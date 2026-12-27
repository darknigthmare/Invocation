import { statistics } from './performance.js'

// Poll only completed queries. Each render includes all shadow, reflection,
// lighting, resolve and presentation passes, but neither a menu nor a photo.
// Never insert a fence or wait for the GPU on the interactive thread.
export function gpuTimer(gl, accept, backlog = 8) {
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2')
  let pending = [],
    active,
    dropped = 0,
    interruptions = 0
  function discard() {
    for (const query of pending) gl.deleteQuery(query)
    dropped += pending.length
    pending.length = 0
  }
  function poll() {
    if (!ext || active) return
    if (gl.isContextLost() || gl.getParameter(ext.GPU_DISJOINT_EXT)) {
      discard()
      interruptions++
      return
    }
    while (pending.length && gl.getQueryParameter(pending[0], gl.QUERY_RESULT_AVAILABLE)) {
      const query = pending.shift()
      const ns = gl.getQueryParameter(query, gl.QUERY_RESULT)
      gl.deleteQuery(query)
      if (Number.isFinite(ns) && ns > 0) accept(ns / 1e6)
      else dropped++
    }
  }
  function begin() {
    if (!ext || active) return
    poll()
    if (
      pending.length >= backlog ||
      gl.isContextLost() ||
      gl.getQuery(ext.TIME_ELAPSED_EXT, gl.CURRENT_QUERY)
    ) {
      dropped++
      return
    }
    active = gl.createQuery()
    if (active) gl.beginQuery(ext.TIME_ELAPSED_EXT, active)
    else dropped++
  }
  function end() {
    if (!active) return
    gl.endQuery(ext.TIME_ELAPSED_EXT)
    pending.push(active)
    active = null
  }
  return {
    begin,
    end,
    poll,
    reset() {
      end()
      discard()
      dropped = interruptions = 0
    },
    status: () => ({ available: !!ext, pending: pending.length, dropped, interruptions }),
  }
}

function windowOf(size) {
  const values = []
  let next = 0
  return {
    add(value) {
      values[next] = value
      next = (next + 1) % size
    },
    ordered: () => (values.length < size ? values.slice() : values.slice(next).concat(values.slice(0, next))),
    clear() {
      values.length = next = 0
    },
  }
}
function durations(values) {
  if (!values.length) return { frames: 0, medianMs: null, p95Ms: null, p99Ms: null, samplesMs: [] }
  const { frames, medianMs, p95Ms, p99Ms } = statistics(values)
  return { frames, medianMs, p95Ms, p99Ms, samplesMs: values.map((t) => Math.round(t * 1000) / 1000) }
}
function counts(rows, key) {
  const list = rows.map((row) => row[key])
  if (!list.length) return null
  return {
    min: Math.min(...list),
    max: Math.max(...list),
    mean: Math.round(list.reduce((a, b) => a + b) / list.length),
  }
}

// The frame clock also includes JS simulation and display synchronisation.
// These two overlapping durations must never be added to predict that clock.
export function createRenderProbe(renderer, limit = 600, now = () => performance.now()) {
  const times = windowOf(limit),
    draws = windowOf(limit)
  const timer = gpuTimer(renderer.getContext(), times.add)
  const { info } = renderer
  function measure(render) {
    const reset = info.autoReset
    info.autoReset = false
    info.reset()
    timer.begin()
    const before = now()
    try {
      return render()
    } finally {
      const duration = now() - before
      timer.end()
      info.autoReset = reset
      const { calls, triangles, points, lines } = info.render
      draws.add({ duration, calls, triangles, points, lines })
    }
  }
  function report() {
    timer.poll()
    const values = draws.ordered()
    return {
      submit: durations(values.map((row) => row.duration)),
      gpu: { ...timer.status(), ...durations(times.ordered()) },
      primitives: Object.fromEntries(
        ['calls', 'triangles', 'points', 'lines'].map((name) => [name, counts(values, name)]),
      ),
    }
  }
  function reset() {
    timer.reset()
    times.clear()
    draws.clear()
  }
  return { measure, report, reset }
}
