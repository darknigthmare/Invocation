// State from the simulation contains just the trail already searched. The
// order of the three targets is never part of a button or a visual cue.
export const stations = Array.from({ length: 6 }, (_, i) => {
  const a = (Math.PI * 2 * (i - 0.5)) / 6
  return [2.218 * Math.sin(a), -2.175 * Math.cos(a)]
})
export const soundPoint = (index) =>
  index == null ? [0, 0.72, 0] : [stations[index][0], 0.49, stations[index][1]]

const blocked = {
  'Tired mascot': 'Au moins 10 d’énergie, 20 de satiété et moins de 40 de stress.',
  'Closed basket': 'La mascotte doit être libre dans une cellule compatible, alimentée et sans faille.',
  'Unavailable archetype': 'Réactivez les mascottes pour retrouver cette piste.',
}
export const jobs = ['gather', 'sow', 'wash']
export function basketState(state, selected) {
  const { basket, trail } = state
  if (!trail) return null
  const { outing, serial = 0, best, jobs: totals } = basket ?? {}
  const members = Object.keys(trail.helpers)
  const uid =
    outing?.uid ??
    (members.includes(selected) ? selected : (members.find((id) => !trail.helpers[id]) ?? members[0]))
  const lock = outing ? trail.blocked : trail.helpers[uid]
  const path = outing?.path ?? []
  const site = path.at(-1),
    echoes = trail.echoes ?? {},
    caught = trail.caught ?? []
  const distance = echoes[site]
  const step = path.length
  const finished = caught.length === 3
  const canSearch = !!outing && !finished && !lock
  const free = Array.from(
    { length: 6 },
    (_, i) => canSearch && !caught.includes(i) && !Object.hasOwn(echoes, i),
  )
  const dry = trail.clean.length === 0
  const full = state.plots.every(Boolean)
  return {
    uid,
    members,
    entity: state.entities[uid],
    serial,
    step,
    site,
    echoes,
    caught,
    distance,
    ready: !outing && !!uid && !lock && !trail.rest,
    finished,
    free,
    searching: !!outing,
    blocked: blocked[lock],
    canSearch,
    rest: trail.rest,
    best,
    totals,
    available: !lock && finished ? [true, !full, !dry] : [false, false, false],
    wash: trail.clean.length,
  }
}
export function basketKey(code, model) {
  if (!model || !/^Digit[1-6]$/.test(code)) return ''
  const i = Number(code.at(-1)) - 1
  if (model.free[i]) return 'basket-search:' + i
  if (model.finished && model.available[i]) return 'basket-finish:' + jobs[i]
  if (model.ready && i === 0) return 'basket-begin'
  return ''
}
export function basketHint(model, places) {
  if (model.blocked) return model.blocked
  if (model.finished) return 'Les trois lucioles sont réunies. Choisissez une tâche.'
  if (!model.searching) {
    if (model.rest) return 'Nouvelle sortie dans ' + model.rest + ' h de jeu. Le temps passe dans la demeure.'
    if (!model.uid)
      return 'Accueillez une mascotte et installez-la dans sa cellule pour partir à la recherche des lucioles.'
    return 'Trois lucioles à trouver. Après chaque essai, la mascotte indique la distance sur le cercle.'
  }
  if (model.site == null) return 'Choisissez un objet. Les six cachettes forment un cercle.'
  if (!model.distance) return places[model.site] + ' · Luciole retrouvée ! Cherchez la suivante.'
  const hint = ['', 'juste à côté', 'à deux pas', 'à l’opposé'][model.distance]
  return (
    places[model.site] +
    ' · La luciole est ' +
    hint +
    (model.distance === 3 ? ' sur le cercle.' : ', à gauche ou à droite.')
  )
}
