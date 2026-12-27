import { turnPage } from './folio.js'
import { axis, buttons } from './controls.js'

// One driver, edge-triggered actions and bounded typematic on the D-pad only.
// Do not poll until a gamepad is available. Browsers may block it in iframes.
export function connectControls({ settings, playing, modal, blocked, press, back, sprint, sticks }) {
  const pads = () => {
    try {
      return Array.from(navigator.getGamepads?.() || []).filter(
        (p) => p?.connected && p.mapping === 'standard',
      )
    } catch {
      return []
    }
  }
  let previous = new Set(),
    controller,
    task,
    repeatAt = 0,
    repeatKey,
    navigating = false
  const clear = () => {
    previous.clear()
    sprint('pad', false)
    sticks(0, 0, 0, 0)
    navigating = false
    document.body.classList.remove('pad-nav')
  }
  const rootElement = () =>
    document.querySelector('#trace:not([hidden]), #veil:not([hidden]) #panel') ||
    document.querySelector(playing() ? '#hud' : '#title')
  const navigate = (dir) => {
    const root = rootElement()
    const choices = Array.from(
      root.querySelectorAll(
        'summary,button:enabled,select:enabled,input:enabled:not([type=hidden]),[role=button][tabindex="0"]',
      ),
    ).filter(
      (el) =>
        el.getClientRects().length && !el.closest('[inert]') && getComputedStyle(el).visibility !== 'hidden',
    )
    if (!choices.length) return
    const active = document.activeElement
    let i = choices.indexOf(active)
    const step = dir === 12 || dir === 14 ? -1 : 1
    if (i >= 0 && dir >= 14 && (active.tagName === 'SELECT' || active.type === 'range')) {
      if (active.tagName === 'SELECT') {
        const next = active.selectedIndex + step
        if (next < 0 || next >= active.options.length || active.options[next].disabled) return
        active.selectedIndex = next
      } else {
        if (step > 0) active.stepUp()
        else active.stepDown()
        active.dispatchEvent(new Event('input', { bubbles: true }))
      }
      active.dispatchEvent(new Event('change', { bubbles: true }))
    } else {
      if (i < 0 && !playing() && !modal()) i = choices.indexOf(root.querySelector('#menu .selected'))
      const target = choices[i < 0 ? 0 : (i + step + choices.length) % choices.length]
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'nearest', inline: 'nearest' })
    }
  }
  function frame(ms) {
    task = undefined
    const attached = pads()
    const pad = attached.find((p) => p.index === controller) || attached[0]
    if (!pad) {
      clear()
      controller = undefined
      return
    }
    const now = new Set()
    pad.buttons.forEach((v, i) => {
      if (v.pressed || v.value > 0.55) now.add(i)
    })
    if (pad.index !== controller) {
      clear()
      controller = pad.index
      // Connecting often requires pressing a button. It is not a command.
      previous = now
    }
    task = requestAnimationFrame(frame)
    if (document.hidden || !document.hasFocus()) {
      clear()
      previous = now
      return
    }
    const world = playing() && !modal()
    if (!world) navigating = false
    const axes = Array.from({ length: 4 }, (_, i) => axis(pad.axes[i]))
    if (world && axes.some(Boolean)) navigating = false
    if (world && !navigating) sticks(...axes)
    else sticks(0, 0, 0, 0)
    if (![...now].some((n) => settings.bindings.pad[n] === 'ShiftLeft')) sprint('pad', false)
    if (blocked()) {
      // Keep navigation and held controls across autosaves, but do not
      // enqueue a second action while the simulation is resolving the first.
      previous = now
      return
    }
    for (const n of now) {
      const arrow = n >= 12 && n <= 15,
        fresh = !previous.has(n)
      if (!fresh && !(arrow && repeatKey === n && ms >= repeatAt)) continue
      document.body.classList.add('pad-nav')
      if (arrow) {
        repeatKey = n
        repeatAt = ms + (fresh ? 360 : 135)
        navigating = world
        navigate(n)
      } else if (n === 1 || n === 9) {
        if (n === 1 && navigating) {
          document.activeElement.blur()
          navigating = false
        } else back()
      } else if (!world || navigating) {
        if (n >= 4 && n <= 7 && turnPage(rootElement(), n < 6 ? 'folio' : 'yieldId', n % 2 ? 1 : -1)) {
          rootElement().querySelector('.folio-card')?.scrollIntoView({ block: 'nearest' })
        } else if (n === 0) {
          const active = document.activeElement
          if (rootElement().contains(active) && active.matches('[data-rune]')) {
            active.dispatchEvent(
              new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }),
            )
          } else if (
            rootElement().contains(active) &&
            active.matches('button:enabled,summary,input[type=checkbox]:enabled') &&
            !active.closest('[inert],[hidden]')
          )
            active.click()
          else if (!playing() && !modal()) document.querySelector('#menu .selected')?.click()
          else navigate(13)
        }
      } else if (Object.hasOwn(buttons.pad, n)) {
        const action = settings.bindings.pad[n]
        if (action === 'ShiftLeft') sprint('pad', true)
        else if (action) press(action)
      }
      break
    }
    previous = now
  }
  function poll() {
    if (task === undefined) task = requestAnimationFrame(frame)
  }
  window.addEventListener('gamepadconnected', poll)
  window.addEventListener('gamepaddisconnected', clear)
  if (pads().length) poll()
  const cancelNavigation = () => {
    navigating = false
    document.body.classList.remove('pad-nav')
  }
  document.addEventListener('keydown', cancelNavigation)
  document.addEventListener('pointerdown', cancelNavigation)
  document.addEventListener('visibilitychange', clear)
  window.addEventListener('blur', clear)
  const onCanvas = (e) =>
    e.pointerType === 'mouse' && e.target.matches('#viewport canvas') && playing() && !modal()
  document.addEventListener('pointerdown', (e) => {
    if (!onCanvas(e) || blocked()) return
    const command = settings.bindings.mouse[e.button]
    if (!command) return
    e.preventDefault()
    if (command === 'ShiftLeft') sprint('mouse' + e.button, true)
    else press(command)
  })
  const release = (e) => sprint('mouse' + e.button, false)
  document.addEventListener('pointerup', release)
  document.addEventListener('pointercancel', release)
  for (const name of ['contextmenu', 'auxclick'])
    document.addEventListener(name, (e) => {
      if (e.target.matches('#viewport canvas') && settings.bindings.mouse[e.button]) e.preventDefault()
    })
}
