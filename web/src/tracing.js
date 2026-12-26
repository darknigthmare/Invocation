import './tracing.css'
import { btn, icon } from './ui.js'
import { sound } from './sound.js'
import { game as g } from './game.js'
import { extend, glyphs, runes } from './stroke.js'

export function trace(overlay, done) {
  const path = [...(g.form.partial || [])]
  let order = glyphs(path)
  let pointer = null
  let listeners
  overlay.innerHTML = `<div class="trace-title"><h2>Reliez les trois glyphes</h2>
      <p role="status" aria-live="polite"></p></div>
    <div class="slate">
      <svg viewBox="0 0 580 580" aria-hidden="true"><polyline fill="none" stroke="#fff1ba" stroke-linecap="round" stroke-linejoin="round" stroke-width="4"/></svg>
      ${runes.map(([id, x, y, name, glyph]) => `<div data-rune="${id}" role="button" tabindex="0" style="top:${y / 5.8}%;left:${x / 5.8}%">${icon(glyph)}<span>${name}</span></div>`).join('')}
      <i class="trace-tip" aria-hidden="true" hidden></i>
    </div><div class="trace-back">
      ${btn('reset-trace', icon('RotateCcw') + 'Recommencer', 'tool')}
      ${btn('cancel-trace', 'Retour au cercle', 'tool')}
    </div>`
  const area = overlay.querySelector('.slate')
  const line = area.querySelector('polyline')
  const tip = area.querySelector('.trace-tip')
  const status = overlay.querySelector('[role=status]')
  const reset = overlay.querySelector('[data-act=reset-trace]')
  const seals = [...area.querySelectorAll('[data-rune]')]

  function draw(warning = '') {
    const next = glyphs(path)
    if (next.length > order.length) sound('success')
    order = next
    line.setAttribute('points', path.join(' '))
    for (const seal of seals) {
      const lit = order.includes(seal.dataset.rune)
      seal.classList.toggle('lit', lit)
      seal.setAttribute('aria-pressed', String(lit))
    }
    reset.disabled = !path.length || pointer !== null
    tip.hidden = !path.length || pointer !== null
    // A stroke can end behind either toolbar button in landscape.
    overlay.classList.toggle('low-tip', !tip.hidden && path.at(-1)[1] > 460)
    if (!tip.hidden) {
      const [x, y] = path.at(-1)
      tip.style.left = x / 5.8 + '%'
      tip.style.top = y / 5.8 + '%'
    }
    const missing = runes.filter(([id]) => !order.includes(id)).map((r) => r[3])
    const guide = !path.length
      ? 'Glissez entre les sceaux ou utilisez Tab et Entrée.'
      : order.length === 3
        ? pointer !== null
          ? 'Relâchez pour valider.'
          : 'Touchez le point bleu pour valider.'
        : pointer !== null
          ? 'Reliez les sceaux restants.'
          : 'Reprenez au point bleu.'
    const detail = missing.length && order.length ? ' Il manque ' + missing.join(' et ') + '.' : ''
    const message = order.length + ' / 3 · ' + (warning || guide) + detail
    if (status.textContent !== message) status.textContent = message
  }

  function finish(validate) {
    pointer = null
    listeners?.abort()
    draw()
    if (validate && order.length === runes.length) {
      g.form.partial = null
      done(order, path)
      return
    }
    g.form.partial = path.length ? [...path] : null
    if (!g.record('auto')) draw('Stockage indisponible. Brouillon en mémoire.')
  }
  function point(e) {
    const bounds = area.getBoundingClientRect()
    if (!bounds.width || !bounds.height) return null
    const unit = (v) => Math.round(Math.max(0, Math.min(580, v * 580)))
    const p = [unit((e.clientX - bounds.left) / bounds.width), unit((e.clientY - bounds.top) / bounds.height)]
    return p.every(Number.isFinite) ? p : null
  }
  function interrupt() {
    if (pointer !== null) finish(false)
  }
  area.onpointerdown = (e) => {
    if (pointer !== null || e.button !== 0) return
    const start = point(e)
    if (!start) return
    const end = path.at(-1)
    const radius = Math.max(28, (22 * 580) / area.getBoundingClientRect().width)
    if (end && Math.hypot(start[0] - end[0], start[1] - end[1]) > radius) {
      draw('Départ trop loin. Reprenez au point bleu.')
      return
    }
    pointer = e.pointerId
    area.setPointerCapture(pointer)
    listeners = new AbortController()
    const { signal } = listeners
    window.addEventListener('blur', interrupt, { signal })
    window.addEventListener('pagehide', interrupt, { signal })
    window.addEventListener(
      'keydown',
      (event) => {
        if (event.key === 'Escape') interrupt()
      },
      { capture: true, signal },
    )
    if (!end) extend(path, start)
    draw()
  }
  area.onpointermove = (e) => {
    if (pointer !== e.pointerId) return
    const p = point(e)
    if (p) extend(path, p)
    draw()
  }
  area.onpointerup = (e) => {
    if (pointer !== e.pointerId) return
    const p = point(e)
    if (p) extend(path, p)
    finish(true)
  }
  area.onpointercancel = area.onlostpointercapture = (e) => {
    if (e.pointerId === pointer) interrupt()
  }
  area.onkeydown = (e) => {
    if (pointer !== null || !['Enter', ' '].includes(e.key) || e.repeat) return
    const rune = runes.find(([id]) => id === e.target.dataset.rune)
    if (!rune) return
    e.preventDefault()
    extend(path, [rune[1], rune[2]])
    finish(true)
  }
  reset.onclick = (e) => {
    e.stopPropagation()
    path.length = 0
    finish(false)
    seals[0].focus({ preventScroll: true })
  }
  draw()
  seals.find((seal) => !seal.classList.contains('lit'))?.focus({ preventScroll: true })
}
