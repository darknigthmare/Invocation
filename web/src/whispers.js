import './whispers.css'
import { game as g, settings, keyHint } from './game.js'
import { btn, ib, icon, cap, cell, escape } from './ui.js'
import { mapButton, alertButton } from './estate.js'
import { charms, needs, createConcord } from './concord.js'

const names = ['Lune', 'Plume', 'Soleil']
const emblems = ['Moon', 'Feather', 'Sun']
export const duet = createConcord()

function row(player) {
  const done = duet.waiting === player
  const keys = player === 1 ? ['1', '2', keyHint('Digit3')] : ['←', '↓', '→']
  const objects = player === 1
  const actions = (objects ? charms : needs).map((charm, i) =>
    btn(
      (player === 1 ? 'present:' : 'second:') + charm,
      '<kbd>' +
        keys[i] +
        '</kbd>' +
        (objects
          ? icon(emblems[i]) + names[i]
          : icon(['Heart', 'Moon', 'Smile'][i]) + ['Calme', 'Repos', 'Jeu'][i]),
      'gift ' + (objects ? charm : 'meaning'),
      done,
    ),
  )
  return (
    '<div class="w-choices">' +
    (duet.team ? '<b>J' + player + (done ? ' ✓' : '') + '</b>' : '') +
    actions.join('') +
    '</div>'
  )
}

function message(e) {
  if (!e)
    return g.ids.length
      ? 'Réactivez un pack ou levez le filtre de ce résident.'
      : 'Pour entendre les murmures, confiez une créature à un habitat.'
  if (e.escaped)
    return e.bond.ready
      ? 'Son lien vibre encore. Rappelez ce résident au cercle.'
      : 'Ce résident a fui. Reconfinez-le dans un habitat alimenté.'
  if (!e.habitat) return 'Transférez ce spécimen dans un habitat pour nouer un lien.'
  if (e.bond.ready) return 'Le lien est tissé. En cas de fuite, vous pourrez le rappeler au cercle.'
  if (!g.state.power[e.habitat]) return 'Le courant est coupé dans sa cellule.'
  return e.bond.clue
}

function controls(e) {
  const action = (id, glyph, label) => btn(id, icon(glyph) + label, 'w-action')
  if (!e)
    return g.ids.length
      ? action('go:grimoire', 'BookOpen', 'Grimoire')
      : action('go:ritual', 'Orbit', 'Invoquer') + action('open:brief', 'ScanEye', 'La première garde')
  if (e.escaped && e.bond.ready) return action('recall', 'Waves', 'Rappeler au cercle')
  if (!e.habitat) return action('go:habitat', 'Castle', e.escaped ? 'Reconfiner' : 'Transférer')
  if (!g.state.power[e.habitat]) return action('salon-power', 'Zap', 'Rétablir le courant')
  if (e.bond.ready) {
    const reward = g.state.contracts.find((c) => c.id === 'bond')
    return (
      (reward && !reward.claimed ? action('claim:bond', 'Coins', 'Recevoir 55 crédits') : '') +
      action('visit-ward', 'ScanEye', 'Voir la cellule')
    )
  }
  const who = duet.waiting === 1 ? 2 : 1
  const hint = duet.team
    ? duet.waiting
      ? 'Au tour de J' + who + (who === 2 ? ' · Quel est son besoin ?' : ' · Quel talisman ?')
      : 'J1 choisit le talisman · J2 interprète le besoin'
    : settings.hints
      ? 'Glissez un talisman vers le résident ou choisissez son symbole'
      : ''
  return (
    '<div class="w-votes"><div class="w-tip" role="status">' +
    hint +
    '</div>' +
    row(1) +
    (duet.team ? row(2) : '') +
    '</div>'
  )
}

export function whisperHud() {
  const ids = g.visibleIds
  const e = ids.includes(g.uid) && g.entity
  const bond = e ? e.bond : {}
  const name = e ? cap(g.name) : 'Le salon est vide'
  const title = e ? (e.habitat ? cell(e.habitat) : e.escaped ? 'En fuite' : 'Au cercle') : 'Aucun résident'
  const jewels = [1, 2, 3].map((n) => '<i class="' + (n <= bond.progress ? 'lit' : '') + '"></i>').join('')
  const step = e
    ? '<div class="w-jewels" data-progress="' +
      bond.progress +
      '" aria-label="' +
      bond.progress +
      ' accords sur 3">' +
      jewels +
      '</div>'
    : ''
  const arrows = (dir) =>
    ids.length > 1
      ? ib(
          'listen:' + dir,
          dir < 0 ? 'ArrowLeft' : 'ArrowRight',
          dir < 0 ? 'Résident précédent' : 'Résident suivant',
        )
      : ''
  if (g.form.portrait && e)
    return `<section class="whisper w-portrait">
    <div class="w-nav"><div class="w-heading">${name}</div>
    ${ib('portrait', 'X', 'Quitter le portrait')}</div>
    <div class="w-foot">${arrows(-1)}<div class="w-camera">
      <div class="w-tip">Touchez l’image pour guider son regard</div>
      ${btn('photo', icon('Camera') + ' Photographier', 'w-action')}
    </div>${arrows(1)}</div></section>`
  const swap = bond.request
    ? btn(
        'duet',
        icon(duet.team ? 'Check' : 'Users') + (duet.team ? 'Duo local' : 'Jouer à deux'),
        'w-mode',
        false,
        duet.team ? 'Revenir en solo' : 'Jouer à deux sur cet écran',
      )
    : ''
  return `<section class="whisper${duet.team && bond.request ? ' duet' : ''}">
    <div class="w-nav">
      <div class="w-heading">Salon des murmures</div>
      <div class="w-tools">${mapButton()}${ib('photo', 'Camera', 'Photo sans interface')}${ib('open:saves', 'Save', 'Sauvegardes')}${ib('open:pause', 'Menu', 'Pause')}</div>
    </div>
    <div class="w-profile">${arrows(-1)}<div><span>${title}</span><strong>${name}</strong>
      ${e ? '<small>' + icon('Heart') + 'Confiance ' + e.trust + ' %</small>' : ''}</div>${arrows(1)}
    </div>
    <div class="w-clue" aria-live="polite">${step}<p>${escape(message(e))}</p>
      ${bond.reaction ? '<span class="' + (bond.accepted === false ? 'refused' : '') + '">' + escape(bond.reaction) + '</span>' : ''}
    </div>
    <div class="w-side">${swap}${btn('open:duplex', icon('Network') + (g.state.duplex?.outcome === null ? 'Duo en attente' : 'Deux écrans'), 'w-mode')}${e ? btn('portrait', icon('Aperture') + ' Portrait', 'w-mode') : ''}${alertButton()}</div>
    <div class="w-foot">${ib('sanctuary', 'House', 'Retour au sanctuaire')}
      <div class="w-actions">${controls(e)}</div>
      ${ib('go:gallery', 'ScanEye', 'Galerie des Veilleurs')}</div>
  </section>`
}
