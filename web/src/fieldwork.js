import './fieldwork.css'
import { game as g } from './game.js'
import { $, btn, icon, escape } from './ui.js'
import { guide, motifName, recognise, traceAdvice } from './tide-rules.js'
import { sample } from './astral.js'
import {
  capacity,
  decode,
  encode,
  inputs,
  scenarios,
  sealSample,
  signs,
  startRun,
  tally,
} from './observations.js'

const slot = 'abyssarium.1.essais'
const inputNames = {
  all: 'Tous les gestes libres',
  keyboard: 'Clavier',
  mouse: 'Souris',
  pen: 'Stylet',
  touch: 'Tactile',
  guide: 'Modèles guidés',
}
const tool = (key, text, glyph, accent = false, disabled = false) =>
  btn('lab-' + key, icon(glyph) + text, accent ? 'primary' : 'tool', disabled)
const section = (title, body) => '<div class="lab-page"><h3>' + title + '</h3>' + body + '</div>'
const sub = (text) => '<p class="lab-copy">' + text + '</p>'
const items = (n, one, many) => n + ' ' + (n > 1 ? many : one)
const row = (text) => '<div class="lab-row">' + text + '</div>'
const chip = (label, value) => '<div><small>' + label + '</small><strong>' + value + '</strong></div>'
const badges = (list) =>
  '<div class="lab-badges">' + list.map(([label, value]) => chip(label, value)).join('') + '</div>'
const paths = [
  ['draw', 'Tracés', 'Waves'],
  ['shift', 'Relèves', 'Shield'],
  ['prism', 'Prisme', 'Sun'],
  ['results', 'Bilan', 'ScrollText'],
]
function emptyInk(expected = 'ring') {
  return { expected, path: [], input: null, x: 500, y: 500, pen: false }
}
let which = 'draw',
  index = 0,
  ink = emptyInk(),
  filter = 'all',
  source = 'play',
  error = '',
  message = '',
  erase = false
const records = () => decode(localStorage.getItem(slot) ?? encode([]))
function save(row) {
  const all = records()
  if (all.length >= capacity) throw Error('Carnet plein. Exportez vos essais avant de vider le carnet.')
  const origin = $('#lab-proof').checked ? 'check' : 'play'
  if (row.type === 'shift') row = { ...row, firstPlay: $('#lab-first').checked }
  localStorage.setItem(slot, encode([...all, { ...row, origin }]))
  source = origin
  filter = 'all'
  message = 'Résultat conservé sur cet appareil.'
}
export function enterBook() {
  error = message = ''
  erase = false
  ink = emptyInk()
  which = g.exercise ? 'run' : 'draw'
}
const consent = (first = false) => `
  <div class="lab-disclosure">
   ${first ? '<label><input id="lab-first" type="checkbox">C’était ma première partie.</label>' : ''}
   <label><input id="lab-proof" type="checkbox">Contrôle technique à compter séparément</label>
   <small>Enregistrement local sur demande. Aucune identité ni sauvegarde de jeu dans le carnet.</small>
  </div>`

function drawing() {
  const caption = motifName(ink.expected)
  const examples = signs
    .map(
      (sign, i) => `<button data-act="lab-motif:${i}" aria-pressed="${sign === ink.expected}">
    <svg viewBox="0 0 1000 1000" aria-hidden="true"><polyline points="${guide(sign).join(' ')}"/></svg>${motifName(sign)}
   </button>`,
    )
    .join('')
  return section(
    'Les trois sillages',
    `<div class="lab-split">
  <div class="lab-test">
  <div class="lab-examples">${examples}</div>
  <svg class="lab-pad" viewBox="0 0 1000 1000" role="application" aria-label="Dessiner un ${caption}. Flèches pour déplacer la plume, espace pour la poser ou la lever." tabindex="0">
    <g class="lab-grid"><circle r="450" cx="500" cy="500"/><circle r="310" cx="500" cy="500"/>
    <path d="M500,35V965M35,500H965M180,180L820,820M820,180L180,820"/></g>
    <circle class="lab-start" r="20" visibility="hidden"/>
    <polyline/><circle class="lab-cursor" r="13" cx="500" cy="500" visibility="hidden"/>
  </svg>
  </div>
  <div>
   <small>Motif demandé</small><h4>${caption}</h4>
   ${sub('Choisissez le motif avant de dessiner. Fermez le trait au point doré.')}
   <div role="status" class="lab-read"><b></b><span></span></div>
   ${row(tool('reset', 'Effacer', 'RotateCcw') + tool('guide', 'Modèle', 'Sparkles'))}
   <details><summary>Clavier et données conservées</summary>
   ${sub('Dans le disque, les flèches déplacent la plume. Espace la baisse ou la lève. Maintenez Maj pour un pas plus fin. Un modèle est toujours compté à part.')}
   ${sub('Le carnet retient le motif demandé, le résultat, le type de commande et les points dans le disque. Chaque trait est limité à 256 points. Fermer sans conserver oublie ce dessin.')}
   </details>
   ${consent()}
   ${tool('store', 'Conserver ce dessin', 'Save', true, !ink.path.length)}
  </div></div>`,
  )
}
function paint() {
  const svg = $('.lab-pad')
  if (!svg) return
  const path = ink.path
  const name = recognise(path)
  svg.querySelector('polyline').setAttribute('points', path.join(' '))
  svg.classList.toggle('lab-ok', !!name)
  const origin = svg.querySelector('.lab-start')
  origin.setAttribute('visibility', path.length ? 'visible' : 'hidden')
  if (path.length) origin.setAttribute('transform', 'translate(' + path[0].join(' ') + ')')
  const cursor = svg.querySelector('.lab-cursor')
  cursor.setAttribute('visibility', ink.input === 'keyboard' ? 'visible' : 'hidden')
  cursor.setAttribute('cx', ink.x)
  cursor.setAttribute('cy', ink.y)
  const device = ink.input ? inputNames[ink.input] + ' · ' : ''
  const label = name ? motifName(name) + (name === ink.expected ? ' reconnu' : ' lu') : 'En attente'
  const caption = name ? '' : traceAdvice(path)
  const status = $('.lab-read b')
  const help = $('.lab-read span')
  if (status.textContent !== device + label) status.textContent = device + label
  if (help.textContent !== caption) help.textContent = caption
  $('[data-act=lab-store]').disabled = !path.length
}
export function bindBook() {
  const pad = $('.lab-pad')
  if (!pad) return
  let pointer = null
  const clamp = (n) => Math.min(1000, Math.max(0, Math.round(n)))
  function add(e) {
    if (pointer !== e.pointerId) return
    const b = pad.getBoundingClientRect()
    const n = ink.path.length
    sample(
      ink.path,
      [clamp((1000 * (e.clientX - b.x)) / b.width), clamp((1000 * (e.clientY - b.y)) / b.height)],
      256,
    )
    if (n !== ink.path.length) paint()
  }
  pad.onpointerdown = (e) => {
    if (pointer != null || e.button !== 0) return
    pointer = e.pointerId
    pad.setPointerCapture(pointer)
    ink = emptyInk(ink.expected)
    ink.input = inputs.includes(e.pointerType) ? e.pointerType : 'mouse'
    add(e)
  }
  pad.onpointermove = add
  pad.onpointerup =
    pad.onpointercancel =
    pad.onlostpointercapture =
      (e) => {
        if (e.type === 'pointerup') add(e)
        if (e.pointerId === pointer) pointer = null
      }
  pad.onkeydown = (e) => {
    if (pointer != null || !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code))
      return
    e.preventDefault()
    e.stopPropagation()
    if (ink.input !== 'keyboard') ink = emptyInk(ink.expected)
    ink.input = 'keyboard'
    if (e.code === 'Space' && !e.repeat) ink.pen = !ink.pen
    const step = e.shiftKey ? 12 : 50
    ink.x = clamp(ink.x + step * ((e.code === 'ArrowRight') - (e.code === 'ArrowLeft')))
    ink.y = clamp(ink.y + step * ((e.code === 'ArrowDown') - (e.code === 'ArrowUp')))
    if (ink.pen) sample(ink.path, [ink.x, ink.y], 256)
    paint()
  }
  paint()
}
const scenarioName = (r) =>
  r.count + ' failles · ' + (r.outage ? 'panne' : 'courant') + ' · ' + (r.scarce ? '1 cristal' : '3 cristaux')
function experiment(playing) {
  const shift = which === 'shift'
  const note = shift
    ? 'Coordonnez les deux assistants, refermez les failles de départ et réclamez la prime de veilleur.'
    : 'Faites éclore les chrysalides des nids I et III. Elles ont besoin de deux orientations différentes au départ.'
  const metrics = shift
    ? 'Le carnet mesure le premier ordre en heures de jeu, les vitres brisées, le recours aux aides et la réussite.'
    : 'Le carnet relève les rotations, les heures de lumière, les changements de nid et les éclosions.'
  const presets = shift
    ? `<div class="lab-presets">${scenarios.map((r, i) => `<button data-act="lab-plan:${i}" aria-pressed="${i === index}"><b>${i + 1}</b><span>${scenarioName(r)}</span></button>`).join('')}</div>`
    : `<div class="lab-duet"><span>${icon('Moon')} I · Lune</span>${icon('Aperture')}<span>${icon('Sun')} III · Soleil</span></div>`
  return section(
    shift ? 'Une relève à votre mesure' : 'Deux nids, un seul prisme',
    sub(note) +
      presets +
      sub(
        metrics +
          ' Les ouvertures d’Aide, de Ma garde et du conseil du prisme avant la réussite sont signalées.',
      ) +
      sub(
        'Partie temporaire sans sauvegarde. F2 ou Pause ouvre le relevé. Conservez-le si vous le souhaitez avant de quitter. Une actualisation abandonne cet essai.',
      ) +
      (playing
        ? sub('Revenez au menu principal pour démarrer une partie temporaire.') +
          btn('home', 'Retour au menu', 'tool')
        : tool(
            'start',
            shift ? 'Essayer la relève ' + (index + 1) : 'Entrer dans la volière',
            'ArrowRight',
            true,
          )),
  )
}
function report() {
  const r = g.exercise
  const shift = r.type === 'shift'
  const common = [
    ['Durée', r.hours + ' h'],
    ['Aide consultée', r.help ? 'Oui' : 'Non'],
    ['Objectif', r.done ? 'Atteint' : 'En cours'],
  ]
  const values = shift
    ? [
        ['Premier ordre', r.first == null ? '—' : 'H + ' + r.first],
        ['Ordres', r.orders],
        ['Vitres brisées', r.broken],
      ]
    : [
        ['Rotations', r.turns],
        ['Alternances', r.switches],
        ['Éclosions', r.hatches.length + ' / 2'],
      ]
  const stamps = shift
    ? sub(scenarioName(scenarios[r.index]))
    : r.lights.length
      ? sub(
          r.lights
            .map((l) => 'H + ' + l.hour + ' · ' + l.nests.map((j) => (j ? 'III' : 'I')).join(' et '))
            .join('  /  '),
        )
      : sub('Les deux premiers éclats restent à recevoir.')
  return section(
    shift ? 'Relevé de la garde' : 'Relevé du prisme',
    stamps +
      badges([...values, ...common]) +
      consent(shift) +
      tool('accept', 'Conserver et terminer', 'Save', true) +
      row(btn('close', 'Reprendre', 'tool') + tool('leave', 'Quitter sans garder', 'X')),
  )
}
function table(label, heads, cells) {
  return `<div class="lab-scroll"><table aria-label="${label}"><thead><tr>${heads.map((s) => '<th scope="col">' + s + '</th>').join('')}</tr></thead>
  <tbody>${cells
    .map(
      (r) =>
        '<tr><th scope="row">' +
        r[0] +
        '</th>' +
        r
          .slice(1)
          .map((k) => '<td>' + k + '</td>')
          .join('') +
        '</tr>',
    )
    .join('')}</tbody></table></div>`
}
function results() {
  let entries = []
  try {
    entries = records()
  } catch (e) {
    error = e.message
  }
  const rows = entries.filter((item) => item.origin === source)
  const { matrix, shifts, prism, guided, free } = tally(rows, filter)
  const first = tally(rows.filter((x) => x.type === 'shift' && x.firstPlay)).shifts
  const mean = (a) =>
    a.length
      ? 'H + ' +
        (a.reduce((x, y) => x + y, 0) / a.length).toLocaleString('fr-FR', { maximumFractionDigits: 1 })
      : '—'
  const keys = [...signs, 'reject']
  const overview = table(
    'Confusions entre motifs',
    ['Demandé', ...signs.map(motifName), 'Refus'],
    signs.map((s) => [motifName(s), ...keys.map((k) => matrix[s][k])]),
  )
  const nights = table(
    'Huit relèves',
    ['Relève', 'Essais', 'Ordre moyen', 'Vitres', 'Réussites', '1re sans aide'],
    shifts.map((r, i) => [
      String(i + 1),
      r.n,
      mean(r.orders),
      r.broken,
      r.completed,
      first[i].alone + ' / ' + first[i].n,
    ]),
  )
  const selector = (id, options, value) =>
    '<div class="lab-choice">' +
    options
      .map(
        ([key, label]) =>
          `<button data-act="lab-${id}:${key}" aria-pressed="${value === key}">${label}</button>`,
      )
      .join('') +
    '</div>'
  const actions = erase
    ? row(tool('cancel', 'Annuler', 'RotateCcw') + tool('erase', 'Tout effacer', 'X', true))
    : row(
        tool('export', 'Exporter en JSON', 'Save', true, !entries.length) +
          tool('clear', 'Vider le carnet', 'X', false, !entries.length && !error),
      )
  return section(
    'Résultats sur cet appareil',
    selector(
      'source',
      [
        ['play', 'Parties déclarées'],
        ['check', 'Contrôles techniques'],
      ],
      source,
    ) +
      sub(
        items(rows.length, 'résultat', 'résultats') +
          ' dans cette catégorie. Le fichier contient les deux catégories, les relevés et les tracés bruts. ' +
          entries.length +
          ' / ' +
          capacity +
          ' entrées locales.',
      ) +
      '<h4>Tracés</h4>' +
      sub(
        'Lecture par colonne · ' +
          items(free, 'geste libre', 'gestes libres') +
          ' et ' +
          items(guided, 'modèle', 'modèles') +
          '.',
      ) +
      selector(
        'input',
        ['all', ...inputs].map((k) => [k, inputNames[k]]),
        filter,
      ) +
      overview +
      '<h4>Relèves</h4>' +
      nights +
      sub(
        'La dernière colonne compte les réussites sans aide parmi les premières parties déclarées. Une tentative sans ordre ne contribue pas au délai moyen.',
      ) +
      '<h4>Prisme · ' +
      items(prism.n, 'essai', 'essais') +
      '</h4>' +
      badges([
        ['Rotations', prism.turns],
        ['Alternances', prism.switches],
        ['Éclosions', prism.hatches],
        ['Duos éclos', prism.complete],
      ]) +
      (erase
        ? sub(
            'Cette action supprime les relevés et dessins des deux catégories. Les sauvegardes du jeu restent intactes.',
          )
        : '') +
      actions,
  )
}
export function laboratory(playing) {
  let body = g.exercise
    ? report()
    : which === 'draw'
      ? drawing()
      : which === 'results'
        ? results()
        : experiment(playing)
  return `<div class="lab">
  ${g.exercise ? '' : '<div class="lab-tabs">' + paths.map(([id, text, glyph]) => `<button data-act="lab-page:${id}" aria-pressed="${which === id}">${icon(glyph)}${text}</button>`).join('') + '</div>'}
  ${error || message ? '<p role="status" class="lab-info">' + escape(error || message) + '</p>' : ''}${body}</div>`
}
function download() {
  const data = encode(records())
  const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }))
  const a = document.createElement('a')
  a.download = 'Abyssarium-essais.json'
  a.href = url
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
export async function labAction(key, id, { playing, redraw, play, home }) {
  message = error = ''
  try {
    if (key === 'lab-accept' || key === 'lab-leave') {
      if (!g.exercise) return
      if (key === 'lab-accept') save(g.exercise)
      await home(key === 'lab-accept')
      return
    }
    if (g.exercise) return
    if (key === 'lab-start') {
      if (playing) return
      const trial = startRun(which === 'prism' ? 'prism' : index)
      await play(trial, scenarios[index])
      return
    }
    if (key === 'lab-page') {
      which = id
      erase = false
      ink = emptyInk()
    }
    if (key === 'lab-motif') ink = emptyInk(signs[Number(id)])
    if (key === 'lab-plan') index = Number(id)
    if (key === 'lab-reset') ink = emptyInk(ink.expected)
    if (key === 'lab-guide') ink = { ...emptyInk(ink.expected), input: 'guide', path: guide(ink.expected) }
    if (key === 'lab-store') {
      save(sealSample(ink.expected, ink.input, ink.path))
      ink = emptyInk(ink.expected)
    }
    if (key === 'lab-input') filter = id
    if (key === 'lab-source') source = id
    if (key === 'lab-export') return download()
    if (key === 'lab-clear') erase = true
    if (key === 'lab-cancel') erase = false
    if (key === 'lab-erase' && erase) {
      localStorage.removeItem(slot)
      erase = false
      message = 'Carnet vidé.'
    }
  } catch (e) {
    error =
      e.name === 'QuotaExceededError' ? 'Stockage plein. Exportez votre carnet avant de le vider.' : e.message
  }
  redraw(key !== 'lab-page' && key !== 'lab-store')
}

export function showResults() {
  which = 'results'
}
