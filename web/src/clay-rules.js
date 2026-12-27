// A maquette can be saved before it becomes a resident. It never grants
// access to a family, sets its rig or changes a specimen in place.
export const validSeed = (v) =>
  typeof v === 'string' && /^(0|[1-9][0-9]{0,19})$/.test(v) && BigInt(v) < 2n ** 64n

const record = (v, keys) =>
  v &&
  typeof v === 'object' &&
  !Array.isArray(v) &&
  Object.keys(v).length === keys.length &&
  keys.every((k) => Object.hasOwn(v, k))

export function moulds(catalog, rig) {
  return { ...catalog.modules[rig], ...catalog.loom.extra }
}

export function validModel(state, catalog, model) {
  if (state?.journey?.mode !== 'creative' || !record(model, ['family', 'seed', 'anatomy', 'temper']))
    return false
  if (
    typeof model.family !== 'string' ||
    !validSeed(model.seed) ||
    !catalog.chapters.clay.tempers.includes(model.temper)
  )
    return false
  const rig = catalog.rigs.find((r) => r.id === model.family)?.rig
  if (!rig) return false
  const shape = moulds(catalog, rig)
  return (
    !!record(model.anatomy, Object.keys(shape)) &&
    Object.entries(shape).every(([k, choices]) => choices.includes(model.anatomy[k]))
  )
}

export function duplicate(entity) {
  return {
    family: entity.genome.family,
    seed: String(entity.genome.seed),
    temper: entity.personality,
    anatomy: { ...entity.anatomy },
  }
}

export function blank(catalog, family, rig) {
  const anatomy = { ...catalog.carillon.anatomy[rig][0] }
  return { family, seed: '0', temper: 'curious', anatomy }
}

export function variation(catalog, model, rig) {
  const seed = BigInt.asUintN(64, BigInt(model.seed) * 6364136223846793005n + 1442695040888963407n)
  let state = seed
  const anatomy = {}
  for (const [k, v] of Object.entries(moulds(catalog, rig))) {
    anatomy[k] = v[Number(state % BigInt(v.length))]
    state /= BigInt(v.length)
  }
  return { ...model, seed: String(seed), anatomy }
}

export function journal(model, limit = 32) {
  let at = 0
  const snapshots = [model]
  return {
    get value() {
      return snapshots[at]
    },
    get undoable() {
      return at > 0
    },
    get redoable() {
      return at < snapshots.length - 1
    },
    push(next) {
      if (JSON.stringify(next) === JSON.stringify(snapshots[at])) return false
      snapshots.splice(++at, Infinity, next)
      if (snapshots.length > limit) {
        snapshots.shift()
        at--
      }
      return true
    },
    go(delta) {
      at = Math.min(snapshots.length - 1, Math.max(0, at + delta))
      return snapshots[at]
    },
  }
}
