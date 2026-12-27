import { game as g } from './game.js'
import { btn, cap, escape, ib, icon, options, species } from './ui.js'
import { allowed, amounts, audit, lastStone, problem, stones } from './rose-rules.js'

const marks = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII']
const signs = [
  'M12 1V6 M12 18V23 M1 12H6 M18 12H23 M5 12 A7 7 0 1 1 19 12 A7 7 0 1 1 5 12 M11 12H13',
  'M3 4L12 9 21 4 19 14 12 22 5 14Z M12 9V22',
  'M12 2 L5 13 6 18 12 22 18 18 19 13 Z M9 15 A3 3 0 1 0 15 15 A3 3 0 1 0 9 15',
  'M15 2L4 13 13 12 9 22 20 9 12 10 Z',
  'M9 6A3 3 0 1 1 15 6 A3 3 0 1 1 9 6 M12 9V22 M3 14L5 19 12 22 19 19 21 14 M7 11H17',
  'M12 2L3 12 12 22 21 12Z M2 12H22 M8 12A4 4 0 1 1 16 12 A4 4 0 1 1 8 12',
]
const rune = (i) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${signs[i]}"/></svg>`
const steps = { place: 'Placer', supply: 'Doser', trace: 'Relier', bind: 'Éveiller' }
const directions = ['Nord', 'Nord-est', 'Est', 'Sud-est', 'Sud', 'Sud-ouest', 'Ouest', 'Nord-ouest']
const affinity = ['Braise', 'Éther', 'Marée', 'Songe', 'Sève', 'Mue', 'Cuivre', 'Dédale']
const names = ['la source', 'le corps', 'la couleur', 'la taille', 'la stabilité', 'la fermeture']
const hints = [
  'La pointe de l’Origine attire les familles de sa dimension.',
  'La position de cette pierre détermine le corps. Déplacez-la vers un secteur ou tournez le pochoir.',
  'Le contenu de ce godet choisit la matière. La pointe et la dose changent la nuance.',
  'Éloignez la pierre du centre pour grandir. Une triple dose renforce cet effet.',
  'Une pointe accordée à l’heure de la demeure renforce la stabilité.',
  'Rejoignez le Sceau après les quatre pierres, puis revenez à l’Origine.',
]
const pick = (act, text, active, disabled = false, title = '') =>
  `<button data-act="${act}" aria-pressed="${active}" ${disabled ? 'disabled' : ''} ${title ? 'title="' + escape(title) + '"' : ''}>${text}</button>`
const heading = (label, value = '') =>
  `<div class="rose-caption"><h3>${label}</h3><span>${value}</span></div>`
const label = (i) => `${marks[i]} · ${stones[i]}`
const group = (html) => `<div class="rose-group">${html}</div>`
const note = (s) => `<p>${s}</p>`
const select = (key, text, optionsHtml) =>
  `<label class="rose-field">${text}<select data-rose="${key}">${optionsHtml}</select></label>`
const action = (act, text, disabled = false) => btn('rose-' + act, text, 'rose-primary', disabled)
const row = (text, n) => `<div class="rose-values"><span>${text}</span><b>${n}</b></div>`
const measures = (p) =>
  Object.entries(amounts(p))
    .map(([k, n]) => row(cap(g.byId[k].name), '× ' + n))
    .join('')
export function slab() {
  return `<section class="rose-desk">
    <div class="rose-floor">
      <div class="rose-actions">${ib('rose-flat', 'Eye', 'Changer l’angle de vue')}${ib('photo', 'Camera', 'Photo sans interface · F8')}</div>
      <div id="rose-pad" tabindex="0" role="group" aria-label="Cadran. Sélectionnez une pierre de 1 à 6. Déplacez-la avec les flèches et tournez sa pointe avec R."><i class="rose-cursor" hidden></i></div>
      <div id="rose-line" role="status"></div>
    </div>
    <div class="rose-book">
      <nav class="rose-tabs" aria-label="Préparer le cercle"></nav>
      <div class="rose-leaf"></div>
      <div class="rose-turn"></div>
    </div>
  </section>`
}
function selection(d) {
  const { slot, tool, plan: p } = d
  const to = allowed(p)
  return `<div class="rose-stones">${stones
    .map((title, i) => {
      const quantity = tool === 'supply' && p.bowls[i] ? ' × ' + p.bowls[i][1] : ''
      return pick(
        'rose-stone:' + i,
        rune(i) + `<span>${title}${quantity}</span>`,
        slot === i,
        tool === 'trace' && !to.includes(i),
        label(i),
      )
    })
    .join('')}</div>`
}
function placing(d, geo) {
  const { slot: i, plan: p } = d
  const [x, y, a] = p.nodes[i]
  const labels = g.catalog.rose.rigs.map((rig, k) => [k, marks[k] + ' · ' + species[rig]])
  const help = [
    affinity[a],
    species[g.catalog.rose.rigs[geo.sector]],
    'Point ' + marks[a],
    Math.round(Math.hypot(x - 500, y - 500) / 4.17) + ' %',
    a * 3 + ' h – ' + (a * 3 + 2) + ' h',
    directions[a],
  ]
  return (
    selection(d) +
    heading(stones[i], help[i]) +
    note(hints[i]) +
    (i === 5 ? crystal(p) : '') +
    group(
      btn('rose-spin:-1', icon('RotateCcw'), '', '', 'Tourner à gauche') +
        `<b>${directions[a]}</b>` +
        btn('rose-spin:1', icon('RotateCcw'), 'rose-opposite', false, 'Tourner à droite · R'),
    ) +
    select('sector', 'Pochoir du corps', options(labels, geo.sector)) +
    group(pick('rose-snap', 'Aimantation', d.snap) + btn('rose-undo', icon('RotateCcw') + ' Défaire')) +
    note(
      'Glissez une pierre ou utilisez les flèches. Maj affine le déplacement. Le pochoir replace les six pierres et efface les traits.',
    )
  )
}
function crystal(plan, angle = plan.nodes[5][2] % 4) {
  if (plan.bowls[5]?.[0] !== 'MIN-002' || angle == null) return ''
  const { studies, schoolsById } = g.catalog.carillon
  const prefix =
    plan.mode === 'target' && g.active.includes(g.byId[plan.target]?.pack) ? schoolsById[plan.target] : null
  const [a, p] = studies[angle]
  const names = prefix
    ? [a, p].map((n) => cap(g.byId[`ABL-${prefix}-${n}`].name)).join(' · ')
    : `Don actif ${a === 1 ? 'I' : 'II'} · Passif ${p === 3 ? 'I' : 'II'}`
  return heading('Cristal abyssal', 'Facette ' + marks[angle]) + note(names)
}
function supply(d) {
  const { slot, plan: p } = d
  const cup = p.bowls[slot],
    key = cup?.[0],
    count = cup?.[1] ?? 0
  const stock = amounts(p)
  const choices = g.stock.map(([id, n]) => [id, cap(g.byId[id].name) + ' · ' + n])
  if (key && !g.state.inventory[key]) choices.unshift([key, cap(g.byId[key].name) + ' · épuisé'])
  const remaining = key ? (g.state.inventory[key] || 0) - stock[key] : 0
  return (
    selection(d) +
    heading(stones[slot], count + ' / 3') +
    select('cup', 'Godet de ' + names[slot], options([['', 'Godet vide'], ...choices], key || '')) +
    group(
      btn('rose-dose:-1', icon('Minus'), '', !cup, 'Retirer une mesure') +
        `<b>${count} mesure${count !== 1 ? 's' : ''}</b>` +
        btn('rose-dose:1', icon('Plus'), '', !cup || count >= 3 || remaining < 1, 'Ajouter une mesure'),
    ) +
    note(
      key
        ? remaining < 0
          ? 'Stock insuffisant · ajustez la dose.'
          : 'Il restera ' + remaining + ' en réserve.'
        : 'Choisissez une matière dans la réserve.',
    ) +
    (slot === 5
      ? crystal(p) +
        note(
          'Déposez un cristal abyssal dans le Sceau. Orientez sa pointe pour choisir les deux dons. La résistance dépend de la famille.',
        )
      : '') +
    heading('Composition') +
    (measures(p) || note('Une seule mesure suffit.')) +
    note(
      'Chaque pierre reçoit jusqu’à trois mesures. Les godets restent disponibles en réserve jusqu’à l’armement.',
    )
  )
}
function linking(d, geo) {
  const p = d.plan,
    done = p.edges.length === 6
  return (
    heading(done ? 'Circuit fermé' : 'Départ · ' + stones[lastStone(p)], p.edges.length + ' / 6') +
    note(
      done
        ? 'Les pointes tournées vers la pierre suivante renforcent les liens.'
        : d.stroke.length
          ? 'Reprenez la ligne au point lumineux ou choisissez son arrivée.'
          : 'Partez de la pierre cerclée. Reliez les quatre signes dans l’ordre voulu, puis le Sceau et l’Origine.',
    ) +
    selection(d) +
    group(
      btn('rose-erase', 'Gomme', '', !p.edges.length && !d.stroke.length) +
        btn('rose-stencil', 'Guider', '', done) +
        btn('rose-align', 'Orienter', '', !p.edges.length),
    ) +
    heading('Précision', done ? geo.accuracy + ' %' : '') +
    row('Placement', geo.orbit + ' %') +
    row('Pointes', geo.focus + ' %') +
    row('Tracé', geo.ink + ' %') +
    note(
      'Guider complète les traits directs. Orienter tourne les pointes vers leurs voisines. Un croisement entre deux fils est permis.',
    )
  )
}
function choosing(p, geo) {
  const mode = p.mode,
    rig = g.catalog.rose.rigs[geo.sector]
  const allowed = g.catalog.rigs.filter((row) => row.rig === rig && g.active.includes(row.pack))
  return (
    heading('Appel', species[rig]) +
    group(
      pick('rose-mode:free', 'Libre', mode === 'free') +
        pick('rose-mode:target', 'Ciblé', mode === 'target') +
        pick('rose-mode:wild', 'Chaos', mode === 'wild'),
    ) +
    (mode === 'target'
      ? select(
          'target',
          'Cible du secteur',
          options(
            [['', 'Choisir…'], ...allowed.map(({ id }) => [id, cap(g.byId[id].name) + ' · ' + id])],
            p.target || '',
          ),
        )
      : note(
          mode === 'wild'
            ? 'Le cercle peut attirer un résident de toute morphologie, avec une préférence pour ce secteur.'
            : 'Le secteur fixe le corps. La dimension et les ingrédients favorisent certaines familles.',
        )) +
    `<label class="rose-field">Graine<input maxlength="21" inputmode="numeric" data-rose="seed" value="${escape(p.seed)}"></label>` +
    crystal(p) +
    row('Dimension', affinity[p.nodes[0][2]]) +
    row('Précision', geo.accuracy === null ? 'Inachevé' : geo.accuracy + ' %') +
    heading('À réserver') +
    (measures(p) || note('Aucun ingrédient.')) +
    note(
      'Armer met ces mesures de côté. Deux battements vous séparent de la naissance. Vous pouvez libérer le cercle à tout moment avant l’appel.',
    )
  )
}
export function lineText(d, record, waiting) {
  if (waiting)
    return ['Les mesures sont en réserve.', 'Encore un battement.', 'Le cercle attend votre appel.'][
      record.beats.length
    ]
  if (record) return 'Recette connue · ciel et battements conservés'
  const { plan: p, slot, tool } = d
  if (tool === 'trace')
    return p.edges.length === 6
      ? 'Circuit fermé'
      : 'Depuis ' +
          stones[lastStone(p)] +
          ' → ' +
          allowed(p)
            .map((i) => stones[i])
            .join(' · ')
  if (tool === 'bind') return problem(p, g.state, g.catalog) || 'Prêt à armer'
  return (
    label(slot) +
    ' · ' +
    (tool === 'place'
      ? 'Glisser pour déplacer'
      : p.bowls[slot]
        ? cap(g.byId[p.bowls[slot][0]].name)
        : 'Godet vide')
  )
}
const calls = ['Givre', 'Braise']
function ledger(record, source) {
  const count = record.beats.length
  const p = record.plan
  const family = source && g.shown(g.state.entities[source]) ? cap(g.label(g.state.entities[source])) : ''
  const beat = source ? g.state.figures[source].beats[count] : null
  const hour = (record.cycle + 18) % 24
  const blocked = g.state.blockedRose
  return (
    (blocked ? '' : crystal(p, record.facet ?? null)) +
    heading(family || 'Battements', count + ' / 2') +
    `<div class="rose-beats">${[0, 1].map((i) => `<div class="${i < count ? 'filled' : ''}"><b>${marks[i]}</b> ${calls[record.beats[i]] || 'En attente'}</div>`).join('')}</div>` +
    (blocked
      ? note('Un thème est suspendu. Réactivez-le ou libérez les godets.')
      : count < 2
        ? note(
            beat != null
              ? 'Retrouvez le battement de la recette.'
              : count === 0
                ? 'Choisissez l’élan initial. Le givre renforce la stabilité et réduit la taille. La braise favorise la croissance.'
                : 'Le second battement influe aussi sur le tempérament. Vous pouvez choisir deux fois le même.',
          ) +
          group(
            btn('rose-beat:cool', icon('Waves') + ' Givre', 'frost', beat === 1) +
              btn('rose-beat:flare', icon('Flame') + ' Braise', 'fire', beat === 0),
          )
        : note(
            'L’appel consommera les mesures réservées. Vous pourrez transférer le résident dès son arrivée.',
          )) +
    heading('Mesures réservées', hour + ' h') +
    measures(p) +
    note(
      'La composition et l’heure sont scellées. Vous pouvez quitter cette salle et reprendre ici après une sauvegarde.',
    )
  )
}
export function leaves(d, source) {
  const waiting = g.state.rose
  const guide = source && g.state.figures[source]
  const ref = waiting?.record || guide
  const p = ref?.plan || d.plan
  const geo = audit(p.nodes, p.edges, g.catalog.rose)
  const menu = Object.entries(steps)
    .map(([id, title]) => pick('rose-tool:' + id, title, d.tool === id))
    .join('')
  let content, footer
  if (waiting) {
    content = ledger(waiting.record, waiting.source)
    footer = group(
      btn('rose-cancel', 'Libérer') +
        action('finish', 'Invoquer', waiting.record.beats.length !== 2 || g.state.blockedRose),
    )
  } else if (guide) {
    const missing = Object.entries(amounts(p)).some(([k, n]) => (g.state.inventory[k] || 0) < n)
    content =
      heading(cap(g.label(g.state.entities[source])), 'Recette connue') +
      note(
        'Retrouvez la même naissance, avant les mutations. Les mesures seront prélevées sur le stock actuel.',
      ) +
      row('Graine', p.seed) +
      row('Précision', geo.accuracy + ' %') +
      row('Battements', ref.beats.map((k) => calls[k]).join(' · ')) +
      heading('À réserver') +
      measures(p) +
      (missing ? note('Il manque des ingrédients en réserve.') : '')
    footer = action('arm', 'Armer cette recette', missing)
  } else {
    const index = Object.keys(steps).indexOf(d.tool)
    const next = Object.entries(steps)[index + 1]
    if (d.tool === 'place') content = placing(d, geo)
    if (d.tool === 'supply') content = supply(d)
    if (d.tool === 'trace') content = linking(d, geo)
    if (d.tool === 'bind') content = choosing(p, geo)
    const issue = problem(p, g.state, g.catalog)
    footer = next
      ? action(
          'tool:' + next[0],
          `${next[1]} ${icon('ChevronRight')}`,
          d.tool === 'trace' && p.edges.length !== 6,
        )
      : action('arm', 'Armer le cercle', !!issue)
  }
  return { nav: ref ? '' : menu, content, footer, status: lineText(d, ref, waiting) }
}
