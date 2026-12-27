import './echo.css'
import { game as g, settings, keyHint } from './game.js'
import { btn, ib, cap, cell, icon } from './ui.js'
import { mapButton, alertButton, timeButton } from './estate.js'

const emblems = ['Moon', 'Sun', 'Star', 'Eye', 'Flame', 'Waves']
const paths = ['Intérieur', 'Médian', 'Extérieur']
const countMatches = (seal) => seal.rings.filter((symbol, i) => symbol === seal.target[i]).length
const title = (uid) => {
  const e = g.state.entities[uid]
  return cap(e.name || g.byId[e.genome.family].name) + ' · ' + uid.slice(0, 6)
}
export function echoHud() {
  const seal = g.state.crypt
  const prompt = seal ? (seal.ready ? 'Restaurer l’écho' : 'Ajuster les anneaux') : 'Examiner le reliquaire'
  const hint = seal ? countMatches(seal) + ' / 3 anneaux alignés' : 'Une empreinte par résident'
  const pattern = seal
    ? seal.target
        .map((symbol, i) => {
          const goal = g.catalog.crypt.symbols[symbol]
          const current = g.catalog.crypt.symbols[seal.rings[i]]
          const matched = symbol === seal.rings[i]
          return btn(
            'dial:' + i,
            icon(emblems[symbol]) + (matched ? icon('Check') : ''),
            matched ? 'aligned' : '',
            false,
            paths[i] + ' · ' + current + ' → ' + goal,
          )
        })
        .join('')
    : ''
  return `<div class="upper"><div><div class="location">Crypte des Échos</div>${timeButton()}${alertButton()}
    ${settings.hints ? '<div class="garden-tip">' + hint + '</div>' : ''}
    ${pattern ? '<div class="echo-targets">' + pattern + '</div>' : ''}</div>
    <div class="right">${mapButton()}${ib('photo', 'Camera', 'Photo sans interface')}${ib('open:pause', 'Menu', 'Pause')}</div></div>
    <div class="reticle"></div><div class="lower garden-nav echo-nav">
    ${btn('use', '<kbd>' + keyHint('KeyE') + '</kbd>' + prompt, 'prompt')}
    <nav>${btn('sanctuary', icon('House') + '<span>Sanctuaire</span>')}
    ${btn('go:habitat', icon('Castle') + '<span>Habitats</span>')}
    ${btn('family', icon('Network') + '<span>Lignées</span>')}
    ${btn('open:log', icon('Bell') + '<span>Registre</span>')}</nav></div>`
}
function blocked(uid, used) {
  const e = g.state.entities[uid]
  if (e.echo_of) return 'Écho · sans empreinte'
  if (used.has(uid)) return 'Écho déjà restauré'
  if (g.state.plates?.[uid]?.departed != null) return ''
  if (e.escaped) return 'À reconfiner'
  if (!e.habitat) return 'Transfert en attente'
  if (!g.state.power[e.habitat]) return 'Cellule hors tension'
  return ''
}
function cost() {
  return Object.entries(g.catalog.crypt.ingredients)
    .map(([id, n]) => {
      const have = g.state.inventory[id] || 0
      return btn(
        'shop:' + id,
        `<span>${cap(g.byId[id].name)}</span><b>${have} / ${n}${icon(have >= n ? 'Check' : 'Plus')}</b>`,
        'entry tribute' + (have < n ? ' missing' : ''),
      )
    })
    .join('')
}
function candidates(used) {
  const visible = g.registry
  const active = visible.filter((uid) => !blocked(uid, used))
  const rows = visible
    .map((uid) => {
      const warning = blocked(uid, used)
      const left = g.state.plates?.[uid]?.departed
      const detail =
        warning ||
        (left != null
          ? 'Départ au cycle ' + left + ' · Empreinte gravée'
          : cell(g.state.entities[uid].habitat))
      return btn(
        'attune:' + uid,
        `<span>${title(uid)}<small>${detail}</small></span>${icon(warning ? 'Lock' : 'ChevronRight')}`,
        'entry',
        !!warning,
      )
    })
    .join('')
  const next =
    !visible.length && !g.ids.length
      ? btn('go:ritual', 'Invoquer au cercle', 'primary')
      : !visible.length
        ? btn('go:grimoire', 'Consulter les packs', 'tool')
        : !active.length
          ? btn('go:habitat', 'Consulter les habitats', 'tool')
          : ''
  return `<p>Le reliquaire retient une empreinte par résident. Son écho aura le même corps et sa propre mémoire. L’original reste dans sa cellule jusqu’à son départ volontaire.</p>
    <h3>Choisir une empreinte</h3>
    ${rows || '<p>Il vous faut un résident issu d’un pack actif, dans une cellule alimentée.</p>'}
    ${next}<h4>Offrande à la restauration</h4>${cost()}
    <small>La sélection et les réglages sont gratuits.</small>`
}
function ringRow(seal, i) {
  const current = seal.rings[i],
    goal = seal.target[i],
    matched = current === goal
  const symbol = (n) => icon(emblems[n]) + g.catalog.crypt.symbols[n]
  const label = paths[i]
  return `<div class="resonator ${matched ? 'aligned' : ''}" data-ring="${i}" data-position="${current}" data-target="${goal}">
    <div class="ring-goal"><small>${label}</small><span>${symbol(goal)}</span></div>
    <div class="ring-turn">${ib('reverse:' + i, 'ArrowLeft', label + ' · Symbole précédent')}
    <span aria-live="polite">${symbol(current)}</span>
    ${ib('forward:' + i, 'ArrowRight', label + ' · Symbole suivant')}</div>
    <i>${matched ? icon('Check') : ''}</i></div>`
}
function keepsake(seal) {
  const id = seal.source
  const plate = g.state.plates?.[id]
  if (!plate)
    return (
      btn('engrave:' + id, icon('Gem') + 'Graver une empreinte en ambre', 'tool') +
      '<small>Facultatif et gratuit. Figez cette apparence avant une mutation ou un départ.</small>'
    )
  const resident = g.state.entities[id]
  const gone = plate.departed != null
  const first = seal.imprint === 'first'
  const warning =
    g.state.mirror?.uid === id
      ? 'Terminez le passage dans le sas.'
      : g.state.breaches[resident.habitat]
        ? 'Scellez la faille de la cellule avant le départ.'
        : ''
  const changes = resident.mutations.length - plate.edits
  const difference = changes
    ? ' · ' + changes + ' mutation' + (changes > 1 ? 's' : '') + ' depuis'
    : ' · Apparences identiques'
  return `<section class="echo-plate">
    <strong>${icon('Gem')} Ambre du cycle ${plate.recorded}</strong>
    <small>${gone ? 'Départ au cycle ' + plate.departed : 'Résident dans la demeure'}${difference}</small>
    <div class="duo" role="group" aria-label="Apparence de l’écho">
      <button data-act="imprint:first" aria-pressed="${first}">Empreinte gravée</button>
      <button data-act="imprint:last" aria-pressed="${!first}">${gone ? 'Au départ' : 'Actuelle'}</button>
    </div>
    ${
      gone
        ? '<small>Le souvenir appartient à la lignée. L’écho commencera sa propre histoire.</small>'
        : warning
          ? '<small>' + warning + '</small>'
          : `<details><summary>Ouvrir la voie du départ</summary>
      <p>Le résident quittera définitivement la demeure. Sa cellule sera libre. L’ambre et sa lignée resteront dans les archives. Seul un écho pourra revenir.</p>
      ${btn('farewell:' + id, 'Confirmer le départ définitif', 'tool')}</details>`
    }
  </section>`
}
export function reliquary() {
  const { crypt: seal, entities, inventory } = g.state
  const used = new Set(
    Object.values(entities)
      .map((e) => e.echo_of)
      .filter(Boolean),
  )
  if (!seal) return candidates(used)
  const visible = g.registry.includes(seal.source)
  const error = visible ? blocked(seal.source, used) : 'Empreinte masquée · Vérifiez vos packs et filtres'
  const funded = Object.entries(g.catalog.crypt.ingredients).every(([id, n]) => inventory[id] >= n)
  const message =
    error ||
    (!funded
      ? 'Offrande incomplète'
      : seal.ready
        ? 'Le cercle du sanctuaire accueillera votre écho.'
        : 'Faites correspondre chaque anneau à son empreinte.')
  return `<div class="echo-heading"><strong>${visible ? title(seal.source) : 'Empreinte en veille'}</strong>
    <b>${countMatches(seal)} / 3</b></div>
    <div class="echo-caption"><span>Empreinte</span><span>Anneaux</span></div>
    ${seal.rings.map((_, i) => ringRow(seal, i)).join('')}
    <p class="echo-status" role="status">${message}</p>
    ${cost()}
    ${btn('restore', icon('Sparkles') + 'Restaurer l’écho', 'primary', !seal.ready || !!error || !funded)}
    <div class="duo">${btn('release-seal', 'Délier le sceau', 'tool')}${btn('close', icon('Eye') + 'Observer', 'tool')}</div>
    ${!error ? keepsake(seal) : ''}
    <small>En observation, touchez un anneau pour le tourner. Vous pouvez délier le sceau sans frais.</small>`
}
