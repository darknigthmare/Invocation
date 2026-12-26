import { validSeed } from './astral.js'

export const lights = [
  { kind: 'moon', name: 'Lune', icon: 'Moon', tint: '#84ffec', hue: 0x45ffdd },
  { kind: 'sun', name: 'Soleil', icon: 'Sun', tint: '#ffd594', hue: 0xff9939 },
  { kind: 'star', name: 'Étoile', icon: 'Star', tint: '#e1b4ff', hue: 0xc98bff },
]
export const roman = ['I', 'II', 'III']
export const beam = (index, prism) => (index + prism + 3) % 3
export const sign = (kind) => lights.find((light) => light.kind === kind)
export const dreamDraft = (index = 0, recipe = null, uid = null) => ({
  index,
  kind: recipe?.kind ?? lights[index].kind,
  seed: recipe?.seed ?? '42',
  uid,
})

export function validDream(d, state) {
  if (
    !d ||
    typeof d !== 'object' ||
    Array.isArray(d) ||
    Object.keys(d).some((k) => !Object.hasOwn(dreamDraft(), k)) ||
    !Number.isInteger(d.index) ||
    d.index < 0 ||
    d.index > 2 ||
    !validSeed(d.seed) ||
    !sign(d.kind)
  )
    return false
  if (d.uid === null) return true
  const born =
    typeof d.uid === 'string' && Object.hasOwn(state.entities, d.uid) && state.entities[d.uid].dream
  return !!born && born.kind === d.kind && born.seed === d.seed && born.index === d.index
}

export function receives(nest, i, prism, routes) {
  return !!nest && nest.step < 3 && routes[nest.kind][nest.step] === beam(i, prism)
}

// Each move costs an hour, regardless of how many cocoons it lights. There
// are at most 4³ distinct states. Empty slots behave like finished ones.
export function forecast(nests, routes, prism) {
  const initial = nests.map((n) => n?.step ?? 3)
  const visited = new Set([initial.join('')])
  const queue = [{ steps: initial, path: [] }]
  for (const { steps, path } of queue) {
    if (steps.every((n) => n === 3)) return path
    for (let j = 0; j < 3; j++) {
      const turn = beam(j, path.at(-1) ?? prism)
      const next = steps.map((step, i) =>
        step < 3 && routes[nests[i].kind][step] === beam(i, turn) ? step + 1 : step,
      )
      const key = next.join('')
      if (!visited.has(key)) {
        queue.push({ steps: next, path: [...path, turn] })
        visited.add(key)
      }
    }
  }
  throw Error('Série lumineuse inaccessible.')
}
export function readyDreams(state) {
  return state.dream.nests.filter((n) => n?.step === 3).length
}
export function dreamFinds(entities) {
  const all = Object.values(entities).filter((e) => e.dream)
  return [...lights.map((l) => all.some((e) => e.dream.kind === l.kind)), all.some((e) => e.habitat)]
}
export function dreamKey(code, d, state, mode) {
  if (d.uid)
    return {
      ArrowLeft: 'dream-pan:-1',
      ArrowRight: 'dream-pan:1',
      KeyE: mode === 'single' ? 'dream-zoom' : 'dream-back',
      Backspace: 'dream-return',
    }[code]
  const slot = ['Digit1', 'Digit2', 'Digit3'].indexOf(code)
  if (slot >= 0) return 'dream-slot:' + slot
  if (code === 'KeyE') {
    const n = state.dream.nests[d.index]
    return !n ? 'dream-weave' : n.step === 3 ? 'dream-hatch' : 'dream-hour'
  }
  return {
    ArrowLeft: 'dream-turn:-1',
    ArrowRight: 'dream-turn:1',
    ArrowUp: 'dream-kind:1',
    ArrowDown: 'dream-kind:-1',
    KeyA: 'dream-tip',
  }[code]
}
