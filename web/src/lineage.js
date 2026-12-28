import { game as g } from './game.js'
import { btn, escape, ib, icon, options, species } from './ui.js'
import './lineage.css'

// Each silhouette is reduced to a constellation. The large seal and its
// small relatives share the same drawing even on a narrow panel.
const stars = {
  biped: '-13,-11 -8,-2 0,-7 8,-2 13,-11 10,4 0,14 -10,4 -13,-11 -5,4 0,8 5,4 13,-11',
  quadruped: '-13,9 -8,-4 -12,-11 -8,-4 5,-3 9,-11 15,-4 9,0 10,10 5,-3 -8,-4 -3,9',
  flying: '-15,-7 -8,-6 0,1 8,-6 15,-7 9,3 0,8 -9,3 -15,-7 -5,0 0,1 0,-6 0,1 5,0 15,-7',
  serpentine: '-9,11 0,13 10,8 7,2 -7,-1 -9,-7 -3,-13 7,-10 3,-5 -3,-13',
  floating: '0,-14 8,-6 6,3 11,12 0,6 -11,12 -6,3 -8,-6 0,-14 0,0 8,-6 0,0 -8,-6',
  arachnid: '-14,6 -8,-5 0,0 8,-5 14,6 8,-5 11,-11 0,0 -11,-11 -8,-5 0,0 -7,12 0,0 7,12',
  amorphous: '-13,6 -8,-3 0,-12 8,-5 13,3 7,12 0,6 -7,10 -13,6 -2,0 8,-5',
  articulated_object: '0,-14 12,-6 12,7 0,14 -12,7 -12,-6 0,-14 0,0 12,-6 0,0 -12,-6 0,0 0,14',
}
function seal(rig) {
  const shape = stars[rig] || stars.floating
  const points = [...new Set(shape.split(' '))]
  return `<svg class="kin-seal" aria-hidden="true" viewBox="-25 -25 50 50">
    <g fill="none" stroke="currentColor">
      <circle r="22.5" stroke-dasharray=".65 2.295" stroke-width="1.7"/>
      <circle r="19.7" stroke-width=".58"/>
      <polyline stroke-width=".92" points="${shape}"/>
    </g>
    <g fill="currentColor">${points.map((p) => `<circle transform="translate(${p})" r="1.5"/>`).join('')}</g>
  </svg>`
}

function origin(e) {
  if (e.echo_of) return 'Écho'
  if (e.genome.version === g.catalog.nacre?.version) return e.parents.length === 1 ? 'Division' : 'Fusion'
  if (e.parents.length) return 'Hybridation'
  if (e.egg_seed != null) return 'Éclosion'
  return 'Invocation'
}

// Breadth first, recording an ancestor only at its nearest generation.
// Never infer genetic descent from a magical echo or traverse a hidden pack.
function ancestors(uid, entities, active) {
  const generations = []
  const seen = new Set([uid])
  let last = [uid]
  while (last.length) {
    const row = []
    for (const id of last) {
      for (const parent of entities[id].parents) {
        if (!active.has(parent) || seen.has(parent)) continue
        row.push(parent)
        seen.add(parent)
      }
    }
    if (row.length) generations.push(row)
    last = row
  }
  return generations
}

function transmissions(uid, subject, active, name, traits, values) {
  const birth = g.state.transmissions?.[uid]
  const parents = subject.parents
  const label = (v) => escape(values[v] ?? v)
  const rows = []
  if (parents.length && !parents.every((id) => active.has(id))) {
    rows.push('<p>Transmission masquée tant qu’un parent est masqué.</p>')
  } else if (birth) {
    const original = { ...subject.anatomy }
    for (const change of [...subject.mutations].reverse()) original[change.trait] = change.before
    const donors = parents.map((id) => escape(name(id)) + ' · ' + escape(id.slice(0, 6)))
    if (birth.loom)
      rows.push(
        '<h3>Métier des lignées</h3><p>Famille et tempérament de ' +
          donors[birth.loom.root] +
          '<br>Graine ' +
          escape(birth.loom.seed) +
          '</p>',
      )
    const masks = Object.values(birth.traits)
    const total = (mask) => masks.filter((m) => m === mask).length
    rows.push(`<h3>À la naissance · Cycle ${birth.cycle}</h3>
      <p>${donors[0]} · ${total(1)} propres<br>${donors[1]} · ${total(2)} propres<br>En commun · ${total(3)} sur ${masks.length} traits</p>`)
    for (const [k, m] of Object.entries(birth.traits)) {
      rows.push(`<div class="row"><span>${escape(traits[k] ?? k)} · ${label(original[k])}</span>
        <small>${m === 3 ? 'Les deux parents' : donors[m - 1]}</small></div>`)
    }
  } else if (subject.genome.version === g.catalog.nacre?.version && !subject.echo_of) {
    const entry = g.state.nacre.history.find((r) => r.children.includes(uid))
    if (entry) {
      const { choice, kind, course } = entry.plan
      const other = entry.children.find((k) => k !== uid)
      const original = { ...subject.anatomy }
      for (const m of [...subject.mutations].reverse()) original[m.trait] = m.before
      rows.push(`<h3>Chambre de nacre · Cycle ${entry.cycle}</h3>
        <p>Parcours ${course + 1} · ${entry.moves} poussées</p>`)
      if (kind === 'split') {
        rows.push(
          `<p>Division · ${escape(traits[choice])} · ${label(original[choice])} · ${original.scale_percent} %</p>`,
        )
        if (active.has(other))
          rows.push(
            btn(
              'lineage:' + other,
              'Autre descendant · ' + escape(name(other)) + ' · ' + escape(other.slice(0, 6)),
              'tool',
            ),
          )
      } else {
        rows.push(`<p>Fusion · Tempérament de ${escape(name(parents[0]))}</p>`)
        const bodies = parents.map((id, i) => {
          const e = g.state.entities[id],
            a = { ...e.anatomy }
          for (const m of e.mutations.slice(entry.plan.edits[i]).reverse()) a[m.trait] = m.before
          return a
        })
        for (const [k, i] of [
          ['palette', 0],
          ['head', 0],
          ['eyes', 0],
          ['surface', 1],
          ['arms', 1],
          ['tail', 1],
        ]) {
          const from = original[k] === bodies[i][k] ? escape(name(parents[i])) : 'Colonie'
          rows.push(
            `<div class="row"><span>${escape(traits[k])} · ${label(original[k])}</span><small>${from}</small></div>`,
          )
        }
      }
    }
  } else if (parents.length) {
    rows.push('<p>La partie ne contient pas le relevé de naissance de cet hybride.</p>')
  }
  if (subject.mutations.length) {
    rows.push('<h3>Traits acquis</h3>')
    for (const m of subject.mutations)
      rows.push(`<div class="row"><span>${escape(traits[m.trait] ?? m.trait)} · ${label(m.before)} → ${label(m.after)}</span>
      <small>Âge · ${m.age} h</small></div>`)
  }
  return rows.length ? '<section class="kin-inheritance">' + rows.join('') + '</section>' : ''
}

export function lineage(traits, values) {
  const ids = g.registry
  const active = new Set(ids)
  if (!ids.length)
    return g.ids.length
      ? `<p>Réactivez les packs ou levez les filtres de vos spécimens pour retrouver leurs lignées.</p>`
      : `<p>La première invocation ou éclosion ouvrira une lignée dans le grimoire.</p>${btn('go:ritual', icon('Orbit') + ' Ouvrir le rituel', 'tool')}`

  const entities = g.state.entities
  const uid = active.has(g.form.lineage) ? g.form.lineage : active.has(g.uid) ? g.uid : ids[0]
  g.form.lineage = uid
  const subject = entities[uid]
  const [parents = [], ...older] = ancestors(uid, entities, active)
  const source = active.has(subject.echo_of) && subject.echo_of !== uid ? [subject.echo_of] : []
  const children = ids.filter((id) => id !== uid && entities[id].parents.includes(uid))
  const echoes = ids.filter((id) => id !== uid && entities[id].echo_of === uid)
  const name = (id) => {
    const e = entities[id]
    const type = g.byId[e.genome.family].name
    return e.name || type[0].toUpperCase() + type.slice(1)
  }
  const label = (id) =>
    name(id) + ' · ' + id.slice(0, 6) + (g.state.plates?.[id]?.departed != null ? ' · Parti' : '')

  function link(id) {
    const e = entities[id]
    return `<div class="kin-link">
      ${btn('lineage:' + id, seal(e.genome.rig) + `<span><b>${escape(name(id))}</b><small>${escape(e.genome.family)} · ${escape(id.slice(0, 6))}</small></span>`, 'kin-person', false, 'Suivre ' + label(id))}
      ${ib('kincompare:' + id, 'GitCompare', 'Comparer en 3D avec ' + label(id))}
    </div>`
  }
  function branch(title, members, echo = false) {
    if (!members.length) return ''
    return `<section class="kin-branch${echo ? ' kin-echo' : ''}">
      <h4>${title}${members.length > 1 ? ' · ' + members.length : ''}</h4>
      <div class="kin-links">${members.map(link).join('')}</div>
    </section>`
  }
  const up =
    parents.map((id, i) => branch('Parent ' + (i + 1), [id])).join('') +
    branch('Source de l’écho', source, true)
  const down =
    branch(children.length === 1 ? 'Enfant' : 'Enfants', children) +
    branch(echoes.length === 1 ? 'Écho' : 'Échos', echoes, true)
  const further = older.length
    ? `<details class="kin-history"><summary>Ascendance · ${older.length + 1} générations</summary>
    ${older.map((row, i) => branch('Génération −' + (i + 2), row)).join('')}</details>`
    : ''
  const f = subject.genome
  const method = origin(subject)
  return `<div class="lineage">
    <div class="kin-controls">
      <select aria-label="Sujet de la lignée" data-field="lineage">${options(
        ids.map((id) => [id, label(id)]),
        uid,
      )}</select>
      <div class="kin-key"><span>Filiation</span><span class="kin-echo">Écho</span></div>
    </div>
    <div class="kin-tree">
      ${up && `<div class="kin-up">${up}</div>`}
      <section class="kin-center${subject.echo_of ? ' kin-echo' : ''}" aria-live="polite">
        ${seal(f.rig)}
        <div><small>${g.state.plates?.[uid]?.departed != null ? 'Parti au cycle ' + g.state.plates[uid].departed : method} · ${escape(species[f.rig])}</small>
          <h4>${escape(name(uid))}</h4>
          <small>${escape(f.family)} · Stabilité ${Math.round(f.stability * 100)} %</small>
        </div>
      </section>
      ${down && `<div class="kin-down">${down}</div>`}
    </div>
    ${!up && !down ? '<p>Ce spécimen n’a pas encore de lien visible. Les hybridations et les échos ajoutent des branches à sa lignée.</p>' : `<div class="kin-help"><small>Sélectionnez un nom pour suivre sa lignée.</small><small>${icon('GitCompare')} Comparer en 3D</small></div>`}
    ${transmissions(uid, subject, active, name, traits, values)}
    ${further}
    ${ids.length < Object.keys(entities).length ? `<small>Certains spécimens sont masqués. Consultez les packs et les filtres.</small>` : ''}
  </div>`
}
