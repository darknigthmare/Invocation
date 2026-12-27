// A 3.6 s take plus an overlapping handle. At playback, the end of the
// handle cross-fades into the first 0.6 s, leaving the action untouched.
import { inhabit, sectionsFor } from './watch-model.mjs'

export const HZ = 30,
  KEYS = 108,
  HANDLE = 18
export const takes = [
  { name: 'Veille', behavior: 'idle' },
  { name: 'Repos', behavior: 'resting' },
  { name: 'Appel', behavior: 'hungry' },
  { name: 'Accueil', behavior: 'friendly', reaction: 'accept' },
  { name: 'Alerte', behavior: 'agitated', reaction: 'refuse' },
  { name: 'Jeu', behavior: 'playing' },
]

export function visitTake(profile, take, visit) {
  const actor = inhabit(profile)
  const parts = sectionsFor(actor).flat()
  try {
    for (let i = 0; i <= KEYS + HANDLE; i++) {
      const t = i / HZ
      if (take.reaction) {
        const response = t >= 1.1 && t < 2.67
        actor.attention(0.52 * Math.sin(2.8 * t), 0.39, take.reaction, Number(response))
      }
      actor.update(t, i === 0 ? 0 : 1 / HZ, take.behavior)
      actor.group.updateMatrixWorld(true)
      visit(i, parts, actor)
    }
  } finally {
    actor.dispose()
  }
}
