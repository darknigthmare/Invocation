import { game as g } from './game.js'
import { btn, cap, icon, escape } from './ui.js'

const name = (id) => cap(g.byId[id].name)
export const eggType = () => g.state.egg?.archetype ?? g.form.eggType
export function nursery() {
  const { egg, clock, inventory } = g.state
  const type = eggType(),
    recipe = g.catalog.eggs[type]
  if (!g.available(type)) {
    return (
      '<p>' +
      (egg ? 'Œuf conservé · La fiche est masquée.' : 'Les trois fiches de la nurserie sont masquées.') +
      '</p>' +
      btn('show-packs', 'Gérer la collection', 'primary')
    )
  }
  const requirements = Object.entries(recipe.ingredients)
  const funded = requirements.every(([id, n]) => inventory[id] >= n)
  const choices = Object.keys(g.catalog.eggs)
    .filter((id) => g.available(id))
    .map((id) => btn('egg:' + id, name(id), id === type ? 'active' : ''))
    .join('')
  const display = btn('admire', icon('Eye') + ' Examiner en 3D', 'tool')
  const daylight = clock.hour >= 6 && clock.hour < 18
  function charge(isDay) {
    const key = isDay ? 'light' : 'dark'
    const received = egg?.[key] || 0
    return `<div class="charge ${key} ${daylight === isDay ? 'lit' : ''}">${icon(isDay ? 'Sun' : 'Moon')}
      <span>${isDay ? 'Jour' : 'Nuit'}</span><b>${received} / ${recipe[key]} h</b>
      <progress max="${recipe[key]}" value="${received}"></progress></div>`
  }
  const header = `<div class="row"><span>Jour ${clock.day} · ${clock.hour} h</span><b>${egg?.ready ? 'Éclosion prête' : egg ? 'Incubation · ' + Math.floor(egg.growth * 100) + ' %' : 'Œuf astral'}</b></div>
    ${egg ? '<h3>' + name(type) + ' · ' + egg.archetype + '</h3>' : '<div class="tabs">' + choices + '</div>'}
    <div class="charges">${charge(true)}${charge(false)}</div>`
  if (!egg) {
    return (
      header +
      '<p>La coquille absorbe la lumière de 6 h à 18 h, puis l’obscurité jusqu’à l’aube.</p>' +
      `<label class="field">Graine de l’œuf<input data-key="eggSeed" inputmode="numeric" maxlength="20" value="${escape(g.form.eggSeed)}"></label>` +
      requirements
        .map(([id, n]) =>
          btn('shop:' + id, `<span>${name(id)}</span><b>${inventory[id] || 0} / ${n}</b>`, 'entry'),
        )
        .join('') +
      btn('incubate', 'Lancer l’incubation', 'primary', !funded || !g.form.eggSeed) +
      display +
      '<small>Les ingrédients sont consommés au départ. La nurserie accueille un seul œuf à la fois.</small>'
    )
  }
  const end = clock.hour + egg.remaining
  return (
    header +
    `<p>Graine ${escape(egg.seed)} · ${egg.ready ? 'La coquille se fend. Libérez le nouveau spécimen pour le transférer en habitat.' : 'Éclosion prévue le jour ' + (clock.day + Math.floor(end / 24)) + ' à ' + (end % 24) + ' h.'}</p>` +
    (egg.ready
      ? btn('hatch', 'Faire éclore', 'primary')
      : btn('tick:' + egg.remaining, icon('Hourglass') + ' Attendre · ' + egg.remaining + ' h', 'primary') +
        '<small>Chaque heure passe aussi pour les résidents et les cellules. Vérifiez les pannes avant d’attendre.</small>' +
        btn('open:clock', icon('Sunrise') + ' Avancer par étapes', 'tool')) +
    display
  )
}
