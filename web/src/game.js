import { keyLabel, normalizeBindings } from './controls.js'
import { dreamDraft, validDream } from './dream-rules.js'
import { tideDraft, validTide } from './tide-rules.js'
import { draft, validDraft } from './astral.js'
import { request } from './transport.js'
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
  effects: 100,
  ambienceLevel: 100,
  captions: false,
  spatialAudio: true,
  contrast: false,
  textSize: '100',
  toggleSprint: false,
  performanceHUD: false,
  diagnostics: false,
  softFlashes: matchMedia('(prefers-reduced-motion: reduce)').matches,
  quality: 'auto',
  sensitivity: 50,
  motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  hints: true,
  manualClock: false,
  cinema: true,
  shadows: true,
  ao: true,
  reflections: true,
  bloom: true,
  atmosphere: true,
  ...read('settings'),
}
settings.bindings = normalizeBindings(settings.bindings)
export const keyHint = (code) => keyLabel(settings.bindings.key[code] ?? code)
export const game = {
  catalog: null,
  state: null,
  save: null,
  uid: null,
  cycles: 0,
  journal: [],
  theme: 'void',
  place: 'hall',
  gardenPose: null,
  cryptPose: null,
  depotPose: null,
  pose: null,
  pending: false,
  unsaved: false,
  reset() {
    this.held = this.weighing = null
    this.dose = 1
    this.studies = []
    this.form = {
      dream: dreamDraft(),
      dreamMode: 'single',
      dreamTip: false,
      tide: tideDraft(),
      tideMode: 'single',
      astral: draft(),
      mirrorZoom: -1,
      mirrorRoom: null,
      archetype: 'INF-3',
      ingredients: { 'MIN-001': 1 },
      seed: '42',
      glyphs: [],
      path: [],
      partial: null,
      ingredient: 'MIN-001',
      quantity: 1,
      recipe: 'morphogenic_gel',
      rig: 'biped',
      room: 'physical',
      ward: 'physical',
      bed: 0,
      relic: 'hourglass',
      lineage: '',
      orderId: '',
      eggType: 'INF-3',
      eggSeed: '42',
      trait: 'head',
      second: '',
      value: '',
    }
  },
  get entity() {
    return this.state?.entities[this.uid]
  },
  // Historical records remain available to the crypt and family tree only.
  get registry() {
    return Object.keys(this.state?.entities || {}).filter((uid) =>
      this.active.includes(this.byId[this.state.entities[uid].genome.family]?.pack),
    )
  },
  get ids() {
    return Object.keys(this.state?.entities || {}).filter((uid) => this.state.plates?.[uid]?.departed == null)
  },
  get remaining() {
    if (!this.held) return 0
    return (this.state.inventory[this.held] || 0) - (this.form.ingredients[this.held] || 0)
  },
  get visibleIds() {
    return this.ids.filter((id) =>
      this.active.includes(this.byId[this.state.entities[id].genome.family]?.pack),
    )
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
    const c = await request()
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
    const { archetype, seed, glyphs, path, partial } = this.form
    const snapshot = {
      save: this.save,
      studies: this.studies,
      held: this.held,
      weighing: this.weighing,
      dose: this.dose,
      dream: this.form.dream,
      tide: this.form.tide,
      astral: this.form.astral,
      draft: { archetype, seed, glyphs, path, partial },
      mix: this.form.ingredients,
      pose: this.pose,
      place: this.place,
      scenario: this.state.scenario,
      gardenPose: this.gardenPose,
      cryptPose: this.cryptPose,
      depotPose: this.depotPose,
      ward: this.form.ward,
      orderId: this.form.orderId,
      destination: this.state.expedition?.theme,
      expeditionBonus: this.state.expeditionBonus,
      cycles: this.cycles,
      uid: this.uid,
      time: Date.now(),
      total: this.ids.length,
      credits: this.state.credits,
      journal: this.journal,
    }
    // Rotate only after a change of signed world. Typing, turning, and
    // opening a menu must never push a recoverable state out of the ring.
    const auto = slot === 'auto'
    if (auto && this.lastAuto && this.lastAuto.save !== this.save) store('previous', this.lastAuto)
    const ok = store(slot, snapshot)
    if (ok && auto) this.lastAuto = structuredClone(snapshot)
    this.unsaved = !ok
    return ok
  },
  async act(action, args = {}, slot = null) {
    if (this.pending) throw Error('Action en cours.')
    this.pending = true
    try {
      const file = slot ? read(slot) : null
      const save = action === 'new' ? null : slot ? file?.save : this.save
      const data = await request({ save, action, args })
      if (!data?.state) throw Error(data?.error || 'Connexion au serveur interrompue. Réessayez.')
      this.state = data.state
      this.save = data.save
      if (action === 'new' || action === 'load') {
        this.reset()
        this.place =
          !this.state.expedition &&
          [
            'garden',
            'crypt',
            'depot',
            'gallery',
            'wing',
            'whisper',
            'crucible',
            'mirror',
            'mortar',
            'tide',
            'dream',
          ].includes(file?.place)
            ? file.place
            : 'hall'
        if (typeof file?.ward === 'string' && Object.hasOwn(this.state.habitats, file.ward))
          this.form.ward = file.ward
        if (action === 'new') this.lastAuto = read('auto')
        this.cryptPose = file?.cryptPose || null
        this.depotPose = file?.depotPose || null
        this.form.orderId = this.state.orders.find((o) => o.id === file?.orderId)?.id || ''
        this.gardenPose = file?.gardenPose || null
        this.pose = this.state.expedition ? file?.pose : null
        if (Array.isArray(file?.studies))
          this.studies = studies.map((row) => row[0]).filter((id) => file.studies.includes(id))
        if (file?.mix)
          this.form.ingredients = Object.fromEntries(
            Object.entries(file.mix).filter(([id, n]) => this.props[id] && Number.isInteger(n) && n > 0),
          )
        const w = file?.weighing
        if (
          w &&
          Object.hasOwn(this.props, w.ingredient) &&
          Number.isInteger(w.target) &&
          w.target > 0 &&
          w.target <= 10 &&
          Number.isInteger(w.count) &&
          w.count >= 0 &&
          w.count <= 10
        )
          this.weighing = { ingredient: w.ingredient, target: w.target, count: w.count }
        if (validDream(file?.dream, this.state)) this.form.dream = file.dream
        if (validTide(file?.tide, this.state)) this.form.tide = file.tide
        if (validDraft(file?.astral, this.state, this.catalog.astral)) this.form.astral = file.astral
        const draft = file?.draft
        if (draft) {
          if (draft.archetype === '' || this.catalog.creatures.some((c) => c.id === draft.archetype))
            this.form.archetype = draft.archetype
          if (typeof draft.seed === 'string' && /^-?[0-9]{0,20}$/.test(draft.seed))
            this.form.seed = draft.seed
          const nodes = draft.glyphs
          if (
            Array.isArray(nodes) &&
            nodes.length <= 3 &&
            new Set(nodes).size === nodes.length &&
            nodes.every((v) => ['origin', 'form', 'stability'].includes(v))
          )
            this.form.glyphs = nodes
          if (
            this.form.glyphs.length === 3 &&
            Array.isArray(draft.path) &&
            draft.path.length <= 300 &&
            draft.path.every((p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite))
          )
            this.form.path = draft.path
          const points = draft.partial
          if (
            Array.isArray(points) &&
            points.length > 0 &&
            points.length <= 300 &&
            points.every(
              (p) =>
                Array.isArray(p) &&
                p.length === 2 &&
                p.every((n) => Number.isFinite(n) && n >= 0 && n <= 580),
            )
          ) {
            this.form.partial = points
          }
        }
        if (this.state.inventory[file?.held] > 0) {
          this.held = file.held
          if (Number.isSafeInteger(file.dose) && file.dose > 0) this.dose = file.dose
        }
        this.uid = this.ids.includes(file?.uid) ? file.uid : this.ids[0]
        this.journal = file?.journal || []
        if (action === 'new' && ['watch', 'relief'].includes(this.state.scenario)) {
          this.place = 'gallery'
          this.form.ward = 'spectral'
          this.uid = this.ids.find((id) => this.state.entities[id].habitat === 'spectral')
          this.journal = this.ids.map((uid) => ({
            uid,
            cycle: 0,
            args: {
              archetype: this.state.entities[uid].genome.family,
              ingredients: { 'MIN-001': 1 },
              seed: '42',
              glyphs: ['origin', 'form', 'stability'],
              path: [],
            },
          }))
        }
        this.cycles = Number(file?.cycles) || 0
      }
      if (action === 'mirror_advance' && data.result === 4 && !this.studies.includes('transfer'))
        this.studies.push('transfer')
      if (!this.studies.includes(action) && studies.some(([id]) => id === action)) this.studies.push(action)
      if (action === 'tick') this.cycles += data.result
      if (action === 'return' || action === 'depart') {
        this.pose = null
        this.place = 'hall'
      }
      this.cycles = Math.max(this.cycles, this.state.cycles)
      if (action === 'order') this.form.orderId = data.result
      if (this.state.plates) {
        const gone = (id) => this.state.plates[id]?.departed != null
        if (gone(this.uid)) this.uid = this.visibleIds[0] || this.ids[0]
        if (gone(this.form.second)) this.form.second = ''
        if (gone(this.form.astral.uid)) this.form.astral = draft()
        if (gone(this.form.tide.uid)) this.form.tide = tideDraft()
        if (gone(this.form.dream.uid)) this.form.dream = dreamDraft()
      }
      if (action === 'restore_echo') this.place = 'hall'
      if (
        ['summon', 'hybridize', 'hatch', 'restore_echo', 'distill', 'tide_cast', 'dream_hatch'].includes(
          action,
        )
      ) {
        this.uid = data.result
        if (action === 'dream_hatch') {
          const recipe = this.entity.dream
          this.form.dream = dreamDraft(recipe.index, recipe, this.uid)
          this.form.dreamMode = 'single'
          args = { seed: recipe.seed, archetype: this.entity.genome.family }
        }
        if (action === 'tide_cast') {
          const recipe = this.entity.tide
          this.form.tide = tideDraft(recipe, this.uid)
          this.form.tideMode = 'single'
          args = { seed: recipe.seed, archetype: this.entity.genome.family }
        }
        if (action === 'distill') {
          const recipe = this.entity.astral
          this.form.astral = { ...draft(recipe), stage: 'arrived', uid: this.uid }
          args = { seed: recipe.seed, archetype: this.entity.genome.family }
        }
        this.journal.unshift({ uid: this.uid, cycle: this.cycles, args })
        this.journal.length = Math.min(100, this.journal.length)
        this.form.rig = this.entity.genome.rig
        if (action === 'summon' || action === 'hybridize') {
          this.form.glyphs = []
          this.form.path = []
          this.form.partial = null
        }
      }
      for (const [id, n] of Object.entries(this.form.ingredients)) {
        const max = this.state.inventory[id] || 0
        if (!max) delete this.form.ingredients[id]
        else this.form.ingredients[id] = Math.min(n, max)
      }
      if (this.form.archetype && !this.active.includes(this.byId[this.form.archetype]?.pack))
        this.form.archetype = 'INF-3'
      // A suspended measure is a draft. Selling or using the stock elsewhere
      // must not let an old measure put more material back in the circle.
      if (this.weighing) {
        const n = this.state.inventory[this.weighing.ingredient] || 0
        if (!n) this.weighing = null
        else {
          this.weighing.count = Math.min(n, this.weighing.count)
          this.weighing.target = Math.min(n, this.weighing.target)
        }
      }
      if (this.held && !this.state.inventory[this.held]) this.held = null
      this.dose = Math.max(1, Math.min(this.dose, this.remaining))
      this.record('auto')
      return data.result
    } finally {
      this.pending = false
    }
  },
}
