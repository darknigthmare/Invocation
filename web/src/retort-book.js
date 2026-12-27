import { game as g } from './game.js'
import { btn, cap, ib, icon, options } from './ui.js'
import { canLoad, filled, handles, nextStep, pins, stations } from './retort-rules.js'

const name = (id) => cap(g.byId[id].name)
const short = (code, n) => n + (code.startsWith('LIQ-') ? ' ml' : ' %')
const stationIcons = { mixer: 'RotateCcw', resonator: 'Orbit', transmuter: 'Flame', assembler: 'Gem' }
export function casework() {
  return `<section class="vat-grid">
    <div class="vat-left">
      <nav id="vat-rail" aria-label="Les quatre machines"></nav>
      <div id="vat-frame">
        <div class="vat-cam">${ib('photo', 'Camera', 'Photographier le laboratoire · F8')}</div>
        <div id="vat-targets"></div>
        <output id="vat-bubble" hidden></output>
      </div>
      <div id="vat-caption" role="status"></div>
    </div>
    <div id="vat-book"><div id="vat-sheet"></div><div id="vat-end"></div></div>
  </section>`
}
export function nav(v) {
  const active = g.state.workbench?.active || {}
  return Object.entries(stations)
    .map(
      ([id, label]) =>
        `<button data-act="vat-station:${id}" aria-label="${label}${active[id] ? ', charge en cours' : ''}" title="${label}" data-loaded="${!!active[id]}" aria-pressed="${v.station === id}">
    ${icon(stationIcons[id])}<span>${label}${active[id] ? '<b aria-label="En cours"> ✦</b>' : ''}</span></button>`,
    )
    .join('')
}
function recipes(v) {
  const all = g.catalog.recipes.filter((r) => g.catalog.retort[r.id] && r.station === v.station)
  const products = g.state.workbench?.products || {}
  const count = all.filter((r) => products[r.id]).length
  const p = all.map((r) => [
    r.id,
    (products[r.id] ? '✓ ' : '') +
      g.byId[g.catalog.retort[r.id].output].name +
      (r.id.startsWith('ALC-') ? ' · ' + r.id : ''),
  ])
  return `<div class="vat-line"><span>${stations[v.station]}</span><span>${count} / ${all.length} recettes</span></div>
    ${
      v.phase === 'load'
        ? `<label class="vat-field"><span>Produit recherché</span>
      <select id="vat-select">${options(p, v.recipe)}</select></label>`
        : `<h3>${name(v.output)}</h3><span>Charge du cycle ${v.cycle}${v.recipe.startsWith('ALC-') ? ' · ' + v.recipe : ''}</span>`
    }`
}
function ingredients(v) {
  const reserve = v.phase === 'load'
  return v.inputs
    .map((k, i) => {
      const count = g.state.inventory[k] || 0
      const action =
        reserve && !count
          ? btn('shop:' + k, icon('Coins') + ' Marché', 'vat-buy')
          : reserve
            ? `<span>${count} en stock</span>`
            : `<b>${short(k, v.fill[i])}</b>`
      return `<div class="vat-dose"><i>${i ? 'II' : 'I'}</i><span>${name(k)}</span>${action}</div>`
    })
    .join('')
}
const at = (v, c) => {
  if (c.move === 'pour') return `${c.part ? 'II · ' : 'I · '}${name(v.inputs[c.part])}`
  if (c.move === 'draw') return 'Récepteur'
  if (c.move === 'join') return pins[c.part]
  if (c.move === 'tune') return ['Haut', 'Gauche', 'Droite'][c.part]
  if (c.move === 'stir') return 'Roue'
  if (c.move === 'release') return 'Soupape'
  return 'Soufflet'
}
export function measure(v, c) {
  const { move, amount: n, part } = c
  if (move === 'stir') return `${n < 0 ? '↶' : '↷'} ${Math.abs(n)}°`
  if (move === 'tune') return (n > 0 ? '+' : '') + n + ' cran' + (Math.abs(n) > 1 ? 's' : '')
  if (move === 'release') return 'Purger'
  if (move === 'pump') return n + ' / 100'
  if (move === 'draw') return short(v.output, n)
  if (move === 'join') return n + ' %'
  return short(v.inputs[part], n)
}
function lead(v, c) {
  const action = {
    load: 'Verrouiller la charge',
    stir: 'Brasser ' + (c.amount < 0 ? 'à gauche' : 'à droite'),
    tune: 'Aligner la fourche ' + ['haute', 'gauche', 'droite'][c.part],
    pump: 'Régler la pression',
    release: 'Purger la soupape',
    join: 'Insérer · ' + pins[c.part],
    pour: 'Verser ' + (c.part ? 'II' : 'I'),
    draw: 'Recueillir',
  }
  return action[c.move] + (['load', 'release', 'tune', 'join'].includes(c.move) ? '' : ' · ' + measure(v, c))
}
export function caption(v) {
  if (v.phase === 'load') return 'Un lot par machine. Les quatre peuvent rester chargées.'
  if (v.phase === 'pour' || v.phase === 'draw')
    return 'Tirez le robinet vers le bas ou touchez-le pour tout verser.'
  if (v.station === 'mixer')
    return v.gear[0] < 360 ? 'Tournez la roue dans le sens horaire.' : 'Inversez la rotation de la roue.'
  if (v.station === 'resonator')
    return 'Glissez une aiguille vers la droite ou la gauche. Visez les encoches dorées.'
  if (v.station === 'assembler') return 'Poussez la pièce indiquée vers le centre.'
  return handles(v)[0].move === 'release'
    ? 'Tournez la soupape sous le cadran.'
    : 'Tirez le cadran vers le bas jusqu’au repère doré.'
}
function dispenser(v) {
  const c = handles(v)
  const source = v.phase === 'pour'
  return (
    c
      .map(({ amount, part }, i) => {
        const units = source ? v.inputs[part] : v.output
        const title = at(v, c[i])
        return `<div class="vat-process">
      <div class="vat-line"><strong>${title}</strong><b>${short(units, amount)} restants</b></div>
      <div class="vat-picks">
       ${[1, 10, 25].map((n) => btn(`vat-step:${i}.${n}`, short(units, n), '', amount < n)).join('')}
       ${btn('vat-control:' + i, 'Tout')}
      </div></div>`
      })
      .join('') +
    (source
      ? ''
      : v.output === 'LIQ-002'
        ? `<p>Chaque millilitre rejoint les Marées et le Creuset dès la sortie. Le flacon ouvert contient ${g.state.vials[v.output]} ml.</p>`
        : '<p>La réserve reçoit le produit quand le récepteur est plein.</p>')
  )
}
function work(v) {
  const [a, b] = v.gear
  if (v.station === 'mixer') {
    const left = a >= 360
    const sign = left ? -1 : 1
    return `<h4>${left ? 'Second tour · Gauche' : 'Premier tour · Droite'}</h4>
    <p>Un tour horaire, un autre en sens inverse. La roue s’arrête au trait de cuivre.</p>
    <div class="vat-line"><span>Angle parcouru</span><strong>${a % 360}° / 360°</strong></div>
    <div class="vat-picks">${[15, 45, 90, 180].map((n) => btn('vat-step:0.' + sign * n, n + '°', '', n > 360 - (a % 360))).join('')}</div>`
  }
  if (v.station === 'resonator') {
    return `<h4>Les trois fourches</h4>
    <p>La haute entraîne la gauche. La gauche entraîne la droite. La droite tourne seule.</p>
    ${handles(v)
      .map(
        (c, i) => `<div class="vat-fork"><span>${at(v, c)}</span>
      ${btn('vat-step:' + i + '.-1', icon('Minus'), '', false, 'Reculer · ' + at(v, c))}
      <b class="${!c.amount ? 'vat-good' : ''}">${v.gear[i]} / ${v.target[i]}${!c.amount ? ' ✓' : ''}</b>
      ${btn('vat-step:' + i + '.1', icon('Plus'), '', false, 'Avancer · ' + at(v, c))}
    </div>`,
      )
      .join('')}`
  }
  if (v.station === 'assembler') {
    return `<h4>La clef à quatre agrafes</h4><p>Suivez les marques gravées sur les glissières. Commencez par la première pièce libre.</p>
    <ol class="vat-locks">${v.target.map((pin, i) => `<li class="${i === a ? 'vat-good' : ''}">${pin + 1} · ${pins[pin]}<b>${i === a ? b + ' %' : i < a ? '✓' : ''}</b></li>`).join('')}</ol>
    <div class="vat-picks">${[1, 10, 25, 50].map((n) => btn('vat-step:0.' + n, n + ' %', '', b + n > 100)).join('')}</div>`
  }
  const target = v.target[a]
  const lock = Math.abs(b - target) <= 3
  return `<h4>Pression · Passe ${a + 1} / 3</h4><p>La soupape se libère entre ${target - 3} et ${target + 3}. La bille dorée indique le centre de la zone.</p>
  <div class="vat-line"><label for="vat-dial">Pression</label><b id="vat-value" class="${lock ? 'vat-good' : ''}">${b} / 100</b></div>
  <input id="vat-dial" type="range" min="0" max="100" step="1" value="${b}" aria-label="Pression du soufflet">
  <div class="vat-picks">${[-5, -1, 1, 5].map((n) => btn('vat-step:' + Number(lock) + '.' + (b + n), (n > 0 ? '+' : '') + n, '', b + n < 0 || b + n > 100)).join('')}</div>`
}

function loading(v) {
  const f = g.state.flask
  const dose = f?.liquid === 'LIQ-001' && v.inputs.includes(f.liquid)
  const reason = !dose
    ? ''
    : f.dropped
      ? 'Ramassez la fiole dans la Verrière.'
      : !f.poured
        ? 'Versez une mesure à la Verrière pour amorcer le mélangeur.'
        : `${f.poured} ml déjà versés. Le siphon complète la dose avec le contenu de la fiole et la réserve.${f.lost ? ' Perte déjà constatée de ' + f.lost + ' ml.' : ''}`
  return `${
    dose
      ? `<article class="vat-siphon"><b>Fiole de la Verrière</b><p>${reason}</p>
    ${btn('vat-siphon', 'Brancher le siphon', 'tool', !canLoad(v, g.state, true))}</article>`
      : ''
  }
    <p>Une unité par entrée. Le chargement la met à part. Vous pouvez la restituer tant que le soutirage n’a pas commencé.</p>`
}
export function leaf(v, confirm) {
  const c = nextStep(v)
  const notes = {
    load: () => loading(v),
    pour: () => dispenser(v),
    work: () => work(v),
    draw: () => dispenser(v),
  }
  const steps = ['load', 'pour', 'work', 'draw']
  const step = steps.indexOf(v.phase)
  const returnable = step > 0 && !v.out
  const history = g.state.workbench?.products || {}
  const reservoir =
    v.phase === 'load'
      ? ''
      : `<div class="vat-line vat-fill">
    <span>${v.phase === 'draw' ? 'Récepteur' : 'Cuve'}</span><b>${v.phase === 'draw' ? short(v.output, v.out) : filled(v).toLocaleString('fr') + ' %'}</b></div>`
  const body = `${recipes(v)}
    <div class="vat-chain" aria-label="Progression">${['Charge', 'Dose', 'Geste', 'Sortie'].map((name, i) => `<span class="${i < step ? 'done' : ''}" ${i === step ? 'aria-current="step"' : ''}>${name}</span>`).join('')}</div>
    ${ingredients(v)}${reservoir}
    ${v.siphoned ? `<p>Siphon · ${v.siphoned} ml d’ichor prélevés à la Verrière.</p>` : ''}
    ${notes[v.phase]()}
    ${returnable ? btn('vat-return', confirm ? 'Confirmer la restitution' : 'Restituer la charge', 'tool') : ''}
    <div class="vat-line vat-count"><span>Produits réalisés</span><strong>${Object.keys(history).length} / ${Object.keys(g.catalog.retort).length}</strong></div>
    <details class="vat-help"><summary>Fonctionnement</summary>
      <p>Chaque machine garde sa propre charge, même si vous quittez le laboratoire. Touchez une pièce cerclée ou faites-la glisser pour régler une mesure. Relâchez pour enregistrer.</p>
      <p>Chaque graduation vaut un centième de dose. La cuve contient une ou deux doses. Une dose de produit sort par le robinet de devant. Le filtre retient l’excédent.</p>
      <p>Utilisez les commandes du registre pour régler chaque pièce. E exécute le geste indiqué en bas du registre. F2 ouvre les sauvegardes. F8 photographie les instruments.</p>
    </details>`
  const primary = btn(
    'vat-play',
    icon('FlaskConical') + lead(v, c),
    'tool primary',
    step === 0 && !canLoad(v, g.state),
  )
  return { body, primary }
}
