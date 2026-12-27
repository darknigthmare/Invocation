import './crossing.css'
import { game } from './game.js'
import { btn, cap, icon } from './ui.js'
import { hint } from './oaths.js'

const names = ['Carrefour des feux', 'Le Cercle', 'L’Étoile']
const signs = ['Moon', 'Eye', 'Flame', 'Waves', 'Sun']
const titles = ['Lune', 'Œil', 'Flamme', 'Onde', 'Soleil']
const goods = (i) => cap(game.byId[game.catalog.realms[game.theme][i]].name)
let showHint = false

export function crossingPanel() {
  const { fork } = game.state.expedition
  const solution = game.state.crossing
  const { side, turns } = fork
  if (!side) {
    showHint = false
    return `<div class="vow">
      <p>Les deux ponts du carrefour partagent un même serment. Après votre choix, un seul pourra s’ouvrir.</p>
      ${[1, 2].map((n) => btn('vow:' + n, `${icon(n === 1 ? 'CircleDashed' : 'Star')}<span>${names[n]}<small>${n === 1 ? 'Ouest · Feux voisins' : 'Est · Feux alternés'}</small><strong>${goods(n)}</strong></span>${icon('ChevronRight')}`, 'vow-option')).join('')}
      <small>Une seule ressource. Vous pouvez rentrer à tout moment par le sanctuaire.</small></div>`
  }
  const plan = hint(solution)
  const { lit, links } = solution
  const label = (i) => titles[i] + (lit & (1 << i) ? ' · Allumé' : ' · Éteint')
  const affects = (i) => titles.filter((_, k) => links[i] & (1 << k)).join(', ')
  const lamps = signs
    .map((key, i) => {
      const on = !!(lit & (1 << i))
      const assist = showHint && plan[0] === i
      return `<button class="vow-lamp ${on ? 'kindled' : ''} ${assist ? 'suggested' : ''}" style="--n:${i}" data-act="lever:${i}" aria-label="${label(i)}. Inverse ${affects(i)}" title="Inverse ${affects(i)}" aria-pressed="${on}" ${solution.open ? 'disabled' : ''}>${icon(key)}<span>${titles[i]}</span><b>${on ? icon('Check') : '○'}</b></button>`
    })
    .join('')
  const edges =
    side === 1 ? '100,24 172,76 145,161 55,161 28,76 100,24' : '100,24 145,161 28,76 172,76 55,161 100,24'
  const litCount = lit.toString(2).split('1').length - 1
  return `<section class="vow">
    <div class="row"><strong>${names[side]}</strong><span>${goods(side)}</span></div>
    <p>Allumez les cinq feux. Une pression inverse le feu choisi et les deux feux reliés par les traits.</p>
    <div class="vow-circle">
      <svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="95"/><circle cx="100" cy="100" r="76"/><polyline points="${edges}"/></svg>
      ${lamps}
      <strong role="status">${litCount} / 5</strong>
    </div>
    <small>Gestes · ${turns} · ${solution.open ? 'Le pont vous attend.' : showHint ? 'Essayez ' + titles[plan[0]] + '. Reste ' + plan.length + (plan.length > 1 ? ' gestes.' : ' geste.') : 'Vous pouvez reprendre ici après une sauvegarde.'}</small>
    ${solution.open ? btn('cross-bridge', 'Traverser le pont', 'primary') : `<div class="duo">${btn('oath-hint', icon('Eye') + (showHint ? 'Masquer' : 'Un indice'), 'tool')}${btn('close', 'Observer les feux', 'tool')}</div>`}
    </section>`
}
export function toggleHint() {
  showHint = !showHint
}
export function summary() {
  const { fork, collected } = game.state.expedition
  const done = !!collected.length
  return `<section class="vow"><h4>${names[fork.side]}</h4>
    <p>${done ? 'Butin recueilli · ' + goods(fork.side) + '. Le passage sera inscrit au retour.' : fork.side ? 'Butin du passage · ' + goods(fork.side) + '. Rentrez maintenant pour abandonner le serment.' : 'Vous n’avez pas encore choisi de pont.'}</p>
    <small>Ce détour ne donne pas la prime des trois éclats.</small>
    ${btn('leave-rift', 'Rentrer au sanctuaire', 'primary')}${btn('close', 'Poursuivre la traversée', 'tool')}</section>`
}
