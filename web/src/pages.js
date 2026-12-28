import { version } from '../package.json'
import { chooseDirection, weatherNames } from './climate.js'
import { sign as insignia } from './gift-seals.js'
import { chord, amounts } from './rose-rules.js'
import { packShelf } from './veils.js'
import { sizes, walkKeys } from './access.js'
import { lights, roman, sign, dreamFinds } from './dream-rules.js'
import { tideFinds, desc as tideDescription } from './tide-rules.js'
import { discoveries as mirrorDiscoveries } from './mirror-rules.js'
import { discoveries } from './astral.js'
import { backupTools } from './backup.js'
import { orderLink } from './delivery.js'
import { fieldGuide } from './field-guide.js'
import { lineage } from './lineage.js'
import { nursery } from './nursery.js'
import { standalone } from './transport.js'
import { realms } from './expeditions.js'
import { careerPanel } from './career.js'
import { game as g, read, settings, keyHint } from './game.js'
import { btn, cap, cell, escape, field, ib, icon, meter, options, range, species, stations } from './ui.js'

const phase = { origin: 'Origine', form: 'Forme', stability: 'Stabilité' }
export const behavior = {
  idle: 'En veille',
  feeding: 'Se nourrit',
  playing: 'Joue',
  sleeping: 'Dort',
  friendly: 'Se rapproche',
  hungry: 'A faim',
  bored: 'S’ennuie',
  resting: 'Au repos',
  exploring: 'Explore',
  hiding: 'Se cache',
  patrolling: 'Patrouille',
  escaped: 'Échappé',
  agitated: 'Agité',
  seeking_energy: 'Épuisé',
  awaiting_transfer: 'En attente',
}
export const personality = {
  docile: 'Docile',
  curious: 'Curieux',
  territorial: 'Territorial',
  solitary: 'Solitaire',
}
const environment = {
  temperature: 'Température',
  humidity: 'Humidité',
  pressure: 'Pression',
  energy: 'Énergie',
  containment: 'Confinement',
}
export const traits = {
  head: 'Tête',
  arms: 'Bras',
  legs: 'Pattes',
  eyes: 'Yeux',
  tail: 'Queue',
  wings: 'Ailes',
  surface: 'Surface',
  palette: 'Teinte',
  scale_percent: 'Taille (%)',
}
export const values = {
  horned: 'Cornue',
  masked: 'Masquée',
  smooth: 'Lisse',
  none: 'Aucun',
  spined: 'Épineuse',
  canine: 'Canine',
  reptilian: 'Reptilienne',
  triple: 'Triple',
  whip: 'Fouet',
  orb: 'Orbe',
  veil: 'Voile',
  faceless: 'Sans visage',
  mist: 'Brume',
  cluster: 'Grappe',
  stinger: 'Dard',
  hooded: 'Capuchon',
  long: 'Longue',
  avian: 'Aviaire',
  feathered: 'Plumes',
  tendril: 'Vrille',
  mask: 'Masque',
  cable: 'Câble',
  scaled: 'Écailles',
  chitin: 'Chitine',
  crystal: 'Cristal',
  metal: 'Métal',
  spectral: 'Spectrale',
  ash: 'Cendre',
  obsidian: 'Obsidienne',
  ivory: 'Ivoire',
  verdigris: 'Vert-de-gris',
  violet: 'Violet',
  ember: 'Braise',
}
const powers = {
  ember: 'Braise',
  resonance: 'Résonance',
  spectral_echo: 'Écho spectral',
  silk_weave: 'Tissage',
  thermal_balance: 'Équilibre thermique',
  air_pulse: 'Pulsation',
  cohesion: 'Cohésion',
  self_repair: 'Autoréparation',
}
const bench = {
  mixer: 'Mélangeur',
  resonator: 'Résonateur',
  transmuter: 'Transmuteur',
  assembler: 'Assembleur',
}
const getName = (id) => g.byId[id]?.name || id
const name = (id) => cap(getName(id))
const small = (txt) => `<small>${txt}</small>`
const list = (items) => `<div class="rows">${items.join('')}</div>`
const dataRow = (key, v) => `<div class="row"><span>${key}</span><b>${v}</b></div>`
const tool = (act, label, glyph, disabled = false) => btn(act, icon(glyph) + label, 'tool', disabled)
const primary = (act, label, disabled = false) => btn(act, label, 'primary', disabled)
const note = (s) => `<p>${s}</p>`
const heading = (s) => `<h3>${s}</h3>`
const duo = (...items) => `<div class="duo">${items.join('')}</div>`
const seed = () =>
  `<label class="field">Graine<input data-key="seed" inputmode="numeric" maxlength="20" value="${escape(g.form.seed)}"></label>`
const tabs = (current, items) =>
  `<div class="tabs">${Object.entries(items)
    .map(([id, label]) => btn('tab:' + id, label, current === id ? 'active' : ''))
    .join('')}</div>`
const selector = (key, label, pairs) => field(label, key, options(pairs, g.form[key]))
const ingredientList = (items) =>
  Object.entries(items)
    .map(([id, n]) => n + ' × ' + name(id))
    .join(' + ')
const cash = (n) => icon('Coins') + ' ' + n
const searchable = (rows, title) =>
  `<label class="search">${icon('Search')}<input type="search" placeholder="${title}" aria-label="${title}"></label><div class="catalog">${rows.join('')}<p class="empty" hidden>Aucun résultat.</p></div>`
const entry = (action, main, info, tail, disabled = false) =>
  btn(action, `<span>${main}${small(info)}</span><b>${tail}</b>`, 'entry', disabled)
export const idPairs = (ids) => ids.map((id) => [id, g.label(g.state.entities[id]) + ' · ' + id.slice(0, 6)])
const availability = (rig) =>
  Object.keys(g.state.habitats).filter(
    (k) =>
      g.state.habitats[k].includes(rig) &&
      g.state.power[k] &&
      !g.ids.some((id) => g.state.entities[id].habitat === k),
  )

function roseSketch(record) {
  const p = record.plan
  return `<svg class="stroke" role="img" aria-label="Rose des liens" viewBox="0 0 1000 1000">
    <circle cx="500" cy="500" r="458"/><circle cx="500" cy="500" r="325" stroke-dasharray="11 20"/>
    ${p.edges
      .map(
        (_, i) =>
          `<polyline stroke-linecap="round" stroke-linejoin="round" points="${chord(p, i)
            .map((a) => a.slice(0, 2).join(','))
            .join(' ')}"/>`,
      )
      .join('')}
    ${p.nodes.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="50"/>`).join('')}</svg>`
}
function sketch(path) {
  if (!path?.length) return ''
  return `<svg class="stroke" role="img" aria-label="Tracé du rituel" viewBox="0 0 580 580">
    <circle cx="290" cy="290" r="217" /><circle cx="290" cy="290" r="250" stroke-dasharray="4 21"/>
    <polyline stroke-linecap="round" stroke-linejoin="round" points="${escape(path.join(' '))}"/>
    <circle cx="290" cy="139" r="23"/><circle cx="421" cy="366" r="23"/><circle cx="159" cy="366" r="23"/></svg>`
}
export function ritual() {
  const { form: f, catalog: c, state: s } = g
  const allowed = c.creatures.filter((r) => g.available(r.id))
  const target = selector('archetype', 'Archétype', [
    ['', 'Affinités du mélange'],
    ...allowed.map((r) => [r.id, r.name + ' · ' + r.id]),
  ])
  const mix = Object.entries(f.ingredients)
  const total = mix.reduce((n, [, v]) => n + v, 0)
  const avg = (key) => mix.reduce((sum, [id, n]) => sum + n * g.props[id][key], 0) / total
  const stability = total
    ? Math.min(1, 0.35 + 0.35 * avg('purity') + 0.3 * avg('resonance') - 0.25 * avg('volatility'))
    : 0
  const glyphs = `<div class="glyphs">${Object.entries(phase)
    .map(([key, label], i) =>
      btn(
        'glyph:' + key,
        icon(['Flame', 'Dna', 'Shield'][i]) + label + (f.glyphs.includes(key) ? icon('Check') : ''),
        f.glyphs.includes(key) ? 'active' : '',
      ),
    )
    .join('')}</div>`
  const add = `<div class="supply"><select aria-label="Ingrédient à déposer" data-field="ingredient">${options(
    g.stock.map(([id, n]) => [id, getName(id) + ' × ' + n]),
    f.ingredient,
  )}</select>${ib('add', 'Plus', 'Déposer une unité')}</div>`
  const rows = list(
    mix.map(
      ([id, n]) =>
        `<div class="row"><span>${name(id)}</span>${ib('minus:' + id, 'Minus', 'Retirer')}<b>${n}</b>${ib('plus:' + id, 'Plus', 'Ajouter')}</div>`,
    ),
  )
  const rig = g.rig[f.archetype]
  return (
    tool(
      'rose-open',
      s.rose
        ? 'Rose des liens · Reprendre le cercle'
        : f.rosette
          ? 'Rose des liens · Continuer le tracé'
          : 'Rose des liens · Cercle libre',
      'Orbit',
    ) +
    tool('go:crucible', 'Creuset astral · Dragon des failles', 'FlaskConical') +
    tool('go:tide', 'Les Marées de verre · Raie spectrale', 'Waves') +
    duo(target, seed()) +
    (rig
      ? small(
          species[rig] +
            ' · ' +
            (availability(rig).length ? 'Habitat disponible' : 'Prévoir un nouvel habitat'),
        )
      : small('Résultat déterminé par les propriétés des ingrédients.')) +
    heading('I · Déposer les ingrédients') +
    (g.stock.length ? add + rows : tool('go:market', 'Ouvrir la réserve', 'Warehouse')) +
    (g.stock.length
      ? tool(
          'weigh',
          g.weighing ? 'Reprendre la pesée · ' + name(g.weighing.ingredient) : 'Peser à la balance',
          'Scale',
        )
      : '') +
    meter('Stabilité estimée', stability * 100) +
    heading('II · Activer les trois glyphes') +
    glyphs +
    (f.path.length
      ? `<div class="traced">${sketch(f.path)}${tool('trace', f.partial ? 'Reprendre le tracé' : 'Retracer', 'Orbit')}${ib('erase', 'RotateCcw', 'Effacer les glyphes')}</div>`
      : tool('trace', f.partial ? 'Reprendre le tracé' : 'Tracer à la main', 'Orbit')) +
    (f.partial
      ? small(
          'Trait en attente · Reprenez au repère lumineux ou effacez le brouillon dans le cercle de tracé.',
        )
      : '') +
    primary(
      'invoke',
      'Invoquer' + (f.archetype ? ' · ' + name(f.archetype) : ''),
      !total || f.glyphs.length !== 3 || !f.seed,
    ) +
    note(
      'Les ingrédients sont consommés à l’invocation. Une même composition et une même graine reproduisent le génome.',
    )
  )
}

export function market(tab) {
  const { state: s, catalog: c, form: f } = g
  let out =
    tabs(tab, { market: 'Marché', bag: 'Réserve', trade: 'Échange' }) + dataRow('Solde', cash(s.credits))
  if (tab === 'trade') {
    f.quantity = Math.min(
      f.quantity,
      Math.max(1, s.market_stock[f.ingredient], s.inventory[f.ingredient] || 0),
    )
    const id = f.ingredient,
      m = c.market[id],
      n = s.inventory[id] || 0
    return (
      out +
      heading(name(id)) +
      small(id + ' · ' + g.byId[id].category) +
      list([
        dataRow('En réserve', n),
        dataRow('Chez le marchand', s.market_stock[id]),
        dataRow('Valeur unitaire', cash(m.price)),
      ]) +
      range('quantity', 'Quantité', f.quantity, 1, Math.max(1, s.market_stock[id], n)) +
      duo(tool('buy', 'Acheter', 'Plus'), tool('sell', 'Vendre', 'Minus')) +
      orderLink(id) +
      (n ? tool('weigh:' + id, 'Peser pour le rituel', 'Scale') : '') +
      note('Prix de revente unitaire · ' + Math.floor(m.price / 2) + ' crédits') +
      heading('Propriétés') +
      Object.entries({
        purity: 'Pureté',
        resonance: 'Résonance',
        volatility: 'Volatilité',
        vitality: 'Vitalité',
        corruption: 'Corruption',
      })
        .map(([key, label]) => meter(label, g.props[id][key] * 100))
        .join('') +
      (n
        ? duo(tool('hold', 'Prendre en main', 'FlaskConical'), tool('offer', 'Déposer au cercle', 'Orbit'))
        : '')
    )
  }
  const rows = c.ingredients.filter((r) => tab === 'market' || s.inventory[r.id] > 0)
  if (!rows.length) return out + note('Réserve vide. Vous pouvez faire des achats au marché.')
  return (
    out +
    searchable(
      rows.map(({ id, name: n, category }) =>
        entry(
          'trade:' + id,
          cap(n),
          id + ' · ' + category + ' · Possédé × ' + (s.inventory[id] || 0),
          tab === 'market' ? cash(c.market[id].price) : icon('ChevronRight'),
        ),
      ),
      'Nom, famille ou identifiant',
    )
  )
}
function relics() {
  const { catalog: c, state: s, form: f } = g
  const id = f.relic
  const r = c.relics[id]
  const owned = s.relics.includes(id)
  const worn = s.equipped === id
  const enough = Object.entries(r.ingredients).every(([key, count]) => s.inventory[key] >= count)
  const glyphs = { hourglass: 'Hourglass', ring: 'Orbit', mirror: 'ScanEye' }
  const sources = {
    'MIN-001': 'Serre · Lys de lune',
    'POU-004': 'Serre · Rose de braise',
    'MIN-002': 'Serre · Aster céleste',
    'POU-001': 'Îles du Néant · Premier éclat',
    'POU-017': 'Givre éternel · Premier éclat',
  }
  return (
    dataRow('Relique active', c.relics[s.equipped]?.name || 'Aucune') +
    `<div class="tabs relics">${Object.keys(c.relics)
      .map((k) =>
        btn(
          'relic:' + k,
          icon(glyphs[k]) + c.relics[k].name.split(' ')[0] + (s.equipped === k ? ' ✦' : ''),
          id === k ? 'active' : '',
        ),
      )
      .join('')}</div>` +
    heading(r.name) +
    note(r.description) +
    tool('admire', 'Examiner en 3D', 'Eye') +
    (owned
      ? primary('equip', worn ? 'Ranger la relique' : 'Équiper la relique')
      : dataRow('Solde', cash(s.credits)) +
        list(
          Object.entries(r.ingredients).map(([k, n]) =>
            entry('shop:' + k, name(k), sources[k] + ' · Marché', (s.inventory[k] || 0) + ' / ' + n),
          ),
        ) +
        primary('forge', 'Forger · ' + r.cost + ' crédits', !enough || s.credits < r.cost)) +
    note('Une seule relique peut être active. En changer conserve les précédentes dans l’atelier.')
  )
}
export function alchemy(tab) {
  const { catalog: c, state: s, form: f } = g
  const r = g.byId[f.recipe]
  let out = tabs(tab, {
    alchemy: 'Préparer',
    recipes: 'Recettes',
    relics: 'Reliques',
    nursery: s.egg?.ready ? 'Nurserie ✦' : 'Nurserie',
  })
  if (tab === 'nursery')
    return out + tool('go:dream', 'Volière des songes · Trois chrysalides', 'Sparkles') + nursery()
  if (tab === 'relics') return out + relics()
  if (tab === 'recipes')
    return (
      out +
      searchable(
        c.recipes.map((row) =>
          entry(
            'recipe:' + row.id,
            ingredientList(row.outputs),
            bench[row.station] + ' · ' + row.id,
            icon('ChevronRight'),
          ),
        ),
        'Rechercher une préparation',
      )
    )
  const ready = Object.entries(r.inputs).every(([id, n]) => s.inventory[id] >= n)
  return (
    out +
    (s.armature ? tool('dynamo-open', 'Forge des orages · Assemblage biomécanique', 'Cog') : '') +
    tool(
      'vat-open',
      Object.keys(s.workbench?.active || {}).length
        ? 'Laboratoire · Reprendre les charges (' + Object.keys(s.workbench.active).length + ')'
        : 'Laboratoire · Manipuler les quatre machines',
      'FlaskConical',
    ) +
    tool('go:dream', 'Volière des songes · Tisser une chrysalide', 'Sparkles') +
    tool(
      'go:mortar',
      s.mortar?.tray ? 'Mortier · Reprendre le broyage' : 'Mortier de la Forge · Broyer un croc',
      'Flame',
    ) +
    tool('go:tide', 'Marées de verre · Mélanger deux liquides', 'Waves') +
    heading(bench[r.station]) +
    `<h4>${ingredientList(r.outputs)}</h4>` +
    small(r.id) +
    heading('Ingrédients nécessaires') +
    list(
      Object.entries(r.inputs).map(([id, n]) =>
        entry('shop:' + id, name(id), 'Consulter le marché', (s.inventory[id] || 0) + ' / ' + n),
      ),
    ) +
    primary('craft', 'Transmuter', !ready) +
    (ready ? '' : note('Sélectionnez un ingrédient manquant pour le commander.')) +
    heading('Recettes réalisables') +
    list(
      c.recipes
        .filter((row) => Object.entries(row.inputs).every(([id, n]) => s.inventory[id] >= n))
        .map((row) =>
          entry(
            'recipe:' + row.id,
            ingredientList(row.outputs),
            ingredientList(row.inputs),
            icon('FlaskConical'),
          ),
        ),
    )
  )
}

function specimen(e) {
  const { state: s } = g
  const rig = e.genome.rig
  const rooms = availability(rig)
  const transfer = rooms
    .filter((key) => !s.mirror || (s.mirror.uid !== g.uid && s.mirror.room !== key))
    .map((key) => primary('move:' + key, (e.escaped ? 'Reconfiner' : 'Transférer') + ' · ' + cell(key)))
    .join('')
  const status = e.escaped ? 'Évasion' : behavior[e.behavior]
  if (!g.shown(e)) {
    return (
      heading('Résident masqué') +
      note(
        'Les soins et le confinement restent accessibles. Retrouvez sa fiche en rétablissant sa fiche, son pack et son thème dans le grimoire.',
      ) +
      tool('show-packs', 'Gérer les packs et les filtres', 'BookOpen') +
      (e.habitat
        ? dataRow(cell(e.habitat), s.power[e.habitat] ? 'Alimenté' : 'Hors tension')
        : heading(e.escaped ? 'Évasion · Intervention requise' : 'Choisir un habitat')) +
      (s.mirror?.uid === g.uid ? tool('go:mirror', 'Gérer la réservation du sas', 'ScanEye') : '') +
      `<div class="vitals">${meter('Énergie', e.energy)}${meter('Satiété', e.satiety)}${meter('Stimulation', e.stimulation)}${meter('Stress', e.stress)}${meter('Contamination', e.contamination)}</div>` +
      (e.habitat
        ? duo(
            tool('feed', 'Nourrir', 'Apple'),
            tool('play', 'Jouer', 'Smile', e.energy < 10),
            tool('rest', 'Repos', 'Moon'),
          ) +
          duo(tool('care', 'Soigner', 'Heart'), tool('clean', 'Nettoyer', 'Sparkles')) +
          tool('tab:rooms', 'Gérer la cellule', 'Castle')
        : '') +
      (transfer ||
        (!e.habitat && s.mirror?.uid !== g.uid ? tool('tab:build', 'Construire un habitat', 'Castle') : ''))
    )
  }
  const powersLabel = powers[e.ability]
  return (
    small(species[rig] + ' · ' + personality[e.personality] + ' · ' + status) +
    (e.habitat
      ? dataRow(cell(e.habitat), s.power[e.habitat] ? 'Alimenté' : 'Hors tension')
      : heading(e.escaped ? 'Évasion · Intervention requise' : 'Choisir un habitat')) +
    tool(
      'go:mirror',
      s.mirror ? 'Reprendre le sas · ' + cell(s.mirror.room) : 'Sas des doubles · Vérifier l’identité',
      'ScanEye',
    ) +
    (!e.habitat
      ? s.mirror?.uid === g.uid
        ? note('Ce transfert attend dans le sas. Terminez ou annulez la traversée.')
        : transfer ||
          tool('tab:build', 'Construire un habitat', 'Castle') +
            note('Aucun habitat compatible libre et alimenté.')
      : '') +
    `<div class="vitals">${meter('Énergie', e.energy)}${meter('Confiance', e.trust)}${meter('Satiété', e.satiety)}${meter('Stimulation', e.stimulation)}${meter('Stress', e.stress)}${meter('Contamination', e.contamination)}</div>` +
    (e.habitat
      ? duo(
          tool('feed', 'Nourrir', 'Apple'),
          tool('play', 'Jouer', 'Smile', e.energy < 10),
          tool('rest', 'Repos', 'Moon'),
        )
      : '') +
    (e.habitat
      ? duo(tool('care', 'Soigner', 'Heart'), tool('clean', 'Nettoyer', 'Sparkles')) +
        duo(
          tool('ability', powersLabel + (e.cooldown ? ' (' + e.cooldown + ')' : ''), 'Zap', !!e.cooldown),
          tool('harvest', 'Récolter × ' + e.products, 'Gem', !e.products),
        )
      : '') +
    tool(
      'chime-open:' + g.uid,
      s.recital
        ? 'Reprendre le carillon'
        : 'Carillon des dons · ' + (s.laurels?.[g.uid]?.length || 0) + ' / 3',
      'Bell',
    ) +
    duo(tool('tick:10', '+10 cycles', 'Hourglass'), tool('inspect', 'Observer', 'Eye')) +
    note(
      'Une récolte tous les 10 cycles avec au moins 50 % d’énergie, moins de 40 % de stress et de 60 % de contamination, sous tension.',
    ) +
    (e.habitat || e.bond?.ready
      ? tool(
          'go:whisper',
          'Salon des murmures · ' + (e.bond?.ready ? 'Rappel prêt' : (e.bond?.progress || 0) + ' / 3'),
          'Feather',
        )
      : '') +
    (e.habitat ? tool('visit-ward', 'Observer dans la galerie', 'ScanEye') : '') +
    (e.habitat && !e.echo_of ? tool('go:crypt', 'Visiter la Crypte des Échos', 'Landmark') : '') +
    (e.habitat && transfer ? heading('Déplacer') + transfer : '')
  )
}

const comparison = () =>
  g.visibleIds.length >= 2
    ? tool('compare', 'Comparer en 3D', 'GitCompare')
    : note('Le comparateur 3D requiert deux spécimens issus de packs actifs.')
function profile(e) {
  const events = {
    fuse: 'Fusion',
    split: 'Division',
    borrow: 'Assimilation',
    link: 'Lien de nacre',
    symbiosis: 'Pulsation',
    fed: 'Repas',
    played: 'Jeu',
    slept: 'Repos',
    care_received: 'Soin reçu',
    ...powers,
  }
  const record = e.memory
    .slice(-8)
    .reverse()
    .map((k) => events[k] || escape(k))
    .join(' · ')
  const parents = e.parents.map((k) => g.state.entities[k]).filter(Boolean)
  const showName = (entity) => cap(g.label(entity))
  return `<label class="field">Nom personnel
  <div class="supply"><input type="text" maxlength="32" id="nickname" value="${escape(e.name)}" placeholder="${name(e.genome.family)}">${ib('rename', 'Check', 'Enregistrer le nom')}</div></label>
  ${dataRow('Archétype', name(e.genome.family))}${e.egg_seed != null ? dataRow('Graine d’éclosion', escape(e.egg_seed)) : ''}${dataRow('Âge', e.age + (e.age > 1 ? ' cycles' : ' cycle'))}
  ${e.dream ? note(dreamDescription(e.dream)) + tool('dream-visit:' + g.uid, 'Retrouver le papillon', 'Sparkles') : ''}
  ${e.tide ? note(tideDescription(e.tide)) + note(e.tidePlaced ? 'Contamination du premier transfert déjà appliquée.' : 'À la première installation · +' + e.tide.pollution + ' de contamination') + tool('tide-visit:' + g.uid, 'Retrouver la raie', 'Waves') : ''}
  ${dataRow('Cycles en habitat alimenté', e.resident_cycles)}
  ${dataRow('Repas reçus', e.meals)}
  ${dataRow('Tempérament', personality[e.personality])}
  ${e.echo_of ? dataRow('Écho de', showName(g.state.entities[e.echo_of]) + ' · ' + e.echo_of.slice(0, 6)) : ''}
  ${tool('family:' + g.uid, 'Explorer la lignée', 'Network')}
  ${g.state.reports[g.uid] ? dataRow('Premier passage au sas', cell(g.state.reports[g.uid].room) + ' · Cycle ' + g.state.reports[g.uid].cycle) + note('Original à ' + (g.state.reports[g.uid].side ? 'droite' : 'gauche') + ' · Erreurs de diagnostic · ' + g.state.reports[g.uid].mistakes) : ''}
  ${heading('Mémoire récente')}${note(record || 'Aucune interaction enregistrée.')}
  ${note('Alternez jeu et nourriture pour gagner sa confiance. Une satiété ou une stimulation faible augmente son stress.')}
  ${parents.length ? heading('Filiation') + parents.map((entity, i) => entry('track:' + e.parents[i], showName(entity), e.parents[i].slice(0, 6), icon(g.shown(entity) ? 'Eye' : 'Lock'), !g.shown(entity))).join('') : ''}
  ${tool('inspect', 'Observer en 3D', 'Eye')}${comparison()}
  <label class="field">Notes de terrain
    <textarea id="field-note" rows="4" maxlength="500" placeholder="Habitudes, observations, pistes de recherche…">${escape(e.note || '')}</textarea>
  </label>${tool('annotate', 'Enregistrer la note', 'NotebookPen')}`
}
function pearlDoor() {
  return tool(
    'pearl-open',
    'Chambre de nacre · ' + (g.state.nacre.trial ? 'Reprendre les courants' : 'Fusion et symbiose'),
    'Waves',
  )
}
function evolution(e) {
  const { catalog: c, form: f } = g
  const allowed = c.modules[e.genome.rig]
  const editable = Object.keys(allowed).filter((k) => allowed[k].length > 1)
  if (!editable.includes(f.trait)) f.trait = editable[0]
  const opts = allowed[f.trait].filter((v) => v !== e.anatomy[f.trait])
  if (!opts.includes(f.value)) f.value = opts[0]
  const donors = g.visibleIds.filter((id) => id !== g.uid && g.state.entities[id].genome.rig === e.genome.rig)
  if (!donors.includes(f.second)) f.second = donors[0]
  const draft = f.weft
  const resume = draft && [draft.first, draft.second].every((uid) => g.visibleIds.includes(uid))
  const same = resume && draft.first === g.uid && draft.second === f.second && f.seed === draft.seed
  const weaving = resume ? tool('loom-resume', 'Reprendre le métier · ' + draft.seed, 'Dna') : ''
  return (
    dataRow('Gel morphogène', g.state.inventory['LIQ-003'] || 0) +
    (g.state.nacre ? pearlDoor() : '') +
    weaving +
    heading('Mutation') +
    duo(
      selector(
        'trait',
        'Trait',
        editable.map((k) => [k, traits[k]]),
      ),
      selector(
        'value',
        'Nouvelle forme',
        opts.map((v) => [v, values[v] || v]),
      ),
    ) +
    small('Actuel · ' + (values[e.anatomy[f.trait]] || e.anatomy[f.trait])) +
    primary('mutate', 'Modifier · 1 gel') +
    note('Le génome conserve chaque mutation. Seuls certains traits ont un effet visuel.') +
    heading('Hybridation') +
    (donors.length
      ? duo(selector('second', 'Second donneur', idPairs(donors)), seed()) +
        primary('hybrid', 'Combiner · 2 gels') +
        (same
          ? ''
          : tool('loom-open', (draft ? 'Nouveau tissage' : 'Métier des lignées') + ' · Aperçu 3D', 'Dna')) +
        note(
          'Choisissez les traits et la famille. Seule la naissance coûte ' +
            c.loom.cost +
            ' gels.' +
            (draft && !same ? ' Un nouveau tissage remplace le brouillon en cours.' : ''),
        )
      : note('Il faut deux créatures de même morphologie.')) +
    note(
      'Placez les deux donneurs dans des habitats alimentés avec au moins 50 % d’énergie et moins de 40 % de stress.',
    ) +
    tool('gel', 'Fabriquer du gel', 'FlaskConical')
  )
}

export function habitat(tab) {
  const { catalog: c, form: f, state: s, entity: e } = g
  let out = tabs(tab, {
    habitat: 'Soins',
    profile: 'Identité',
    rooms: 'Cellules',
    build: 'Bâtir',
    evolve: 'Évolution',
  })
  if (tab === 'build')
    return (
      out +
      dataRow('Solde', cash(s.credits)) +
      selector('rig', 'Morphologie', Object.entries(species)) +
      `<label class="field">Nom de l’habitat<input id="roomName" maxlength="48" value="Cellule ${Object.keys(s.habitats).length + 1}"></label>` +
      primary('build', 'Construire · ' + c.buildCosts[f.rig] + ' crédits') +
      note('Un seul résident par cellule. Les nouveaux habitats sont réglés pour la morphologie choisie.')
    )
  if (tab === 'rooms') {
    const k = f.room
    const resident = g.ids.find((id) => s.entities[id].habitat === k)
    return (
      out +
      selector(
        'room',
        'Habitat',
        Object.keys(s.habitats).map((k) => [k, cell(k)]),
      ) +
      dataRow('Résident', resident ? cap(g.label(s.entities[resident])) : 'Libre') +
      tool('room-ward', 'Examiner dans la galerie', 'ScanEye') +
      tool('go:devices', 'Automates de la cellule', 'Cog') +
      dataRow('Compatibilité', s.habitats[k].map((r) => species[r]).join(', ')) +
      duo(
        tool('power', s.power[k] ? 'Couper le courant' : 'Rétablir', 'Zap'),
        tool('wash', 'Nettoyer', 'Sparkles'),
      ) +
      note(
        'Trois cycles sans alimentation provoquent une évasion. Rétablissez le courant puis reconfinez le résident dans Soins.',
      ) +
      (s.environment[k]
        ? heading('Régulation') +
          Object.entries(s.environment[k])
            .map(([p, v]) =>
              range(p, environment[p] + ' · cible ' + c.habitatDefaults[s.habitats[k][0]][p], v),
            )
            .join('') +
          primary('tune', 'Appliquer')
        : '') +
      tool('tick:3', '+3 cycles', 'Hourglass')
    )
  }
  if (!e)
    return (
      out +
      note('Votre bestiaire est vide. Attirez votre première créature au cercle rituel.') +
      primary('go:ritual', 'Préparer le rituel')
    )
  return (
    out +
    field('Spécimen', 'uid', options(idPairs(g.ids), g.uid)) +
    (tab === 'habitat' && s.trail && Object.hasOwn(s.trail.helpers, g.uid)
      ? tool(
          'go:basket',
          s.basket?.outing ? 'Reprendre la piste des lucioles' : 'Explorer le bureau',
          'Sparkles',
        )
      : '') +
    (!g.shown(e)
      ? specimen(e)
      : tab === 'profile'
        ? profile(e)
        : tab === 'evolve'
          ? evolution(e)
          : specimen(e))
  )
}

function dreamDescription(recipe) {
  return (
    'Nid ' +
    roman[recipe.index] +
    ' · ' +
    sign(recipe.kind).name +
    ' · ' +
    g.catalog.dream.routes[recipe.kind].map((n) => lights[n].name).join(' → ')
  )
}
function dreamBook() {
  const stories = [
    [
      'Le fil pâle',
      'Faire éclore une chrysalide de Lune.',
      'Au bas de l’escalier noyé, une lune minuscule attendait sur la rampe. J’ai soufflé dessus. Elle est venue se poser sur mon doigt.',
    ],
    [
      'L’heure dorée',
      'Faire éclore une chrysalide de Soleil.',
      'Au passage du Soleil, les roses peintes du vitrail ont jeté une ombre sur le mur. Celle du jardinier y est restée.',
    ],
    [
      'Le ciel à l’envers',
      'Faire éclore une chrysalide d’Étoile.',
      'Les points de ses ailes dessinent la demeure vue d’en haut. Une fenêtre brille dans la cour, là où dort le vieux puits.',
    ],
    [
      'Le nom dans la soie',
      'Installer un papillon dans un habitat.',
      'À l’aube, j’ai trouvé mon nom brodé dans la litière. La dernière lettre était encore accrochée à sa patte.',
    ],
  ]
  const marks = dreamFinds(g.state.entities)
  const count = marks.filter(Boolean).length
  const ids = g.visibleIds.filter((id) => g.state.entities[id].dream)
  return (
    heading('Carnet des songes') +
    meter('Pages dévoilées · ' + count + ' / 4', count * 25) +
    note(
      'Au prisme, les trois lumières changent ensemble. Comparez le signe de chaque nid au premier symbole souligné. Les nids en attente ne perdent rien.',
    ) +
    duo(tool('go:dream', 'À la volière', 'Sparkles'), tool('tab:journal', 'Journal', 'BookOpen')) +
    list(
      stories.map(
        ([title, hint, story], i) =>
          `<article><h4>${icon(marks[i] ? 'Feather' : 'Lock')} ${title}</h4>${marks[i] ? note(story) : ''}${small(hint)}</article>`,
      ),
    ) +
    heading('Éclosions · ' + ids.length) +
    list(
      ids.map((id) => {
        const e = g.state.entities[id],
          d = e.dream
        return `<article>${heading(e.name ? escape(e.name) : 'Papillon · ' + id.slice(0, 6))}${note(dreamDescription(d))}${small('Graine ' + escape(d.seed) + ' · Cycles de lumière ' + d.hours.join(', '))}${duo(tool('dream-visit:' + id, 'Retrouver', 'Eye'), tool('dream-copy:' + id, 'Reproduire', 'RotateCcw'))}</article>`
      }),
    )
  )
}
function tideAtlas() {
  const marks = tideFinds(g.state.entities)
  const leaves = [
    [
      'La cloche noyée',
      'Dessiner un anneau et invoquer une raie.',
      'À chaque passage de la raie, un cercle se forme à la surface. Le dernier est resté suspendu au-dessus de l’eau. La cloche de la tour a sonné une fois.',
    ],
    [
      'La passe jumelle',
      'Invoquer une raie à quatre yeux avec un huit.',
      'Une paire d’yeux suit mon doigt. L’autre fixe le reflet du couloir. Je me suis retournée juste à temps pour voir une seconde queue disparaître derrière les livres.',
    ],
    [
      'Le puits de sel',
      'Installer une raie dont le mélange a fait quatre tours.',
      'Ce matin, le bassin était limpide. Au fond, dans le sel blanc, j’ai trouvé une petite clé qui porte la marque du Ravisseur.',
    ],
    [
      'Le phare sous la tour',
      'Réunir les robes Lagune, Corail et Améthyste.',
      'Les trois raies sont passées sous la voûte, aile contre aile. Les taches de leur dos dessinent ensemble un escalier. Sa première marche est sous ma chaise.',
    ],
    [
      'Les trois sillages',
      'Dessiner trois boucles de même sens et invoquer une raie avec le trèfle.',
      'Le troisième sillage a effacé les deux autres. Une seule aile a suffi pour couvrir les trois marches du bassin.',
    ],
  ]
  const residents = g.visibleIds.filter((id) => g.state.entities[id].tide)
  const count = marks.filter(Boolean).length
  return (
    heading('Atlas des marées') +
    meter('Observations · ' + count + ' / ' + marks.length, (count * 100) / marks.length) +
    note(
      'Le cahier de la veilleuse porte encore des grains de sel. Pour varier les robes, essayez 30, 50 puis 70 ml d’ichor.',
    ) +
    duo(tool('go:tide', 'À la verrière', 'Waves'), tool('tab:journal', 'Journal', 'BookOpen')) +
    list(
      leaves.map(
        ([title, hint, story], i) =>
          `<article><h4>${icon(marks[i] ? 'Feather' : 'Lock')} ${title}</h4>${marks[i] ? note(story) : ''}${small(hint)}</article>`,
      ),
    ) +
    heading('Raies observées · ' + residents.length) +
    list(
      residents.map((id) => {
        const e = g.state.entities[id]
        const label = e.name ? escape(e.name) : 'Raie · ' + id.slice(0, 6)
        return `<article>${heading(label)}${note(tideDescription(e.tide))}${small('Graine ' + escape(e.tide.seed) + ' · Pollution initiale ' + e.tide.pollution + ' %')}${duo(tool('tide-visit:' + id, 'Retrouver', 'Eye'), tool('tide-copy:' + id, 'Reproduire', 'RotateCcw'))}</article>`
      }),
    )
  )
}

function investigations() {
  const found = mirrorDiscoveries(g.state)
  const entries = [
    [
      'Le nom sous le verre',
      'Terminer une traversée.',
      'Le résident a quitté le sas à minuit. À minuit dix, la cloche a sonné de nouveau. J’ai collé mon oreille au carreau. Quelqu’un récitait les noms des soigneurs dans l’ordre de leur arrivée.',
    ],
    [
      'La voix empruntée',
      'Réussir le premier passage d’un résident sans erreur.',
      'Je n’ai rien dit pendant la pesée. Le masque a attendu un long moment, le bec entrouvert. Puis il a demandé à sortir avec la voix que j’avais à six ans.',
    ],
    [
      'Le troisième battant',
      'Consigner trois morphologies différentes.',
      'Trois pistes sur le cuivre, toutes dirigées vers la tour. J’ai décroché le miroir. Derrière, une petite porte portait mon nom. De l’autre côté, quelqu’un retenait son souffle.',
    ],
  ].map(
    ([title, hint, story], i) =>
      `<article><h4>${icon(found[i] ? 'Feather' : 'Lock')} ${title}</h4>${found[i] ? note(story) : ''}${small(hint)}</article>`,
  )
  const reports = Object.entries(g.state.reports)
    .filter(([uid]) => g.shown(g.state.entities[uid]))
    .sort((a, b) => b[1].cycle - a[1].cycle)
  const rows = reports.map(([uid, r]) => {
    const e = g.state.entities[uid]
    const name = e.name ? escape(e.name) : cap(g.byId[e.genome.family].name)
    return `<article>${heading(name)}${small(species[e.genome.rig] + ' · Cycle ' + r.cycle)}${dataRow('Destination', cell(r.room))}${dataRow('Original', r.side ? 'Droite' : 'Gauche')}${dataRow('Erreurs', r.mistakes)}</article>`
  })
  const n = found.filter(Boolean).length
  return (
    heading('Registre du sas') +
    note(
      'Le premier passage de chaque résident laisse une empreinte indélébile. La veilleuse a glissé trois billets entre les pages.',
    ) +
    duo(tool('go:mirror', 'Au sas', 'ScanEye'), tool('tab:journal', 'Journal', 'BookOpen')) +
    meter('Billets déchiffrés · ' + n + ' / 3', (n * 100) / 3) +
    list(entries) +
    heading('Premiers passages · ' + rows.length) +
    (rows.length ? list(rows) : note('Terminez la traversée pour inscrire le premier nom.'))
  )
}

function chronicle() {
  const seen = discoveries(g.state.entities)
  const pages = [
    [
      'La goutte immobile',
      'À 60 ml, atteindre au moins 90 % de précision.',
      'Les deux dernières ailes se sont ouvertes quand la goutte est tombée. Une seconde durant, la lune et son reflet sont restés à la même hauteur.',
    ],
    [
      'La girouette',
      'Invoquer dans les deux sens de la couronne.',
      'Une épine a gravé une ligne sur le cuivre. Puis une plume a balayé la cendre. Les deux gestes désignaient la tour sans fenêtre.',
    ],
    [
      'Le passage',
      'Essayer l’ichor et l’ectoplasme.',
      'À la lumière de la braise, une porte se dessine dans la tour. Sous la lueur verte, je distingue les empreintes de mes propres mains sur l’autre face.',
    ],
    [
      'La clé de voûte',
      'Obtenir les trois tailles avec des doses de 20 à 49, de 50 à 70 et de 71 à 100 ml.',
      'Trois ombres sur la porte. La plus petite trouve la serrure, la deuxième tourne la clé. La dernière pose sa tête contre la tour pour entendre battre le cœur de la demeure.',
    ],
  ]
  const count = seen.filter(Boolean).length
  const entries = pages.map(
    ([title, hint, story], i) =>
      `<article><h4>${icon(seen[i] ? 'Feather' : 'Lock')} ${title}</h4>${seen[i] ? note(story) : ''}${small(hint)}</article>`,
  )
  return (
    heading('Le carnet du Creuset') +
    note(
      'Quatre feuillets, couverts de suie. Chaque découverte révèle un passage du journal de la première veilleuse.',
    ) +
    meter('Feuillets révélés · ' + count + ' / 4', count * 25) +
    duo(tool('go:crucible', 'Au Creuset', 'FlaskConical'), tool('tab:journal', 'Journal', 'BookOpen')) +
    (g.visibleIds.filter((id) => g.state.entities[id].astral).length >= 2
      ? tool('dragon-compare', 'Comparer deux dragons', 'GitCompare')
      : '') +
    list(entries)
  )
}

function crownSketch(recipe) {
  const disks = g.catalog.astral.points.map(([x, y]) => `<circle cx="${x}" cy="${y}" r="50"/>`)
  return `<svg class="stroke" role="img" aria-label="Couronne du dragon" viewBox="0 0 1000 1000"><circle cx="500" cy="500" r="457" stroke-dasharray="12 24"/>
 <polyline stroke-linecap="round" stroke-linejoin="round" points="${escape(recipe.path.join(' '))}"/>${disks.join('')}</svg>`
}

export function grimoire(tab, playing) {
  const c = g.catalog
  const out = tabs(tab, {
    grimoire: 'Bestiaire',
    heraldry: 'Blasons',
    powers: 'Pouvoirs',
    packs: 'Packs',
    journal: 'Journal',
    ...(playing ? { lineage: 'Lignées', studies: 'Études' } : {}),
  })
  if (tab === 'heraldry') return out + fieldGuide(playing, availability)
  if (tab === 'dreams' && playing) return out + dreamBook()
  if (tab === 'atlas' && playing) return out + tideAtlas()
  if (tab === 'investigations' && playing) return out + investigations()
  if (tab === 'chronicle' && playing) return out + chronicle()
  if (tab === 'lineage' && playing) return out + lineage(traits, values)
  if (tab === 'studies')
    return out + tool('open:contracts', 'Contrats et primes', 'ScrollText') + careerPanel(g, entry, list)
  if (tab === 'packs') return out + packShelf(g, playing)
  if (tab === 'powers') {
    const rules = c.carillon
    const active = new Set(c.creatures.filter((r) => g.available(r.id)).map((r) => rules.schoolsById[r.id]))
    return (
      out +
      (playing
        ? tool('chime-open', g.state.recital ? 'Reprendre le carillon' : 'Carillon des dons', 'Bell')
        : '') +
      searchable(
        c.abilities.map((r) =>
          btn(
            'chime-open:' + r.id,
            insignia(r.id, rules.schools[r.id.split('-')[1]].color) +
              `<span>${cap(r.name)}${small(r.family + ' · ' + r.id)}${small(rules.effects[r.id])}</span>
            <b>${{ active: 'Actif', passive: 'Passif', resistance: 'Résistance' }[r.type]}</b>`,
            'entry gift-row',
            !playing || !!g.state.recital || !active.has(r.id.split('-')[1]),
          ),
        ),
        'Nom ou famille',
      )
    )
  }
  if (tab === 'journal')
    return (
      out +
      (playing
        ? duo(
            tool('tab:dreams', 'Carnet des songes', 'Sparkles'),
            tool('tab:atlas', 'Atlas des marées', 'Waves'),
          ) +
          duo(
            tool('tab:chronicle', 'Le carnet du Creuset', 'Feather'),
            tool('tab:investigations', 'Registre du sas', 'ScanEye'),
          )
        : '') +
      (!playing || !g.ids.length
        ? note(
            'Après la première invocation, retrouvez ici les génomes, leurs origines et les traits transmis.',
          )
        : comparison() +
          list(
            g.journal.map(({ uid, args, cycle }) => {
              const e = g.state.entities[uid]
              if (!g.shown(e)) return ''
              const rose = g.state.figures?.[uid]
              const pearl = e.genome.version === g.catalog.nacre?.version && !e.echo_of
              const shaped = e.genome.version === g.catalog.chapters.clay.version && !e.echo_of
              return `<article><h4>${e.name ? escape(e.name) + ' · ' : ''}${name(e.genome.family)}</h4>${small('Cycle ' + cycle + ' · ' + uid.slice(0, 6) + (e.echo_of ? ' · Écho' : ' · Graine ' + escape(args.seed)))}
      ${note(pearl ? 'Chambre de nacre · ' + (e.parents.length === 2 ? 'Fusion' : 'Division') : shaped ? 'Cabinet de sculpture · Forme libre' : rose ? 'Rose des liens · ' + ingredientList(amounts(rose.plan)) + ' · ' + rose.beats.map((n) => (n ? 'Braise' : 'Givre')).join(' → ') : e.echo_of ? 'Crypte · Empreinte de ' + e.echo_of.slice(0, 6) : e.egg_seed != null ? 'Éclosion · Nurserie' : e.dream ? dreamDescription(e.dream) : e.tide ? tideDescription(e.tide) : e.astral ? name(e.astral.liquid) + ' · ' + e.astral.dose + ' ml · ' + (e.astral.direction === 'forward' ? 'Gauche → droite' : 'Droite → gauche') + ' · ' + e.astral.score + ' / 100' : args.ingredients ? ingredientList(args.ingredients) : 'Parents · ' + e.parents.map((id) => id.slice(0, 6)).join(' + '))}
      ${rose ? roseSketch(rose) : e.dream ? small('Graine ' + escape(e.dream.seed)) : e.tide ? `<svg class="stroke" role="img" aria-label="Sceau des marées" viewBox="0 0 1000 1000"><polyline stroke-linecap="round" stroke-linejoin="round" points="${escape(e.tide.path.join(' '))}"/></svg>` : e.astral ? crownSketch(e.astral) : sketch(args.path)}${dataRow('Génome v' + e.genome.version, e.genome.seed)}
      ${meter('Stabilité', e.genome.stability * 100)}
      ${list(Object.entries(e.anatomy).map(([k, v]) => dataRow(traits[k], values[v] || v)))}
      ${note(e.powers.map(name).join(' · '))}
      ${small(e.mutations.length + ' mutation(s) · ' + e.age + ' cycles')}
      ${duo(tool('track:' + uid, 'Observer', 'Eye'), pearl ? tool('family:' + uid, 'Lignée', 'Network') : shaped ? tool('model-copy:' + uid, 'Remodeler', 'Dna') : rose ? tool('rose-copy:' + uid, 'Reproduire', 'Orbit') : e.dream ? tool('dream-copy:' + uid, 'Reproduire', 'Sparkles') : e.tide ? tool('tide-copy:' + uid, 'Reproduire', 'Waves') : e.astral ? tool('remake:' + uid, 'Reproduire', 'RotateCcw') : args.ingredients ? tool('repeat:' + uid, 'Reproduire', 'RotateCcw') : tool('family:' + uid, 'Lignée', 'Network'))}</article>`
            }),
          ))
    )
  const visible = c.creatures.filter((r) => g.available(r.id))
  const known = new Set(playing ? g.visibleIds.map((id) => g.state.entities[id].genome.family) : [])
  return (
    out +
    dataRow('Archétypes découverts', known.size + ' / ' + visible.length) +
    searchable(
      visible.map((r) => {
        return entry(
          'target:' + r.id,
          name(r.id),
          r.family + ' · ' + species[g.rig[r.id]] + ' · ' + r.id + (r.pack === 'CORE' ? '' : ' · ' + r.pack),
          known.has(r.id) ? icon('Check') : playing ? icon('ChevronRight') : '',
          !playing,
        )
      }),
      'Créature, famille ou pack',
    )
  )
}
export function preferences(lightingAvailable) {
  const performanceMode = Number(settings.quality) === 0.55
  const suspended = performanceMode || !settings.cinema || lightingAvailable === false
  let hint =
    'La lumière indirecte, les reflets et le lissage temporel s’activent en qualité Haute, Très haute ou Adaptative si la résolution le permet. Le lissage temporel nécessite les effets de mouvement et se coupe en photo.'
  if (performanceMode) hint = 'Le mode Performance suspend l’éclairage cinématique et conserve vos réglages.'
  else if (!settings.cinema) hint = 'Activez l’éclairage cinématique pour régler les ombres et les rayons.'
  else if (suspended) hint = 'Éclairage réduit pour cette configuration. Vos choix restent en mémoire.'
  const toggle = (id, label, glyph, disabled = false) =>
    `<button class="preference" data-act="toggle:${id}" aria-pressed="${settings[id]}" ${disabled ? 'disabled' : ''}>
      ${icon(glyph)}${label}<i aria-hidden="true"></i>
    </button>`
  return (
    chooseDirection(settings) +
    duo(
      range('volume', 'Volume', settings.volume),
      range('sensitivity', 'Sensibilité', settings.sensitivity, 10, 100),
    ) +
    '<h3 class="pref-group">Lecture et commandes</h3>' +
    field('Taille du texte', 'textSize', options(sizes, settings.textSize)) +
    toggle('contrast', 'Contraste renforcé', 'Eye') +
    tool('open:bindings', 'Souris, clavier et manette', 'Mouse') +
    '<h3 class="pref-group">Affichage</h3>' +
    field('Météo', 'weather', options(Object.entries(weatherNames), settings.weather)) +
    field(
      'Qualité graphique',
      'quality',
      options(
        [
          ['auto', 'Adaptative'],
          ['0.55', 'Performance'],
          ['0.8', 'Équilibrée'],
          ['1', 'Haute'],
          ['1.25', 'Très haute'],
        ],
        settings.quality,
      ),
    ) +
    `<div class="lighting">
      ${toggle('cinema', 'Éclairage cinématique', 'Aperture')}
      ${toggle('shadows', 'Ombres portées', 'Moon', suspended)}
      ${toggle('atmosphere', 'Diffusion et rayons', 'Sunrise', suspended)}
      ${toggle('ao', 'Occlusion ambiante', 'CircleDashed', suspended)}
      ${toggle('temporal', 'Anticrénelage temporel', 'Aperture', suspended || !settings.motion || Number(settings.quality) < 1)}
      ${toggle('indirect', 'Lumière indirecte', 'Sunrise', suspended || Number(settings.quality) < 1)}
      ${toggle('glossy', 'Reflets de proximité', 'Sparkles', suspended || Number(settings.quality) < 1)}
      ${toggle('reflections', 'Reflets plans', 'Waves', suspended || Number(settings.quality) < 1)}
      ${toggle('bloom', 'Halo des sources lumineuses', 'Sparkles', suspended)}
      ${toggle('motionBlur', 'Flou de mouvement', 'Waves', suspended || !settings.motion || Number(settings.quality) < 0.8)}
      <small>${hint}</small>
    </div>` +
    toggle('meshLOD', 'Détail des résidents selon la distance', 'Eye') +
    toggle('performanceHUD', 'Mesure des temps d’image', 'Hourglass') +
    (settings.performanceHUD
      ? '<p class="perf-note">Sur les 600 dernières images, P95 apparaît après 20 intervalles et P99 après 100. GPU indique la durée médiane des passes graphiques si le navigateur la fournit. Changer de scène, de résolution ou d’effet relance la mesure.</p>' +
        tool('profile-export', 'Exporter le relevé JSON', 'Save', lightingAvailable === undefined)
      : '') +
    toggle('motion', 'Effets de mouvement', 'Waves') +
    toggle('softFlashes', 'Atténuer les éclats du cercle', 'Sun') +
    toggle('hints', 'Indications de jeu', 'Compass') +
    toggle('manualClock', 'Horloge manuelle · T pour avancer', 'Hourglass') +
    toggle('diagnostics', 'Besoins et urgences du hall', 'Eye') +
    '<h3 class="pref-group">Environnement sonore</h3>' +
    toggle('spatialAudio', 'Son 3D et réverbération', 'Volume2') +
    duo(
      range('effects', 'Effets sonores', settings.effects),
      range('ambienceLevel', 'Ambiance', settings.ambienceLevel),
    ) +
    toggle('captions', 'Sous-titres des effets', 'Volume2') +
    duo(
      tool('fullscreen', 'Plein écran', document.fullscreenElement ? 'Minimize' : 'Maximize'),
      primary('close', 'Terminé'),
    )
  )
}

export function other(page, playing) {
  switch (page) {
    case 'pause':
      return (
        primary('close', 'Reprendre') +
        (g.state.nacre && !g.state.expedition ? pearlDoor() : '') +
        (g.state.observatory && !g.state.expedition
          ? tool('sky-open', 'Musée du multivers', 'Telescope')
          : '') +
        (g.state.exchange && !g.state.expedition
          ? tool(
              'line-open',
              g.state.exchange.line ? 'Reprendre la ligne' : 'Standard des curiosités',
              'PhoneCall',
            )
          : '') +
        (g.state.journey && !g.state.expedition
          ? tool('open:testament', 'Mon testament · ' + g.state.journey.stamps.length + ' / 4', 'Feather')
          : '') +
        (['watch', 'relief'].includes(g.state.scenario) && !g.state.expedition
          ? tool(
              'open:report',
              g.state.relief ? 'La relève des Veilleurs' : 'La première garde',
              'ScrollText',
            )
          : '') +
        tool('photo', 'Télécharger une photo', 'Camera') +
        (g.state.expedition
          ? tool('return', 'Retour au sanctuaire', 'House')
          : duo(tool('open:estate', 'Plan', 'Map'), tool('open:log', 'Registre', 'Bell'))) +
        tool('open:contracts', 'Contrats', 'ScrollText') +
        tool('open:saves', 'Sauvegarder et charger', 'Save') +
        tool('open:lab', 'Carnet d’essais', 'NotebookPen') +
        tool('open:settings', 'Paramètres', 'Settings') +
        tool('open:help', 'Comment jouer', 'CircleHelp') +
        tool('home', 'Menu principal', 'House') +
        note(
          g.unsaved
            ? 'Dernière sauvegarde automatique impossible. Vérifiez le stockage du navigateur.'
            : 'Progression enregistrée automatiquement sur ce navigateur.',
        )
      )
    case 'confirm':
      return (
        note(
          'Une nouvelle partie remplacera la sauvegarde automatique. Les sauvegardes manuelles sont conservées.',
        ) +
        primary('start', 'Commencer') +
        tool('open:origins', 'Modes et récits · 11 départs', 'Feather') +
        tool('close', 'Annuler', 'ArrowLeft')
      )
    case 'saves':
      return (
        backupTools() +
        list(
          ['auto', 'slot1', 'slot2', 'slot3', ...(read('previous') ? ['previous'] : [])].map((slot, i) => {
            const file = read(slot)
            return `<article>${heading(slot === 'previous' ? 'État précédent' : i ? 'Emplacement ' + i : 'Sauvegarde automatique')}${file ? small(new Date(file.time).toLocaleString('fr-FR')) + (file.scenario === 'watch' ? note('La première garde') : file.scenario === 'relief' ? note('La relève des Veilleurs') : file.scenario === 'journey' ? note('Testament · ' + escape(file.testament || 'Les onze testaments')) : '') + (realms[file.destination]?.title ? note(realms[file.destination].title) : file.place === 'garden' ? note('Serre des Veilles') : file.place === 'crypt' ? note('Crypte des Échos') : file.place === 'depot' ? note('Comptoir des Brumes') : file.place === 'gallery' ? note('Galerie des Veilleurs') : file.place === 'wing' ? note('Aile de verre') : file.place === 'whisper' ? note('Salon des murmures') : file.place === 'dream' ? note('La Volière des songes') : file.place === 'tide' ? note('Les Marées de verre') : file.place === 'mirror' ? note('Sas des doubles') : file.place === 'crucible' ? note('Creuset astral') : '') + dataRow(file.total + (file.total > 1 ? ' spécimens' : ' spécimen'), cash(file.credits)) : note('Vide')}${duo(file ? tool('load:' + slot, 'Charger', 'RotateCcw') : '', playing && i && slot !== 'previous' ? tool('save:' + slot, file ? 'Remplacer' : 'Sauver', 'Save') : '')}</article>`
          }),
        ) +
        note(
          'Sauvegardes locales à cette installation et à ce navigateur. L’état précédent garde une copie avant la dernière modification du monde si l’espace le permet.',
        )
      )
    case 'help':
      return (
        heading('Les onze testaments') +
        note(
          'Dans le menu, ouvrez La première garde puis Modes et récits. Le bouton Mon testament de la pause et la touche F3 donnent accès à vos lettres, au prochain objectif et à ses récompenses. En Créatif, vous y trouverez aussi le cabinet de sculpture.',
        ) +
        heading('Galerie des Veilleurs') +
        note(
          'Après un transfert, appuyez sur 0 puis touchez une cellule pour observer son résident. Provoquez une faille et isolez-la avant trois heures. Reproduisez les trois signes dans l’ordre pour la sceller. Le registre permet de retrouver une faille en cours.',
        ) +
        heading('Explorer la demeure') +
        list([
          dataRow('Marcher', walkKeys(settings.bindings)),
          dataRow('Regarder', 'Glisser / Flèches'),
          dataRow('Courir', keyHint('ShiftLeft')),
          dataRow('Interagir / Verser', keyHint('KeyE')),
          dataRow('Tourner / Ranger la fiole', keyHint('KeyR') + ' / ' + keyHint('KeyG')),
          dataRow(
            'Accès aux salles',
            settings.bindings.key.Digit3 === 'Digit3'
              ? '1 – 9 puis 0'
              : '1 · 2 · ' + keyHint('Digit3') + ' · 4 – 9 · 0',
          ),
          dataRow('Galerie des Veilleurs', '0'),
          dataRow('Balance / Comptoir', 'V / 9'),
          dataRow('Crypte / Lignées', '8 / L'),
          dataRow('Plan / Temps / Automates', keyHint('KeyM') + ' / T / ' + keyHint('KeyB')),
          dataRow('Volière des songes', 'Maj + N'),
          dataRow('Les Marées de verre', 'F hors du salon'),
          dataRow('Sas des doubles', 'X'),
          dataRow('Creuset astral', 'Y'),
          dataRow('Salon des murmures / Duo / Portrait', 'O / D / F'),
          dataRow('Aile de verre / Aménager', 'U / ' + keyHint('KeyR')),
          dataRow('Nurserie', 'N'),
          dataRow('Réserve', keyHint('Tab')),
          dataRow('Portail / Contrats', 'P / ' + keyHint('KeyC')),
          dataRow('Grimoire / Études', keyHint('KeyJ') + ' / K'),
          dataRow('Sauvegardes', keyHint('F2')),
          dataRow('Photo sans interface', keyHint('F8')),
          dataRow('Pause / Retour', 'Échap'),
        ]) +
        note(
          'Sur écran tactile, utilisez le disque à gauche pour marcher et faites glisser la scène pour regarder.',
        ) +
        note(
          'Dans la réserve, sélectionnez un ingrédient puis Prendre en main. Rejoignez le cercle et versez la fiole. Le stock reste intact jusqu’à la manifestation.',
        ) +
        heading('La Volière des songes') +
        note(
          `Maj + N rejoint les trois nids. Sélectionnez-en un avec 1, 2 ou ${keyHint('Digit3')}, choisissez une robe avec ↑ ou ↓ et tissez avec ${keyHint('KeyE')}. Chaque nid coûte une chitine évolutive et un gel morphogène.`,
        ) +
        note(
          `Chaque nid reçoit une lumière. Glissez sur les chrysalides ou utilisez ← et → pour tourner le prisme. Alignez la lumière du nid sur son signe souligné. ${keyHint('KeyE')} fait passer une heure dans toute la demeure. Le bouton à étincelles propose le trajet le plus court.`,
        ) +
        note(
          `Trois signes cochés permettent de faire éclore un papillon avec ${keyHint('KeyE')}. Le livre conserve la recette. Après deux naissances, choisissez Ballet pour les réunir.`,
        ) +
        heading('Les Marées de verre') +
        note(
          'Dans la demeure, ouvrez les Marées avec F. Glissez le curseur pour doser l’ichor de 20 à 80 ml. L’ectoplasme complète les 100 ml. Tournez la roue dans le sens horaire ou utilisez ↑ et ↓. Quatre tours donnent un mélange sans pollution. Chaque tour de plus ou de moins ajoute dix points au premier transfert.',
        ) +
        note(
          `Avec ${keyHint('KeyE')}, passez au tracé. Dessinez un anneau, un huit ou trois boucles de même sens pour le trèfle. Les touches 1, 2 et 3 proposent ces modèles. Le trèfle donne une raie à quatre yeux de taille 150 %. ${keyHint('KeyE')} confirme l’invocation et prélève le mélange et une obsidienne. La touche ${keyHint('F8')} garde un portrait sans interface. Le livre ouvre l’atlas et les recettes de chaque raie.`,
        ) +
        note(
          'Pour mesurer à la main, choisissez Saisir sur une fiole fermée. Glissez vers le bas et relâchez pour verser. Lâcher renverse jusqu’à 3 ml. Ramassez la fiole et choisissez Doser entre 20 et 80 ml. Le liquide propre rejoint la réserve avant le paiement du rituel.',
        ) +
        heading('Sas des doubles') +
        note(
          `Avec X, choisissez le résident et la destination. Glissez sur les deux silhouettes ou activez le prisme avec Q. Avec ${keyHint('KeyE')}, écoutez le pouls. Les mesures sont aussi écrites. Suivez le symbole et le rythme de référence pour identifier le vrai résident avec ← ou →.`,
        ) +
        note(
          `Avancez avec ${keyHint('KeyE')} en quatre étapes. La dernière confirme le transfert. Vous pouvez sauvegarder avec ${keyHint('F2')}, quitter le sas ou annuler la réservation avec la croix. En cas de panne, rétablissez le courant pour reprendre. Retrouvez les trois billets de la veilleuse dans le Registre du sas, sous Grimoire → Journal.`,
        ) +
        heading('Creuset astral') +
        note(
          'Avec Y, ouvrez le Creuset. Glissez vers le bas pour verser et relâchez pour arrêter. Ajustez entre 20 et 100 ml. Le dragon grandit avec la dose et sa stabilité culmine à 60 ml.',
        ) +
        note(
          'Reliez les cinq étoiles en un ou plusieurs gestes. Le sens change la queue. Une précision d’au moins 90 % donne quatre ailes. Pour un tracé guidé, choisissez 1 → 5 ou 5 → 1. Seule l’invocation prélève le liquide et un cristal abyssal.',
        ) +
        heading('Salon des murmures') +
        note(
          'Avec O, écoutez un résident et glissez un talisman vers lui. Les touches 1, 2 et 3 correspondent à la lune, la plume et le soleil. Après trois accords, le lien permet de le rappeler au cercle en cas de fuite. Le temps automatique est suspendu dans le salon.',
        ) +
        note(
          'Avec D, jouez à deux sur cet écran. J1 choisit le talisman avec 1, 2 ou 3. J2 choisit le besoin avec les flèches gauche (calme), bas (repos) ou droite (jeu). Vos deux réponses doivent correspondre pour présenter le talisman.',
        ) +
        heading('Aile de verre') +
        note(
          `Avec U, rejoignez le sas. Les flèches suivent les ponts. ${keyHint('KeyE')} guide la culture de l’orchidée. Déplacez le vivarium sur les cristaux violets pour gagner une obsidienne de plus. Avec ${keyHint('KeyR')}, choisissez la pièce avec les flèches gauche et droite puis sa destination avec les touches 1 à 9, en partant du fond à gauche. Installez la Verrière sur un socle libre pour rejoindre les Marées. Avant son retrait, faites sortir Myr et vérifiez les ponts.`,
        ) +
        heading('Comparateur') +
        note(
          'À partir de deux spécimens, ouvrez le Journal du grimoire ou Identité dans les habitats. Faites glisser les modèles pour les examiner sous le même angle. Le tableau des traits surligne leurs différences.',
        ) +
        heading('Balance d’apothicaire') +
        note(
          'Appuyez sur V pour peser les ingrédients. Cliquez sur les plateaux ou utilisez les boutons pour équilibrer le poids cible et la dose. Maj inverse le sens du clic. Fixer la dose remplace la quantité au cercle. Échap conserve la pesée en cours.',
        ) +
        heading('Comptoir des Brumes') +
        note(
          `Avec 9 puis ${keyHint('KeyE')}, commandez à prix réduit. Les colis arrivent en quatre à dix heures de jeu. Annulez avant l’arrivée pour être remboursé. Une fois le lot livré, touchez le coffre pour l’ouvrir, puis son contenu pour le ranger. Pour deux produits, choisissez Commander les deux. Après les deux livraisons, laissez les lots fermés et choisissez Grouper et porter dans Colis. Suivez les ponts vers la réserve de l’aile pour y déballer la caisse.`,
        ) +
        heading('Crypte des Échos') +
        note(
          `Après un transfert, appuyez sur 8 puis ${keyHint('KeyE')}. Choisissez un résident, alignez les trois anneaux sur son empreinte et restaurez son écho. L’original garde ses acquis. Une seule restauration par résident. Avec L, suivez les échos et les descendants dans les lignées du grimoire.`,
        ) +
        heading('Nurserie') +
        note(
          'Ouvrez l’atelier puis la nurserie. Choisissez un œuf et laissez-le absorber les heures de jour et de nuit requises. Une fois la coquille fissurée, déclenchez l’éclosion et choisissez un habitat compatible.',
        ) +
        heading('Serre et automates') +
        note(
          `La touche 7 ouvre la serre. Choisissez une vasque ou approchez-vous et appuyez sur ${keyHint('KeyE')}. Chaque essence prospère à certaines heures. Avancez le temps avec T. Les habitants continuent à évoluer pendant l’attente. Dans Cellules, installez un automate pour leur entretien en votre absence.`,
        ) +
        heading('Expéditions') +
        note(
          `Depuis le portail, choisissez une destination et franchissez le seuil. Marchez vers les éclats ou appuyez sur ${keyHint('KeyE')} pour suivre la piste. Appuyez sur ${keyHint('KeyE')} à portée pour récolter. Le dernier éclat est protégé par un astrolabe. Les trois anneaux doivent pointer vers le haut.`,
        ) +
        heading('Première invocation') +
        note(
          'Ouvrez le rituel. Gardez le diablotin et l’obsidienne proposés, activez les trois glyphes puis invoquez. Transférez le spécimen dans l’enclos physique, soignez-le et avancez de 10 cycles pour récolter.',
        ) +
        note(
          'Un cycle passe toutes les 12 secondes pendant l’exploration. Les panneaux suspendent le temps. La régulation et l’alimentation des habitats influencent le stress et les évasions.',
        ) +
        primary('close', 'Compris')
      )
    case 'credits':
      return `<div class="credits"><img src="/seal.svg" alt=""><h2>Abyssarium</h2>${small('Demonic Invocation Games')}${heading('Univers et conception')}${note('darknigthmare · Invocation')}${heading('Édition web')}${note('Développement et illustration assistés par IA avec Codex. Simulation Python, rendu Three.js et WebGL 2.')}${heading('Ciel et matières')}${note('Panoramas et relevés de surface de Poly Haven sous CC0.')}<a href="/abime/CREDITS.txt" target="_blank" rel="noopener">Auteurs et sources des photographies</a>${heading('Typographie et icônes')}${note('Cinzel, EB Garamond, Manrope et Lucide.')}${standalone ? note('Moteur autonome · Python sur WebAssembly avec Pyodide 0.27.7 (MPL 2.0).') : ''}${small('Version ' + version + ' · Prototype jouable')}</div>`
  }
}
export const pages = { ritual, market, alchemy, habitat, grimoire }
export const titles = {
  ...Object.fromEntries(Object.entries(stations).map(([k, v]) => [k, v[2]])),
  estate: 'Plan de la demeure',
  blueprint: 'L’Aile de verre',
  myr: 'Myr, sentinelle de verre',
  bed: 'Serre des Veilles',
  log: 'Registre de la demeure',
  devices: 'Automates',
  clock: 'Horloge de la demeure',
  contracts: 'Contrats',
  lock: 'Le sceau astral',
  crossing: 'Carrefour des feux',
  duplex: 'Accord de verre',
  lab: 'Carnet d’essais',
  cabinet: 'Atelier des portraits',
  retort: 'Laboratoire de la Verrière',
  pearl: 'Chambre de nacre',
  turbine: 'Forge des orages',
  observatory: 'Le musée du multivers',
  central: 'Le standard des curiosités',
  carillon: 'Le carillon des dons',
  rose: 'Rose des liens',
  loom: 'Métier des lignées',
  bag: 'Butin',
  return: 'Retour au sanctuaire',
  pause: 'Pause',
  confirm: 'Nouvelle partie',
  saves: 'Sauvegardes',
  credits: 'Crédits',
  settings: 'Paramètres',
  bindings: 'Commandes',
  help: 'Comment jouer',
  brief: 'La première garde',
  origins: 'Les onze testaments',
  testament: 'Mon testament',
  sculpt: 'Cabinet de sculpture',
  report: 'La première garde',
}
