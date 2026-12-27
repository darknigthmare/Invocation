import './career.css'
import { ranks, rankOf, studies } from './scholarship.js'
import { icon, meter } from './ui.js'

export function careerPanel(g, entry, list) {
  const count = g.studies.length
  const { index, title, next } = rankOf(count)
  const { dates, begin, actions, spent, received, lowest, depleted, emptyOffers } = g.career
  const completed = new Set(g.studies)
  const sigils = [
    'Feather',
    'Moon',
    'FlaskConical',
    'Orbit',
    'Eye',
    'Flame',
    'Crown',
    'Landmark',
    'Star',
    'Sun',
  ]
  const badges = ranks
    .map(
      ([n, rank], i) => `<li class="${i === index ? 'current' : i < index ? 'achieved' : ''}">
    ${icon(sigils[i])}<span>${rank}<small>${n} études</small></span><b>${dates[i] ? 'Cycle ' + dates[i][0] : i <= index ? 'Atteint' : '—'}</b></li>`,
    )
    .join('')
  const table = (n, label) => `<div><b>${n}</b><small>${label}</small></div>`
  const group = (done) =>
    list(
      studies
        .filter(([id]) => completed.has(id) === done)
        .map(([id, label, station, hint]) =>
          entry('go:' + station, label, hint, icon(done ? 'Check' : 'ChevronRight')),
        ),
    )
  return `<section class="career">
    <div class="career-medal">${icon(sigils[index])}</div>
    <div class="career-current"><small>Rang ${index + 1} / ${ranks.length}</small><h3>${title}</h3></div>
    ${meter('Études · ' + count + ' / ' + studies.length, (100 * count) / studies.length)}
    <p>${next ? 'Prochain rang · ' + next[1] + ' à ' + next[0] + ' études. Avancez dans l’ordre de votre choix.' : 'Le dernier rang est acquis. Votre demeure reste ouverte aux découvertes.'}</p>
    <details><summary>Les dix rangs</summary><ol>${badges}</ol></details>
    <details><summary>Comptes de la demeure</summary>
      <div class="career-balance">
        ${table(g.state.cycles - begin, 'Heures de jeu simulées')}${table(actions, 'Actions')}
        ${table('+' + received, 'Crédits reçus')}${table('−' + spent, 'Crédits dépensés')}
        ${table(lowest, 'Solde minimum')}${table(g.state.credits, 'Solde actuel')}
        ${table(depleted, 'Ruptures du sac')}${table(emptyOffers, 'Ruptures du marché')}
      </div>
      <small>Relevé depuis le cycle ${begin}. Les retraits temporaires du stock, par exemple un chargement de mortier, sont inclus.</small>
    </details>
  </section>
  ${next ? group(false) : ''}
  ${count ? `<details class="career-done"><summary>Études réussies · ${count}</summary>${group(true)}</details>` : ''}`
}
