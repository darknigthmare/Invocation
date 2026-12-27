// The server supplies a preview of every legal stroke, using the same
// resolver as the signed action. No browser score is copied into a save.
export const numerals = ['I', 'II', 'III']
export const strokes = ['Éclairer', 'Garder', 'Don']
// Serialisation may sort UUIDs. Prefer available residents with a laurel
// still to earn on the first stage, then keep the catalogue order stable.
export function performers(state, visible) {
  function rank(id) {
    if (state.entities[id].rehearsal) return 2
    return state.laurels?.[id]?.some((row) => row.stage === 0) ? 1 : 0
  }
  return [...visible].sort(
    (a, b) =>
      rank(a) - rank(b) ||
      state.entities[a].genome.family.localeCompare(state.entities[b].genome.family, 'fr', {
        numeric: true,
      }) ||
      a.localeCompare(b),
  )
}
export function practice(rules, rigs, family, study) {
  const rig = rigs[family]
  const school = rules.schoolsById[family]
  return {
    genome: { family, rig, seed: String(rules.seeds[study]), stability: 1, version: 1 },
    anatomy: rules.anatomy[rig][study],
    powers: rules.studies[study].map((n) => `ABL-${school}-${n}`),
  }
}
export function lookup(rules, available, ability) {
  const [, school, number] = ability.split('-')
  const family = available.find((id) => rules.schoolsById[id] === school)
  const study = rules.studies.findIndex((row) => row.includes(Number(number)))
  return family && study !== -1 ? { family, study } : null
}
export function choice(run, target, stroke) {
  if (!run?.options?.length) return null
  const move = stroke * 3 + target
  return run.options[move] ?? null
}
export function summary(run, rules) {
  const turn = run.moves.length
  if (!turn || !run.waves) return ''
  const [k, , surge] = run.waves[turn - 1]
  const seen = run.result.loss
  return `${surge ? 'Rafale' : 'Onde'} sur ${rules.bells[k]} · ${seen ? `−${seen} feu${seen > 1 ? 'x' : ''}` : 'aucune perte'}`
}
export function lockReason(run, entity, award) {
  if (award) return 'Laurier déjà acquis. Vous pouvez répéter cette épreuve.'
  const status = run?.blocked ?? entity?.rehearsal
  if (status === 'Closed carillon')
    return 'Retrouvez le résident dans un habitat alimenté et sans faille, hors du sas.'
  if (entity?.cooldown) return `Repos · encore ${entity.cooldown} h avant la prochaine épreuve.`
  if (status === 'Tired ringer')
    return 'Le résident a besoin de 15 d’énergie, de 20 de satiété et de moins de 60 de stress.'
  return ''
}
export function keys(code) {
  if (/^Digit[1-3]$/.test(code)) return 'chime-target:' + (Number(code.at(-1)) - 1)
  const i = ['KeyA', 'KeyG', 'KeyD'].indexOf(code)
  if (i >= 0) return 'chime-stroke:' + i
  if (code === 'KeyE') return 'chime-play'
  return null
}
