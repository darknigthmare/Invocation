import './mortar.css'
import { game, keyHint } from './game.js'
import { btn, ib, icon } from './ui.js'
import { impact, sound } from './sound.js'

const empty = { version: 0, tray: 0, travel: 0, milled: 0 }
const store = () => game.state.mortar || empty
const fangs = () => game.state.inventory['ANA-001'] || 0
const pct = (n) => Math.floor((100 * n) / 400)
let cancel
export function endMill() {
  cancel?.()
  cancel = null
}
export function primaryMill() {
  const { travel, tray } = store()
  if (!tray) return fangs() ? 'mill-load:1' : 'shop:ANA-001'
  return travel === 400 ? 'mill-collect' : 'mill-press:' + (100 - (travel % 100))
}
export async function millAction(key, id, act) {
  const move = key.slice(5)
  const version = store().version
  const amount = id ? Number(id) : undefined
  const result = await act(
    'mill',
    { move, version, amount },
    move === 'return'
      ? 'Crocs restitués'
      : move === 'collect'
        ? 'Cendre infernale recueillie × ' + store().tray
        : undefined,
  )
  if (move === 'press') {
    if (result % 100 === 0) {
      impact('stone', 0.87)
      impact('rubble', 0.48)
    } else impact('metal', 0.22)
  } else sound(move === 'collect' ? 'success' : 'latch')
}

export function mountMill(hud, scene, dispatch) {
  endMill()
  const { tray, travel, milled } = store()
  const ready = travel === 400
  const kbd = '<kbd>' + keyHint('KeyE') + '</kbd>'
  const main = ready ? 'Recueillir la cendre' : 'Abaisser le pilon'
  const first = Array.from({ length: 3 }, (_, i) =>
    btn(
      'mill-load:' + (i + 1),
      (i ? '' : kbd) + (i ? 'Charger × ' + (i + 1) : 'Charger × 1'),
      i ? '' : 'mill-main',
      fangs() < i + 1,
    ),
  ).join('')
  const strokes = [1, 2, 3, 4]
    .map((i) => `<i style="--level:${Math.max(0, Math.min(100, travel - 100 * (i - 1)))}%"></i>`)
    .join('')
  hud.innerHTML = `<section class="mill" aria-label="Mortier de la Forge">
    <div class="upper">
      <div><div class="location">Mortier de la Forge</div>
      <span class="mill-stock">${icon('Gem')} Crocs · ${fangs()}<b></b>${icon('Flame')} Cendre · ${game.state.inventory['POU-004'] || 0}</span></div>
      <div class="right">${ib('go:alchemy', 'FlaskConical', 'Revenir à l’atelier')}${ib('photo', 'Camera', 'Photo sans interface')}${ib('open:pause', 'Menu', 'Pause')}</div>
    </div>
    ${tray && !ready ? `<div class="mill-drag" aria-hidden="true"><div>${icon('ArrowRight')}</div></div>` : ''}
    <div class="mill-panel">
      <div class="mill-mark">${icon(tray ? 'Flame' : 'Gem')} ${tray ? 'Sur le plateau · ' + tray : 'Parts recueillies · ' + milled}</div>
      ${tray ? `<div class="mill-progress" role="progressbar" aria-label="Broyage" aria-valuenow="${pct(travel)}">${strokes}<b>${pct(travel)} %</b></div>` : ''}
      <p role="status">${!tray ? 'Un croc volcanique donne une part de cendre infernale.' : ready ? 'Poudre fine · Le tiroir est prêt.' : 'Glissez le pilon vers le bas ou pressez le bouton. Passe ' + (1 + Math.floor(travel / 100)) + ' sur 4.'}</p>
      <div class="mill-row">${tray ? btn(primaryMill(), kbd + main, 'mill-main') + btn('mill-return', 'Restituer × ' + tray) : fangs() ? first : btn('shop:ANA-001', 'Trouver un croc', 'mill-main')}</div>
    </div>
  </section>`
  const pad = hud.querySelector('.mill-drag')
  if (!pad) return
  const bar = hud.querySelector('.mill-progress')
  const labels = bar.querySelectorAll('i')
  const label = bar.querySelector('b')
  let pointer,
    start,
    amount = 0
  function move(e) {
    if (e.pointerId !== pointer) return
    amount = Math.max(
      0,
      Math.min(100 - (travel % 100), Math.round(((e.clientY - start) * 100) / (innerHeight * 0.168))),
    )
    const total = travel + amount
    labels[Math.floor(travel / 100)].style.setProperty('--level', (travel % 100) + amount + '%')
    label.textContent = pct(total) + ' %'
    bar.setAttribute('aria-valuenow', pct(total))
    scene.millPreview(amount)
  }
  function stop(e) {
    if (pointer == null || pointer !== e.pointerId) return
    if (e.type === 'pointerup') move(e)
    pointer = null
    pad.classList.remove('down')
    if (amount > 0) dispatch('mill-press:' + amount)
    else scene.millPreview(0)
  }
  pad.addEventListener('pointerdown', (e) => {
    if (pointer != null || e.button !== 0 || game.pending) return
    pad.setPointerCapture(e.pointerId)
    pointer = e.pointerId
    start = e.clientY
    amount = 0
    pad.classList.add('down')
  })
  pad.addEventListener('pointermove', move)
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(name, stop)
  cancel = () => {
    if (pointer != null) {
      pad.releasePointerCapture(pointer)
      pointer = null
      scene.millPreview(0)
    }
  }
}
