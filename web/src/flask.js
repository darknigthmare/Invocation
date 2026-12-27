import { btn } from './ui.js'
import { sound } from './sound.js'

const control = (key, label, disabled = false) => btn('tide-' + key, label, 't-btn', disabled)
const liquidName = (id) => (id === 'LIQ-001' ? 'Ichor' : 'Ectoplasme')

export function flaskControls(f) {
  const valid = f.poured >= 20 && f.poured <= 80
  const help = f.dropped
    ? 'Fiole au sol · Ramassez-la pour poursuivre.'
    : 'Glissez vers le bas pour verser. Relâchez pour arrêter le filet.'
  return `<div class="t-line">${help}</div>
    <div class="t-row">${
      f.dropped
        ? control('pick', 'Ramasser')
        : control('pour:1', '+ 1 ml', !f.left) +
          control('pour:10', '+ 10 ml', f.left < 10) +
          control('drop', 'Lâcher · −' + Math.min(3, f.left) + ' ml', !f.left) +
          control('return', valid ? 'Doser · ' + f.poured + ' ml' : 'Ranger la fiole')
    }</div>
    <small class="t-cost">Entre 20 et 80 ml, le volume versé règle le mélange. Le surplus revient en réserve.</small>`
}

export function apparatus(f) {
  return `<div class="t-flask ${f.dropped ? 'fallen' : ''}" style="--fluid:${f.liquid === 'LIQ-001' ? '#f27f51' : '#42d8d1'}">
    <strong>${liquidName(f.liquid)} · 100 ml</strong>
    <svg viewBox="0 0 310 148" aria-hidden="true">
      <defs>
        <linearGradient id="glass-flask"><stop stop-color="#77cbdb" stop-opacity=".48"/><stop offset=".25" stop-color="#e4ffff" stop-opacity=".08"/><stop offset=".8" stop-color="#5ca4b4" stop-opacity=".36"/><stop offset="1" stop-color="#ffffff" stop-opacity=".7"/></linearGradient>
        <path id="flask-shape" d="M75 26v14C35 62 37 119 61 125h55C136 119 140 62 101 40V26Z"/>
        <clipPath id="inside-flask"><use href="#flask-shape"/></clipPath>
      </defs>
      <g class="t-bottle">
        <g clip-path="url(#inside-flask)"><rect class="t-left" x="0" y="${125 - 0.85 * f.left}" width="185" height="145" transform="rotate(${f.dropped ? 80 : 0} 89 92)" fill="var(--fluid)"/></g>
        <use href="#flask-shape" stroke="#ffe0a6" stroke-width="2" fill="url(#glass-flask)"/>
        <path d="M69 23h37M50 104h76M55 111h67" stroke="#d7a862" stroke-width="5"/>
        <path d="M62 88Q61 67 77 57" fill="none" stroke="#fff" opacity=".8" stroke-linecap="round" stroke-width="4"/>
      </g>
      <path class="t-jet" fill="none" stroke="var(--fluid)" stroke-width="4" stroke-linecap="round"/>
      <rect class="t-dose" x="193" width="56" y="${126 - 0.85 * f.poured}" height="${0.85 * f.poured}" fill="var(--fluid)"/>
      <path d="M182 38h11v88h56V38h10" stroke="#fdd899" stroke-width="2" fill="url(#glass-flask)"/>
      <path d="M193 58h14m-14 17h8m-8 17h14m-14 17h8" stroke="#fff" stroke-width="2"/>
    </svg>
    <output aria-live="polite">${amounts(f, 0)}</output></div>`
}
const amounts = (f, ml) => `Reste ${f.left - ml} · Versé ${f.poured + ml} · Perdu ${f.lost} ml`

export function pourGesture(zone, f, dispatch, onFinish) {
  if (f.dropped || !f.left) return
  zone.onpointerdown = (start) => {
    if (start.button !== 0 || !start.isPrimary) return
    zone.setPointerCapture(start.pointerId)
    let ml = 0
    const travel = Math.max(100, zone.clientHeight * 0.65)
    const update = (ev) => {
      if (ev.pointerId !== start.pointerId) return
      const amount = Math.max(0, Math.min(f.left, Math.round((100 * (ev.clientY - start.clientY)) / travel)))
      if (Math.floor(amount / 10) !== Math.floor(ml / 10)) sound('splash')
      ml = amount
      zone.querySelector('output').textContent = amounts(f, ml)
      zone.querySelector('.t-left').setAttribute('y', 125 - 0.85 * (f.left - ml))
      zone.querySelector('.t-dose').setAttribute('y', 126 - 0.85 * (f.poured + ml))
      zone.querySelector('.t-dose').setAttribute('height', 0.85 * (f.poured + ml))
      const angle = ml ? 78 + 0.19 * ml : 0
      const rad = (angle * Math.PI) / 180
      const y = ml ? -65 : 0
      zone.querySelector('.t-left').setAttribute('transform', 'rotate(' + -angle + ' 89 92)')
      zone.querySelector('.t-bottle').style.transform = 'translateY(' + y + 'px) rotate(' + angle + 'deg)'
      const startX = 89 + 69 * Math.sin(rad)
      const startY = 92 + y - 69 * Math.cos(rad)
      zone
        .querySelector('.t-jet')
        .setAttribute(
          'd',
          ml ? `M${startX} ${startY} Q221 ${startY} 221 ${126 - 0.85 * (f.poured + ml)}` : '',
        )
    }
    const finish = (ev) => {
      if (ev?.pointerId != null && ev.pointerId !== start.pointerId) return
      if (ev?.type === 'pointerup') update(ev)
      zone.onpointermove = zone.onpointerup = zone.onpointercancel = zone.onlostpointercapture = null
      window.removeEventListener('blur', finish)
      onFinish(null)
      if (ev?.type === 'pointerup' && ml) dispatch('tide-pour:' + ml)
      else {
        update(start)
        zone.querySelector('.t-bottle').style.transform = ''
      }
    }
    onFinish(finish)
    window.addEventListener('blur', finish)
    zone.onpointermove = update
    zone.onpointerup = zone.onpointercancel = zone.onlostpointercapture = finish
  }
}
