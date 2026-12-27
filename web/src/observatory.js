import './observatory.css'
import { game as g, settings } from './game.js'
import { $ } from './ui.js'
import { residentVoice, residentCaption, skyNoise } from './sound.js'
import { page, preview } from './parallax-book.js'
import { parallaxStage } from './parallax-stage.js'
import { gesture, notch, projected, bearingText, joinable, revealed } from './parallax-rules.js'
export { template } from './parallax-book.js'

const keys = ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'PageDown', 'PageUp']
const effects = {
  seek: 'La bague change de fréquence',
  turn: 'Déclic de la vis de réglage',
  capture: 'Le cristal résonne · Reliquaire ouvert',
  stamp: 'La presse frappe le verre',
  undo: 'La presse se relève',
}

export function openSky({ scene, dispatch, notify, origin, finish }) {
  const frame = $('#sky-frame'),
    book = $('#sky-book'),
    guide = $('#sky-guide')
  const spec = g.catalog.observatory
  const state = () => g.state.observatory
  const allowed = () => revealed(state(), spec).filter((f) => g.available(f))
  const drift = () => spec.signals[state().focus].drift
  const focused = () => state().strength === 100 && !state().relics.includes(state().focus)
  let tab = 0,
    item = state().focus,
    family,
    confirm = false,
    assisted = false
  let stage,
    disposed = false,
    hand = null,
    drag = null,
    direction = '',
    timer
  const visitor = () => spec.visitors[family]
  function say(message) {
    clearTimeout(timer)
    guide.textContent = message || direction
    if (message && message !== direction)
      timer = setTimeout(() => {
        if (!disposed && !hand) guide.textContent = direction
      }, 2600)
  }
  function release(keep = false) {
    if (!hand) return
    const id = hand.id
    hand = null
    if (frame.hasPointerCapture(id)) frame.releasePointerCapture(id)
    frame.classList.remove('sky-drag')
    if (!keep && tab === 0) {
      stage.drag(null)
      preview(state())
      say()
    }
  }
  function resize() {
    if (!stage) return
    release()
    const box = frame.getBoundingClientRect()
    stage.resize(box)
    const [x, y] = stage.centre(),
      [edge] = stage.edge()
    const ring = $('#sky-ring')
    ring.style.left = x - box.x + 'px'
    ring.style.top = y - box.y + 'px'
    ring.style.width = 2 * (edge - x) + 'px'
    ring.hidden = tab !== 0 || !assisted
  }
  function draw(event, reset = false, caption = '') {
    const old = book.scrollTop
    const key = document.activeElement.dataset.act
    const field = document.activeElement.id
    const db = state(),
      roster = allowed()
    if (!roster.includes(family))
      family =
        roster.find((f) => {
          const v = spec.visitors[f]
          return (
            !db.crossings[f] &&
            db.slate.every((k, j) => k === v.recipe[j]) &&
            v.recipe.length === db.slate.length
          )
        }) ?? roster[0]
    direction = page({ tab, db, item, family, roster, confirm, assisted })
    stage.place({ db, family, visitor: visitor(), tab, item, drift: drift() }, event)
    frame.dataset.tab = String(tab)
    resize()
    book.scrollTop = reset ? 0 : old
    const same =
      key && [...$('.night-grid').querySelectorAll('button:enabled')].find((o) => o.dataset.act === key)
    const fieldAgain = field.startsWith('sky-') && document.getElementById(field)
    if (same || fieldAgain) (same || fieldAgain).focus({ preventScroll: true })
    else if (event || reset) {
      const target = $('#sky-foot .primary:enabled') ?? book
      target?.focus({ preventScroll: true })
    }
    say(caption)
  }
  async function commit(move, value) {
    const revision = state().revision
    await g.act('observe_sky', { revision, move, value })
    if (disposed) return
    const db = state()
    confirm = false
    if (move === 'capture') {
      tab = 1
      item = db.focus
    }
    if (move === 'seek') {
      tab = 0
      item = db.focus
    }
    const n = move === 'turn' ? Math.max(...value.map(Math.abs)) : 1
    skyNoise(move, move === 'stamp' || move === 'undo' ? 0.45 : db.needle[0] / 10, db.strength, n)
    const caption =
      move === 'turn' && db.strength === 100 ? 'Tintement clair · Les repères sont alignés' : effects[move]
    draw(move, move === 'capture' || move === 'seek', settings.captions ? caption : '')
    if (g.unsaved) notify('Espace de sauvegarde insuffisant.')
  }
  function aim(k) {
    if (state().focus !== k) return commit('seek', k)
    tab = 0
    draw(null, true)
  }
  async function action(key, id) {
    if (hand || disposed) return
    const db = state()
    if (key === 'sky-cross') {
      if (!visitor() || !joinable(db, visitor(), family) || !g.state.inventory['MIN-002']) return
      if (confirm) return finish({ revision: db.revision, family })
      confirm = true
      return draw()
    }
    confirm = false
    switch (key) {
      case 'sky-tab':
        tab = Number(id)
        return draw(null, true)
      case 'sky-guide':
        assisted = !assisted
        return draw()
      case 'sky-seek':
      case 'sky-target':
        return aim(Number(id))
      case 'sky-next':
        return aim(spec.signals.findIndex((_, i) => !db.relics.includes(i)))
      case 'sky-tick': {
        const slot = Number(id)
        const steps = notch(
          [0, 1, 2].map((i) => (i === Math.floor(slot / 2) ? (slot % 2 ? 1 : -1) : 0)),
          db.wheels[1],
        )
        if (steps) return commit('turn', steps)
        return say('Butée de la vis de hauteur')
      }
      case 'sky-pull': {
        const steps = drag
        drag = null
        if (!steps) return
        try {
          await commit('turn', steps)
        } catch (error) {
          if (!disposed) draw()
          throw error
        }
        return
      }
      case 'sky-capture':
        if (focused()) return commit('capture')
        return
      case 'sky-art':
        item = Number(id)
        tab = 1
        return draw(null, true)
      case 'sky-want':
        if (!allowed().includes(id)) return
        family = id
        tab = 2
        return draw(null, true)
      case 'sky-rank':
        if (db.rank !== Number(id)) return commit('rank', Number(id))
        return
      case 'sky-stamp':
        return commit('stamp', Number(id))
      case 'sky-undo':
        if (db.slate.length) return commit('undo')
        return
      case 'sky-cancel':
        return draw()
      case 'sky-call': {
        const e = { genome: { rig: 'biped', family, seed: visitor().genome } }
        residentVoice(e, 'greet')
        draw('call', false, settings.captions ? residentCaption(e, 'greet') : '')
      }
    }
  }
  book.onchange = ({ target }) => {
    if (g.pending || hand) return
    const key = { 'sky-track': 'seek', 'sky-rank': 'rank', 'sky-visitor': 'want' }[target.id]
    if (key) dispatch('sky-' + key + ':' + target.value)
  }
  frame.onpointerdown = (e) => {
    if (e.button !== 0 || g.pending || hand || drag || confirm) return
    const grip = tab === 0 ? gesture(stage.local(e.clientX, e.clientY)) : null
    if (tab === 0 && !grip) return
    e.preventDefault()
    hand = { id: e.pointerId, x: e.clientX, y: e.clientY, last: e.clientX, grip }
    frame.setPointerCapture(e.pointerId)
    frame.classList.add('sky-drag')
  }
  function motion(e) {
    if (e.pointerId !== hand?.id) return
    if (tab !== 0) {
      stage.pivot(((e.clientX - hand.last) * 6) / frame.offsetWidth)
      hand.last = e.clientX
      return
    }
    const grip = gesture(stage.local(e.clientX, e.clientY), hand.grip)
    if (!grip || grip.cancelled) return release()
    hand.grip = grip
    const steps = notch(grip.steps, state().wheels[1])
    if (hand.live?.join() === steps?.join()) return
    hand.live = steps
    stage.drag(steps)
    const reading = projected(state(), drift(), steps ?? undefined)
    preview(reading)
    say(reading.strength + ' % · ' + bearingText(reading.needle, !assisted))
  }
  frame.onpointermove = motion
  frame.onpointerup = (e) => {
    motion(e)
    if (e.pointerId !== hand?.id) return
    if (tab === 0) {
      drag = hand.live
      release(!!drag)
      if (drag) dispatch('sky-pull')
      return
    }
    const tap = Math.hypot(e.clientX - hand.x, e.clientY - hand.y) < 7
    release()
    if (tap && tab === 1) {
      const k = stage.pick(e.clientX, e.clientY)
      if (k !== null) dispatch('sky-art:' + k)
    }
  }
  frame.onpointercancel = frame.onlostpointercapture = (e) => {
    if (e.pointerId === hand?.id) release()
  }
  const blurred = () => release()
  function keyboard(e) {
    const code = e.code
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
    if (code === 'Escape' && hand) {
      e.preventDefault()
      e.stopPropagation()
      return release()
    }
    let key
    if (code === 'F2' || code === 'F8') key = code === 'F8' ? 'photo' : 'open:saves'
    else if (e.target.matches?.('input,textarea,select')) return
    else if (tab === 0) {
      if (keys.includes(code)) key = 'sky-tick:' + keys.indexOf(code)
      if (code === 'KeyE' && focused()) key = 'sky-capture'
    } else if (code === 'ArrowLeft' || code === 'ArrowRight') {
      e.preventDefault()
      e.stopPropagation()
      stage.pivot(code === 'ArrowLeft' ? -0.21 : 0.21)
    }
    if (key) {
      e.preventDefault()
      e.stopPropagation()
      if (!g.pending && !hand) dispatch(key)
    }
  }
  const monitor = new ResizeObserver(resize)
  try {
    stage = scene.instrument(parallaxStage)
    draw()
    monitor.observe(frame)
  } catch (error) {
    scene.instrument(null)
    monitor.disconnect()
    throw error
  }
  document.addEventListener('keydown', keyboard, true)
  window.addEventListener('blur', blurred)
  return {
    origin,
    action,
    dispose() {
      disposed = true
      monitor.disconnect()
      clearTimeout(timer)
      window.removeEventListener('blur', blurred)
      document.removeEventListener('keydown', keyboard, true)
      scene.instrument(null)
      stage = null
    },
  }
}
