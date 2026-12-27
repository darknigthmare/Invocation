import './central.css'
import { game as g, settings } from './game.js'
import { $ } from './ui.js'
import { residentVoice, residentCaption, phoneNoise } from './sound.js'
import { dialCaption } from './dial-sound.js'
import { follow, release, digits, isTap } from './dial-rules.js'
import { centralStage } from './dial-stage.js'
import { sheet } from './dial-book.js'
export { template } from './dial-book.js'

export function connect({ scene, dispatch, notify, finish, origin }) {
  const desk = $('#line-desk'),
    foot = $('#line-foot'),
    frame = $('#line-frame'),
    indication = $('#line-caption')
  const turn = $('#line-turn'),
    marks = $('#line-marks')
  const spec = g.catalog.telephone
  const roster = Object.keys(spec.guests).filter((f) => g.available(f))
  const state = () => g.state.exchange
  const call = () => state()?.line
  let tab = 0,
    family = call()?.family ?? roster[0],
    chapter = call()?.case ?? 0,
    category = family
  let stage,
    disposed = false,
    hand,
    dragDigit = null,
    receipt = null,
    matches = null,
    confirm = false
  const ready = () => tab === 0 && call()?.up && call().digits.length < 3 && !confirm
  let timer
  function say(message) {
    clearTimeout(timer)
    indication.textContent = message
    if (message !== direction())
      timer = setTimeout(() => {
        if (!hand && !disposed) indication.textContent = direction()
      }, 3260)
  }
  function direction() {
    if (tab === 1) return 'Un objet par correspondant · Une seule invitation'
    if (tab === 2) return 'Les horaires suivent l’horloge de votre partie.'
    if (receipt) return 'Demande traitée · La ligne est libre.'
    if (state().held) return 'La ligne attend votre retour.'
    if (!call()) return 'L’essai ne consomme aucun ingrédient.'
    if (!call().up) return 'Décrochez le combiné avec E ou le bouton Décrocher.'
    return ready()
      ? 'Tournez le cadran jusqu’à la butée, touchez un chiffre ou utilisez les touches 0 à 9.'
      : 'Touchez le centre du cadran ou tapez E pour relier les postes.'
  }
  function speak(reaction) {
    const e = { genome: { rig: 'articulated_object', family, seed: spec.guests[family].genome } }
    residentVoice(e, reaction)
    if (settings.captions) say(residentCaption(e, reaction))
  }
  function clear() {
    hand = null
    turn.hidden = true
    stage?.pull(null)
  }
  function resize() {
    if (!stage) return
    if (hand) clear()
    const box = frame.getBoundingClientRect()
    stage.resize(box)
    const points = digits.map(stage.anchor)
    const size = 0.876 * Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y)
    marks.innerHTML = points
      .map(
        ({ x, y }, i) =>
          `<i data-digit="${digits[i]}" style="left:${x - box.x}px;top:${y - box.y}px;width:${size}px;height:${size}px"></i>`,
      )
      .join('')
    const tip = stage.hook()
    if (tab === 0 && call() && !call().up && !confirm) {
      marks.insertAdjacentHTML(
        'beforeend',
        `<i id="line-hook" style="left:${tip.x - box.x}px;top:${tip.y - box.y}px;width:${size * 3.4}px;height:${size * 0.71}px"></i>`,
      )
    }
  }
  function paint(event = null, reset = false, caption = '') {
    const old = desk.scrollTop
    const focused = document.activeElement
    const key = focused.dataset.act
    const field = focused.id
    if (tab === 0 && (call() || receipt)) {
      const c = call() || receipt
      family = c.family
      chapter = c.case
    } else if (tab === 1) family = category
    const live = tab === 0 && call()
    sheet({ tab, family, chapter, roster, receipt, confirm, matches })
    frame.classList.toggle('line-playing', !!ready())
    stage.place(
      {
        family,
        guest: spec.guests[family],
        case: chapter,
        up: !!live?.up,
        waiting: !!live && !live.up,
        digits: live?.digits ?? (tab === 0 ? receipt?.digits : '') ?? '',
        stamps: state().trophies.length,
      },
      event,
    )
    resize()
    desk.scrollTop = reset ? 0 : old
    const kept = key
      ? [...$('.line-grid').querySelectorAll('button:enabled')].find((o) => o.dataset.act === key)
      : null
    if (kept) kept.focus({ preventScroll: true })
    else if (field?.startsWith('line-') && document.getElementById(field))
      document.getElementById(field).focus({ preventScroll: true })
    else if (event || reset) {
      const target = foot.querySelector('.primary:enabled') ?? desk.querySelector('button:enabled,select')
      target?.focus({ preventScroll: true })
    }
    say(caption || direction())
  }
  async function commit(move, value, pulled = false) {
    const prior = call()
    const result = await g.act('exchange', { revision: state().revision, move, value, family })
    if (disposed) return
    confirm = false
    matches = null
    const event = {}
    let sound = move,
      caption = ''
    if (move === 'send') {
      if (result.connected) {
        sound = 'connect'
        receipt = { ...prior, ...result }
        category = prior.family
        event.correct = true
      } else {
        sound = 'wrong'
        matches = result.matches
        event.miss = true
      }
    }
    if (move === 'dial') {
      event.digit = value
      event.hand = pulled
      caption = 'Chiffre ' + value + ' · ' + (value || 10) + ' cran' + (value === 1 ? '' : 's')
    }
    if (move === 'rate' && value && state().line && !state().held) tab = 0
    if (move === 'demo' || move === 'hang') receipt = null
    if (move !== 'rate') phoneNoise(sound, value)
    paint(event, !['dial', 'erase'].includes(move), settings.captions ? caption || dialCaption[sound] : '')
    if (move === 'lift' || result.connected) speak(result.connected ? 'play' : 'greet')
    if (g.unsaved) notify('Espace de sauvegarde insuffisant.')
  }
  async function action(key, id) {
    if (hand || disposed) return
    if (key === 'line-tab') {
      tab = Number(id)
      confirm = false
      if (tab === 0 && !call() && !receipt) family = category
      return paint(null, true)
    }
    if (key === 'line-page') {
      if (!roster.includes(id)) return
      category = id
      confirm = false
      return paint()
    }
    if (key === 'line-invite') {
      if (!confirm) {
        confirm = true
        return paint(
          null,
          false,
          'Une obsidienne sera utilisée · Confirmez pour inviter votre correspondant.',
        )
      }
      return finish({ family, revision: state().revision })
    }
    if (key === 'line-again' || key === 'line-cancel') {
      receipt = null
      confirm = false
      matches = null
      return paint(null, true)
    }
    if (key === 'line-listen') return speak('greet')
    if (key === 'line-erase' && call()?.digits) return commit('erase')
    if (key === 'line-send' && call()?.digits.length === 3) return commit('send')
    if (key === 'line-lift' && call() && !call().up) return commit('lift')
    if (key === 'line-demo') return commit('demo', chapter)
    if (key === 'line-rate') return commit('rate', Number(id))
    if (key === 'line-hang') {
      if (!call()?.demo && !confirm) {
        confirm = true
        return paint(null, true)
      }
      return commit('hang')
    }
    if (key === 'line-digit' && ready()) return commit('dial', Number(id))
    if (key === 'line-pull' && ready() && dragDigit !== null) {
      const digit = dragDigit
      dragDigit = null
      try {
        return await commit('dial', digit, true)
      } catch (err) {
        clear()
        throw err
      }
    }
  }
  desk.onchange = ({ target }) => {
    if (g.pending || hand) return
    confirm = false
    if (target.id === 'line-caller') family = category = target.value
    else if (target.id === 'line-chapter') chapter = Number(target.value)
    else return
    paint()
  }
  frame.onpointerdown = (e) => {
    if (g.pending || hand || e.button !== 0 || tab !== 0 || confirm || !call()) return
    if (!call().up) {
      if (stage.receiver(e.clientX, e.clientY)) dispatch('line-lift')
      return
    }
    if (!ready()) {
      if (Math.hypot(...stage.local(e.clientX, e.clientY)) < 0.466) dispatch('line-send')
      return
    }
    const position = stage.begin(e.clientX, e.clientY)
    if (!position) return
    e.preventDefault()
    hand = { ...position, id: e.pointerId }
    frame.setPointerCapture(e.pointerId)
    turn.hidden = false
    turn.textContent = String(hand.digit)
    stage.pull(0)
  }
  frame.onpointermove = (e) => {
    if (!hand || hand.id !== e.pointerId) return
    hand = follow(hand, ...stage.local(e.clientX, e.clientY))
    stage.pull(hand.invalid ? 0 : hand.turn)
    turn.textContent = hand.invalid
      ? 'Reprenez le cadran'
      : hand.digit + ' · ' + Math.round((100 * hand.turn) / hand.limit) + ' %'
  }
  frame.onpointerup = (e) => {
    if (!hand || hand.id !== e.pointerId) return
    const f = follow(hand, ...stage.local(e.clientX, e.clientY))
    const digit = release(f)
    hand = null
    turn.hidden = true
    if (digit === null) {
      clear()
      return say('Un tour incomplet ne compose rien. Allez jusqu’à la butée dans le sens des aiguilles.')
    }
    if (isTap(f)) {
      clear()
      return dispatch('line-digit:' + digit)
    }
    dragDigit = digit
    dispatch('line-pull')
  }
  frame.onpointercancel = frame.onlostpointercapture = (e) => {
    if (hand?.id === e.pointerId) clear()
  }
  function keyboard(e) {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
    const code = e.code
    if (code === 'Escape' && hand) {
      e.preventDefault()
      e.stopPropagation()
      return clear()
    }
    let key
    if (code === 'F2' || code === 'F8') key = code === 'F8' ? 'photo' : 'open:saves'
    else if (e.target.matches?.('input,textarea,select')) return
    else if (tab === 0 && !confirm) {
      if (/^((Digit)|(Numpad))\d$/.test(code) && ready()) key = 'line-digit:' + code.slice(-1)
      if (code === 'Backspace' && call()?.digits) key = 'line-erase'
      if (code === 'KeyE' && call())
        key = call().up ? (call().digits.length === 3 ? 'line-send' : null) : 'line-lift'
    }
    if (key) {
      e.preventDefault()
      e.stopPropagation()
      if (!hand) dispatch(key)
    }
  }
  const monitor = new ResizeObserver(resize)
  try {
    stage = scene.instrument(centralStage)
    paint()
    monitor.observe(frame)
  } catch (error) {
    scene.instrument(null)
    monitor.disconnect()
    throw error
  }
  document.addEventListener('keydown', keyboard, true)
  return {
    action,
    origin,
    dispose() {
      disposed = true
      clearTimeout(timer)
      monitor.disconnect()
      document.removeEventListener('keydown', keyboard, true)
      scene.instrument(null)
      stage = null
    },
  }
}
