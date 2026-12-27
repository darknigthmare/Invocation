import { $, btn, cap, escape, icon, options } from './ui.js'
import { game as g } from './game.js'
import { bearingText, joinable } from './parallax-rules.js'

const number = (i) => String(i + 1).padStart(2, '0')
const action = (name, label, disabled = false, title = '') => btn('sky-' + name, label, '', disabled, title)
const primary = (name, label, disabled = false) => btn('sky-' + name, label, 'primary', disabled)
const select = (key, label, rows, selected) => `<label class="sky-pick">${label}
  <select id="sky-${key}">${options(rows, selected)}</select></label>`
const subtitle = (a, b) => `<div class="sky-kicker"><span>${a}</span><b>${b}</b></div>`

export function template() {
  return `<section class="night-grid">
    <div class="sky-view">
      <div id="sky-frame" aria-hidden="true"><i id="sky-ring" hidden></i></div>
      ${btn('photo', icon('Camera'), 'square sky-photo', false, 'Photographier la nef · F8')}
      <output id="sky-guide" aria-live="polite"></output>
    </div>
    <div class="sky-ledger">
      <div class="sky-tabs" aria-label="Le musée"></div>
      <section id="sky-book" tabindex="-1"></section>
      <div id="sky-foot"></div>
    </div>
  </section>`
}

function controls(data) {
  return ['Cap', 'Hauteur', 'Phase']
    .map((name, i) => {
      const value = data.wheels[i]
      const right = i === 1 ? 'Haut' : i === 2 ? 'Sens horaire' : 'Droite'
      const left = i === 1 ? 'Bas' : i === 2 ? 'Sens inverse' : 'Gauche'
      return `<div class="sky-control" data-aligned="${!data.needle[i]}">
      ${action('tick:' + 2 * i, i === 1 ? '↓' : i === 2 ? '↶' : '←', i === 1 && value === -3, name + ' · ' + left)}
      <div>${name} <b>${i === 0 ? String(value * 30).padStart(3, '0') + '°' : i === 1 ? (value > 0 ? '+' : '') + String(value) : value * 45 + '°'}</b>
      <small>${!data.needle[i] ? 'Aligné' : data.needle[i] < 0 ? (i === 1 ? 'Baisser' : i === 0 ? 'Gauche' : 'Reculer') : i === 1 ? 'Monter' : i === 0 ? 'Droite' : 'Avancer'}</small></div>
      ${action('tick:' + (2 * i + 1), i === 1 ? '↑' : i === 2 ? '↷' : '→', i === 1 && value === 3, name + ' · ' + right)}
    </div>`
    })
    .join('')
}

export function preview(reading) {
  const meter = $('#sky-meter')
  if (!meter) return
  meter.querySelector('b').textContent = reading.strength + ' %'
  meter.querySelector('i').style.width = reading.strength + '%'
  $('#sky-control').innerHTML = controls(reading)
}

function stamps(db, recipe) {
  const { signals } = g.catalog.observatory
  return `<div class="sky-slots" aria-label="Presses à empreintes">${[0, 1, 2]
    .map((j) => {
      const k = db.slate[j]
      return `<span data-ink="${k == null ? 'blank' : k === recipe[j] ? 'right' : 'wrong'}" aria-label="Presse ${j + 1} · ${k == null ? 'vide' : escape(signals[k].name)}">
      ${k == null ? ['I', 'II', 'III'][j] : number(k)}${k == null ? '' : k === recipe[j] ? ' ✓' : ' ×'}</span>`
    })
    .join('')}</div>`
}
export function page({ tab, db, item, family, roster, confirm, assisted }) {
  const { signals, visitors, ranks } = g.catalog.observatory
  $('.sky-tabs').innerHTML = ['Lunette', 'Vitrine', 'Visites']
    .map((label, i) => `<button data-act="sky-tab:${i}" aria-pressed="${i === tab}">${label}</button>`)
    .join('')
  const article = $('#sky-book'),
    foot = $('#sky-foot')
  const found = (k) => db.relics.includes(k)
  const label = (k) => number(k) + ' · ' + (found(k) ? signals[k].name : signals[k].clue)
  if (tab === 0) {
    const focus = db.focus,
      recorded = found(focus)
    const coupling = signals[focus].drift.some(Boolean)
    const unlocked = db.strength === 100
    article.innerHTML =
      subtitle('Signaux fixés', db.relics.length + ' / ' + signals.length) +
      select(
        'track',
        'Fréquence visée',
        signals.map((_, i) => [i, label(i) + (found(i) ? ' ✓' : '')]),
        focus,
      ) +
      `<div id="sky-meter"><span>Intensité</span><b></b><div><i></i></div></div>
        <div id="sky-control"></div>
        <p>Glissez du centre vers la lueur pour corriger le cap et la hauteur. Tournez ensuite le bord doré pour placer la phase en haut.</p>
        ${coupling ? '<p class="sky-note">Engrenages couplés · Le cap ou la hauteur déplacent aussi la phase.</p>' : ''}
        <button class="sky-hint" data-act="sky-guide" aria-pressed="${assisted}">Coup de pouce · ${assisted ? 'actif' : 'inactif'}</button>
        <small>Flèches · cap et hauteur<br>Page ↑ ou ↓ · phase<br>E · fixer le signal</small>`
    preview(db)
    if (recorded) {
      const another = signals.some((_, i) => !found(i))
      foot.innerHTML =
        primary('art:' + focus, 'Voir la relique') + (another ? action('next', 'Signal suivant') : '')
      return 'Déjà en vitrine · ' + signals[focus].name
    }
    foot.innerHTML = primary('capture', unlocked ? 'Fixer le signal' : 'Alignez les trois repères', !unlocked)
    return unlocked
      ? 'Signal net · Fixez la relique avec E'
      : assisted
        ? bearingText(db.needle)
        : 'Centrez la lueur puis alignez la phase'
  }
  if (tab === 1) {
    const presses = signals
      .map(
        (entry, i) =>
          `<button data-act="sky-art:${i}" aria-label="${escape(label(i))}" aria-pressed="${item === i}" data-found="${found(i)}">${number(i)} <i>${found(i) ? '✧' : '·'}</i></button>`,
      )
      .join('')
    const can = found(item)
    const users = Object.keys(visitors).filter((f) => g.available(f) && visitors[f].recipe.includes(item))
    article.innerHTML =
      subtitle('Nef des parallaxes', db.relics.length + ' / ' + signals.length) +
      `<h3>${escape(can ? signals[item].name : signals[item].clue)}</h3>
      <div class="sky-prints">${presses}</div>
      <blockquote>${escape(can ? db.diaries[item] : 'Une trace attend derrière la lunette.')}</blockquote>
      ${can && users.length ? '<h4>Visites liées</h4>' + users.map((f) => action('want:' + f, cap(g.byId[f].name), visitors[f].rank > db.rank)).join('') : ''}`
    foot.innerHTML = primary('target:' + item, can ? 'Retrouver sa fréquence' : 'Chercher ce signal')
    return can ? 'Glissez pour faire tourner la relique' : 'Repérez la fréquence à la lunette'
  }
  const v = visitors[family]
  const rankPicker = select(
    'rank',
    'Rareté maximale',
    ranks.map((r, j) => [j, r]),
    db.rank,
  )
  article.innerHTML =
    subtitle(
      'Visites accomplies',
      Object.keys(db.crossings).length + ' / ' + Object.keys(visitors).filter((f) => g.available(f)).length,
    ) + rankPicker
  if (!v) {
    article.innerHTML += '<p>Aucune fiche visible à cette rareté. Élargissez la sélection.</p>'
    foot.innerHTML = action('packs', 'Ouvrir les packs')
    return 'Ajustez la rareté ou les filtres'
  }
  const uid = db.crossings[family]
  const pearls = db.slate
  const cost = g.state.inventory['MIN-002'] || 0
  article.innerHTML +=
    select(
      'visitor',
      'Visiteur',
      roster.map((f) => [f, g.byId[f].name + (db.crossings[f] ? ' ✓' : '')]),
      family,
    ) +
    `<div class="sky-status"><strong>${cap(g.byId[family].name)}</strong>${escape(ranks[v.rank])} · ${uid ? 'Arrivé' : 'Aperçu'}</div>
    <blockquote>${escape(v.story)}</blockquote>
    <h4>Empreintes dans l’ordre</h4>
    <div class="sky-recipe">${v.recipe
      .map((k, j) => {
        const have = found(k),
          stamped = pearls.includes(k)
        const mark = have ? (stamped ? '✓' : '+') : '→'
        return action(
          (have ? 'stamp:' : 'target:') + k,
          `<i>${j + 1}</i><span>${escape(label(k))}</span><b>${mark}</b>`,
          have && (stamped || pearls.length >= 3 || !!uid),
          have
            ? (stamped ? 'Déjà imprimé · ' : 'Imprimer · ') + signals[k].name
            : 'Localiser · ' + signals[k].clue,
        )
      })
      .join('')}</div>
    ${uid ? '' : stamps(db, v.recipe)}
    <div class="sky-tools">${action('call', 'Appeler') + action('undo', 'Effacer', !pearls.length)}</div>
    <small>Les empreintes restent au musée. Chaque visite consomme un cristal abyssal. Stock · ${cost}</small>`
  if (uid) {
    foot.innerHTML = primary('select', 'Consulter le journal')
    return 'Cette visite est inscrite dans le registre'
  }
  const ready = joinable(db, v, family)
  const inkWrong = pearls.some((k, i) => v.recipe[i] !== k)
  const missing = v.recipe.find((k) => !found(k))
  if (inkWrong) {
    foot.innerHTML = primary('undo', 'Retirer la dernière empreinte')
    return 'Ordre incorrect · Les empreintes restent disponibles'
  }
  if (missing != null) {
    foot.innerHTML = primary('target:' + missing, 'Chercher le signal ' + number(missing))
    return 'Cherchez les signaux manquants à la lunette'
  }
  foot.innerHTML =
    primary(
      'cross',
      ready
        ? cost
          ? confirm
            ? 'Confirmer · 1 cristal'
            : 'Ouvrir le passage'
          : 'Un cristal est nécessaire'
        : 'Apposez les empreintes',
      !ready || !cost,
    ) + (confirm ? action('cancel', 'Annuler') : '')
  return confirm
    ? 'Une seule visite par fiche · 1 cristal'
    : ready
      ? 'Le passage est prêt'
      : 'Appuyez sur les reliques dans l’ordre indiqué'
}
