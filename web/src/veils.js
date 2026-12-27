import './veils.css'
import { escape, icon, btn } from './ui.js'

export function packShelf(g, playing) {
  const { packs, creatures, filters } = g.catalog
  const filterIds = playing ? (g.state.content_filters ?? []) : []
  const visible = creatures.filter((row) => g.active.includes(row.pack)).length
  const masked = playing ? Object.keys(g.state.entities).length - g.registry.length : 0
  const total = playing ? g.active.length : 1
  const tags = Object.entries(filters)
    .map(([id, f]) => {
      const checked = filterIds.includes(id)
      return `<button data-act="veil:${escape(id)}" aria-pressed="${checked}" ${playing ? '' : 'disabled'}>
      ${icon(checked ? 'Lock' : 'Eye')}<span>${escape(f.name)}<small>${checked ? 'Masqué' : 'Autorisé'} · ${f.packs.map((p) => p.slice(-2)).join(' + ')}</small></span>
    </button>`
    })
    .join('')
  const entries = packs
    .map((p) => {
      const selected = g.enabled.includes(p.id)
      const hidden = filterIds.some((id) => filters[id].packs.includes(p.id))
      const count = creatures.filter((r) => r.pack === p.id).length
      const name = hidden ? 'Extension masquée' : p.required ? 'Bestiaire de la demeure' : p.name
      const info = p.required
        ? 'Permanent'
        : hidden
          ? selected
            ? 'Activé · masqué'
            : 'Masqué'
          : selected
            ? 'Activé'
            : 'Désactivé'
      return `<button data-act="pack:${escape(p.id)}" class="entry" aria-pressed="${selected}" ${playing && !p.required ? '' : 'disabled'}>
      <span>${escape(name)}<small>${escape(p.id)} · ${count} fiches · ${info}</small></span>
      <b>${hidden ? icon('Lock') : selected ? icon('Check') : '＋'}</b>
    </button>`
    })
    .join('')
  return `<section class="veil-count" aria-live="polite">
    <strong>${visible}<small> / ${creatures.length}</small></strong>
    <div>Fiches visibles<small>${total} pack${total > 1 ? 's' : ''} en jeu${masked ? ' · ' + masked + ' dossier' + (masked > 1 ? 's masqués' : ' masqué') : ''}</small></div>
  </section>
  ${playing && g.state.trail ? btn('go:basket', icon('Sparkles') + (g.state.basket?.outing ? 'Reprendre la piste des lucioles' : 'Ouvrir le panier des lucioles'), 'primary') : ''}
  <h3>Filtres de contenu</h3>
  <p>${playing ? 'Choisissez les thèmes à masquer. Vos packs et vos résidents restent enregistrés.' : 'Les filtres et les extensions se règlent dans chaque partie.'}</p>
  <div class="veil-grid">${tags}</div>
  <h3>Collection</h3>
  <p>Les portraits sont originaux. Les interactions de soin sont les mêmes pour tous les résidents. Les mascottes Chibi ont des gestes ludiques et des voix propres.</p>
  <div class="rows">${entries}</div>`
}
