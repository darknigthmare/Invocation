import { game as g } from './game.js'
import { $, btn, cap, icon, options, species } from './ui.js'
import { values, spots, directions, holder, instruction, shell } from './turbine-rules.js'

const primary = (k, title, blocked = false) => btn('dynamo-' + k, title, 'primary', blocked)
const action = (k, title, disabled = false, hint = '') => btn('dynamo-' + k, title, '', disabled, hint)
const label = (id) => cap(g.byId[id].name)
const suffix = (n, singular, plural = singular + 's') => n + ' ' + (n === 1 ? singular : plural)
const glyphs = ['↑', '→', '↓', '←']
export function template() {
  return `<section class="coil-grid">
   <div class="coil-view">
    <div id="coil-frame" aria-hidden="true"><div id="coil-pins"></div></div>
    ${btn('photo', icon('Camera'), 'square coil-photo', false, 'Photographier la forge · F8')}
    <output id="coil-guide" aria-live="polite"></output>
   </div>
   <div class="coil-ledger">
     <div id="coil-pages"></div>
     <section id="coil-book" tabindex="-1"></section>
     <div id="coil-foot"></div>
   </div>
  </section>`
}
const switcher = (name, selected, rows, title) => `<label class="coil-field">${title}
    <select id="coil-${name}">${options(rows, selected)}</select></label>`
function readings(spec, db, plan, selected, assist) {
  const b = db.board
  const p = holder(b, selected, plan)
  const seat = b.seats.indexOf(selected)
  const circuit = plan.order
    .map((part, j) => {
      const dest = plan.path[j]
      const short = assist ? glyphs[plan.inlets[j]] : ''
      return `<span data-hot="${j < db.links}">${dest + 1} ${short}</span>`
    })
    .join('')
  const keys = values
    .map((k) => {
      const location = b.seats.indexOf(k)
      const linked = plan.order.indexOf(k) < db.links
      const detail = location < 0 ? 'Réserve' : 'Logement ' + (location + 1)
      return `<button data-act="dynamo-pick:${k}" aria-pressed="${selected === k}" style="--metal:${shell[k]}">
        <b>${spec.parts[k]} ${linked ? '✓' : ''}</b>
        <span>${detail} · ${glyphs[b.turns[k]]}</span>
      </button>`
    })
    .join('')
  const targets = values
    .map((k) => {
      const part = b.seats[k]
      const title = spots[k] + ' · ' + (part === null ? 'Vide' : spec.parts[part])
      return `<button data-act="dynamo-fit:${k}" title="${title}" aria-label="Placer en ${k + 1} · ${title}" ${part === selected ? 'disabled' : ''} data-target="${assist && k === p.seat}">
       ${k + 1}
    </button>`
    })
    .join('')
  return `<div class="coil-flow"><span>Courant · ${db.links} / 4</span><div>${circuit}</div></div>
    <div class="coil-group">${keys}</div>
    <div class="coil-turn">
      ${action('turn:-1', '↶', false, 'Tourner à gauche')}
      <span>${spec.parts[selected]}<small>Entrée · ${directions[b.turns[selected]]}</small></span>
      ${action('turn:1', '↷', false, 'Tourner à droite')}
    </div>
    <h4>Placer dans un logement</h4>
    <div class="coil-fit">${targets}</div>
    <div class="coil-extra">${action('lift', 'Retirer', seat === -1)}
    <button data-act="dynamo-guide" aria-pressed="${assist}">Guide · ${assist ? 'actif' : 'inactif'}</button></div>
    <p>Glissez les pièces au centre. Tournez leur bord doré pour orienter le chevron blanc vers la source de courant.</p>
    <small>1 à 4 · choix de la pièce<br>Flèches · tourner<br>Maj et 1 à 4 · placer<br>Retour arrière · retirer</small>`
}
function details(db, plan) {
  const { board } = db
  const { anatomy: a } = plan
  const brands = ['Stationnaire', 'Marche', 'Course']
  if (plan.rig === 'arachnid') brands.splice(0, 3, 'Guet', 'Traque', 'Surveillance')
  if (plan.rig === 'quadruped') brands.splice(0, 3, 'Veille', 'Garde', 'Assaut')
  const observed = Object.values(db.records).filter(
    (k) => k.family === board.family && k.motor === board.motor,
  )
  const counts = [
    ['Structure', species[plan.rig]],
    ['Configuration', brands[board.motor]],
    ['Appuis', a.legs ? suffix(a.legs, 'patte') : 'Lévitation'],
    ['Membres préhensiles', String(a.arms)],
    ['Optique', suffix(a.eyes, 'œil', 'yeux')],
    ['Gabarit', a.scale_percent + ' %'],
    ['Graine', plan.seed],
  ]
  return `<h3>${label(board.family)}</h3>
   <dl class="coil-record">${counts.map(([l, v]) => `<div><dt>${l}</dt><dd>${v}</dd></div>`).join('')}</dl>
   <div class="coil-extra">${action('call', 'Appeler')}${action('ledger', 'Journal', !observed.length)}</div>
   <small>${observed.length ? suffix(observed.length, 'exemplaire', 'exemplaires') + ' de ce modèle au registre' : 'Ce modèle reste à assembler.'}</small>`
}
function stock(spec, motor) {
  const s = g.state
  const bill = spec.fees[motor]
  return `<h4>Allumage · ${s.credits} crédits</h4>
     ${Object.keys(bill)
       .map((item) => {
         const held = s.inventory[item] || 0,
           price = g.catalog.market[item].price
         const ready = held >= bill[item]
         const ok = s.credits >= price && s.market_stock[item] > 0
         return `<div class="coil-stock">
         <span>${label(item)}<small>Réserve · ${held}</small></span>
         ${ready ? '<b>1 ✓</b>' : action('buy:' + item, ok ? 'Acheter · ' + price : s.market_stock[item] ? 'Prix · ' + price : 'Épuisé', !ok)}
        </div>`
       })
       .join('')}
     <small>Une unité de chaque ingrédient au moment de l’allumage.</small>`
}
export function page({ db, preview, plan, selected, confirm, replace, assist }) {
  const spec = g.catalog.armature
  const rows = Object.keys(spec.profiles).filter((f) => g.available(f))
  const { board: b } = db
  const title = preview ? 'Spécimen' : 'Montage'
  $('#coil-pages').innerHTML = ['Montage', 'Spécimen']
    .map(
      (t, i) =>
        `<button data-act="dynamo-view:${i}" aria-pressed="${t === title}" ${db.held ? 'disabled' : ''}>${t}</button>`,
    )
    .join('')
  const profiles = new Set(Object.values(db.records).map((r) => r.family + '/' + r.motor))
  const body = $('#coil-book'),
    foot = $('#coil-foot')
  const roster = rows.map((k) => [k, g.byId[k].name])
  const fuels = spec.fuel.map((k, j) => [j, g.byId[k].name + (profiles.has(b.family + '/' + j) ? ' ✓' : '')])
  const setup =
    `<div class="coil-kicker"><span>Plans réalisés</span><b>${profiles.size} / ${rows.length * 3}</b></div>` +
    switcher('family', b.family, roster, 'Plan du technicien') +
    switcher('motor', b.motor, fuels, 'Amorce')
  if (replace) {
    body.innerHTML = `<h3>${label(replace[0])}</h3>
      <p>Amorce · ${label(spec.fuel[replace[1]])}</p>
      <p>Les pièces du montage en cours retourneront sur les étagères. Aucun composant ne sera dépensé.</p>`
    foot.innerHTML = primary('accept', 'Changer de plan') + action('cancel', 'Garder le montage')
    return 'Le montage en cours sera démonté'
  }
  if (db.held) {
    body.innerHTML =
      '<h3>Montage en attente</h3><p>Une fiche masquée occupe le banc. Vous pouvez la rétablir dans les packs ou remplacer le montage sans frais.</p>'
    foot.innerHTML = primary('packs', 'Ouvrir les packs') + action('reset', 'Remplacer le montage')
    return 'Une fiche masquée attend sa réouverture'
  }
  body.innerHTML =
    setup + (preview ? details(db, plan) + stock(spec, b.motor) : readings(spec, db, plan, selected, assist))
  if (!preview) {
    foot.innerHTML = primary('view:1', db.links === 4 ? 'Vérifier l’assemblage' : 'Voir le spécimen')
    return instruction(b, plan, spec.parts, assist)
  }
  if (db.links !== 4) {
    foot.innerHTML = primary('view:0', 'Reprendre le montage')
    return 'Projection · Glissez pour faire tourner le spécimen'
  }
  const funded = Object.entries(spec.fees[b.motor]).every(([k, n]) => g.state.inventory[k] >= n)
  foot.innerHTML =
    primary(
      'ignite',
      !funded ? 'Réserve incomplète' : confirm ? 'Confirmer l’allumage' : 'Allumer le cœur',
      !funded,
    ) + (confirm ? action('cancel', 'Annuler') : '')
  return confirm
    ? '1 circuit maudit et 1 amorce seront consommés'
    : funded
      ? 'Circuit fermé · Le cœur est prêt'
      : 'Faites les achats dans la liste des composants'
}
