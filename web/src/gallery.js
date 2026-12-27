import './gallery.css'
import { demonstration } from './encounter.js'
import { confluenceHud } from './confluence.js'
import { game as g, settings, keyHint } from './game.js'
import { behavior } from './pages.js'
import { btn, ib, cap, cell, icon, meter, species } from './ui.js'
import { alertButton, mapButton, timeButton } from './estate.js'
import { shiftButton } from './garde.js'
import { wards, breachLabel } from './wards.js'

const emblems = ['Moon', 'Sun', 'Star', 'Eye', 'Flame', 'Waves']
const marks = ['I', 'II', 'III']
const residentName = ({ resident: e, occupied }) =>
  e ? cap(e.name || g.byId[e.genome.family].name) : occupied ? 'Résident masqué' : 'Cellule libre'
const action = (id, glyph, label) => btn(id, icon(glyph) + label, 'tool')
function responder(room) {
  const { wing, patrolQueue, patrolAssist } = g.state
  if (!wing.power || !wing.scout.enabled) return ''
  const index = patrolQueue.indexOf(room)
  return index === 0 ? 'Myr' : index === 1 && patrolAssist ? 'Éclat' : ''
}

// The same saved symbol restores the glass and its supporting material.
// A tick and a numeral distinguish completed stages without relying on colour.
function repairTrack(b) {
  if (!b.aggravated) return ''
  const parts = ['Socle', 'Bois', 'Arche']
  return `<div class="repair-track" aria-label="Restauration du châssis">${parts
    .map(
      (name, i) =>
        `<div class="${i < b.progress ? 'ready' : i === b.progress ? 'next' : ''}"><b>${i < b.progress ? icon('Check') : i + 1}</b>${name}</div>`,
    )
    .join('')}</div>`
}

const status = (slot) =>
  slot.breach
    ? breachLabel(slot.breach)
    : !slot.power
      ? 'Hors tension'
      : slot.resident
        ? behavior[slot.resident.behavior]
        : cell(slot.room)

const verdict = (start) => g.state.voices?.groups[start / 3]
function depositions(start) {
  const file = verdict(start)
  if (!file) return ''
  const { step, voices, last } = file
  const returning = voices.length === 2
  const symbols = g.catalog.breach.symbols
  const notes = voices.length ? voices : last.voices
  const rows = notes
    .map(({ room, uid, mark, cycle }, i) => {
      const e = g.visibleIds.includes(uid) && g.state.entities[uid]
      return `<div class="voice-row ${returning && i === 1 && step ? 'answered' : ''}">
       <span>${i + 1}</span><div><b>${e ? residentName({ resident: e }) : cell(room)}</b>
       <small>${e ? cell(room) + ' · ' : ''}Cycle ${cycle}</small></div>
       ${icon(emblems[mark])}<strong>${symbols[mark]}</strong></div>`
    })
    .join('')
  const keys = symbols
    .map((name, i) => btn('voice:' + i, icon(emblems[i]) + '<span>' + name + '</span>'))
    .join('')
  const title = returning ? 'La troisième voix' : voices.length ? 'Premier témoignage' : 'Silence retrouvé'
  return `<section class="veil-test voices">
    <h3>${icon('Drama')}${title}</h3>
    ${rows}
    ${
      returning
        ? `<p>Le son revient à rebours. Répondez par le signe du second témoin, puis par celui du premier.</p>
    <div role="status">Réponse · ${step} / 2</div>
    <div class="mark-pad">${keys}</div>`
        : '<small>' +
          (voices.length
            ? 'Une autre vitre brisée devant un résident de cette travée réveillerait le masque.'
            : 'Dernière réponse au cycle ' + last.cycle + ' · Apparitions apaisées ' + file.resolved) +
          '</small>'
    }
    </section>`
}

export function galleryHud() {
  if (g.form.walk) return confluenceHud()
  const { current, slots, start, names } = wards(g)
  const controls = slots
    .map((slot, i) => {
      if (!slot)
        return i === slots.findIndex((s) => !s)
          ? btn('expand', icon('Plus') + '<span>Bâtir<small>Nouvelle cellule</small></span>', 'ward-add')
          : ''
      const helper = responder(slot.room)
      return btn(
        'ward:' + slot.index,
        `<b>${marks[i]}</b><span>${residentName(slot)}<small>${helper ? helper + ' · ' + slot.breach.remaining + ' h' : status(slot)}</small></span>`,
        (current === slot ? 'chosen ' : '') + (slot.phase || (!slot.power ? 'open' : '')),
      )
    })
    .join('')
  const max = Math.ceil(names.length / 3)
  const page =
    max > 1
      ? `<div class="aisles">
    ${btn('aisle:-1', icon('ArrowLeft'), 'square', !start, 'Travée précédente')}
    <span>Travée ${1 + start / 3} / ${max}</span>
    ${btn('aisle:1', icon('ArrowRight'), 'square', start + 3 >= names.length, 'Travée suivante')}</div>`
      : ''
  return `<div class="upper"><div><div class="location">Galerie des Veilleurs</div>
    ${timeButton()}${alertButton()}
    ${shiftButton()}
    ${settings.hints && g.state.scenario === 'classic' ? '<div class="garden-tip">Touchez une cellule pour l’examiner</div>' : ''}
    ${page}
    ${verdict(start)?.voices.length === 2 ? btn('testimony', icon('Drama') + 'La troisième voix', 'voice-call') : ''}
    </div><div class="right">${btn('walk-enter', icon('Footprints') + 'Confluence', 'walk-link', !demonstration(g.state) && Object.keys(g.state.walkers || {}).length < 2, 'La Confluence · Rencontrer un résident')}${ib('sanctuary', 'House', 'Revenir au sanctuaire')}${mapButton()}${ib('photo', 'Camera', 'Photo sans interface')}${ib('open:pause', 'Menu', 'Pause')}</div></div>
    <div class="ward-nav">${btn('use', '<kbd>' + keyHint('KeyE') + '</kbd>' + (current.breach ? 'Intervenir' : 'Examiner') + ' · ' + marks[current.index % 3], 'prompt')}
    <div class="ward-rail">${controls}</div></div>`
}
function consolePanel(slot) {
  const b = slot.breach
  const { symbols, delay, contamination } = g.catalog.breach
  if (!b) {
    if (!slot.resident || !slot.power) return ''
    return `<section class="veil-test"><h3>Épreuve du seuil</h3>
      <p>Une faille s’ouvrira dans ${delay} h. Isolez-la avant l’ouverture pour éviter ${contamination} points de contamination au résident.</p>
      ${btn('breach', icon('Aperture') + 'Provoquer une faille', 'primary')}
      <small>${g.state.sealed ? 'Failles scellées · ' + g.state.sealed : 'Première fermeture · 40 crédits à réclamer avec C'}</small></section>`
  }
  const helper = responder(slot.room)
  const header = `<section class="veil-test ${b.phase}" data-phase="${b.phase}" data-progress="${b.progress}">
    <h3 role="status">${icon(b.phase === 'isolated' ? 'Shield' : 'Aperture')}${breachLabel(b)}</h3>${repairTrack(b)}`
  if (b.phase !== 'isolated')
    return (
      header +
      `<p>${
        b.phase === 'open'
          ? 'La vitre a cédé. Le bois a éclaté et la pierre est tombée. Isolez la faille, puis réparez le châssis avant de nettoyer.'
          : 'Une fois le délai écoulé, l’occupant gagnera ' +
            contamination +
            ' points de contamination. L’isolement immédiat le protège.'
      }</p>
      ${helper ? `<div class="ward-plan">${icon('Shield')}<span>${helper} interviendra au prochain passage de l’heure${helper === 'Éclat' ? ' pour un cristal abyssal' : ''}. Une isolation manuelle modifie cet ordre.</span></div>` : ''}
      ${btn('isolate', icon('Shield') + 'Isoler la faille', 'primary')}
      ${b.phase === 'warning' ? action('tick:1', 'Hourglass', 'Laisser passer 1 h') : ''}
      <small>Isolement manuel gratuit, même sans courant.</small></section>`
    )
  const target = b.target
    .map(
      (
        symbol,
        i,
      ) => `<div data-mark="${symbol}" class="${i < b.progress ? 'locked' : i === b.progress ? 'next' : ''}">
    ${icon(emblems[symbol])}<span>${symbols[symbol]}</span>${i < b.progress ? icon('Check') : '<b>' + (i + 1) + '</b>'}</div>`,
    )
    .join('')
  const keys = symbols
    .map((name, i) =>
      btn('mark:' + i, icon(emblems[i]) + '<span>' + name + '</span><kbd>' + (i + 1) + '</kbd>'),
    )
    .join('')
  return (
    header +
    `<p>${b.aggravated ? 'Chaque signe répare une section du verre et du châssis.' : 'Reproduisez les trois signes de gauche à droite.'} Une erreur ramène au premier signe.</p>
    <div class="sequence">${target}</div><div class="mark-pad">${keys}</div>
    <small>${b.aggravated ? `Vitre brisée · ${b.progress} / 3 sections restaurées.` : 'Isolement à temps. Le résident est protégé.'} La progression est sauvegardée.</small></section>`
  )
}
function auscultation(slot) {
  const b = slot.breach
  const bands = !b?.aggravated ? 3 : b.progress
  const status = ['Vitre brisée', 'Socle restauré', 'Montants restaurés', 'Vitre intacte'][bands]
  return `<section class="ward-listen">
    <div><i class="ward-glass" aria-hidden="true">${[2, 1, 0].map((i) => '<b class="' + (i < bands ? 'whole' : '') + '"></b>').join('')}</i>
        <span><strong>${status}</strong><small class="ward-reading" role="status">Résonance · ${bands} / 3 sections</small></span></div>
    <div class="duo">${action('ward-tap', 'Waves', 'Sonder')}${slot.resident ? action('ward-call', 'Volume2', 'Appeler') : ''}</div>
    </section>`
}
export function galleryPanel() {
  const { current: slot, names } = wards(g)
  const { room, index, uid, resident: e, power, occupied } = slot
  const prev = btn('ward:' + (index - 1), icon('ArrowLeft'), 'square', index === 0, 'Cellule précédente')
  const next = btn(
    'ward:' + (index + 1),
    icon('ArrowRight'),
    'square',
    index === names.length - 1,
    'Cellule suivante',
  )
  const entry = e
    ? `<div class="ward-resident"><h4>${residentName(slot)}</h4><small>${species[e.genome.rig]} · ${behavior[e.behavior]}</small></div>
    <div class="duo">${meter('Énergie', e.energy)}${meter('Contamination', e.contamination)}</div>`
    : '<p>' +
      (occupied
        ? 'Cette cellule reste occupée. Vérifiez le pack et le thème du résident.'
        : 'Cellule libre · ' + g.state.habitats[room].map((r) => species[r]).join(', ')) +
      '</p>'
  const help = e
    ? `<div class="duo">${action('ward-feed', 'Apple', 'Nourrir')}${action('ward-wash', 'Droplets', 'Nettoyer')}</div>
    ${action('whisper-ward', 'Feather', 'Salon des murmures')}
    ${action('rescue:' + uid, 'Heart', 'Soins et transfert')}`
    : occupied
      ? action('show-packs', 'BookOpen', 'Packs et filtres')
      : g.target
        ? action('rescue:' + g.target, 'Castle', 'Transférer un spécimen')
        : action('go:ritual', 'Orbit', 'Préparer un rituel')
  return `<div class="ward-head">${prev}<div><small>Travée ${Math.floor(index / 3) + 1} · ${marks[index % 3]} · ${power ? 'Sous tension' : 'Hors tension'}</small>
    <strong>${cell(room)}</strong></div>${next}</div>${entry}
    ${consolePanel(slot)}
    ${auscultation(slot)}
    ${depositions(index - (index % 3))}
    ${!power ? action('ward-power', 'Zap', 'Rétablir le courant') : ''}
    ${help}
    <div class="duo">${action('ward-room', 'Cog', 'Réglages')}${action('close', 'Eye', 'Observer')}</div>`
}
