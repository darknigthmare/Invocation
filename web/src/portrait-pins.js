import * as T from 'three'
import { attachmentPosition } from './sockets.js'
import { $, ib, icon } from './ui.js'

const labels = {
  head: 'Têtes',
  mouth: 'Alimentation',
  eyes: 'Yeux',
  wings: 'Ailes',
  arms: 'Bras',
  legs: 'Pattes',
  tail: 'Queue',
  crest: 'Ornements',
}
export function pinTemplate() {
  return `<div id="salon-pins" aria-hidden="true"></div>
  <div class="salon-map">
    <button data-act="cab-map" aria-pressed="false" aria-label="Afficher ou masquer les repères anatomiques · I">
    ${icon('ScanEye')}<span>Repères</span></button>
    <div id="salon-joints" hidden>
      <select aria-label="Repères anatomiques" id="salon-bones"></select>
      <div>${ib('cab-back', 'ChevronLeft', 'Repère précédent')}<output id="salon-n"></output>${ib('cab-forward', 'ChevronRight', 'Repère suivant')}</div>
    </div>
  </div>`
}
export function pinMap(view, changed) {
  const area = $('.salon-stage'),
    layer = $('#salon-pins')
  const toggle = $('[data-act="cab-map"]'),
    panel = $('#salon-joints')
  const select = $('#salon-bones'),
    count = $('#salon-n')
  const clip = new T.Vector3()
  let active = false,
    group = 'head',
    index = 0,
    badges = []
  function slots() {
    return view.actor.sockets[group]
  }
  function show(turn = false) {
    const n = slots().length
    index = (index + n) % n
    count.textContent = index + 1 + ' / ' + n
    for (const action of ['cab-back', 'cab-forward']) $('[data-act="' + action + '"]').disabled = n === 1
    badges = slots().map((_, i) => {
      const ring = document.createElement('span')
      if (i === index) ring.className = 'chosen'
      return ring
    })
    layer.replaceChildren(...badges)
    changed(turn ? group : null)
  }
  function refresh() {
    const data = view.actor.sockets
    const keys = Object.keys(labels).filter((key) => data[key]?.length)
    if (!keys.includes(group)) group = 'head'
    select.replaceChildren(...keys.map((k) => new Option(labels[k] + ' · ' + data[k].length, k)))
    select.value = group
    index = 0
    show()
  }
  select.onchange = () => {
    group = select.value
    index = 0
    show(true)
  }
  function set(on) {
    active = on
    layer.hidden = panel.hidden = !active
    toggle.setAttribute('aria-pressed', String(active))
    area.classList.toggle('pins-visible', active)
    if (active) refresh()
    else {
      badges = []
      layer.replaceChildren()
      changed()
    }
  }
  set(false)
  return {
    focus: () => (active ? slots()[index] : null),
    change() {
      if (active) refresh()
    },
    action(key) {
      if (key === 'cab-map') set(!active)
      else if (active) {
        index += key === 'cab-back' ? -1 : 1
        show()
      }
    },
    draw(camera) {
      if (!active) return
      const points = slots()
      for (let i = 0; i < points.length; i++) {
        const tag = badges[i]
        attachmentPosition(points[i], clip).project(camera)
        tag.hidden = clip.z > 1 || clip.z < -1 || Math.abs(clip.x) > 1 || Math.abs(clip.y) > 1
        if (!tag.hidden) {
          tag.style.left = 50 * (1 + clip.x) + '%'
          tag.style.top = 50 * (1 - clip.y) + '%'
        }
      }
    },
    hide() {
      if (active) set(false)
    },
  }
}
