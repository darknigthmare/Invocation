import './field-guide.css'
import { selection } from './folio.js'
import { game as g } from './game.js'
import { btn, cap, cell, escape, field, icon, options, species } from './ui.js'
import { emblems, speciesMark, speciesForm } from './heraldry.js'
import { residentCaption } from './resident-voice.js'
import { ritualFamily } from './ritual-clock.js'

const colors = ['#f18d54', '#52d5ef', '#f2bf6e', '#e7a4ec', '#7cdcd0', '#d3c156']
const paths = [
  'M-6 -30L0 -47L6 -30M-3 -29L0 -38L3 -29',
  'M0 -46Q17 -34 0 -29Q-17 -34 0 -46ZM0 -40a3 3 0 1 1-.01 0',
  'M0 -47L7 -38L0 -29L-7 -38ZM0 -41L2 -38L0 -35L-2 -38Z',
  'M-8 -31Q0 -53 8 -31M-5 -29Q0 -43 5 -29M0 -45v-5',
  'M-9 -37L0 -46L9 -37M-7 -32L0 -39L7 -32M0 -33v5',
  'M0 -48L2 -40L9 -38L2 -36L0 -29L-2 -36L-9 -38L-2 -40Z',
]
const schools = {
  infernal: 'Infernale',
  spectral: 'Spectrale',
  cosmic: 'Cosmique',
  organic: 'Organique',
  mechanical: 'Mécanique',
  kawaii: 'Kawaii adulte',
  chibi: 'Chibi',
  joke: 'Joke',
}
const approach = {
  biped: 'Surveillez les épaules et le retour des pieds au sol. L’enclos physique convient aux bipèdes.',
  quadruped: 'Laissez de la place au train arrière. Observez les paires de pattes en mouvement.',
  flying: 'Préparez une volière avant le transfert. Le portrait permet d’examiner les membranes.',
  floating: 'La chambre spectrale est équipée pour ces apparitions. Observez le balancement du voile.',
  arachnid: 'Les appuis se répartissent autour du corps. Vérifiez la largeur de la cellule.',
  serpentine: 'Une vague parcourt le corps jusqu’à la queue. Examinez le profil dans le studio.',
  amorphous:
    'Observez la surface et ses pulsations au repos. Vérifiez le climat de la cellule avant le transfert.',
  articulated_object:
    'Observez les pivots, le métal et les reflets. Vérifiez l’alimentation avant le transfert.',
}
export function folio() {
  const current = selection(g.catalog, g.active, g.rig, g.form, g.state?.masked_families)
  const { row } = current
  if (!row) return current
  const key = row.id,
    rig = g.rig[key]
  const ids = g.visibleIds.filter((uid) => g.state.entities[uid].genome.family === key)
  const sample = ids.length
    ? g.state.entities[ids[0]]
    : { genome: { rig, family: key, seed: '42' }, anatomy: {} }
  return { ...current, rig, ids, sample }
}
function crest(key) {
  const special = [...emblems.keys()].indexOf(key)
  const mark = speciesMark(key)
  const ink = mark ? '#' + mark.color.toString(16).padStart(6, '0') : colors[special]
  const n = mark?.count ?? [6, 3, 8, 7, 5, 4][special]
  const motif = mark?.motif ?? special
  const rotate = ((mark?.phase ?? 0) * 180) / Math.PI
  return `<svg viewBox="-61 -61 122 122" class="house-emblem" aria-hidden="true" style="color:${ink}">
    <g fill="none" stroke="currentColor">
      <circle r="57" stroke-dasharray=".8 3.18" stroke-width="2.8"/><circle r="53" stroke-width=".6"/>
      <circle r="25" stroke-width=".8"/><circle r="21.4" stroke-dasharray="2 2.8"/>
      ${Array.from({ length: n }, (_, i) => `<g transform="rotate(${rotate + (i * 360) / n})"><path d="${paths[motif]}" stroke-width="1.25"/><path d="M0 -53 L0 -47 M0 -22 L0 -15" /></g>`).join('')}
      <path d="M0 -16L5 -6L16 0L5 6L0 16L-5 6L-16 0L-5 -6ZM0 -10L8 0L0 10L-8 0Z" fill="currentColor" fill-rule="evenodd"/>
      <circle r="3" fill="currentColor"/>
    </g></svg>`
}
export function fieldGuide(playing, available) {
  const { rows, index, row, rig, ids, sample, counts, resource, ingredient, total } = folio()
  if (!row)
    return '<p>Les fiches sont toutes masquées.</p>' + btn('show-packs', 'Gérer la collection', 'primary')
  const key = row.id,
    mark = speciesMark(key),
    form = speciesForm(key)
  const next = (step) => rows[(index + step + rows.length) % rows.length].id
  const live = playing && ids.length
  const rooms = playing ? available(rig) : []
  const { family } = row
  return `<section class="folio">
    ${field('Ressource récoltée', 'yieldId', options([['', 'Toutes · ' + total], ...[...counts].map(([id, count]) => [id, g.byId[id].name + ' · ' + count]).sort((a, b) => a[1].localeCompare(b[1], 'fr'))], resource))}
    ${field(
      'Archétypes des packs actifs',
      'folio',
      options(
        rows.map((r) => [r.id, r.id + ' · ' + r.name]),
        key,
      ),
    )}
    <div class="folio-card" aria-live="polite" aria-atomic="true">
    <div class="folio-top"><span>${escape(family)} · ${key}</span><span>${index + 1} / ${rows.length}</span></div>
    ${crest(key)}
    <h3>${cap(row.name)}</h3>
    <p>${species[rig]} · ${mark ? mark.label + ' × ' + mark.count : emblems.get(key)}</p>
    <p class="house-yield">${cap(g.byId[ingredient].name)}</p>
    <div class="folio-switch">${btn('folio:' + next(-1), icon('ChevronLeft'), 'square', false, 'Fiche précédente')}
    <small>Signature · ${schools[ritualFamily({ genome: sample.genome })]}</small>
    ${btn('folio:' + next(1), icon('ChevronRight'), 'square', false, 'Fiche suivante')}</div>
    </div>
    <small class="folio-help">Balayez le blason · LB / RB pour feuilleter · LT / RT pour filtrer</small>
    ${form ? `<p>${form.label} · ${form.pairs} paires · ${form.beat > 1.05 ? 'Rythme vif' : form.beat < 0.93 ? 'Rythme lent' : 'Rythme régulier'}</p>` : ''}
    <p>${approach[rig]}</p>
    ${playing ? `<p>${ids.length} dans la demeure · ${rooms.length ? 'Libre · ' + cell(rooms[0]) : 'Prévoir une cellule alimentée'}</p>` : ''}
    ${btn('cab-enter', icon('Camera') + 'Portrait en 3D', 'tool')}
    ${btn('hear-resident', icon('Volume2') + (live ? 'Écouter le résident' : 'Écouter un exemple'), 'tool')}
    <small aria-live="polite" id="call-name">${residentCaption(sample, 'greet')}</small>
    ${playing ? btn('target:' + key, icon('Orbit') + 'Préparer le rituel', 'primary') : ''}
    ${live ? btn('family:' + ids[0], icon('Network') + 'Voir la lignée', 'tool') : ''}
    ${playing ? btn('mask-family:' + key, icon('Lock') + 'Masquer cette fiche', 'tool') : ''}
    <small>Le blason synthétise la signature de l’archétype. Les individus conservent leurs propres variantes.</small></section>`
}
