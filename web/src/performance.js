// Only count intervals between consecutive frames of the same view. Neither
// offscreen time nor photo renders belong to an interactive frame interval.
export function statistics(samples) {
  if (!samples.length) return null
  const sorted = Array.from(samples).sort((a, b) => a - b)
  const n = sorted.length,
    middle = Math.floor(n / 2)
  const mean = (values) => values.reduce((sum, v) => sum + v, 0) / values.length
  const rounded = (value) => Math.round(value * 100) / 100
  return {
    frames: n,
    fps: rounded(1000 / mean(sorted)),
    medianMs: rounded((sorted[middle] + sorted[Math.floor((n - 1) / 2)]) / 2),
    p95Ms: n < 20 ? null : rounded(sorted[Math.ceil(0.95 * n) - 1]),
    p99Ms: n < 100 ? null : rounded(sorted[Math.ceil(0.99 * n) - 1]),
    low1Fps: n < 100 ? null : rounded(1000 / mean(sorted.slice(-Math.ceil(n / 100)))),
  }
}

export function profile(limit = 600) {
  const values = new Float64Array(limit)
  let count = 0,
    head = 0,
    previous = null,
    scene,
    width,
    height,
    quality
  function reset() {
    previous = null
    count = head = 0
  }
  return {
    reset,
    suspend() {
      previous = null
    },
    record(ms, room, w, h, q) {
      const changed = room !== scene || width !== w || height !== h || q !== quality
      if (changed) {
        reset()
        scene = room
        width = w
        height = h
        quality = q
      }
      if (previous !== null && ms > previous) {
        values[head] = ms - previous
        head = (head + 1) % limit
        count = Math.min(count + 1, limit)
      }
      previous = ms
      return changed
    },
    report() {
      if (!count) return null
      const samples = [...values.subarray(head, count), ...values.subarray(0, head)]
      return {
        scene,
        width,
        height,
        quality,
        ...statistics(samples),
        intervalsMs: samples.map((n) => Math.round(n * 100) / 100),
      }
    },
  }
}

export function adaptiveDetail() {
  const levels = [0.55, 0.7, 0.85, 1]
  let index = levels.length - 1,
    elapsed = 0,
    frames = 0,
    stable = 0,
    stalled = false
  function suspend() {
    elapsed = frames = stable = 0
    stalled = false
  }
  return {
    get quality() {
      return levels[index]
    },
    suspend,
    sample(seconds) {
      if (!(seconds > 0)) return false
      // Ignore a solitary stall at compilation or on a room change. A second
      // long interval triggers a fast downgrade on very slow devices.
      if (seconds >= 0.25 && !stalled) {
        stalled = true
        return false
      }
      if (stalled && seconds >= 0.25) {
        const changed = index !== 0
        index = 0
        suspend()
        return changed
      }
      stalled = false
      elapsed += seconds
      frames++
      if (elapsed < 1.5) return false
      const fps = frames / elapsed
      frames = elapsed = 0
      stable = fps >= 54 ? stable + 1 : 0
      const before = index
      if (fps < 10) index = 0
      else if (fps < 32) index = Math.max(0, index - 1)
      else if (stable >= 4) index = Math.min(levels.length - 1, index + 1)
      if (before === index) return false
      suspend()
      return true
    },
  }
}

// The hall's single additive draw starts with the fixtures, then the dust,
// the rising sparks and finally the glow. Reuse its index buffer. Preserve
// the exact original ordering and geometry for high quality and photographs.
export function airDetail(geo, dust, sparks) {
  const attribute = geo.index,
    indices = attribute.array,
    all = indices.slice()
  const start = indices.length - 6 * (dust + sparks + 1)
  let active = 1
  return function setDetail(quality) {
    const tier = quality >= 1 ? 1 : quality >= 0.8 ? 0.65 : 0.32
    if (tier === active) return
    active = tier
    let at = start
    function copy(from, count) {
      indices.set(all.subarray(from, from + count * 6), at)
      at += count * 6
    }
    copy(start, Math.ceil(dust * tier))
    copy(start + 6 * dust, Math.ceil(sparks * tier))
    copy(all.length - 6, 1)
    geo.setDrawRange(0, at)
    attribute.clearUpdateRanges()
    attribute.addUpdateRange(start, at - start)
    attribute.needsUpdate = true
  }
}
