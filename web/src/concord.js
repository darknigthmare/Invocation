// A shared station has one physical set of charms. Only a matched pair of
// choices can leave the table in two-player mode. Votes stay on this device.
export const charms = ['moon', 'feather', 'sun']

export function createConcord() {
  let team = false,
    first = null
  return {
    get team() {
      return team
    },
    get waiting() {
      return first?.player
    },
    reset(dual = false) {
      first = null
      team = dual
    },
    present(player, charm) {
      if (!charms.includes(charm) || ![1, 2].includes(player)) return 'ignore'
      if (!team) return player === 1 ? 'offer' : 'ignore'
      if (!first) {
        first = { player, charm }
        return 'wait'
      }
      if (first.player === player) return 'ignore'
      const agreed = first.charm === charm
      first = null
      return agreed ? 'offer' : 'retry'
    },
  }
}

// Player two interprets a need, independently of the object on the table.
export const needs = ['sun', 'moon', 'feather']
export function whisperKey(code, dual) {
  const first = ['Digit1', 'Digit2', 'Digit3'].indexOf(code)
  if (first !== -1) return 'present:' + charms[first]
  if (dual) {
    const second = ['ArrowLeft', 'ArrowDown', 'ArrowRight'].indexOf(code)
    if (second !== -1) return 'second:' + needs[second]
  }
  if (code === 'ArrowLeft' || code === 'BracketLeft') return 'listen:-1'
  if (code === 'ArrowRight' || code === 'BracketRight') return 'listen:1'
  if (code === 'KeyD') return 'duet'
}
