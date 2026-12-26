export const draft = (recipe) => ({
  stage: recipe ? 'trace' : 'pour',
  liquid: recipe?.liquid ?? 'LIQ-001',
  seed: recipe?.seed ?? '42',
  dose: recipe?.dose ?? 0,
  path: recipe?.path.map((pair) => pair.slice()) ?? [],
  uid: null,
})

export const validSeed = (s) =>
  typeof s === 'string' && /^-?[0-9]{1,20}$/.test(s) && BigInt(s) >= -(2n ** 63n) && BigInt(s) < 2n ** 64n
export function validDraft(value, state, rules) {
  if (!value || typeof value !== 'object' || Object.keys(value).some((k) => !Object.hasOwn(draft(), k)))
    return false
  const { stage, liquid, seed, dose, path, uid } = value
  if (
    !['pour', 'trace', 'arrived'].includes(stage) ||
    !rules.liquids.includes(liquid) ||
    !validSeed(seed) ||
    !Number.isInteger(dose) ||
    dose < (stage === 'pour' ? 0 : rules.minimum) ||
    dose > 100 ||
    !Array.isArray(path) ||
    path.length > rules.limit ||
    !path.every(
      (p) => Array.isArray(p) && p.length === 2 && p.every((n) => Number.isInteger(n) && n >= 0 && n <= 1000),
    )
  )
    return false
  if (stage !== 'arrived') return uid === null
  const recipe = typeof uid === 'string' && Object.hasOwn(state.entities, uid) && state.entities[uid].astral
  return (
    !!recipe &&
    recipe.seed === seed &&
    recipe.dose === dose &&
    recipe.liquid === liquid &&
    JSON.stringify(path) === JSON.stringify(recipe.path)
  )
}

// Same integer boundaries as prototype/astral.py. An incomplete stroke can be saved.
export function readCrown({ path, dose }, { points, radius, target }) {
  const visits = []
  for (const [x, y] of path) {
    for (const [i, [cx, cy]] of points.entries()) {
      const d = (x - cx) ** 2 + (y - cy) ** 2
      if (d > radius ** 2) continue
      const last = visits.at(-1)
      if (last?.i === i) last.d = Math.min(last.d, d)
      else visits.push({ i, d })
      break
    }
  }
  const order = visits.map((v) => v.i)
  const reverse = order[0] === points.length - 1
  const wrong = order.some((i, j) => i !== (reverse ? points.length - 1 - j : j))
  if (wrong || order.length < points.length) return { order, wrong }
  const score = 100 - Math.floor(visits.reduce((n, v) => n + Math.floor(Math.sqrt(v.d)), 0) / 6)
  const grade = score >= 90 ? 3 : score >= 70 ? 2 : 1
  return {
    order,
    wrong,
    direction: reverse ? 'reverse' : 'forward',
    score,
    grade,
    stability: 70 + grade * 10 - Math.abs(dose - target),
  }
}

export function sample(path, point, limit) {
  const previous = path.at(-1)
  if (!previous) {
    path.push(point)
    return
  }
  const [dx, dy] = point.map((n, i) => n - previous[i])
  const distance = Math.hypot(dx, dy)
  if (distance < 10) return
  const steps = Math.ceil(distance / 24)
  for (let i = 1; i <= steps && path.length < limit; i++)
    path.push([Math.round(previous[0] + (dx * i) / steps), Math.round(previous[1] + (dy * i) / steps)])
}

// Discoveries are read from birth recipes, including those older than the
// last hundred journal entries. Mutation, transfer and echoes don't count twice.
export function discoveries(entities) {
  const recipes = Object.values(entities)
    .map((e) => e.astral)
    .filter(Boolean)
  const distinct = (key) => new Set(recipes.map(key)).size
  return [
    recipes.some((r) => r.score >= 90 && r.dose === 60),
    distinct((r) => r.direction) === 2,
    distinct((r) => r.liquid) === 2,
    distinct((r) => (r.dose < 50 ? 0 : r.dose <= 70 ? 1 : 2)) === 3,
  ]
}
