// The two echoes reproduce the public summon recipes INF-3 / 1 and
// INF-4 / 6. Rehearsals never create residents in the saved simulation.
const rehearsal = [
  {
    genome: { rig: 'biped', family: 'INF-3', seed: '17125657022187195909' },
    anatomy: {
      head: 'horned',
      arms: 4,
      legs: 2,
      eyes: 2,
      tail: 'spined',
      surface: 'spectral',
      palette: 'ash',
      scale_percent: 150,
    },
  },
  {
    genome: { rig: 'quadruped', family: 'INF-4', seed: '6728677559098462909' },
    anatomy: {
      head: 'canine',
      arms: 0,
      legs: 4,
      eyes: 6,
      tail: 'whip',
      surface: 'chitin',
      palette: 'verdigris',
      scale_percent: 75,
    },
  },
]
export const stations = [0, 0.344, 0.521, 1]
export function demonstration(state) {
  return rehearsal.every((e) => !state.masked_families?.includes(e.genome.family))
}
export function invite(state, practice = false) {
  const ids = Object.keys(state.walkers || {}).sort((a, b) => state.walkers[a].rest - state.walkers[b].rest)
  const members = ids.length < 2 || practice ? [] : ids.slice(0, 2)
  if (!members.length && !demonstration(state)) return null
  return { members, stop: 0, side: 1, overhead: false, gestures: [null, null] }
}

export function recall(state, file) {
  if (!file || !Array.isArray(file.members) || !Array.isArray(file.gestures)) return null
  const { members, stop, gestures, side, overhead } = file
  if (
    (!members.length && !demonstration(state)) ||
    ![0, 2].includes(members.length) ||
    new Set(members).size !== members.length ||
    !members.every((u) => typeof u === 'string' && Object.hasOwn(state.walkers || {}, u))
  )
    return null
  if (
    !Number.isInteger(stop) ||
    stop < 0 ||
    stop >= stations.length ||
    ![1, -1].includes(side) ||
    gestures.length !== 2 ||
    !gestures.every((g) => ['space', 'bow'].includes(g) || (g === null && stop < 2))
  )
    return null
  if (stop >= 2 && members.length && !state.companions?.[members.slice().sort().join('/')]) return null
  return { members: members.slice(), gestures: gestures.slice(), stop, side, overhead: overhead === true }
}

export function encounter(state, walk) {
  const { members, gestures, stop } = walk
  const preview = !members.length
  const pair = state.companions?.[members.slice().sort().join('/')]
  const subjects = preview ? rehearsal : members.map((uid) => state.entities[uid])
  const rows = subjects.map((entity, i) => {
    const uid = members[i]
    const path = preview ? null : state.walkers[uid]
    const index = pair?.members.indexOf(uid)
    const helped = pair?.welcomed[index] || 0
    const signal = preview ? (i ? 'space' : 'bow') : helped >= 2 ? path.familiar : path.first
    const reply = stop < 2 ? null : preview ? signal === gestures[i] : pair.answers[index]
    return { entity, uid, signal, helped, reply }
  })
  const rest = preview ? 0 : Math.max(...members.map((id) => state.walkers[id].rest))
  return { preview, rows, visits: pair?.visits || 0, rest }
}
