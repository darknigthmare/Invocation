import './turbine.css'
import { game as g, settings } from './game.js'
import { $ } from './ui.js'
import { residentVoice, residentCaption, windingNoise } from './sound.js'
import { armatureStage } from './turbine-stage.js'
import { page } from './turbine-book.js'
import { points, rack, grab, travel, outcome, trace, instruction } from './turbine-rules.js'
export { template } from './turbine-book.js'

export function foundry({ scene, dispatch, notify, origin, finish }) {
  const frame = $('#coil-frame'),
    book = $('#coil-book'),
    guide = $('#coil-guide')
  const spec = g.catalog.armature
  const state = () => g.state.armature
  const board = () => state().board
  const plan = () => spec.profiles[board().family][board().motor]
  let preview = false,
    selected = plan().order[state().links] ?? 0,
    confirm = false,
    assist = false,
    replace = null
  let stage,
    disposed = false,
    hand = null,
    drag = null,
    direction = '',
    timer
  const editable = () => !replace && !confirm && !state().held
  function say(message) {
    clearTimeout(timer)
    guide.textContent = message || direction
    if (message && message !== direction)
      timer = setTimeout(() => {
        if (!disposed && !hand) guide.textContent = direction
      }, 2435)
  }
  function release(keep = false) {
    if (!hand) return
    const id = hand.id
    hand = null
    if (frame.hasPointerCapture(id)) frame.releasePointerCapture(id)
    frame.classList.remove('coil-drag')
    if (!keep) {
      stage?.drag(null)
      say()
    }
  }
  function pins() {
    const box = frame.getBoundingClientRect()
    const badge = (x, y, n, slot) => {
      const [u, v] = stage.screen(x, y)
      const part = slot ? board().seats[n] : n
      const title = slot ? n + 1 : spec.parts[n]
      const done = part !== null && trace(board(), plan()).includes(part)
      return `<i data-${slot ? 'seat' : 'part'}="${n}" class="${slot ? 'coil-number' : 'coil-label'}" data-lit="${done}" data-used="${part != null && slot}"
          style="left:${u - box.x}px;top:${v - box.y}px">${title}</i>`
    }
    const marks = $('#coil-pins')
    marks.hidden = preview || !!replace || state().held
    marks.innerHTML =
      points.map(([x, y], k) => badge(x, y, k, true)).join('') +
      rack.map(([x, y], k) => (board().seats.includes(k) ? '' : badge(x, y, k, false))).join('')
    const radius = stage.screen(0.426, 0)[0] - stage.screen(0, 0)[0]
    marks.style.setProperty('--shift', radius + 'px')
  }
  function resize() {
    if (!stage) return
    release()
    stage.resize(frame.getBoundingClientRect())
    pins()
  }
  function draw(event, reset = false, caption = '') {
    const old = book.scrollTop,
      key = document.activeElement.dataset.act,
      field = document.activeElement.id
    const db = state()
    direction = page({ db, preview, plan: plan(), selected, confirm, replace, assist })
    stage.place({ board: board(), plan: plan(), preview, selected }, event)
    resize()
    book.scrollTop = reset ? 0 : old
    const same =
      key && [...$('.coil-grid').querySelectorAll('button:enabled')].find((o) => o.dataset.act === key)
    const fieldAgain = field.startsWith('coil-') && document.getElementById(field)
    if (same || fieldAgain) (same || fieldAgain).focus({ preventScroll: true })
    else if (event || reset) ($('#coil-foot .primary:enabled') ?? book).focus({ preventScroll: true })
    say(caption)
  }
  async function commit(move, value) {
    const revision = state().revision,
      links = state().links
    const result = await g.act('fit_machine', { revision, move, value })
    if (disposed) return
    const db = state(),
      order = plan().order
    confirm = false
    replace = null
    if (move === 'plan') selected = order[0]
    else selected = result > links && result < 4 ? order[result] : value[0]
    const slot = db.board.seats.indexOf(value[0])
    const side = move === 'plan' ? 0 : (slot === -1 ? rack[value[0]] : points[slot])[0] / 3.79
    const effect = move === 'seat' && value[1] === -1 ? 'lift' : move
    windingNoise(effect, side, value[0], links, result)
    const cues = {
      plan: 'Les ressorts libèrent le plateau',
      turn: 'La bague se verrouille',
      seat: 'Un module rentre dans son logement',
      lift: 'Une pièce retourne au râtelier',
    }
    draw(
      move,
      move === 'plan',
      settings.captions ? (result === 4 ? 'Quatre contacts · Le cœur gronde' : cues[effect]) : '',
    )
    if (g.unsaved) notify('Espace de sauvegarde insuffisant.')
  }
  function setup(family, motor) {
    const b = board()
    if (!spec.profiles[family]?.[motor] || !g.available(family)) return
    const changed = b.turns.some((t, k) => t !== plan().start[k]) || b.seats.some((v) => v !== null)
    confirm = false
    if (changed || state().held) {
      replace = [family, motor]
      return draw(null, true)
    }
    if (family !== b.family || motor !== b.motor) return commit('plan', [family, motor])
  }
  function pick(p) {
    selected = p
    return draw('pick')
  }
  async function action(key, id) {
    if (hand || disposed) return
    const db = state(),
      b = board()
    if (key === 'dynamo-cancel') {
      replace = null
      confirm = false
      return draw(null, true)
    }
    if (key === 'dynamo-accept' && replace) return commit('plan', replace)
    if (key === 'dynamo-reset' && db.held) return setup(b.family, b.motor)
    if (replace || db.held) return
    if (key === 'dynamo-ignite') {
      if (db.links !== 4 || !preview) return
      if (!confirm) {
        confirm = true
        return draw()
      }
      return finish({ revision: db.revision })
    }
    confirm = false
    switch (key) {
      case 'dynamo-view':
        preview = id === '1'
        return draw(null, true)
      case 'dynamo-family':
        return setup(id, b.motor)
      case 'dynamo-motor':
        return setup(b.family, Number(id))
      case 'dynamo-pick':
        return pick(Number(id))
      case 'dynamo-guide':
        assist = !assist
        return draw()
      case 'dynamo-turn':
        return commit('turn', [selected, Number(id)])
      case 'dynamo-lift':
        if (b.seats.includes(selected)) return commit('seat', [selected, -1])
        return
      case 'dynamo-fit':
        if (b.seats[Number(id)] !== selected) return commit('seat', [selected, Number(id)])
        return
      case 'dynamo-drop': {
        if (!drag) return
        const [move, part, value] = drag
        drag = null
        if (move === 'pick') return pick(part)
        try {
          await commit(move, [part, value])
        } catch (error) {
          if (!disposed) draw()
          throw error
        }
        return
      }
      case 'dynamo-buy': {
        if (!Object.hasOwn(spec.fees[b.motor], id) || g.state.inventory[id] > 0) return
        await g.act('trade', { ingredient: id, quantity: 1, buy: true })
        if (!disposed) draw('supply', false, 'Composant rangé dans la réserve')
        return
      }
      case 'dynamo-call': {
        const { genome: seed, rig } = plan()
        const e = { genome: { rig, family: b.family, seed } }
        residentVoice(e, 'greet')
        draw('call', false, settings.captions ? residentCaption(e, 'greet') : '')
      }
    }
  }
  book.onchange = ({ target }) => {
    if (g.pending || hand) return
    if (['coil-family', 'coil-motor'].includes(target.id))
      dispatch('dynamo-' + target.id.slice(5) + ':' + target.value)
  }
  frame.onpointerdown = (e) => {
    if (e.button !== 0 || g.pending || hand || drag || !editable()) return
    const grip = preview ? { x: e.clientX } : grab(stage.local(e.clientX, e.clientY), board(), selected)
    if (!grip) return
    e.preventDefault()
    hand = { id: e.pointerId, grip }
    frame.setPointerCapture(e.pointerId)
    frame.classList.add('coil-drag')
  }
  function motion(e) {
    if (e.pointerId !== hand?.id) return
    if (preview) {
      stage.pivot(((e.clientX - hand.grip.x) * 6) / frame.offsetWidth)
      hand.grip.x = e.clientX
      return
    }
    const grip = travel(hand.grip, stage.local(e.clientX, e.clientY))
    if (grip.cancelled) return release()
    hand.grip = grip
    stage.drag(grip)
    if (!grip.dragged) return
    const command = outcome(grip)
    if (!command) return say('Relâchez sur un logement pour placer la pièce')
    const b = board(),
      sim = { ...b, seats: b.seats.slice(), turns: b.turns.slice() }
    const [move, p, n] = command
    if (move === 'turn') sim.turns[p] = (sim.turns[p] + n + 4) % 4
    else {
      const k = sim.seats.indexOf(p)
      if (k >= 0) sim.seats[k] = n >= 0 ? sim.seats[n] : null
      if (n >= 0) sim.seats[n] = p
    }
    say(instruction(sim, plan(), spec.parts, assist))
  }
  frame.onpointermove = motion
  frame.onpointerup = (e) => {
    motion(e)
    if (e.pointerId !== hand?.id) return
    if (preview) return release()
    drag = outcome(hand.grip)
    release(!!drag)
    if (drag) dispatch('dynamo-drop')
  }
  frame.onpointercancel = frame.onlostpointercapture = (e) => {
    if (e.pointerId === hand?.id) release()
  }
  const blurred = () => release()
  function keyboard(e) {
    const code = e.code
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
    if (code === 'Escape' && (hand || confirm || replace)) {
      e.preventDefault()
      e.stopPropagation()
      if (hand) return release()
      return dispatch('dynamo-cancel')
    }
    let key
    if (code === 'F2' || code === 'F8') key = code === 'F8' ? 'photo' : 'open:saves'
    else if (!editable() || e.target.matches?.('input,textarea,select')) return
    else if (preview && (code === 'ArrowLeft' || code === 'ArrowRight')) {
      e.preventDefault()
      e.stopPropagation()
      stage.pivot(code === 'ArrowLeft' ? -0.21 : 0.21)
    } else if (!preview) {
      if (/^((Digit)|(Numpad))[1-4]$/.test(code)) {
        key = (e.shiftKey ? 'dynamo-fit:' : 'dynamo-pick:') + (Number(code.at(-1)) - 1)
      }
      if (code === 'ArrowRight') key = 'dynamo-turn:1'
      if (code === 'ArrowLeft') key = 'dynamo-turn:-1'
      if (code === 'Backspace') key = 'dynamo-lift'
    }
    if (key) {
      e.preventDefault()
      e.stopPropagation()
      if (!g.pending && !hand) dispatch(key)
    }
  }
  const monitor = new ResizeObserver(resize)
  try {
    stage = scene.instrument(armatureStage)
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
