import { game as g } from './game.js'
import { btn, cap, ib, icon, options, species, escape } from './ui.js'
import { traits, values, personality, idPairs } from './pages.js'

function related(a, b) {
  const [left, right] = [a, b].map((id) => g.state.entities[id])
  if (left.echo_of === b) return 'Écho à gauche · Source à droite'
  if (right.echo_of === a) return 'Source à gauche · Écho à droite'
  if (left.parents.includes(b)) return 'Descendant à gauche'
  if (right.parents.includes(a)) return 'Descendant à droite'
  if (left.parents.some((id) => right.parents.includes(id))) return 'Parent commun'
  if (left.genome.rig !== right.genome.rig) return 'Morphologies distinctes'
  return 'Même morphologie'
}

// The pair is independent of the habitat selection. Viewing and changing the
// two portraits never transfers a resident or advances a cycle.
export function compare(hud, scene, onExit, selection = []) {
  const available = g.visibleIds
  const selected = selection[0] || g.uid
  const first = available.includes(selected) ? selected : available[0]
  const second =
    available.includes(selection[1]) && selection[1] !== first
      ? selection[1]
      : available.find((id) => id !== first)
  const pair = [first, second]
  const entities = () => pair.map((id) => g.state.entities[id])
  let details = false,
    changedOnly = false
  function show() {
    const portraits = entities()
    const fields = Object.keys(traits).filter((k) => portraits.some((e) => k in e.anatomy))
    const rows = [
      ['Famille', (e) => e.genome.family],
      ['Morphologie', (e) => species[e.genome.rig]],
      ...(portraits.some((e) => e.astral)
        ? [
            ['Liquide', (e) => (e.astral ? g.byId[e.astral.liquid].name : '—')],
            ['Dose', (e) => (e.astral ? e.astral.dose + ' ml' : '—')],
            ['Couronne', (e) => (e.astral ? (e.astral.direction === 'forward' ? '1 → 5' : '5 → 1') : '—')],
            ['Précision', (e) => (e.astral ? e.astral.score + ' %' : '—')],
          ]
        : []),
      ['Stabilité', (e) => Math.round(e.genome.stability * 100) + ' %'],
      ...fields.map((field) => [traits[field], (e) => values[e.anatomy[field]] ?? e.anatomy[field] ?? '—']),
      ['Tempérament', (e) => personality[e.personality]],
      ['Mutations', (e) => e.mutations.length],
      ['Âge', (e) => e.age + ' cycles'],
      ['Génome', (e) => e.genome.seed],
    ]
    const table = rows
      .map(([name, fn]) => {
        const [a, b] = portraits.map(fn)
        return a === b && changedOnly
          ? ''
          : `<tr class="${a === b ? '' : 'different'}"><td>${escape(a)}</td><th scope="row">${name}</th><td>${escape(b)}</td></tr>`
      })
      .join('')
    const shared = fields.filter((k) => portraits[0].anatomy[k] === portraits[1].anatomy[k]).length
    const caption = `${shared} / ${fields.length} traits communs`
    hud.innerHTML = `<div class="comparison">
      <div class="comparison-head"><span>${icon('GitCompare')}<strong>Comparateur</strong></span>
        <span>${ib('photo', 'Camera', 'Télécharger les deux portraits')}${ib('end-compare', 'X', 'Quitter le comparateur')}</span>
      </div>
      <div class="portrait-labels">${portraits
        .map(
          (e, i) => `<label>
        <select data-portrait="${i}" aria-label="Spécimen à ${i ? 'droite' : 'gauche'}">${options(idPairs(available.filter((id) => id !== pair[1 - i])), pair[i])}</select>
        <small>${cap(species[e.genome.rig])} · Stabilité ${Math.round(100 * e.genome.stability)} %</small>
      </label>`,
        )
        .join('')}</div>
      ${
        details
          ? `<section class="trait-sheet">
        <div>${btn('differences', icon('Dna') + (changedOnly ? 'Tous les traits' : 'Différences seules'), 'tool')}
        ${ib('traits', 'X', 'Revoir les modèles')}</div>
        <table aria-label="Comparaison des deux spécimens"><tbody>${table || '<tr><td colspan="3">Aucune différence mesurée</td></tr>'}</tbody></table>
      </section>`
          : ''
      }
      <div class="comparison-foot">
      <span>${related(...pair)} · ${caption}</span>
      <div>${ib('pivot:-1', 'ArrowLeft', 'Pivoter à gauche')}${btn('traits', icon(details ? 'Eye' : 'Dna') + (details ? 'Modèles 3D' : 'Comparer les traits'), 'tool')}${ib('pivot:1', 'ArrowRight', 'Pivoter à droite')}</div>
      </div>
    </div>`
  }
  function select(e) {
    if (!e.target.matches('select[data-portrait]')) return
    const i = Number(e.target.dataset.portrait)
    pair[i] = e.target.value
    scene.compare(entities())
    show()
    hud.querySelector(`[data-portrait="${i}"]`).focus()
  }
  hud.addEventListener('change', select)
  scene.compare(entities())
  show()
  return (key, arg) => {
    if (key === 'pivot') return scene.pivot((Number(arg) * Math.PI) / 6)
    if (key === 'traits' || (key === 'escape' && details)) {
      details = !details
      show()
      hud.querySelector(details ? '[data-act=differences]' : '[data-act=traits]').focus()
    } else if (key === 'differences') {
      changedOnly = !changedOnly
      show()
      hud.querySelector('[data-act=differences]').focus()
    } else {
      hud.removeEventListener('change', select)
      scene.compare(null)
      onExit()
    }
  }
}
