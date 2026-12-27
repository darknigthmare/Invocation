import { recognise } from './tide-rules.js'

export const format = 'abyssarium.essais/1'
export const signs = ['ring', 'eight', 'trefoil']
export const inputs = ['mouse', 'touch', 'pen', 'keyboard', 'guide']
export const scenarios = Array.from({ length: 8 }, (_, index) => ({
  count: 2 + Math.floor(index / 4),
  outage: !!(index & 2),
  scarce: !!(index & 1),
}))

export function sealSample(expected, input, path) {
  if (
    !signs.includes(expected) ||
    !inputs.includes(input) ||
    !Array.isArray(path) ||
    !path.length ||
    path.length > 256 ||
    !path.every(
      (p) => Array.isArray(p) && p.length === 2 && p.every((v) => Number.isInteger(v) && v >= 0 && v <= 1000),
    )
  )
    throw Error('Échantillon incomplet.')
  return { type: 'seal', expected, input, path: path.map(([x, y]) => [x, y]), read: recognise(path) }
}

export function startRun(index) {
  const common = { hours: 0, help: false, done: false }
  if (index === 'prism')
    return { type: 'prism', ...common, turns: 0, switches: 0, lights: [], hatches: [], last: null }
  if (!Object.hasOwn(scenarios, index) || !Number.isInteger(index)) throw Error('Choisissez une relève.')
  return { type: 'shift', ...common, index, first: null, broken: 0, orders: 0 }
}

// Measure only accepted commands. Names, genomes, input text, signed saves
// and wall-clock timestamps are deliberately absent from the log.
const orders = new Set([
  'set_power',
  'wing_patrol',
  'wing_duet',
  'wing_orders',
  'isolate_breach',
  'press_symbol',
])
export function observe(run, before, action, args, state) {
  if (!run || !before || run.done || action === 'new') return
  run.hours = state.cycles
  if (run.type === 'shift') {
    if (orders.has(action)) {
      run.orders++
      if (run.first === null) run.first = before.cycles
    }
    for (const [room, b] of Object.entries(state.breaches)) {
      if (b.aggravated && !before.breaches[room]?.aggravated) run.broken++
    }
    run.done =
      state.wing.scout.assists > 0 && state.relief.pending.length === 0 && state.claimed.includes('warden')
  } else if (run.type === 'prism') {
    if (action === 'dream_turn' && before.dream.prism !== state.dream.prism) run.turns++
    const progress = []
    for (const i of [0, 2]) {
      const old = before.dream.nests[i],
        nest = state.dream.nests[i]
      if (
        action === 'dream_hatch' &&
        args.index === i &&
        old?.started === 0 &&
        old.step === 3 &&
        !nest &&
        !run.hatches.includes(i)
      )
        run.hatches.push(i)
      if (!nest || nest.started !== 0 || run.hatches.includes(i)) continue
      for (const hour of nest.hours.slice(old?.hours.length || 0)) {
        let event = progress.find((x) => x.hour === hour)
        if (!event) progress.push((event = { hour, prism: state.dream.prism, nests: [] }))
        event.nests.push(i)
      }
    }
    for (const event of progress.sort((a, b) => a.hour - b.hour)) {
      if (event.nests.length === 1) {
        const i = event.nests[0]
        if (run.last !== null && run.last !== i) run.switches++
        run.last = i
      }
      run.lights.push(event)
    }
    run.done = run.hatches.length === 2
  }
}

export function tally(rows, filter = 'all') {
  const choices = [...signs, 'reject']
  const matrix = Object.fromEntries(signs.map((s) => [s, Object.fromEntries(choices.map((k) => [k, 0]))]))
  const shifts = scenarios.map(() => ({ n: 0, orders: [], broken: 0, completed: 0, alone: 0 }))
  const prism = { n: 0, hatches: 0, complete: 0, turns: 0, switches: 0 }
  let guided = 0,
    free = 0
  for (const row of rows) {
    if (row.type === 'seal') {
      if (row.input === 'guide') guided++
      else free++
      if (filter === 'all' ? row.input !== 'guide' : row.input === filter)
        matrix[row.expected][row.read || 'reject']++
    } else if (row.type === 'shift') {
      const result = shifts[row.index]
      result.n++
      if (row.first !== null) result.orders.push(row.first)
      result.broken += row.broken
      result.completed += Number(row.done)
      result.alone += Number(row.done && !row.help)
    } else if (row.type === 'prism') {
      prism.n++
      prism.turns += row.turns
      prism.switches += row.switches
      prism.hatches += row.hatches.length
      prism.complete += Number(row.done)
    }
  }
  return { matrix, shifts, prism, guided, free }
}

function valid(row) {
  const count = (n, max = 1e7) => Number.isInteger(n) && n >= 0 && n <= max
  const flag = (n) => typeof n === 'boolean'
  const exact = (obj, keys) =>
    obj &&
    Object.keys(obj).length === keys.split(' ').length &&
    keys.split(' ').every((k) => Object.hasOwn(obj, k))
  const uniqueNests = (ns) =>
    Array.isArray(ns) &&
    ns.length <= 2 &&
    new Set(ns).size === ns.length &&
    ns.every((n) => n === 0 || n === 2)
  if (!row || !['play', 'check'].includes(row.origin)) return false
  if (row.type === 'seal') {
    if (!exact(row, 'type origin expected read path input')) return false
    return sealSample(row.expected, row.input, row.path).read === row.read
  }
  if (!count(row.hours) || !flag(row.help) || !flag(row.done)) return false
  if (row.type === 'shift') {
    if (!exact(row, 'type origin index first hours broken orders help done firstPlay')) return false
    return (
      count(row.index, 7) &&
      count(row.orders) &&
      flag(row.firstPlay) &&
      count(row.broken) &&
      (row.orders ? count(row.first, row.hours) : row.first === null)
    )
  }
  if (row.type === 'prism') {
    if (!exact(row, 'type origin hours help done turns switches lights hatches last')) return false
    if (
      !count(row.turns) ||
      !count(row.switches, 5) ||
      !uniqueNests(row.hatches) ||
      row.done !== (row.hatches.length === 2) ||
      !Array.isArray(row.lights) ||
      row.lights.length > 6
    )
      return false
    let when = 0,
      last = null,
      switches = 0
    // Both cocoons are in place at H+0. An orientation can illuminate
    // both nests on a single tick. Untimed rotations may also be wasted.
    const required = [[0, 2, 1], null, [2, 1, 0]]
    const steps = [0, 0, 0]
    let orientation = 0,
      minimumTurns = 0
    for (const entry of row.lights) {
      if (
        !exact(entry, 'hour prism nests') ||
        !count(entry.hour, row.hours) ||
        entry.hour <= when ||
        !count(entry.prism, 2) ||
        !uniqueNests(entry.nests) ||
        !entry.nests.length
      )
        return false
      for (const i of [0, 2]) {
        if ((required[i][steps[i]] === entry.prism) !== entry.nests.includes(i)) return false
      }
      if (orientation !== entry.prism) minimumTurns++
      orientation = entry.prism
      for (const n of entry.nests) ++steps[n]
      when = entry.hour
      if (entry.nests.length === 1) {
        switches += Number(last !== null && entry.nests[0] !== last)
        last = entry.nests[0]
      }
    }
    return (
      row.turns >= minimumTurns &&
      row.hatches.every((n) => steps[n] === 3) &&
      switches === row.switches &&
      last === row.last
    )
  }
  return false
}

export const capacity = 256
export function decode(text) {
  try {
    if (typeof text === 'string' && text.length <= 1600000) {
      const book = JSON.parse(text)
      if (
        book?.format === format &&
        Object.keys(book).length === 2 &&
        Array.isArray(book.entries) &&
        book.entries.length <= capacity &&
        book.entries.every(valid)
      )
        return book.entries
    }
  } catch {}
  throw Error('Carnet illisible. Le fichier ne sera pas remplacé.')
}
export function encode(entries) {
  const payload = JSON.stringify({ format, entries })
  decode(payload)
  return payload
}
