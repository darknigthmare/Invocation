import './veils.css'
import { escape, icon, btn, field, options } from './ui.js'

// The preview is never written to the save. Applying it replaces only
// the list of enabled packs. Theme and card masks remain independent.
function selection(g, filterIds) {
  const { collections, packs, filters, creatures } = g.catalog
  const rows = Object.entries(collections)
  const current = rows.find(([, p]) => p.packs.join('/') === g.enabled.join('/'))
  const key = g.form.collectionKey || current?.[0] || 'custom'
  const list = collections[key]?.packs ?? g.enabled
  const suspended = new Set(filterIds.flatMap((id) => filters[id].packs))
  const hidden = new Set(g.state.masked_families)
  const count = creatures.filter(
    (r) => list.includes(r.pack) && !suspended.has(r.pack) && !hidden.has(r.id),
  ).length
  const names = list
    .filter((p) => p !== 'CORE')
    .map((id) => id.slice(3))
    .join(' · ')
  const same = list.join('/') === g.enabled.join('/')
  const blades = packs
    .map(
      (
        { id },
        i,
      ) => `<g transform="rotate(${i * 30})" class="${list.includes(id) ? (suspended.has(id) ? 'slot-closed' : 'slot-on') : ''}">
    <path d="M0 -46 L6 -32 L0 -18 L-6 -32Z"/><path d="M0 -36 L0 -30" fill="none"/></g>`,
    )
    .join('')
  return `<section class="veil-presets">
    <div><svg viewBox="-51 -51 102 102" aria-hidden="true"><circle r="50"/><circle r="47"/>${blades}
    <circle r="16"/><path d="M0 -12L3 -3L12 0L3 3L0 12L-3 3L-12 0L-3 -3Z"/></svg>
    <div><small>Sélection en jeu</small><strong>${escape(current?.[1].label ?? 'Sur mesure')}</strong></div></div>
    ${field('Préparer une collection', 'collectionKey', options([['custom', 'Sur mesure'], ...rows.map(([k, p]) => [k, p.label])], key))}
    <p aria-live="polite">${count} fiches visibles · Demeure ${names ? '+ ' + names : 'seule'}</p>
    ${list.some((p) => ['DLC02', 'DLC07'].includes(p) && !suspended.has(p)) ? '<small class="age-caution">Cette sélection comprend des extensions réservées aux adultes.</small>' : ''}
    ${key === 'custom' ? '<small>Composez votre sélection dans la liste des extensions.</small>' : btn('collection:' + key, same ? icon('Check') + 'Sélection active' : 'Appliquer cette sélection', 'primary', same)}
    <small>Vos filtres et vos dossiers masqués sont conservés.</small>
  </section>`
}

function hiddenList(g) {
  const ids = g.state.masked_families
  if (!ids?.length) return ''
  return `<section><h3>Fiches masquées · ${ids.length}</h3>
    <p>Les numéros remplacent les noms et les portraits. Les thèmes masqués restent prioritaires.</p>
    <div class="veil-return">${ids.map((id) => btn('mask-family:' + id, '<b>' + escape(id) + '</b>' + icon('Eye') + ' Rétablir', 'tool', false, 'Rétablir la fiche ' + id)).join('')}</div>
  </section>`
}

export function packShelf(g, playing) {
  const { packs, creatures, filters } = g.catalog
  const filterIds = playing ? (g.state.content_filters ?? []) : []
  const visible = creatures.filter((row) => g.available(row.id)).length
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
  ${playing && g.state.armature ? btn('dynamo-open', icon('Cog') + 'Forge des orages · Assemblage', 'primary') : ''}
  ${playing && g.state.observatory ? btn('sky-open', icon('Telescope') + 'Musée du multivers · ' + g.state.observatory.relics.length + ' / 12', 'primary') : ''}
  ${playing && g.state.exchange ? btn('line-open', icon('PhoneCall') + 'Standard des curiosités · ' + g.state.exchange.rate + ' %', 'primary') : ''}
  ${playing && g.state.trail ? btn('go:basket', icon('Sparkles') + (g.state.basket?.outing ? 'Reprendre la piste des lucioles' : 'Ouvrir le panier des lucioles'), 'primary') : ''}
  ${playing ? selection(g, filterIds) + hiddenList(g) : ''}
  <h3>Filtres de contenu</h3>
  <p>${playing ? 'Choisissez les thèmes à masquer. Vos packs et vos résidents restent enregistrés.' : 'Les filtres et les extensions se règlent dans chaque partie.'}</p>
  <div class="veil-grid">${tags}</div>
  <h3>Extensions</h3>
  <p>Les portraits sont originaux. Les interactions de soin sont les mêmes pour tous les résidents. Les mascottes Chibi ont des gestes ludiques et des voix propres.</p>
  <div class="rows">${entries}</div>`
}
