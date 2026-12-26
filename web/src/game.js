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
]
const ranks = ['Novice', 'Initié', 'Alchimiste', 'Invocateur', 'Occultiste', 'Maître des entités']
const prefix = 'abyssarium.1.'
export function read(name) {
  try {
    return JSON.parse(localStorage.getItem(prefix + name))
  } catch {
    return null
  }
}
export function store(name, value) {
  try {
    localStorage.setItem(prefix + name, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
export const settings = {
  volume: 38,
  quality: 'auto',
  sensitivity: 50,
  motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  hints: true,
  ...read('settings'),
}
export const game = {
  catalog: null,
  state: null,
  save: null,
  uid: null,
  cycles: 0,
  journal: [],
  theme: 'void',
  pose: null,
  pending: false,
  unsaved: false,
  reset() {
    this.held = null
    this.studies = []
    this.form = {
      archetype: 'INF-3',
      ingredients: { 'MIN-001': 1 },
      seed: '42',
      glyphs: [],
      ingredient: 'MIN-001',
      quantity: 1,
      recipe: 'morphogenic_gel',
      rig: 'biped',
      room: 'physical',
      trait: 'head',
      second: '',
      value: '',
    }
  },
  get entity() {
    return this.state?.entities[this.uid]
  },
  get ids() {
    return Object.keys(this.state?.entities || {})
  },
  get active() {
    return this.state?.enabled_packs || ['CORE']
  },
  get rank() {
    return ranks[Math.floor(this.studies.length / 2)]
  },
  get name() {
    return this.entity?.name || this.byId[this.entity?.genome.family]?.name || ''
  },
  get stock() {
    return Object.entries(this.state.inventory).filter(([, n]) => n > 0)
  },
  get escaping() {
    return this.ids.find((id) => this.state.entities[id].escaped)
  },
  get target() {
    return this.ids.find((id) => !this.state.entities[id].habitat)
  },
  async init() {
    if (this.catalog) return
    const c = await fetch('/api/catalog')
      .then((r) => r.json())
      .catch(() => null)
    if (!c?.ingredients) throw Error('Serveur de jeu inaccessible. Démarrez web/server.py.')
    this.catalog = c
    this.byId = Object.fromEntries(
      [...c.ingredients, ...c.creatures, ...c.abilities, ...c.recipes].map((row) => [row.id, row]),
    )
    this.rig = Object.fromEntries(c.rigs.map((r) => [r.id, r.rig]))
    this.props = Object.fromEntries(c.profiles.map((r) => [r.id, r.properties]))
    this.reset()
  },
  record(slot) {
    const ok = store(slot, {
      save: this.save,
      studies: this.studies,
      held: this.held,
      mix: this.form.ingredients,
      pose: this.pose,
      destination: this.state.expedition?.theme,
      cycles: this.cycles,
      uid: this.uid,
      time: Date.now(),
      total: this.ids.length,
      credits: this.state.credits,
      journal: this.journal,
    })
    this.unsaved = !ok
    return ok
  },
  async act(action, args = {}, slot = null) {
    if (this.pending) throw Error('Action en cours.')
    this.pending = true
    try {
      const file = slot ? read(slot) : null
      const save = action === 'new' ? null : slot ? file?.save : this.save
      const data = await fetch('/api/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ save, action, args }),
      })
        .then((r) => r.json())
        .catch(() => null)
      if (!data?.state) throw Error(data?.error || 'Connexion au serveur interrompue. Réessayez.')
      this.state = data.state
      this.save = data.save
      if (action === 'new' || action === 'load') {
        this.reset()
        this.pose = this.state.expedition ? file?.pose : null
        if (Array.isArray(file?.studies))
          this.studies = studies.map((row) => row[0]).filter((id) => file.studies.includes(id))
        if (file?.mix)
          this.form.ingredients = Object.fromEntries(
            Object.entries(file.mix).filter(([id, n]) => this.props[id] && Number.isInteger(n) && n > 0),
          )
        if (this.state.inventory[file?.held] > 0) this.held = file.held
        this.uid = this.ids.includes(file?.uid) ? file.uid : this.ids[0]
        this.journal = file?.journal || []
        this.cycles = Number(file?.cycles) || 0
      }
      if (!this.studies.includes(action) && studies.some(([id]) => id === action)) this.studies.push(action)
      if (action === 'tick') this.cycles += data.result
      if (action === 'return' || action === 'depart') this.pose = null
      this.cycles = Math.max(this.cycles, this.state.cycles)
      if (action === 'summon' || action === 'hybridize') {
        this.uid = data.result
        this.journal.unshift({ uid: this.uid, cycle: this.cycles, args })
        this.journal.length = Math.min(100, this.journal.length)
        this.form.rig = this.entity.genome.rig
        this.form.glyphs = []
      }
      for (const [id, n] of Object.entries(this.form.ingredients)) {
        const max = this.state.inventory[id] || 0
        if (!max) delete this.form.ingredients[id]
        else this.form.ingredients[id] = Math.min(n, max)
      }
      if (this.form.archetype && !this.active.includes(this.byId[this.form.archetype]?.pack))
        this.form.archetype = 'INF-3'
      if (this.held && !this.state.inventory[this.held]) this.held = null
      this.record('auto')
      return data.result
    } finally {
      this.pending = false
    }
  },
}
