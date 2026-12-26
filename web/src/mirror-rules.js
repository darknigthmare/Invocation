// Port and report labels use the same order as the four etched emblems.
export const symbols = [
  ['Soleil', 'Sun'],
  ['Lune', 'Moon'],
  ['Étoile', 'Star'],
  ['Œil', 'Eye'],
]
export const gates = ['Gauche', 'Droite']
export const stages = ['Ouvrir les portes', 'Approcher du seuil', 'Franchir le seuil', 'Refermer le sas']

export function destinations(state, uid) {
  const e = state.entities[uid]
  if (!e) return []
  const occupied = new Set(
    Object.entries(state.entities)
      .filter(([id]) => id !== uid)
      .map(([, other]) => other.habitat),
  )
  const rooms = Object.keys(state.habitats).filter(
    (k) => state.habitats[k].includes(e.genome.rig) && !occupied.has(k),
  )
  return rooms.sort(
    (a, b) =>
      Number(b === e.habitat) - Number(a === e.habitat) || Number(state.power[b]) - Number(state.power[a]),
  )
}

// Gate travel and platform travel never overlap at the doorway. One unit
// corresponds to one player-confirmed stage, not to elapsed world time.
export function passage(t) {
  const ease = (x) => {
    x = Math.max(0, Math.min(1, x))
    return x * x * (3 - 2 * x)
  }
  return {
    open: ease(t) - ease(t - 3),
    z: 0.65 - 0.52 * ease(t - 1) - 3.27 * ease(t - 2),
    intact: 1 - ease(t - 3),
  }
}

export function scanStroke(points) {
  const sides = [false, false]
  for (const [x, y] of points) {
    if (y < 0.08 || y > 0.92) continue
    if (x <= 0.37) sides[0] = true
    if (x >= 0.63) sides[1] = true
  }
  return sides.every(Boolean)
}

export function mirrorKey(code, m, blocked) {
  if (blocked || !m) return null
  if (m.stage !== 'scan') return code === 'KeyE' ? 'mirror-advance' : null
  const inspect = { KeyQ: 'mirror-probe:prism', KeyE: 'mirror-probe:pulse' }
  if (inspect[code]) return inspect[code]
  if (!m.prism || !m.pulse) return null
  return { ArrowLeft: 'mirror-choose:0', ArrowRight: 'mirror-choose:1' }[code] || null
}

export function discoveries({ reports, entities }) {
  const rows = Object.entries(reports)
  const rigs = new Set(rows.map(([id]) => entities[id].genome.rig))
  return [rows.length > 0, rows.some(([, r]) => r.mistakes === 0), rigs.size >= 3]
}
