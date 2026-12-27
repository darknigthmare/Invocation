import './retort.css'
import { game as g, settings } from './game.js'
import { $ } from './ui.js'
import { workshopNoise } from './sound.js'
import { retortStage } from './retort-stage.js'
import { reading, stations, actionFor, handles, nextStep, beginDrag, drag } from './retort-rules.js'
import { caption, leaf, nav, measure } from './retort-book.js'
import { noises } from './retort-sound.js'
export { casework } from './retort-book.js'

export function workbench({ scene, dispatch, notify }) {
  const rail = $('#vat-rail'),
    sheet = $('#vat-sheet'),
    end = $('#vat-end')
  const frame = $('#vat-frame'),
    targets = $('#vat-targets'),
    bubble = $('#vat-bubble'),
    line = $('#vat-caption')
  const active = () => g.state.workbench?.active || {}
  let v,
    selection,
    controls,
    hand,
    pointed,
    timer,
    stage,
    confirm = false,
    disposed = false
  const preferred = {
    mixer: 'morphogenic_gel',
    resonator: 'spectral_essence',
    transmuter: 'infernal_ash',
    assembler: 'ALC-8-1',
  }
  const form = g.form.recipe
  if (g.catalog.retort[form]) preferred[g.byId[form].station] = form
  selection = g.byId[form]?.station || 'mixer'
  if (!active()[selection]) selection = Object.keys(active())[0] || selection
  function stop() {
    hand = null
    pointed = null
    bubble.hidden = true
    stage?.pull(null)
  }
  function resize() {
    if (!stage) return
    const box = frame.getBoundingClientRect()
    stage.resize(box)
    for (const [index, el] of [...targets.children].entries()) {
      const c = controls[index]
      const { x, y, unit } = stage.anchor(c)
      el.style.left = x - box.x + 'px'
      el.style.top = y - box.y + 'px'
      const width = {
        stir: 1.75,
        pump: 1.134,
        release: 0.561,
        tune: 0.807,
        join: 0.59,
        pour: 0.823,
        draw: 0.673,
      }[c.move]
      const minimum = c.move === 'tune' || c.move === 'release' ? Math.min(unit * 0.9, 42) : 42
      el.style.width = el.style.height = Math.max(minimum, width * unit) + 'px'
    }
  }
  function read() {
    const id = active()[selection]?.recipe || preferred[selection]
    g.form.recipe = id
    return reading(g.byId[id], g.catalog.retort[id], g.state.workbench)
  }
  function announce(msg) {
    clearTimeout(timer)
    line.textContent = msg
    if (msg !== caption(v))
      timer = setTimeout(() => {
        if (!disposed) line.textContent = caption(v)
      }, 2540)
  }
  function paint(c = null, reset = false) {
    const focus = document.activeElement,
      key = focus?.dataset?.act,
      id = focus?.id
    const old = sheet.scrollTop,
      opened = sheet.querySelector('details')?.open
    const before = v
    v = read()
    controls = handles(v)
    const { body, primary } = leaf(v, confirm)
    sheet.innerHTML = body
    end.innerHTML = primary
    rail.innerHTML = nav(v)
    targets.innerHTML = controls
      .map(
        (control, i) =>
          `<button type="button" class="vat-hit" tabindex="-1" aria-hidden="true" data-knob="${i}" data-mode="${control.move}"></button>`,
      )
      .join('')
    stage.place(v, c)
    resize()
    if (!reset && opened) sheet.querySelector('details').open = true
    const keep = !reset && before?.phase === v.phase
    sheet.scrollTop = keep ? old : 0
    const same = key
      ? [...document.querySelectorAll('.vat-grid [data-act]')].find(
          (e) => e.dataset.act === key && !e.disabled,
        )
      : id === 'vat-dial' || id === 'vat-select'
        ? document.getElementById(id)
        : null
    if (same) same.focus({ preventScroll: true })
    else if (c) end.querySelector('button').focus({ preventScroll: true })
    const heard = c && settings.captions ? noises[c.move] : null
    if (c?.move === 'draw' && v.phase === 'load') {
      announce(`${g.byId[v.output].name} · 1 unité recueillie`)
    } else if (c?.move === 'return') {
      announce('Ingrédients restitués à la réserve.')
    } else announce(heard || caption(v))
  }
  async function commit(c) {
    if (
      !c ||
      ((c.move === 'tune' || c.move === 'stir') && !c.amount) ||
      (c.move === 'pump' && v.gear[1] === c.amount)
    )
      return stop()
    confirm = false
    try {
      await g.act('retort', actionFor(v, c))
      if (disposed) return
      paint(c)
      workshopNoise(c, v)
      if (g.unsaved) notify('Espace de sauvegarde insuffisant.')
    } catch (error) {
      if (!disposed) stop()
      throw error
    }
  }
  async function action(key, id) {
    if (key === 'vat-drag') {
      const c = pointed
      pointed = null
      return commit(c)
    }
    if (hand) return
    if (key === 'vat-return') {
      if (!confirm) {
        confirm = true
        paint()
        return
      }
      return commit({ move: 'return' })
    }
    if (key === 'vat-station' || key === 'vat-recipe') {
      if (key === 'vat-recipe') {
        if (!g.catalog.retort[id] || active()[selection] || g.byId[id].station !== selection) return
        preferred[selection] = id
      } else if (Object.hasOwn(stations, id)) {
        selection = id
      }
      confirm = false
      paint(null, true)
      return
    }
    if (key === 'vat-siphon') return commit({ move: 'siphon' })
    if (key === 'vat-play') return commit(nextStep(v))
    if (key === 'vat-control') return commit(controls[Number(id)])
    if (key === 'vat-step') {
      const [i, amount] = id.split('.').map(Number)
      return commit({ ...controls[i], amount })
    }
  }
  function pointer(e) {
    if (!hand || hand.id !== e.pointerId) return
    const trial = drag(hand, e.clientX, e.clientY)
    if (!hand.moved) return
    pointed = trial
    stage.pull(trial)
    bubble.hidden = !trial
    if (trial) bubble.textContent = measure(v, trial)
  }
  targets.onpointerdown = (e) => {
    const hit = e.target.closest('.vat-hit')
    if (!hit || !e.isPrimary || e.button !== 0 || hand || g.pending) return
    const control = controls[Number(hit.dataset.knob)]
    const p = stage.anchor(control)
    hand = { ...beginDrag(control, p, e.clientX, e.clientY, p.unit), id: e.pointerId }
    hit.setPointerCapture(e.pointerId)
    e.preventDefault()
  }
  targets.onpointermove = pointer
  targets.onpointerup = (e) => {
    if (!hand || hand.id !== e.pointerId) return
    pointer(e)
    if (!hand.moved) pointed = hand.control
    hand = null
    bubble.hidden = true
    if (pointed) dispatch('vat-drag')
    else stop()
  }
  targets.onpointercancel = targets.onlostpointercapture = (e) => {
    if (hand?.id === e.pointerId) stop()
  }
  sheet.oninput = (e) => {
    if (e.target.id !== 'vat-dial' || g.pending) return
    const amount = Number(e.target.value)
    $('#vat-value').textContent = amount + ' / 100'
    $('#vat-value').classList.toggle('vat-good', Math.abs(amount - v.target[v.gear[0]]) <= 3)
    stage.pull({ move: 'pump', amount })
  }
  sheet.onchange = (e) => {
    if (g.pending || hand) return
    if (e.target.id === 'vat-dial') {
      pointed = { move: 'pump', amount: Number(e.target.value) }
      dispatch('vat-drag')
    }
    if (e.target.id === 'vat-select') dispatch('vat-recipe:' + e.target.value)
  }
  function keys(e) {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
    if (e.code === 'Escape' && hand) {
      e.preventDefault()
      e.stopPropagation()
      stop()
      return
    }
    if (e.code === 'KeyE' && !e.target.matches?.('input,textarea,select')) {
      e.preventDefault()
      e.stopPropagation()
      if (!hand && !end.querySelector('button').disabled) dispatch('vat-play')
    }
    if (e.code === 'F2' || e.code === 'F8') {
      e.preventDefault()
      e.stopPropagation()
      if (!hand) dispatch(e.code === 'F8' ? 'photo' : 'open:saves')
    }
  }
  const monitor = new ResizeObserver(resize)
  try {
    stage = scene.instrument(retortStage)
    paint()
    monitor.observe(frame)
  } catch (error) {
    scene.instrument(null)
    monitor.disconnect()
    throw error
  }
  document.addEventListener('keydown', keys, true)
  return {
    action,
    dispose() {
      disposed = true
      monitor.disconnect()
      clearTimeout(timer)
      document.removeEventListener('keydown', keys, true)
      scene.instrument(null)
      stage = null
    },
  }
}
