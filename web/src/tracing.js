import { btn, icon } from './ui.js'
import { sound } from './sound.js'

// The camera looks straight down at the inlaid floor during tracing. The
// overlay is square, with 100 drawing units per metre on the ritual plane.
const nodes = [
  ['origin', 290, 139, 'Origine', 'Flame'],
  ['form', 421, 366, 'Forme', 'Dna'],
  ['stability', 159, 366, 'Stabilité', 'Shield'],
]

export function trace(overlay, done) {
  let order = [],
    path = [],
    pointer = null
  overlay.innerHTML = `<div class="trace-title"><h2>Reliez les trois glyphes</h2><p>Tracez un seul trait en passant par les trois sceaux.</p></div>
    <div class="slate">
      <svg viewBox="0 0 580 580"><polyline fill="none" stroke="#fff1ba" stroke-linecap="round" stroke-linejoin="round" stroke-width="4"/></svg>
      ${nodes.map(([id, x, y, name, glyph]) => `<div data-rune="${id}" style="top:${y / 5.8}%;left:${x / 5.8}%">${icon(glyph)}<span>${name}</span></div>`).join('')}
    </div><div class="trace-back">${btn('cancel-trace', 'Retour au cercle', 'tool')}</div>`
  const area = overlay.querySelector('.slate')
  const line = area.querySelector('polyline')
  function add(e) {
    const bounds = area.getBoundingClientRect()
    const x = ((e.clientX - bounds.left) / bounds.width) * 580,
      y = ((e.clientY - bounds.top) / bounds.height) * 580
    const [px, py] = path.at(-1) || [x, y]
    if (path.length > 0 && Math.hypot(x - px, y - py) < 2) return
    if (path.length > 2500) return
    path.push([x, y])
    line.setAttribute('points', path.join(' '))
    // Segment distance makes fast strokes work even with sparse pointer events.
    for (const [id, nx, ny] of nodes) {
      if (order.includes(id)) continue
      const dx = x - px,
        dy = y - py
      const u = Math.max(0, Math.min(1, ((nx - px) * dx + (ny - py) * dy) / (dx * dx + dy * dy || 1)))
      if (Math.hypot(px + u * dx - nx, py + u * dy - ny) < 48) {
        order.push(id)
        area.querySelector('[data-rune="' + id + '"]').classList.add('lit')
        sound('success')
      }
    }
  }
  area.onpointerdown = (e) => {
    if (pointer !== null) return
    pointer = e.pointerId
    area.setPointerCapture(pointer)
    order = []
    path = []
    for (const el of area.querySelectorAll('.lit')) el.classList.remove('lit')
    add(e)
  }
  area.onpointermove = (e) => {
    if (pointer === e.pointerId) add(e)
  }
  area.onpointerup = (e) => {
    if (e.pointerId !== pointer) return
    pointer = null
    add(e)
    if (order.length === 3) {
      // A bounded vector thumbnail keeps the original stroke for the journal.
      const stride = Math.ceil(path.length / 280)
      done(
        order,
        path.filter((p, i) => i % stride === 0 || i === path.length - 1).map((p) => p.map(Math.round)),
      )
    } else overlay.querySelector('p').textContent = 'Tracé incomplet. Recommencez en un seul geste.'
  }
  area.onpointercancel = () => {
    pointer = null
  }
}
