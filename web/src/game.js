import { weatherNames } from './climate.js'
import { validModel } from './clay-rules.js'
import { validRose } from './rose-rules.js'
import { validLoom } from './loom-rules.js'
import { recall } from './encounter.js'
import { observe } from './observations.js'
import { checkpoint } from './checkpoints.js'
import { keepPage } from './folio.js'
import { keyLabel, normalizeBindings } from './controls.js'
import { dreamDraft, validDream } from './dream-rules.js'
import { tideDraft, validTide } from './tide-rules.js'
import { draft, validDraft } from './astral.js'
import { request } from './transport.js'
import { studies, rankOf, advanceCareer, validCareer } from './scholarship.js'
export { studies }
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
  meshLOD: true,
  diagnostics: false,
  softFlashes: matchMedia('(prefers-reduced-motion: reduce)').matches,
  quality: 'auto',
  artDirection: 'legacy',
  weather: 'house',
  motionBlur: false,
  sensitivity: 50,
  motion: !matchMedia('(prefers-reduced-motion: reduce)').matches,
  hints: true,
  manualClock: false,
  cinema: true,
  shadows: true,
  ao: true,
  temporal: true,
  indirect: true,
  glossy: true,
  reflections: true,
  bloom: true,
  atmosphere: true,
  ...read('settings'),
}
if (settings.artDirection !== 'abyss') settings.artDirection = 'legacy'
if (!Object.hasOwn(weatherNames, settings.weather)) settings.weather = 'house'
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
  gantryPose: null,
  pose: null,
  pending: false,
  unsaved: false,
  exercise: null,
  reset() {
    this.held = this.weighing = null
    this.dose = 1
    this.studies = []
    this.career = null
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
      walk: null,
      weft: null,
      maquette: null,
      rosette: null,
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
    return Object.keys(this.state?.entities || {}).filter((uid) => this.shown(this.state.entities[uid]))
  },
  get ids() {
    return Object.keys(this.state?.entities || {}).filter((uid) => this.state.plates?.[uid]?.departed == null)
  },
  get remaining() {
    if (!this.held) return 0
    return (this.state.inventory[this.held] || 0) - (this.form.ingredients[this.held] || 0)
  },
  get visibleIds() {
    return this.ids.filter((id) => this.shown(this.state.entities[id]))
  },
  get enabled() {
    return this.state?.enabled_packs || ['CORE']
  },
  get active() {
    return this.state?.active_packs ?? this.enabled
  },
  available(family) {
    return this.active.includes(this.byId[family]?.pack) && !this.state?.masked_families?.includes(family)
  },
  blockedPlace(place) {
    const key = place === 'crucible' ? 'astral' : place === 'tide' || place === 'dream' ? place : null
    return key !== null && !this.available(this.catalog[key].family)
  },
  shown(e) {
    return !!e && this.available(e.genome.family)
  },
  label(e) {
    if (!e) return ''
    return this.shown(e) ? e.name || this.byId[e.genome.family].name : 'Résident masqué'
  },
  get rank() {
    return rankOf(this.studies.length).title
  },
  get name() {
    return this.label(this.entity)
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
  snapshot() {
    const { archetype, seed, glyphs, path, partial } = this.form
    return {
      save: this.save,
      studies: this.studies,
      career: this.career,
      bookmark: this.form.folio ? { family: this.form.folio, resource: this.form.yieldId || '' } : undefined,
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
      testament: this.state.journey
        ? this.catalog.chapters.stories[this.state.journey.story].title
        : undefined,
      gardenPose: this.gardenPose,
      cryptPose: this.cryptPose,
      depotPose: this.depotPose,
      gantryPose: this.place === 'gantry' ? this.gantryPose : undefined,
      ward: this.form.ward,
      walk: this.place === 'gallery' && this.form.walk ? structuredClone(this.form.walk) : undefined,
      orderId: this.form.orderId,
      destination: this.state.expedition?.theme,
      expeditionBonus: this.state.expeditionBonus,
      cycles: this.cycles,
      uid: this.uid,
      time: Date.now(),
      total: this.ids.length,
      credits: this.state.credits,
      journal: this.journal,
      maquette: this.form.maquette ? structuredClone(this.form.maquette) : undefined,
      rosette: this.form.rosette ? structuredClone(this.form.rosette) : undefined,
      weft: this.form.weft ? structuredClone(this.form.weft) : undefined,
    }
  },
  record(slot, snapshot) {
    if (this.exercise) return true
    snapshot ??= this.snapshot()
    // Rotate only after a change of signed world. Typing, turning, and
    // opening a menu must never push a recoverable state out of the ring.
    const auto = slot === 'auto'
    if (auto && this.lastAuto && this.lastAuto.save !== this.save) store('previous', this.lastAuto)
    const ok = store(slot, snapshot)
    if (ok && auto) this.lastAuto = structuredClone(snapshot)
    this.unsaved = !ok
    return ok
  },
  async act(action, args = {}, slot = null, prepare = null) {
    if (this.exercise && (slot || action === 'load'))
      throw Error('Terminez votre essai avant de charger une partie.')
    if (this.pending) throw Error('Action en cours.')
    this.pending = true
    try {
      const file = slot ? read(slot) : null
      const save = action === 'new' ? null : slot ? file?.save : this.save
      const data = await request({ save, action, args })
      if (!data?.state) throw Error(data?.error || 'Connexion au serveur interrompue. Réessayez.')
      // Keep the accepted save in hand until its 3D room is available.
      // A broken chunk must not install a half-open world or replace auto.
      if (slot && prepare && !data.state.expedition) await prepare(file?.place)
      const previous = this.state
      this.state = data.state
      this.save = data.save
      // The journal later substitutes the birth recipe for the command.
      // Keep the accepted nest index for the observation before that change.
      if (this.exercise) observe(this.exercise, previous, action, args, this.state)
      if (action === 'new' || action === 'load') {
        this.reset()
        this.place =
          !this.state.expedition &&
          [
            'garden',
            'crypt',
            'depot',
            'gantry',
            'gallery',
            'wing',
            'whisper',
            'crucible',
            'mirror',
            'basket',
            'mortar',
            'tide',
            'dream',
          ].includes(file?.place)
            ? file.place
            : 'hall'
        if ((this.place === 'basket' && !this.state.trail) || this.blockedPlace(this.place))
          this.place = 'hall'
        if (this.place === 'gallery') this.form.walk = recall(this.state, file?.walk)
        if (typeof file?.ward === 'string' && Object.hasOwn(this.state.habitats, file.ward))
          this.form.ward = file.ward
        if (action === 'new' && !this.exercise) this.lastAuto = read('auto')
        this.cryptPose = file?.cryptPose || null
        this.depotPose = file?.depotPose || null
        this.gantryPose = this.place === 'gantry' ? file?.gantryPose : null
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
        if (typeof file?.bookmark?.family === 'string') {
          this.form.folio = file.bookmark.family
          this.form.yieldId = file.bookmark.resource
        }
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
        if (validModel(this.state, this.catalog, file?.maquette))
          this.form.maquette = structuredClone(file.maquette)
        if (validRose(file?.rosette, this.catalog)) this.form.rosette = structuredClone(file.rosette)
        if (validLoom(this.state, this.catalog, file?.weft)) {
          this.form.weft = structuredClone(file.weft)
          if (file.weft.first === this.uid) this.form.second = file.weft.second
        }
        if (action === 'new' && ['watch', 'relief', 'journey'].includes(this.state.scenario)) {
          this.place = this.state.legacy?.entry ?? 'gallery'
          if (this.place === 'gallery') {
            this.form.ward = this.ids.some((id) => this.state.entities[id].habitat === 'spectral')
              ? 'spectral'
              : 'physical'
            this.uid = this.ids.find((id) => this.state.entities[id].habitat === this.form.ward)
          }
          this.journal = this.registry.map((uid) => ({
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
      if (file && validCareer(file.career, this.state)) this.career = file.career
      const updated = advanceCareer(this.studies, this.career, previous, action, args, data)
      this.career = updated.career
      this.studies = updated.studies
      if (action === 'tick') this.cycles += data.result
      if (action === 'return' || action === 'depart') {
        this.pose = null
        this.place = 'hall'
      }
      if (action === 'meet' && this.form.walk) this.form.walk.stop = 2
      if (this.form.walk && !recall(this.state, this.form.walk)) this.form.walk = null
      this.cycles = Math.max(this.cycles, this.state.cycles)
      if (action === 'order') this.form.orderId = data.result
      if (
        ['wing_move', 'wing_remove_lab', 'carry_orders'].includes(action) ||
        (action === 'wing_walk' && this.place !== 'gantry')
      )
        this.gantryPose = null
      if (this.state.plates) {
        const gone = (id) => this.state.plates[id]?.departed != null
        if (gone(this.uid)) this.uid = this.visibleIds[0] || this.ids[0]
        if (gone(this.form.second)) this.form.second = ''
        if (gone(this.form.astral.uid)) this.form.astral = draft()
        if (gone(this.form.tide.uid)) this.form.tide = tideDraft()
        if (gone(this.form.dream.uid)) this.form.dream = dreamDraft()
      }
      if (action === 'weave' || !validLoom(this.state, this.catalog, this.form.weft)) this.form.weft = null
      if (action === 'restore_echo') this.place = 'hall'
      if (action === 'pearl_step' && args.move === 'finish' && data.result?.length) {
        this.uid = data.result[0]
        this.form.rig = this.entity.genome.rig
        this.journal.unshift(
          ...data.result.map((uid) => {
            const { seed, family: archetype } = this.state.entities[uid].genome
            return { uid, cycle: this.cycles, args: { seed, archetype } }
          }),
        )
        this.journal.length = Math.min(100, this.journal.length)
      }
      const bornFromRose = action === 'rose_step' && args.move === 'finish'
      if (
        bornFromRose ||
        [
          'summon',
          'imprint',
          'invite',
          'parallax',
          'ignite_machine',
          'hybridize',
          'weave',
          'hatch',
          'restore_echo',
          'distill',
          'tide_cast',
          'dream_hatch',
        ].includes(action)
      ) {
        this.uid = data.result
        if (action === 'invite' || action === 'parallax') {
          const registry =
            action === 'invite' ? this.catalog.telephone.guests : this.catalog.observatory.visitors
          const fee = action === 'invite' ? this.catalog.telephone.fee : this.catalog.observatory.fee
          const archetype = this.entity.genome.family
          args = {
            archetype,
            seed: registry[archetype].seed,
            ingredients: { ...fee },
            glyphs: ['origin', 'form', 'stability'],
            path: [],
          }
        }
        if (action === 'ignite_machine') {
          const { family, motor } = this.state.armature.records[this.uid]
          const { profiles, fees } = this.catalog.armature
          args = {
            archetype: family,
            seed: profiles[family][motor].seed,
            ingredients: { ...fees[motor] },
            glyphs: ['origin', 'form', 'stability'],
            path: [],
          }
        }
        if (action === 'imprint') args = { archetype: this.entity.genome.family, seed: args.seed }
        if (action === 'weave') args = { first: args.first, second: args.second, seed: args.seed }
        if (bornFromRose) {
          const figure = this.state.figures[this.uid]
          args = { seed: figure.plan.seed, archetype: this.entity.genome.family }
          if (!previous.rose.source) this.form.rosette = null
        }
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
      if (this.form.archetype && !this.available(this.form.archetype))
        this.form.archetype = this.available('INF-3') ? 'INF-3' : ''
      if (['load', 'set_pack', 'set_filter', 'mask_family', 'set_collection'].includes(action)) {
        const hidden = (d) => d?.uid && !this.shown(this.state.entities[d.uid])
        if (hidden(this.form.astral)) this.form.astral = draft()
        if (hidden(this.form.tide)) this.form.tide = tideDraft()
        if (hidden(this.form.dream)) this.form.dream = dreamDraft()
        if (this.form.walk?.members.some((id) => !this.state.walkers?.[id])) this.form.walk = null
        if (!this.available(this.form.eggType))
          this.form.eggType = Object.keys(this.catalog.eggs).find((id) => this.available(id)) || ''
        if (this.form.folio) keepPage(this)
        if (this.form.second && !this.visibleIds.includes(this.form.second)) this.form.second = ''
        if (this.form.lineage && !this.registry.includes(this.form.lineage)) this.form.lineage = ''
      }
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
      if (this.exercise) return data.result
      const snapshot = this.snapshot()
      this.record('auto', snapshot)
      // Independent from localStorage quota and writeback. A blocked or
      // disabled IndexedDB must never make the game unplayable.
      this.checkpointReady = !!(await checkpoint(snapshot))
      return data.result
    } finally {
      this.pending = false
    }
  },
}
