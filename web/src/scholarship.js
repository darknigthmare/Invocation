export const studies = [
  [
    'summon',
    'Invoquer une première créature',
    'ritual',
    'Reliez les trois glyphes ou activez-les un par un.',
  ],
  ['transfer', 'Transférer un spécimen', 'habitat', 'Choisissez une cellule libre adaptée à sa morphologie.'],
  ['care', 'Soigner une créature', 'habitat', 'Les soins renforcent la confiance et restaurent son énergie.'],
  [
    'harvest',
    'Récolter une ressource',
    'habitat',
    'Avancez de dix cycles avec un résident en bonne santé, puis récoltez.',
  ],
  ['trade', 'Effectuer un échange', 'market', 'Achetez un ingrédient ou vendez une partie de votre récolte.'],
  [
    'transform',
    'Réaliser une transmutation',
    'alchemy',
    'Le mélangeur transforme l’ichor et la chitine en gel.',
  ],
  ['activate_ability', 'Activer un pouvoir', 'habitat', 'Choisissez le pouvoir à côté du bouton de récolte.'],
  [
    'mutate',
    'Modifier un trait anatomique',
    'habitat',
    'Dans Évolution, choisissez une mutation et dépensez une unité de gel.',
  ],
  [
    'build_habitat',
    'Construire une cellule',
    'habitat',
    'Bâtissez un deuxième habitat pour une même morphologie.',
  ],
  [
    'hybridize',
    'Créer un hybride',
    'habitat',
    'Réunissez deux donneurs de même morphologie et deux unités de gel.',
  ],

  [
    'garden',
    'Obtenir une floraison',
    'garden',
    'Semez un lys de lune gratuitement, puis récoltez ses cristaux.',
  ],
  ['delivery', 'Recevoir une livraison', 'depot', 'Commandez au comptoir et rangez le contenu du coffre.'],
  ['hatching', 'Accompagner une naissance', 'alchemy', 'Faites éclore un œuf ou une chrysalide.'],
  ['warden', 'Refermer une faille', 'gallery', 'Isolez la faille puis composez les trois signes du sceau.'],
  ['bond', 'Créer un lien', 'whisper', 'Retrouvez les trois présents demandés par un même résident.'],
  ['relic', 'Forger une relique', 'alchemy', 'Le sablier coûte deux obsidiennes, une cendre et 25 crédits.'],
  ['patrol', 'Sauver une cellule', 'wing', 'Lancez la ronde de Myr avant l’ouverture d’une faille.'],
  ['watch', 'Déléguer un soin', 'devices', 'Installez un automate et laissez-le intervenir.'],
  [
    'voyage',
    'Rapporter un trésor',
    'portal',
    'Terminez la traversée des trois éclats ou un serment du carrefour.',
  ],
  ['echo', 'Restaurer une mémoire', 'crypt', 'Restaurez un écho en reproduisant le sceau de son parent.'],
]
// Keep the former six thresholds, including Maître at ten. The new
// intermediary at nine and three late ranks complete the design bible.
export const ranks = [
  [0, 'Novice'],
  [2, 'Initié'],
  [4, 'Alchimiste'],
  [6, 'Invocateur'],
  [8, 'Occultiste'],
  [9, 'Conjurateur'],
  [10, 'Maître des entités'],
  [13, 'Architecte dimensionnel'],
  [16, 'Souverain du Néant'],
  [20, 'Transcendant'],
]
export function rankOf(n) {
  const idx = ranks.findLastIndex(([min]) => n >= min)
  return { index: idx, title: ranks[idx][1], next: ranks[idx + 1] ?? null }
}
function start(state) {
  return {
    base: state.credits,
    begin: state.cycles,
    spent: 0,
    received: 0,
    lowest: state.credits,
    actions: 0,
    depleted: 0,
    emptyOffers: 0,
    dates: [],
  }
}
const positive = (n) => Number.isSafeInteger(n) && n >= 0
export function validCareer(c, s) {
  if (!c || typeof c !== 'object' || Array.isArray(c) || Object.keys(c).length !== 9) return false
  if (
    !['base', 'begin', 'spent', 'received', 'lowest', 'actions', 'depleted', 'emptyOffers'].every((k) =>
      positive(c[k]),
    )
  )
    return false
  if (
    c.begin > s.cycles ||
    c.base + c.received - c.spent !== s.credits ||
    c.lowest > Math.min(c.base, s.credits)
  )
    return false
  if (!Array.isArray(c.dates) || c.dates.length > ranks.length) return false
  let last = [c.begin, c.base, 0]
  for (const row of c.dates) {
    if (row === null) continue
    if (
      !Array.isArray(row) ||
      row.length !== 3 ||
      !row.every(positive) ||
      row[0] < last[0] ||
      row[0] > s.cycles ||
      row[1] < c.lowest ||
      row[2] < last[2] ||
      row[2] > c.actions
    )
      return false
    last = row
  }
  return true
}

export function advanceCareer(done, stats, prior, action, args, { state, result }) {
  const playing = action !== 'new' && action !== 'load'
  const passed = new Set(done)
  if (playing) {
    if (studies.slice(0, 10).some(([id]) => id === action)) passed.add(action)
    if (action === 'weave') passed.add('hybridize')
    if (action === 'rose_step' && args.move === 'finish') passed.add('summon')
    if (action === 'mirror_advance' && result === 4) passed.add('transfer')
    if (action === 'mill' && args.move === 'collect') passed.add('transform')
  }
  // Existing signed milestones provide evidence even for players returning
  // from a version that did not have these chapters.
  const achieved = new Set(state.contracts.filter((c) => c.progress > 0).map((c) => c.id))
  for (const key of ['garden', 'delivery', 'hatching', 'warden', 'bond', 'watch', 'echo'])
    if (achieved.has(key)) passed.add(key)
  if (achieved.has('dream')) passed.add('hatching')
  if (state.relics.length) passed.add('relic')
  if (state.wing.scout.rescues) passed.add('patrol')
  if (achieved.has('expedition') || Object.keys(state.passages || {}).length) passed.add('voyage')
  if (state.mortar?.milled) passed.add('transform')

  const career = stats ? { ...stats, dates: stats.dates.slice() } : start(playing && prior ? prior : state)
  if (playing && prior) {
    const delta = state.credits - prior.credits
    if (delta >= 0) career.received += delta
    else career.spent -= delta
    career.lowest = Math.min(career.lowest, state.credits)
    for (const [item, n] of Object.entries(prior.inventory)) {
      if (n > 0 && !state.inventory[item]) career.depleted++
    }
    if (prior.market_stock !== state.market_stock)
      for (const [item, n] of Object.entries(prior.market_stock)) {
        if (n > 0 && state.market_stock[item] === 0) career.emptyOffers++
      }
    if (!['available_archetypes', 'power_profile', 'ability'].includes(action)) career.actions++
  }
  const confirmed = studies.map(([id]) => id).filter((id) => passed.has(id))
  const level = rankOf(confirmed.length)
  // Earlier versions never recorded a cycle for promotion. Do not invent dates.
  while (career.dates.length <= level.index)
    career.dates.push(action === 'load' ? null : [state.cycles, state.credits, career.actions])
  return { career, studies: confirmed }
}
