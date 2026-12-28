import { game as g } from './game.js'
import { $, btn, cap, escape, icon, options, species } from './ui.js'
import { traits, values, personality } from './pages.js'
import { labels, symbols, seat, dest, describe, cardinals } from './current-rules.js'

const next = (id, title, disabled = false) => btn('pearl-' + id, title, 'primary', disabled)
const press = (id, title, disabled = false, hint = '') => btn('pearl-' + id, title, '', disabled, hint)
const select = (key, rows, value, title) => `<label class="pearl-field">${title}
<select id="pearl-${key}">${options(rows, value)}</select></label>`
const text = (v) => values[v] ?? v
const name = (uid) => g.label(g.state.entities[uid]) + ' · ' + uid.slice(0, 6)
const line = (members) => members.map((uid) => escape(name(uid))).join(' + ')
const arrows = ['↑', '→', '↓', '←']
const trade = {
  fuse: 'Deux anatomies différentes donnent une colonie. Les deux parents restent dans leur cellule.',
  split: 'Une colonie se divise. Ses deux descendants portent des variantes du trait choisi.',
  borrow: 'Une colonie adopte un trait compatible de son voisin. Le donneur garde sa forme.',
  link: 'Deux résidents partagent jusqu’à 6 points d’énergie toutes les 4 h. Chacun gagne 2 de stimulation et perd 3 de stress.',
}
const blocked = {
  hidden: 'Un filtre masque cette opération. Réactivez sa fiche dans le grimoire ou libérez le plateau.',
  changed: 'La silhouette d’un donneur a changé. Libérez le plateau pour préparer une nouvelle empreinte.',
  rest: 'Un résident a besoin de repos. Ramenez son énergie à 50 % et son stress sous 40 %.',
  shelter: 'Placez les résidents dans des cellules sûres, alimentées et hors du sas.',
  linked: 'Un résident est déjà lié. Libérez le plateau avant de couper son ancien lien.',
}
const aim = {
  fuse: 'Faire naître la colonie',
  split: 'Faire naître les deux petits',
  link: 'Relier les cellules',
  borrow: 'Assimiler le trait',
}
const done = {
  fuse: 'Une colonie est née',
  split: 'Deux naissances',
  link: 'Cellules reliées',
  borrow: 'Trait adopté',
}

export function template() {
  return `<section class="pearl-grid">
    <div class="pearl-bay">
      <div id="pearl-frame" aria-hidden="true"><div id="pearl-signs"></div></div>
      ${btn('photo', icon('Camera'), 'square pearl-photo', false, 'Photographier la chambre · F8')}
      <output id="pearl-guide" aria-live="polite"></output>
    </div>
    <div class="pearl-panel">
      <div id="pearl-pages"></div>
      <section id="pearl-book" tabindex="-1"></section>
      <div id="pearl-foot"></div>
    </div>
  </section>`
}
const switcher = (op, k, label, active, disabled = false, extra = '') =>
  `<button data-act="pearl-${op}:${k}" aria-pressed="${active}" ${disabled ? 'disabled' : ''} ${extra}>${label}</button>`
const bill = (kind) => Object.entries(g.catalog.nacre.cost[kind])
const paid = (kind) => bill(kind).every(([key, count]) => g.state.inventory[key] >= count)
function stock(kind) {
  const { inventory, market_stock, credits } = g.state
  return `<div class="pearl-stock"><h4>À la validation · ${credits} crédits</h4>
    ${bill(kind)
      .map(([key, n]) => {
        const held = inventory[key] || 0,
          price = g.catalog.market[key].price
        const ok = credits >= price && market_stock[key] > 0
        return `<div class="pearl-row">
        <span>${cap(g.byId[key].name)}<small>Réserve · ${held} / ${n}</small></span>
        ${held >= n ? '<b>✓</b>' : press('buy:' + key, ok ? 'Acheter 1 · ' + price : market_stock[key] ? 'Prix · ' + price : 'Épuisé', !ok)}
      </div>`
      })
      .join('')}
  </div>`
}
const hits = (n) => n + ' poussée' + (n > 1 ? 's' : '')
function description(d) {
  const { kind, members, choice } = d
  if (!members.length) return 'Exercice libre'
  if (kind === 'link') return 'Courant entre deux cellules'
  if (kind === 'fuse') return cap(g.byId[choice].name)
  if (kind === 'borrow')
    return escape(traits[choice] + ' · ' + text(g.state.entities[members[1]].anatomy[choice]))
  return escape(traits[choice] + ' · 75 et 125 %')
}
function setup(d, db) {
  const { kind, course, first, second, possible, choice, members } = d
  const i = Object.keys(labels).indexOf(kind) * 8
  const person = (id) => [id, species[g.state.entities[id].genome.rig] + ' · ' + name(id)]
  const branches = possible.map((k) => [
    k,
    kind === 'fuse'
      ? g.byId[k].name
      : traits[k] + (kind === 'borrow' ? ' · ' + text(g.state.entities[d.b].anatomy[k]) : ''),
  ])
  const medals = db.best.filter((v, j) => v === 3 + (j % 8)).length
  const tracks = Array.from({ length: 8 }, (_, j) => {
    const best = db.best[i + j]
    const seal = best ? (best === 3 + j ? ' ◆' : ' ✓') : ''
    return switcher(
      'route',
      j,
      j + 1 + seal,
      j === course,
      false,
      `aria-label="Parcours ${j + 1} · ${hits(j + 3)} au mieux${best ? ' · Record de ' + hits(best) : ''}"`,
    )
  }).join('')
  return `<div class="pearl-kinds">${Object.entries(labels)
    .map(([k, t]) => switcher('kind', k, t, k === kind))
    .join('')}</div>
    <p>${trade[kind]}</p>
    <h4>Parcours ${course + 1} · ${hits(course + 3)} au mieux</h4>
    <div class="pearl-course">${tracks}</div>
    <div class="pearl-row"><small>✓ ${db.best.filter(Boolean).length} / 32 réussis</small><small>◆ ${medals} au plus court</small></div>
    ${
      members.length
        ? select(
            'a',
            first.map(person),
            d.a,
            kind === 'link'
              ? 'Premier résident'
              : kind === 'fuse'
                ? 'Parent · Caractère et teinte'
                : 'Colonie',
          ) +
          (second.length
            ? select(
                'b',
                second.map(person),
                d.b,
                kind === 'link' ? 'Second résident' : kind === 'fuse' ? 'Parent · Surface' : 'Donneur',
              )
            : '') +
          (kind !== 'link'
            ? select('choice', branches, choice, kind === 'fuse' ? 'Naissance' : 'Trait')
            : '') +
          stock(kind)
        : `<div class="pearl-note"><h4>Entraînement disponible</h4>
     <p>${kind === 'link' ? 'Il faut deux résidents libres.' : kind === 'fuse' ? 'Réunissez deux anatomies différentes, hors mascottes.' : kind === 'split' ? 'Accueillez une colonie amorphe.' : 'Accueillez une colonie amorphe et un donneur avec un trait compatible différent.'}</p>
     <small>Cellules sûres et alimentées · Énergie ≥ 50 % · Stress &lt; 40 %.</small>
     ${btn('go:habitat', 'Voir les habitats', 'tool')}</div>`
    }
  `
}
const pearl = (i) => `<span class="pearl-gem" aria-hidden="true">${i ? '◒' : '◇'}</span> ${symbols[i]}`
function controls(b, who, assist) {
  const gates = symbols
    .map((_, i) =>
      switcher(
        'take',
        i,
        pearl(i) +
          `<small>${seat(b.pos[i])} → ${seat(b.goal[i])} ${b.pos[i] === b.goal[i] ? '✓' : ''}</small>`,
        i === who,
      ),
    )
    .join('')
  const keys = arrows
    .map((sign, d) => {
      const move = 4 * who + d
      const to = dest(b, move)
      return `<button data-act="pearl-surge:${move}" data-signal="${assist && move === b.hint}" aria-label="${to === null ? cardinals[d] + ' · Bloqué' : describe(b, move)}" ${to === null ? 'disabled' : ''}>
       ${sign}<small>${to === null ? '—' : seat(to)}</small>
    </button>`
    })
    .join('')
  return `<div class="pearl-row"><h3>${labels[b.plan.kind]} · ${b.plan.course + 1}</h3>
    ${switcher('guide', 'on', 'Guide', assist, b.ready)}
  </div>
  <div class="pearl-pair">${gates}</div>
  ${b.ready ? '' : `<div class="pearl-arrows">${keys}</div>`}
  <div class="pearl-row"><b>${hits(b.moves)}</b>
    <small>${b.ready ? (b.min === b.moves ? '◆ Au plus court' : '✓ Arrivée') : b.hint === null ? 'Revenez en arrière' : assist ? hits(b.left) + ' restantes' : 'Minimum · ' + b.min}</small>
  </div>
  <div class="pearl-pair">${press('undo', 'Reculer', !b.moves)}${press('reset', 'Recommencer', !b.moves)}</div>
  <div class="pearl-note"><h4>${description(b.plan)}</h4><small>${line(b.plan.members) || 'Aucun coût · Aucun résident engagé'}</small></div>
  ${b.plan.members.length ? stock(b.plan.kind) : ''}
  <details><summary>Règles et commandes</summary><p>Sélectionnez une perle avec 1 ou 2. Poussez-la du doigt ou avec les flèches. Elle file jusqu’au bord, à un obstacle ou à sa cible. Une perle peut bloquer l’autre.</p>
    <p>Le losange d’ambre et le croissant d’écume doivent arriver ensemble sur leurs repères. Sur une cible commune, les perles se rejoignent. Vous pouvez revenir en arrière à tout moment. Limite de ${g.catalog.nacre.limit} poussées.</p>
  </details>`
}
function forms(models, ids = []) {
  return models
    .map(({ genome, anatomy: a, personality: mood }, i) => {
      const uid = ids[i]
      return `<section class="pearl-specimen">
      <h4>${models.length === 2 ? (i ? 'Droite · ' : 'Gauche · ') : ''}${uid ? escape(name(uid)) : cap(g.byId[genome.family].name)}</h4>
      <small>${personality[mood]} · ${species[genome.rig]} · ${a.scale_percent} %</small>
      <dl>${['eyes', 'arms', 'head', 'tail', 'palette', 'surface'].map((k) => `<div><dt>${traits[k]}</dt><dd>${escape(text(a[k]) ?? '—')}</dd></div>`).join('')}</dl>
      <small>Graine · ${escape(genome.seed)}</small>
      <div class="pearl-pair">${press('call:' + i, 'Appeler')}${uid ? btn('family:' + uid, 'Lignée') : ''}</div>
      ${uid && !g.state.entities[uid].habitat && !g.state.entities[uid].escaped ? btn('pearl-home:' + uid, 'Choisir une cellule', 'tool') : ''}
    </section>`
    })
    .join('')
}
function ties(r, trial) {
  const t = r.tie
  const n = t.last?.delta
  return `<div class="pearl-note"><h4>${t.until !== null ? 'Coupé au cycle ' + t.until : r.awake ? 'Pulsation dans ' + (4 - (t.hours % 4)) + ' h' : 'Courant suspendu'}</h4>
    <p>${t.pulses} pulsations · ${t.flow} points d’énergie transférés</p>
    ${t.last ? `<small>Cycle ${t.last.cycle} · ${n ? escape(name(r.plan.members[n > 0 ? 0 : 1])) + ' a reçu ' + Math.abs(n) : 'Énergies équilibrées'}</small>` : ''}
    ${t.until === null ? press('untie:' + r.index, 'Couper le lien', !!trial) : ''}
  </div>`
}
function records(db, row, models, ids) {
  if (!row)
    return '<h3>Registre vierge</h3><p>Les naissances, assimilations et liens des familles actives apparaîtront ici.</p>'
  const table = db.history
    .slice()
    .reverse()
    .map((r) => [r.index, labels[r.plan.kind] + ' · ' + (r.index + 1) + ' · Cycle ' + r.cycle])
  return `${select('archive', table, row.index, 'Opération')}
    <h3>${done[row.plan.kind]}</h3>
    <p>${line(row.plan.members)}</p>
    <small>Parcours ${row.plan.course + 1} · ${hits(row.moves)} · ${description(row.plan)}</small>
    ${row.tie ? ties(row, db.trial) : ''}
    <small>Forme actuelle</small>${forms(models, ids)}`
}
function keepers(db, vision) {
  const complete = [0, 1, 2, 3].every((i) => db.best.slice(8 * i, 8 * i + 8).some(Boolean))
  const subject = vision < 0 ? 'Les gardiennes' : symbols[vision]
  const detail =
    vision === 0
      ? 'Les quatre antennes d’Ambre frémissent avant un changement de courant.'
      : vision === 1
        ? 'Les six éventails d’Écume soulèvent la poussière de verre au passage.'
        : 'Ambre et Écume surveillent la table de marée. Appelez-les pour distinguer leurs voix.'
  const photos = complete
    ? `<a class="pearl-print" download="Les-gardiennes.webp" href="${new URL('./keepers.webp', import.meta.url).href}"><img width="720" height="480" alt="Ambre et Écume au-dessus de la table de marée" src="${new URL('./keepers.webp', import.meta.url).href}">Télécharger l’illustration de la bible</a>`
    : '<p>Réussissez un parcours de chaque courant pour retrouver leur illustration. Les exercices comptent aussi.</p>'
  return `<h3>${subject}</h3>
    <div class="pearl-keepers">${['Duo', ...symbols].map((t, i) => switcher('focus', i - 1, t, vision === i - 1)).join('')}</div>
    <p>${detail}</p>
    <div class="pearl-pair">${symbols.map((t, i) => (vision < 0 || vision === i ? press('voice:' + i, 'Appeler ' + t) : '')).join('')}</div>
    <div class="pearl-note"><h4>Les quatre courants</h4>
    ${Object.values(labels)
      .map(
        (t, i) =>
          `<div class="pearl-row">${t}<b>${db.best.slice(8 * i, 8 * i + 8).filter(Boolean).length} / 8</b></div>`,
      )
      .join('')}
    ${photos}</div>`
}
export function page({ db, tab, draft, who, guide, confirm, row, ids, models, vision }) {
  const b = db.trial,
    body = $('#pearl-book'),
    foot = $('#pearl-foot')
  const middle = b ? 'Projection' : 'Gardiennes'
  const tabs = [
    'Courants',
    `<span class="pearl-wide">${middle}</span><span class="pearl-compact">${b ? 'Aperçu' : 'Duo'}</span>`,
    'Registre',
  ]
  $('#pearl-pages').innerHTML = tabs
    .map((title, i) =>
      switcher(
        'tab',
        i,
        title,
        tab === i,
        !!confirm || (i === 1 && b && !b?.preview?.length),
        i === 1 ? `aria-label="${middle}"` : '',
      ),
    )
    .join('')
  if (confirm) {
    body.innerHTML =
      confirm.move === 'finish'
        ? `<h3>${aim[b.plan.kind]}</h3>
    <p>${line(b.plan.members)}</p><p>${trade[b.plan.kind]}</p>
    ${b.plan.kind === 'fuse' || b.plan.kind === 'split' ? '<b>Chaque parent perd 20 d’énergie et gagne 10 de stress.</b>' : ''}
    ${stock(b.plan.kind)}${forms(models)}`
        : `<h3>${confirm.move === 'cancel' ? 'Libérer le plateau ?' : 'Couper le lien ?'}</h3>
      <p>${confirm.move === 'cancel' ? 'Vous perdrez les poussées de cette tentative. Les ingrédients sont conservés.' : 'Les deux résidents ne partageront plus leur énergie. Les pulsations passées resteront au registre.'}</p>`
    foot.innerHTML =
      press('back', 'Retour') +
      next(
        'confirm',
        confirm.move === 'finish' ? 'Confirmer' : confirm.move === 'cancel' ? 'Libérer' : 'Couper',
      )
    return 'Retour avec Échap'
  }
  if (tab === 2) {
    body.innerHTML = records(db, row, models, ids)
    foot.innerHTML = next('tab:0', b ? 'Reprendre' : 'Nouvelle opération')
    return models.length
      ? 'Faites tourner les résidents du doigt ou avec les flèches.'
      : 'Aucune opération visible.'
  }
  if (b?.blocked) {
    body.innerHTML = '<h3>Courant suspendu</h3><p>' + blocked[b.blocked] + '</p>'
    foot.innerHTML =
      press('cancel', 'Libérer') +
      btn(
        b.blocked === 'hidden' ? 'go:grimoire' : 'go:habitat',
        b.blocked === 'hidden' ? 'Grimoire' : 'Habitats',
        'primary',
      )
    return 'Opération en attente'
  }
  if (!b && tab === 1) {
    body.innerHTML = keepers(db, vision)
    foot.innerHTML = next('tab:0', 'Plateau')
    return 'Faites tourner les gardiennes du doigt ou avec les flèches.'
  }
  if (!b) {
    body.innerHTML = setup(draft, db)
    foot.innerHTML = press('practice', 'S’exercer') + next('begin', 'Engager', !draft.members.length)
    return 'Réunissez les perles sur leurs repères. L’exercice est gratuit.'
  }
  if (tab === 1) {
    body.innerHTML = `<h3>${description(b.plan)}</h3><p>Projection exacte avant validation · ${line(b.plan.members)}</p>${forms(models)}${stock(b.plan.kind)}`
  } else body.innerHTML = controls(b, who, guide)
  const practice = !b.plan.members.length
  foot.innerHTML =
    press('cancel', 'Libérer') +
    (b.ready
      ? next('finish', practice ? 'Inscrire le score' : 'Valider', !practice && !paid(b.plan.kind))
      : tab === 1
        ? next('tab:0', 'Plateau')
        : btn('open:saves', 'Sauvegarder'))
  return tab === 1
    ? 'Tournez la projection du doigt ou avec les flèches.'
    : b.ready
      ? !practice && !paid(b.plan.kind)
        ? 'Il manque des ingrédients. La réserve est accessible sous les commandes.'
        : 'Les deux perles sont arrivées.'
      : b.hint === null
        ? 'Impasse · Reculez d’une poussée.'
        : guide
          ? describe(b, b.hint)
          : 'Poussez la perle ou touchez une flèche sur le plateau.'
}
