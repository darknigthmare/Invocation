import { validModel } from './clay-rules.js'
import { validRose } from './rose-rules.js'
import { validLoom } from './loom-rules.js'
import { recall } from './encounter.js'
import { createDeck } from './gantry-floor.js'
import { checkpoints } from './checkpoints.js'
import { validCareer } from './scholarship.js'
import { validDream } from './dream-rules.js'
import { validTide } from './tide-rules.js'
import { validDraft } from './astral.js'
import { game, read, store, studies } from './game.js'
import { request, standalone } from './transport.js'
import { $, btn, options, escape } from './ui.js'
import './backup.css'

const manual = ['slot1', 'slot2', 'slot3']
const slots = ['auto', ...manual, 'previous']
const limit = 3 * 1024 * 1024
const edition = standalone ? 'standalone' : 'server'
const invalid = 'Fichier incompatible ou endommagé. Aucune sauvegarde modifiée.'
const slotName = (s) => ({ auto: 'Automatique', previous: 'État précédent' })[s] || 'Emplacement ' + s.at(-1)
const date = (n) => new Date(n).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' })
let preview, checks
export function forgetBackups() {
  preview = checks = null
}

function check(ok, message = invalid) {
  if (!ok) throw Error(message)
}
function fields(value, names) {
  check(value && typeof value === 'object' && !Array.isArray(value))
  check(Object.keys(value).every((key) => names.includes(key)))
}
function count(n) {
  return Number.isSafeInteger(n) && n >= 0
}
function choices(items, allowed) {
  check(Array.isArray(items) && items.length <= allowed.length && new Set(items).size === items.length)
  check(items.every((v) => allowed.includes(v)))
}
function trace(points) {
  check(
    Array.isArray(points) &&
      points.length <= 300 &&
      points.every(
        (p) => Array.isArray(p) && p.length === 2 && p.every((n) => Number.isFinite(n) && n >= 0 && n <= 580),
      ),
  )
}
function ritual(draft) {
  fields(draft, ['seed', 'archetype', 'glyphs', 'path', 'partial'])
  check(typeof draft.seed === 'string' && /^-?[0-9]{0,20}$/.test(draft.seed))
  check(
    draft.archetype === '' ||
      draft.archetype === null ||
      (typeof draft.archetype === 'string' && Object.hasOwn(game.rig, draft.archetype)),
  )
  choices(draft.glyphs, ['origin', 'form', 'stability'])
  trace(draft.path ?? [])
  if (draft.partial != null) trace(draft.partial)
}
function mix(items) {
  fields(items, Object.keys(game.props))
  check(Object.values(items).every((n) => count(n) && n > 0))
}
function pose(p) {
  if (p == null) return
  fields(p, ['x', 'z', 'yaw', 'pitch', 'theme'])
  if (p.theme !== undefined) check(['void', 'frost', 'inferno'].includes(p.theme))
  check([p.x, p.z, p.yaw, p.pitch].every((n) => Number.isFinite(n) && Math.abs(n) < 100000))
}

// The simulation authenticates the world. The UI draft and journal have
// their own schema. Never display a file name or trust summary fields.
function validate(meta, state) {
  fields(meta, [
    'time',
    'studies',
    'career',
    'bookmark',
    'uid',
    'dose',
    'held',
    'mix',
    'draft',
    'journal',
    'pose',
    'place',
    'gardenPose',
    'cryptPose',
    'depotPose',
    'gantryPose',
    'walk',
    'weft',
    'maquette',
    'rosette',
    'ward',
    'orderId',
    'cycles',
    'weighing',
    'dream',
    'tide',
    'astral',
  ])
  check(count(meta.time) && meta.time <= 8.64e15 && count(meta.cycles))
  if (meta.career != null) check(validCareer(meta.career, state))
  if (meta.bookmark !== undefined) {
    fields(meta.bookmark, ['family', 'resource'])
    const { family, resource } = meta.bookmark
    check(typeof family === 'string' && Object.hasOwn(game.rig, family))
    check(resource === '' || resource === game.catalog.byproducts[game.rig[family]])
  }
  const exists = (uid) => typeof uid === 'string' && Object.hasOwn(state.entities, uid)
  check(meta.uid == null || exists(meta.uid))
  check(meta.held == null || (typeof meta.held === 'string' && Object.hasOwn(game.props, meta.held)))
  if (meta.weighing != null) {
    fields(meta.weighing, ['ingredient', 'target', 'count'])
    const w = meta.weighing
    check(typeof w.ingredient === 'string' && Object.hasOwn(game.props, w.ingredient))
    check(count(w.target) && w.target >= 1 && w.target <= 10 && count(w.count) && w.count <= 10)
  }
  check(count(meta.dose) && meta.dose > 0)
  if (meta.ward != null) check(typeof meta.ward === 'string' && Object.hasOwn(state.habitats, meta.ward))
  check(
    [
      'hall',
      'garden',
      'crypt',
      'depot',
      'gallery',
      'wing',
      'gantry',
      'basket',
      'whisper',
      'crucible',
      'mirror',
      'mortar',
      'tide',
      'dream',
    ].includes(meta.place),
  )
  check(typeof meta.orderId === 'string' && /^([a-f0-9-]{36})?$/.test(meta.orderId))
  for (const p of [meta.pose, meta.gardenPose, meta.cryptPose, meta.depotPose, meta.gantryPose]) pose(p)
  if (meta.gantryPose != null) {
    const p = meta.gantryPose
    const floor = createDeck(state.wing.rooms, game.catalog.gantry)
    check(meta.place === 'gantry' && Math.abs(p.pitch) <= 1.47 && floor.contains(state.wing.at, p.x, p.z))
  }
  if (meta.maquette != null) check(validModel(state, game.catalog, meta.maquette))
  if (meta.rosette != null) check(validRose(meta.rosette, game.catalog))
  if (meta.weft != null) check(validLoom(state, game.catalog, meta.weft))
  if (meta.walk != null) {
    fields(meta.walk, ['members', 'gestures', 'side', 'overhead', 'stop'])
    check(meta.place === 'gallery' && typeof meta.walk.overhead === 'boolean' && recall(state, meta.walk))
  }
  choices(
    meta.studies,
    studies.map((row) => row[0]),
  )
  mix(meta.mix)
  ritual(meta.draft)
  if (meta.dream !== undefined) check(validDream(meta.dream, state))
  if (meta.tide !== undefined) check(validTide(meta.tide, state))
  if (meta.astral !== undefined) check(validDraft(meta.astral, state, game.catalog.astral))
  check(Array.isArray(meta.journal) && meta.journal.length <= 100)
  for (const entry of meta.journal) {
    fields(entry, ['cycle', 'uid', 'args'])
    const { cycle, uid, args } = entry
    check(count(cycle) && exists(uid))
    if (args?.ingredients) {
      fields(args, ['ingredients', 'seed', 'archetype', 'glyphs', 'path'])
      mix(args.ingredients)
      const { ingredients, ...draft } = args
      ritual(draft)
      check(draft.glyphs.length === 3)
    } else if (state.entities[uid].echo_of) fields(args, [])
    else {
      fields(args, ['first', 'second', 'seed', 'archetype'])
      check(typeof args.seed === 'string' && /^-?[0-9]{1,20}$/.test(args.seed))
      if (args.archetype !== undefined)
        check(typeof args.archetype === 'string' && Object.hasOwn(game.rig, args.archetype))
      for (const parent of [args.first, args.second]) if (parent !== undefined) check(exists(parent))
    }
  }
}

async function digest(payload) {
  // Corruption check, not proof of authorship. Imported content is untrusted.
  check(crypto.subtle, 'Pour transférer une partie, utilisez HTTPS ou une adresse locale.')
  const sum = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(payload))
  return Array.from(new Uint8Array(sum), (n) => n.toString(16).padStart(2, '0')).join('')
}
async function load(save) {
  check(
    typeof save === 'string' &&
      save.length < 2 * 1024 * 1024 &&
      /^v1:[A-Za-z0-9_=-]+\.[0-9a-f]{64}$/.test(save),
  )
  const result = await request({ action: 'load', save, args: {} })
  check(result?.state, standalone ? invalid : 'Cette partie est invalide ou provient d’un autre serveur.')
  return result
}
function metadata(file, state) {
  const {
    time,
    uid,
    studies = [],
    career,
    bookmark,
    dose = 1,
    held = null,
    mix = {},
    journal = [],
    pose,
    gardenPose,
    cryptPose,
    depotPose,
    gantryPose,
    walk,
    weft,
    maquette,
    rosette,
    ward,
    orderId = '',
    dream,
    tide,
    astral,
    weighing = null,
    place = 'hall',
    cycles = state.cycles,
  } = file
  const draft = { archetype: 'INF-3', seed: '42', glyphs: [], path: [], partial: null, ...file.draft }
  const meta = {
    time,
    uid,
    studies,
    career,
    bookmark,
    dose,
    held,
    mix,
    draft,
    journal,
    pose,
    gardenPose,
    cryptPose,
    depotPose,
    gantryPose,
    walk,
    weft,
    maquette,
    rosette,
    ward,
    orderId,
    dream,
    tide,
    astral,
    weighing,
    place,
    cycles,
  }
  validate(meta, state)
  return meta
}
async function download(slot, file = read(slot)) {
  check(slots.includes(slot) || slot === 'secours')
  check(file, 'Cet emplacement est vide.')
  await game.init()
  const { state, save } = await load(file.save)
  const meta = metadata(file, state)
  // The HTTP edition only accepts its own authenticated saves.
  const world = standalone ? (await request({ action: 'export_world', save })).world : save
  check(typeof world === 'string')
  const payload = JSON.stringify({ edition, world, meta })
  const fileData = JSON.stringify({
    format: 'Abyssarium',
    version: 1,
    payload,
    sha256: await digest(payload),
  })
  const blob = new Blob([fileData], { type: 'application/json' })
  check(blob.size <= limit, 'Cette partie dépasse la taille maximale de 3 Mio.')
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob)
  a.download =
    'Abyssarium-' + edition + '-' + slot + '-' + new Date().toISOString().replace(/[:.]/g, '-') + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(a.href), 60000)
}

async function inspect(file) {
  check(file.size > 0 && file.size <= limit, 'Sélectionnez un fichier de partie de 3 Mio maximum.')
  const text = new TextDecoder('utf-8', { fatal: true }).decode(await file.arrayBuffer())
  const record = JSON.parse(text)
  fields(record, ['format', 'version', 'payload', 'sha256'])
  check(
    record.format === 'Abyssarium' && record.version === 1,
    'Format ou version de fichier non pris en charge.',
  )
  check(typeof record.payload === 'string' && record.sha256 === (await digest(record.payload)))
  const data = JSON.parse(record.payload)
  fields(data, ['world', 'meta', 'edition'])
  check(
    data.edition === edition,
    'Les fichiers autonomes et les fichiers du serveur local ne sont pas interchangeables.',
  )
  check(typeof data.world === 'string')
  await game.init()
  const { state, save } = standalone
    ? await request({ action: 'import_world', world: data.world })
    : await load(data.world)
  check(state && save)
  validate(data.meta, state)
  return summary(data.meta, state, save)
}
function summary(meta, state, save) {
  return {
    ...meta,
    scenario: state.scenario,
    testament: state.journey ? game.catalog.chapters.stories[state.journey.story].title : undefined,
    save,
    cycles: Math.max(state.cycles, meta.cycles),
    credits: state.credits,
    total: Object.keys(state.entities).filter((uid) => state.plates?.[uid]?.departed == null).length,
    destination: state.expedition?.theme,
    expeditionBonus: state.expeditionBonus,
  }
}

// Verify the signed world and the complete client draft before suggesting
// a copy. Nothing is written during this scan. Keep the chosen bytes even
// if a second tab modifies a slot between scanning and confirmation.
async function scan() {
  await game.init()
  const copies = await checkpoints()
  const names = { latest: 'Secours', spare: 'Secours précédent' }
  const found = [],
    unreadable = []
  for (const key of ['auto', 'latest', 'previous', 'spare', ...manual]) {
    const label = names[key] || slotName(key)
    const file = names[key] ? copies?.[key] : read(key)
    if (!file) {
      if (!names[key] && localStorage.getItem('abyssarium.1.' + key) !== null) unreadable.push(label)
      continue
    }
    let world
    try {
      world = await load(file.save)
    } catch (error) {
      // Invalid slots do not prevent verification of the others. A network
      // failure is not evidence that a save was damaged.
      if (error.message.startsWith('Serveur') || error.message.startsWith('Moteur')) throw error
      unreadable.push(label)
      continue
    }
    try {
      const { state, save } = world
      const copy = summary(metadata(file, state), state, save)
      const same = found.find((row) => row.file.save === save && row.file.time === copy.time)
      if (same) {
        same.label += ' + ' + label
        continue
      }
      found.push({
        label,
        file: copy,
        cycle: state.cycles,
        stock: state.inventory['MIN-002'] || 0,
        clock: state.clock,
      })
    } catch {
      unreadable.push(label)
    }
  }
  found.sort((a, b) => b.file.time - a.file.time)
  return { found, unreadable, available: !!copies }
}

function results() {
  const { found, unreadable, available } = checks
  return `<article class="backup recover">
    <h4>Versions vérifiées</h4>
    <small role="status">${found.length ? 'Du plus récent au plus ancien. Sélectionnez une version pour en faire une copie.' : 'Aucune version lisible.'}</small>
    ${!available ? '<small>Stockage de secours indisponible sur ce navigateur.</small>' : ''}
    ${unreadable.length ? `<small>Lecture impossible · ${unreadable.join(', ')}</small>` : ''}
    ${found
      .map(
        ({ label, file, cycle, stock, clock }, index) => `<section class="recovery-row">
      <b>${label}</b><small>${escape(date(file.time))} · Cycle ${cycle}<br>Jour ${clock.day} à ${clock.hour} h · ${file.credits} crédits · ${stock} ${stock === 1 ? 'cristal' : 'cristaux'}</small>
      <div class="duo">${btn('backup-rescue:' + index, 'Copier', index === 0 ? 'primary' : 'tool')}${btn('backup-extract:' + index, 'Exporter', 'tool')}</div>
    </section>`,
      )
      .join('')}
    ${btn('backup-cancel', 'Revenir aux sauvegardes', 'tool')}
    <small role="status" id="backup-status"></small></article>`
}

export function backupTools() {
  if (checks && !preview) return results()
  const sources = slots.filter(read).map((slot) => [slot, slotName(slot)])
  const firstFree = manual.find((s) => !read(s))
  if (preview) {
    const { total, time, credits, cycles, destination, place } = preview
    const location = destination
      ? 'Expédition'
      : {
          garden: 'Serre',
          crypt: 'Crypte',
          depot: 'Comptoir',
          gallery: 'Galerie des Veilleurs',
          wing: 'Aile de verre',
          gantry: 'Passerelles de l’aile',
          basket: 'Panier des lucioles',
          crucible: 'Creuset astral',
          dream: 'La Volière des songes',
          mortar: 'Mortier de la Forge',
          tide: 'Les Marées de verre',
          mirror: 'Sas des doubles',
          whisper: 'Salon des murmures',
          hall: 'Sanctuaire',
        }[place]
    const targets = manual.map((s) => [s, slotName(s) + (read(s) ? ' · Remplacer' : ' · Vide')])
    return `<article class="backup"><h4>Aperçu de la partie</h4>
    <p>${escape(date(time))} · ${location} · Cycle ${cycles}<br>${total} spécimen${total > 1 ? 's' : ''} · ${credits} crédits</p>
    <label>Enregistrer une copie dans<select id="backup-target">${options(targets, firstFree)}</select></label>
    <small>La partie en cours et la sauvegarde automatique restent intactes. Choisissez ensuite « Charger » pour jouer.</small>
    <div class="duo">${btn('backup-cancel', 'Annuler', 'tool')}${btn('backup-confirm', 'Importer', 'primary')}</div></article>`
  }
  return `<article class="backup">
    <h4>Transférer une partie</h4>
    <small>${standalone ? 'Entre éditions autonomes, même sur un autre appareil.' : 'Sur le même serveur avec sa clé d’origine.'} Importez uniquement vos propres fichiers. Ils contiennent vos notes de jeu.</small>
    ${sources.length ? `<div class="backup-row"><select id="backup-source" aria-label="Sauvegarde à exporter">${options(sources, sources[0][0])}</select>${btn('backup-export', 'Exporter', 'tool')}</div>` : ''}
    ${btn('backup-import', 'Ouvrir un fichier de partie', 'tool')}
    ${btn('backup-check', 'Vérifier et récupérer une partie', 'tool')}
    <small>Deux versions de secours sont conservées sur ce navigateur lorsque son stockage le permet. Exportez vos parties importantes.</small>
    <small role="status" aria-live="polite" id="backup-status"></small></article>`
}
function choose() {
  return new Promise((resolve) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json,application/json'
    input.onchange = () => resolve(input.files[0])
    input.oncancel = () => resolve(null)
    input.click()
  })
}
export async function backupAction(key, id, draw, notify) {
  const status = $('#backup-status')
  try {
    if (key === 'backup-check') {
      status.textContent = 'Vérification des versions locales…'
      checks = await scan()
      draw()
      $('#panel .body').scrollTop = 0
      $('#panel .recover button')?.focus()
    } else if (key === 'backup-rescue') {
      const row = checks?.found[Number(id)]
      check(row)
      preview = row.file
      draw()
      $('#backup-target')?.focus()
    } else if (key === 'backup-extract') {
      const row = checks?.found[Number(id)]
      check(row)
      await download('secours', row.file)
      status.textContent = 'Version vérifiée exportée.'
    } else if (key === 'backup-export') {
      status.textContent = 'Préparation du fichier…'
      await download($('#backup-source').value)
      status.textContent = 'Fichier prêt. Consultez les téléchargements de votre navigateur.'
    } else if (key === 'backup-import') {
      const file = await choose()
      if (!file) return
      status.textContent = 'Vérification de la partie…'
      preview = await inspect(file)
      draw()
      $('#backup-target')?.focus()
    } else if (key === 'backup-cancel') {
      if (!preview) checks = null
      preview = null
      draw()
      $('#panel .backup button')?.focus()
    } else if (key === 'backup-confirm') {
      const target = $('#backup-target').value
      check(preview && manual.includes(target))
      const previous = localStorage.getItem('abyssarium.1.' + target)
      if (
        previous !== null &&
        !confirm(
          'Remplacer définitivement la sauvegarde de l’emplacement ' +
            target.at(-1) +
            ' par le fichier importé ?',
        )
      )
        return
      check(
        previous === localStorage.getItem('abyssarium.1.' + target),
        'Cet emplacement a changé. Vérifiez votre sélection.',
      )
      check(store(target, preview), 'Import impossible. Vérifiez l’espace de stockage disponible.')
      forgetBackups()
      draw()
      notify('Copie importée · ' + slotName(target))
      $('[data-act="load:' + target + '"]')?.focus()
    }
  } catch (error) {
    const reason =
      error instanceof SyntaxError ||
      error instanceof TypeError ||
      error instanceof RangeError ||
      error instanceof DOMException
        ? invalid
        : error.message
    if (status) status.textContent = reason
    else notify(reason)
  }
}
