import './basket.css'
import { game, keyHint } from './game.js'
import { btn, ib, icon, cap, escape } from './ui.js'
import { cue } from './feedback.js'
import { impact, sound } from './sound.js'
import { basketState, basketHint, basketKey, jobs, soundPoint } from './basket-rules.js'

const current = () => basketState(game.state, game.uid)
let observer
export function endBasket() {
  observer?.disconnect()
  observer = null
}

export function basketShortcut(code) {
  return basketKey(code, current())
}
export function primaryBasket() {
  const m = current()
  if (!m) return ''
  if (m.ready) return 'basket-begin'
  if (!m.uid) return 'target:CHI-1'
  if (m.blocked || m.rest) return 'basket-care'
  // A single action key focuses a choice, but never spends the reward.
  const choice = document.querySelector(m.finished ? '.desk-jobs button:enabled' : '.desk-pin:enabled')
  choice?.focus({ preventScroll: true })
  return ''
}
export async function basketAction(key, id, { scene, act, updateHUD, go }) {
  const m = current()
  if (!m) return
  const { serial, step, entity, uid } = m
  if (key === 'basket-care') {
    if (entity && game.visibleIds.includes(uid)) game.uid = uid
    return go('habitat')
  }
  if (key === 'basket-next' && !m.searching) {
    const n = m.members.length
    if (n < 2) return
    game.uid = m.members[(m.members.indexOf(uid) + n + Number(id)) % n]
    game.record('auto')
    scene.showCreature()
    return updateHUD()
  }
  if (key === 'basket-begin' && m.ready) {
    game.uid = uid
    await act('basket_begin', { serial, uid })
    impact('wood', 0.47, soundPoint(null))
    cue('inspectDesk', 0, entity, 'greet', soundPoint(null))
  }
  if (key === 'basket-search') {
    const site = Number(id)
    if (!m.free[site]) return
    const distance = await act('basket_search', { serial, step, site })
    const point = soundPoint(site)
    impact(['pane', 'wood', 'glass', 'wood', 'seal', 'metal'][site], 0.66, point)
    if (!distance) sound('gem', point)
    cue(distance ? 'inspectDesk' : 'foundMote', 0, entity, distance ? 'greet' : 'play', point)
  }
  if (key === 'basket-finish' && m.available[jobs.indexOf(id)]) {
    await act('basket_finish', { serial, step, job: id }, () => game.state.incidents.at(-1).message)
    sound('success', soundPoint(null))
  }
  if (key === 'basket-cancel' && m.searching) {
    await act('basket_cancel', { serial, step }, 'Piste rangée · Aucune énergie dépensée')
  }
}

function jobButtons(m) {
  const labels = ['Cristal × 1', 'Semer un aster', m.wash ? 'Nettoyer × ' + m.wash : 'Cellules propres']
  if (!m.available[1]) labels[1] = 'Jardin plein'
  return (
    '<div class="desk-jobs">' +
    jobs
      .map((key, i) =>
        btn(
          'basket-finish:' + key,
          '<kbd>' + keyHint('Digit' + (i + 1)) + '</kbd>' + icon(['Gem', 'Sun', 'Sparkles'][i]) + labels[i],
          '',
          !m.available[i],
        ),
      )
      .join('') +
    '</div>'
  )
}

function cache(model, i, label) {
  const caught = model.caught.includes(i),
    distance = model.echoes[i]
  const note = caught ? 'Luciole trouvée' : distance ? 'À ' + distance + ' pas' : 'Examiner'
  const key = keyHint('Digit' + (i + 1))
  const glyph = caught ? icon('Check') : key
  const body = `<span class="desk-medal">${glyph}</span>${distance ? '<span class="desk-clue">' + distance + ' pas</span>' : ''}<b>${label}${distance ? ' · ' + distance + ' pas' : ''}</b>`
  const cls =
    'desk-pin' + (caught ? ' is-found' : distance ? ' is-read' : '') + (model.site === i ? ' is-latest' : '')
  return btn('basket-search:' + i, body, cls, !model.free[i], key + ' · ' + label + ' · ' + note)
}

export function mountBasket(hud, scene) {
  endBasket()
  const m = current()
  if (!m) {
    hud.innerHTML = btn('sanctuary', 'Retour à la demeure', 'desk-panel')
    return
  }
  const { energy, goal, rest, places } = game.catalog.basket
  const browsing = !m.searching
  const choices = m.members.length > 1 && browsing
  const name = m.members.includes(m.uid)
    ? cap(game.label(m.entity))
    : m.uid
      ? 'Ancienne piste'
      : 'Aucune mascotte'
  const score = m.caught.length
  const pins = m.canSearch ? places.map((label, i) => cache(m, i, label)).join('') : ''
  const hint = basketHint(m, places)
  const status = m.finished
    ? 'Tâche au choix · ' + m.step + ' essais'
    : m.searching
      ? 'Piste · ' + m.step + ' essai' + (m.step > 1 ? 's' : '')
      : m.rest
        ? 'Repos · ' + m.rest + ' h'
        : m.best
          ? 'Record · ' + m.best + ' essais'
          : 'Le bureau du veilleur'
  const pips = Array.from(
    { length: goal },
    (_, i) => '<i' + (i < score ? ' class="alight"' : '') + '></i>',
  ).join('')
  const tally = m.totals && browsing ? jobs.reduce((sum, k) => sum + m.totals[k], 0) : 0
  const details =
    m.finished || m.ready
      ? `−${energy} énergie · +2 confiance · Repos ${rest} h`
      : m.rest && tally
        ? `Tâches accomplies · ${tally}`
        : ''
  const action =
    m.blocked || !m.uid || m.rest
      ? !m.uid
        ? btn('target:CHI-1', icon('Orbit') + 'Préparer un mini cerbère', 'desk-start')
        : btn('basket-care', icon('Heart') + 'Revenir aux soins', 'desk-start')
      : m.finished
        ? jobButtons(m)
        : browsing
          ? btn('basket-begin', '<kbd>' + keyHint('KeyE') + '</kbd>Commencer la piste', 'desk-start')
          : ''
  hud.innerHTML = `<section class="desk" aria-label="Panier des lucioles">
 <div class="desk-heading">
  <div class="desk-title"><h2>Panier des lucioles</h2>
  <div class="desk-line"><span>${status}</span>
   ${m.searching ? '<div class="desk-score" aria-label="Lucioles retrouvées">' + pips + '<strong>' + score + ' / ' + goal + '</strong></div>' : ''}
  </div></div>
  <div class="desk-nav">${ib('sanctuary', 'House', 'Revenir à la demeure')}${ib('photo', 'Camera', 'Photo sans interface')}${ib('open:pause', 'Menu', 'Pause')}</div>
 </div>
 <div class="desk-map">${pins}</div>
 <div class="desk-panel">
   <div class="desk-person">${choices ? ib('basket-next:-1', 'ChevronLeft', 'Mascotte précédente') : ''}
     <span>${name}</span>
     ${choices ? ib('basket-next:1', 'ChevronRight', 'Mascotte suivante') : ''}
   </div>
   <p role="status">${escape(hint)}</p>
   ${action}
   ${details ? '<div class="desk-details">' + details + '</div>' : ''}
   ${m.searching ? btn('basket-cancel', 'Abandonner la piste', 'desk-stop') : ''}
 </div></section>`
  const root = hud.querySelector('.desk'),
    panel = root.querySelector('.desk-panel'),
    header = root.querySelector('.desk-heading')
  const buttons = Array.from(root.querySelectorAll('.desk-pin'))
  function fit() {
    if (!root.isConnected) return
    const h = Math.max(1, root.clientHeight)
    const top = header.getBoundingClientRect().bottom / h
    const bottom = 1 - panel.getBoundingClientRect().top / h
    const points = scene.deskFrame(top, bottom)
    for (let i = 0; i < buttons.length; i++) {
      if (!points[i]) return
      const {
          label: [x, y],
          hot: [, sy],
        } = points[i],
        style = buttons[i].style
      style.left = x * 100 + '%'
      style.top = y * 100 + '%'
      style.setProperty('--reach', Math.max(0, Math.round((y - sy) * h)) + 'px')
    }
  }
  observer = new ResizeObserver(fit)
  for (const el of [header, panel, root]) observer.observe(el)
  fit()
}
