import './pearl.css'
import { game as g, settings } from './game.js'
import { $ } from './ui.js'
import { residentVoice, residentCaption, pearlNoise } from './sound.js'
import { currentStage } from './current-stage.js'
import { page } from './current-book.js'
import { labels, match, gesture, dest, describe, slideTime, symbols, seat } from './current-rules.js'
export { template } from './current-book.js'

const cues = {
  begin: 'Deux perles tombent dans la cuve',
  undo: 'Le courant s’inverse',
  reset: 'La cuve se vide',
  cancel: 'La cuve se vide',
  finish: 'La coquille s’ouvre',
  untie: 'Le courant se brise',
}
const dir = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft']
const side = (k) => ((k % 7) - 3) * 0.214

export function chamber({ scene, dispatch, notify, origin }) {
  const book = $('#pearl-book'),
    frame = $('#pearl-frame'),
    output = $('#pearl-guide')
  const state = () => g.state.nacre
  let stage,
    disposed = false,
    hand,
    timer,
    instruction = '',
    models = [],
    tab = 0,
    who = 0,
    guide = false,
    confirm = null,
    chosen,
    vision = -1
  const p = state().trial?.plan
  let draft = match(g, {
    kind: p?.kind ?? 'fuse',
    course: p?.course ?? 0,
    a: p?.members[0] ?? g.uid,
    b: p?.members[1],
    choice: p?.choice,
  })
  const editable = () => tab === 0 && state().trial?.plan && !state().trial.blocked && !confirm
  const watching = () => tab === 1 && !state().trial
  function say(message) {
    clearTimeout(timer)
    output.textContent = message || instruction
    if (message && message !== instruction)
      timer = setTimeout(() => {
        if (!disposed && !hand) output.textContent = instruction
      }, 1977)
  }
  function release() {
    if (!hand) return
    const id = hand.id
    hand = null
    if (frame.hasPointerCapture(id)) frame.releasePointerCapture(id)
    frame.classList.remove('pearl-moving')
    say()
  }
  function resize() {
    if (!stage) return
    release()
    const box = frame.getBoundingClientRect()
    stage.resize(box)
    const b = state().trial
    const marks = $('#pearl-signs')
    marks.innerHTML = ''
    if (!editable() || models.length || b.ready) return
    const signals = [
      ...new Set([...b.pos, ...b.goal, ...dir.map((_, d) => dest(b, who * 4 + d)).filter((k) => k !== null)]),
    ]
    const unit = Math.abs(stage.screen(24)[0] - stage.screen(25)[0])
    marks.style.setProperty('--pitch', unit + 'px')
    for (const k of signals) {
      const [x, y] = stage.screen(k)
      const point = document.createElement('span')
      point.dataset.pos = k
      point.style.left = x - box.x + 'px'
      point.style.top = y - box.y + 'px'
      if (settings.contrast || guide) point.textContent = seat(k)
      marks.append(point)
    }
  }
  function paint(move, reset = false, caption = '') {
    const scroll = book.scrollTop,
      focus = document.activeElement,
      key = focus.dataset.act,
      field = focus.id
    const db = state(),
      trial = db.trial,
      index = Object.keys(labels).indexOf(draft.kind) * 8 + draft.course
    const plate = g.catalog.nacre.plates[index]
    const row = db.history.find((r) => r.index === chosen) ?? db.history.at(-1)
    const ids = row
      ? row.children.length
        ? row.children
        : row.plan.kind === 'borrow'
          ? row.plan.members.slice(0, 1)
          : row.plan.members
      : []
    models =
      tab === 2
        ? ids.map((k) => g.state.entities[k])
        : tab === 1 || confirm?.move === 'finish'
          ? trial?.preview || []
          : []
    const board = trial?.plan ? trial : { ...plate, index, pos: plate.start }
    const hint = guide && editable() ? board.hint : null
    stage.place({ board, who, hint, models, vision: watching() ? vision : null }, move)
    instruction = page({ db, tab, draft, who, guide, confirm, row, ids, models, vision })
    resize()
    book.scrollTop = reset ? 0 : scroll
    const target =
      (key && [...$('.pearl-grid').querySelectorAll('button:enabled')].find((o) => o.dataset.act === key)) ||
      (field?.startsWith('pearl-') && document.getElementById(field))
    if (target) target.focus({ preventScroll: true })
    else if (move || reset) ($('#pearl-foot .primary:enabled') ?? book).focus({ preventScroll: true })
    say(caption)
  }
  async function commit(move, value) {
    const { revision, trial } = state()
    const { kind, members, choice, course } = draft
    const op = move === 'begin' ? 'pearl_begin' : 'pearl_step'
    const exercise = move === 'begin' ? value : trial?.plan?.members.length === 0
    const data =
      move === 'begin'
        ? { revision, kind, course, members: exercise ? [] : members, choice: exercise ? 'practice' : choice }
        : { revision, move, value }
    const result = await g.act(op, data)
    if (disposed) return
    confirm = null
    const next = state().trial
    let cue = cues[move],
      message = ''
    if (move === 'surge') {
      const index = value >> 2,
        from = trial.pos[index],
        to = next.pos[index]
      who = index
      const contact = to === next.goal[index]
      cue = symbols[who] + (contact ? ' · Tintement à la cible' : ' · Choc dans la cuve')
      pearlNoise(move, side(from), side(to), settings.motion ? slideTime(from, to) : 0.06, contact)
    } else pearlNoise(move)
    if (move === 'begin') {
      who = 0
      tab = 0
    }
    if (move === 'finish') {
      if (exercise) {
        message = `Parcours ${trial.plan.course + 1} réussi en ${trial.moves} poussées`
        draft.course = (draft.course + 1) % 8
      } else {
        chosen = state().history.at(-1).index
        tab = 2
        if (result.length || trial.plan.kind === 'borrow') scene.showCreature()
        draft.a = result[0] ?? trial.plan.members[0]
      }
    }
    if (!next) {
      draft = match(g, draft)
      who = 0
    } else if (guide && next.hint != null) who = next.hint >> 2
    paint(move, !['undo', 'reset', 'surge'].includes(move), message || (settings.captions ? cue : ''))
    if (g.unsaved) notify('Espace de sauvegarde insuffisant.')
  }
  function setup(patch) {
    draft = match(g, { ...draft, ...patch })
    paint(null, !!patch.kind)
  }
  async function action(key, id) {
    if (disposed || hand) return
    const b = state().trial
    const n = Number(id)
    if (key === 'pearl-call' && models[n]) {
      residentVoice(models[n], 'greet')
      return paint('call:' + n, false, settings.captions ? residentCaption(models[n], 'greet') : '')
    }
    if (confirm) {
      if (key === 'pearl-back') {
        confirm = null
        return paint(null, true)
      }
      if (key === 'pearl-confirm') return commit(confirm.move, confirm.value)
      return
    }
    if (key === 'pearl-tab') {
      if (n === 1 && b && !b?.preview?.length) return
      tab = n
      return paint(null, true)
    }
    if (watching()) {
      if (key === 'pearl-focus') {
        vision = n
        return paint(null, true)
      }
      if (key === 'pearl-voice') {
        pearlNoise(n === 0 ? 'gold' : 'blue', vision < 0 ? (n ? 0.46 : -0.46) : 0)
        return paint(
          'salute' + n,
          false,
          settings.captions ? (n ? 'Écume · Roulement de bulles' : 'Ambre · Frémissement de corolle') : '',
        )
      }
      return
    }
    if (tab === 2) {
      if (key === 'pearl-archive') {
        chosen = n
        return paint(null, true)
      }
      if (key === 'pearl-untie' && !b) {
        confirm = { move: 'untie', value: n }
        return paint(null, true)
      }
      return
    }
    if (key === 'pearl-buy') {
      const kind = b?.plan?.kind ?? draft.kind
      const amount = g.catalog.nacre.cost[kind][id]
      if (!amount || g.state.inventory[id] >= amount) return
      await g.act('trade', { ingredient: id, quantity: 1, buy: true })
      if (!disposed) paint(null, false, 'Ingrédient rangé dans la réserve')
      return
    }
    if (!b) {
      switch (key) {
        case 'pearl-kind':
          return setup({ kind: id, course: 0 })
        case 'pearl-route':
          return setup({ course: n })
        case 'pearl-a':
          return setup({ a: id })
        case 'pearl-b':
          return setup({ b: id })
        case 'pearl-choice':
          return setup({ choice: id })
        case 'pearl-practice':
          return commit('begin', true)
        case 'pearl-begin':
          if (draft.members.length) return commit('begin', false)
      }
      return
    }
    if (key === 'pearl-cancel') {
      confirm = { move: 'cancel' }
      return paint(null, true)
    }
    if (b.blocked) return
    if (key === 'pearl-finish' && b.ready) {
      if (!b.plan.members.length) return commit('finish')
      confirm = { move: 'finish' }
      return paint(null, true)
    }
    if (!editable()) return
    switch (key) {
      case 'pearl-take': {
        who = n
        if (guide && b.hint != null && b.hint >> 2 !== who) guide = false
        return paint()
      }
      case 'pearl-guide':
        guide = !guide
        if (guide && b.hint != null) who = b.hint >> 2
        return paint()
      case 'pearl-surge':
        if (dest(b, n) !== null) return commit('surge', n)
        return
      case 'pearl-reset':
      case 'pearl-undo':
        if (b.moves) return commit(key.slice(6))
    }
  }
  book.onchange = ({ target }) => {
    if (g.pending || hand || !target.id.startsWith('pearl-')) return
    dispatch(target.id + ':' + target.value)
  }
  frame.onpointerdown = (e) => {
    if (e.button !== 0 || hand || g.pending || (!models.length && !watching() && !editable())) return
    e.preventDefault()
    hand = { id: e.pointerId, x: e.clientX, from: stage.local(e.clientX, e.clientY) }
    frame.setPointerCapture(e.pointerId)
    frame.classList.add('pearl-moving')
  }
  const motion = (e) => gesture(state().trial, who, hand.from, stage.local(e.clientX, e.clientY))
  frame.onpointermove = (e) => {
    if (e.pointerId !== hand?.id) return
    if (models.length || watching()) {
      stage.turn(((e.clientX - hand.x) * 6.28) / frame.offsetWidth)
      hand.x = e.clientX
    } else {
      const k = motion(e)
      if (k?.move != null) say(describe(state().trial, k.move))
      else say()
    }
  }
  frame.onpointerup = (e) => {
    if (e.pointerId !== hand?.id) return
    const k = !models.length && !watching() && motion(e)
    release()
    if (k) dispatch(k.move != null ? 'pearl-surge:' + k.move : 'pearl-take:' + k.take)
  }
  frame.onlostpointercapture = frame.onpointercancel = (e) => {
    if (e.pointerId === hand?.id) release()
  }
  function keyboard(e) {
    if (e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
    const code = e.code
    if (code === 'Escape' && (confirm || hand)) {
      e.preventDefault()
      e.stopPropagation()
      if (hand) return release()
      return dispatch('pearl-back')
    }
    let key
    if (code === 'F2' || code === 'F8') key = code === 'F8' ? 'photo' : 'open:saves'
    else if (e.target.matches?.('input,textarea,select') || confirm) return
    else if ((models.length || watching()) && ['ArrowLeft', 'ArrowRight'].includes(code)) {
      e.preventDefault()
      e.stopPropagation()
      stage.turn(code === 'ArrowLeft' ? -0.21 : 0.21)
    } else if (editable()) {
      if (dir.includes(code)) key = 'pearl-surge:' + (who * 4 + dir.indexOf(code))
      if (/^(Digit|Numpad)[12]$/.test(code)) key = 'pearl-take:' + (Number(code.at(-1)) - 1)
      if (code === 'Backspace') key = 'pearl-undo'
    }
    if (key) {
      e.preventDefault()
      e.stopPropagation()
      if (!g.pending && !hand) dispatch(key)
    }
  }
  const observer = new ResizeObserver(resize)
  try {
    stage = scene.instrument(currentStage)
    paint()
    observer.observe(frame)
  } catch (e) {
    observer.disconnect()
    scene.instrument(null)
    throw e
  }
  document.addEventListener('keydown', keyboard, true)
  window.addEventListener('blur', release)
  return {
    origin,
    action,
    dispose() {
      disposed = true
      observer.disconnect()
      clearTimeout(timer)
      window.removeEventListener('blur', release)
      document.removeEventListener('keydown', keyboard, true)
      scene.instrument(null)
      stage = null
    },
  }
}
