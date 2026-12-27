// The draft is local. Only the simulation can transfer a thread into a
// newborn, apply the cost or populate the permanent inheritance ledger.
const record = (v) => !!v && typeof v === 'object' && !Array.isArray(v)
const seedValid = (s) =>
  typeof s === 'string' && /^-?[0-9]{1,20}$/.test(s) && BigInt(s) >= -(2n ** 63n) && BigInt(s) < 2n ** 64n
const alive = (state, id) =>
  typeof id === 'string' && Object.hasOwn(state.entities, id) && state.plates?.[id]?.departed == null

export function loomDraft(state, first, second, seed) {
  return {
    first,
    second,
    seed,
    root: first,
    choices: {},
    cuts: {
      [first]: state.entities[first].mutations.length,
      [second]: state.entities[second].mutations.length,
    },
  }
}
export function threads(state, catalog, draft) {
  const { first, second, choices } = draft
  const p = state.entities[first],
    q = state.entities[second]
  const available = { ...catalog.modules[p.genome.rig], ...catalog.loom.extra }
  const out = []
  for (const key of Object.keys(available)) {
    const a = p.anatomy[key],
      b = q.anatomy[key]
    if (a == null && b == null) continue
    const shared = a === b
    const fixed = shared || a == null || b == null
    const origin = shared
      ? 3
      : a == null
        ? 2
        : b == null
          ? 1
          : choices[key] === first
            ? 1
            : choices[key] === second
              ? 2
              : 0
    const value = origin === 2 || (!origin && draft.root === second) ? b : a
    out.push({ key, a, b, shared, fixed, origin, value })
  }
  return out
}
export function validLoom(state, catalog, draft) {
  if (!record(draft)) return false
  const { first, second, seed, root, choices, cuts } = draft
  if (
    Object.keys(draft).length !== 6 ||
    !record(cuts) ||
    Object.keys(cuts).length !== 2 ||
    !seedValid(seed) ||
    !record(choices) ||
    first === second ||
    ![first, second].includes(root) ||
    ![first, second].every((k) => alive(state, k) && cuts[k] === state.entities[k].mutations.length)
  )
    return false
  if (state.entities[first].genome.rig !== state.entities[second].genome.rig) return false
  const free = new Set(
    threads(state, catalog, draft)
      .filter((r) => !r.fixed)
      .map((r) => r.key),
  )
  return Object.entries(choices).every(([k, v]) => free.has(k) && [first, second].includes(v))
}

export function preview(state, catalog, draft) {
  const list = threads(state, catalog, draft)
  const { genome, personality } = state.entities[draft.root]
  const { family, rig } = genome
  const anatomy = Object.fromEntries(list.map((r) => [r.key, r.value]))
  const seed = BigInt.asUintN(64, BigInt(draft.seed)).toString()
  const variable = list.filter((r) => !r.fixed)
  const left = variable.filter((r) => !r.origin)
  return {
    list,
    variable,
    left,
    actor: { genome: { rig, family, seed, version: catalog.loom.version }, personality, anatomy },
  }
}
export function impediment(state, draft, cost) {
  for (const [i, uid] of [draft.first, draft.second].entries()) {
    const name = i ? 'B' : 'A'
    const e = state.entities[uid]
    if (e.escaped || !e.habitat) return 'Placez ' + name + ' en cellule.'
    if (!state.power[e.habitat]) return 'Rétablissez le courant de ' + name + '.'
    if (e.energy < 50) return 'Laissez ' + name + ' se reposer. Énergie requise · 50 %'
    if (e.stress >= 40) return 'Apaisez ' + name + '. Stress requis sous 40 %.'
  }
  const n = cost - (state.inventory['LIQ-003'] || 0)
  return n > 0 ? 'Il manque ' + n + (n === 1 ? ' gel.' : ' gels.') : ''
}
