import { cellCentres } from './glass-sound.js'

// Fixed order across Python dictionaries, sorted saves and JS integer keys.
// Use room names for persistence, numeric indices only for UI controls.
export function rooms(state) {
  if (state.voices) return state.voices.order
  const others = Object.keys(state.habitats).filter((k) => k !== 'physical' && k !== 'spectral')
  return ['physical', 'spectral', ...others.sort()]
}
export function wards(game) {
  const { state: s, form } = game
  const names = rooms(s)
  const index = Math.max(0, names.indexOf(form.ward))
  const start = index - (index % 3)
  const occupants = new Map(Object.entries(s.entities).map(([id, e]) => [e.habitat, id]))
  const slots = [0, 1, 2].map((i) => {
    const room = names[start + i]
    if (!room) return null
    const uid = occupants.get(room)
    const entity = s.entities[uid]
    const enabled =
      entity &&
      game.active.includes(game.byId[entity.genome.family]?.pack) &&
      !s.masked_families?.includes(entity.genome.family)
    const breach = Object.hasOwn(s.breaches, room) ? s.breaches[room] : null
    return {
      room,
      index: start + i,
      uid: enabled ? uid : null,
      resident: enabled ? entity : null,
      occupied: !!uid,
      power: s.power[room],
      breach,
      phase: breach?.phase || null,
    }
  })
  return { names, slots, start, current: slots[index % 3] }
}
export function breachLabel(b) {
  if (b.phase === 'warning') return 'Ouverture dans ' + b.remaining + ' h'
  return b.phase === 'open' ? 'Faille ouverte' : 'Isolée · ' + b.progress + ' / 3'
}

// Local metres, as seen by the gallery's camera and HRTF listener.
export function cellSource(game, room, outside = false) {
  if (game.place !== 'gallery' || game.form.walk || !room) return
  const { slots } = wards(game)
  const i = slots.findIndex((slot) => slot?.room === room)
  if (i !== -1) return [cellCentres[i], outside ? 1.65 : 1.33, outside ? 1.86 : 0.16]
}
