import './dream.css'
import { game as g } from './game.js'
import { btn, cell, escape, ib, icon } from './ui.js'
import { validSeed } from './astral.js'
import { destinations } from './mirror-rules.js'
import { mapButton, timeButton } from './estate.js'
import { sound } from './sound.js'
import { lights, beam, forecast, sign, roman, receives, dreamDraft } from './dream-rules.js'

const row = (...values) => '<div class="d-row">' + values.join('') + '</div>'
const button = (act, txt, cls = '', off = false) => btn(act, txt, 'd-btn ' + cls, off)
const hint = (txt) => '<div class="d-note" aria-live="polite">' + txt + '</div>'
const routes = () => g.catalog.dream.routes
const changed = () => g.state.dream.nests.some((n, i) => receives(n, i, g.state.dream.prism, routes()))
const butterflies = () => g.visibleIds.filter((id) => g.state.entities[id].dream)
const canWeave = () =>
  Object.entries(g.catalog.dream.ingredients).every(([k, n]) => g.state.inventory[k] >= n)
const invalid = new WeakMap()
function destination(uid) {
  const s = g.state
  if (s.mirror?.uid === uid) return null
  return destinations(s, uid).find((id) => s.power[id] && id !== s.mirror?.room)
}
function nestLabels(d) {
  const { prism, nests } = g.state.dream
  return (
    '<div class="d-nests">' +
    nests
      .map((n, i) => {
        const l = lights[beam(i, prism)],
          next = n && lights[routes()[n.kind][n.step]]
        const lit = receives(n, i, prism, routes())
        const progress = n
          ? '<span class="d-progress">' +
            routes()
              [n.kind].map(
                (k, j) =>
                  '<i style="color:' +
                  lights[k].tint +
                  '" class="' +
                  (j < n.step ? 'done' : j === n.step ? 'next' : '') +
                  '">' +
                  icon(j < n.step ? 'Check' : lights[k].icon) +
                  '</i>',
              )
              .join('') +
            '</span>'
          : '<small>Nid libre</small>'
        const label =
          'Nid ' +
          roman[i] +
          ' · ' +
          l.name +
          (n
            ? next
              ? ' · Besoin ' + next.name + ' · ' + n.step + ' sur 3'
              : ' · Éclosion prête'
            : ' · Libre')
        return (
          '<button class="d-slot ' +
          (d.index === i ? 'selected ' : '') +
          (lit ? 'lit' : '') +
          '" aria-pressed="' +
          (i === d.index) +
          '" data-act="dream-slot:' +
          i +
          '" aria-label="' +
          label +
          '" style="--ray:' +
          l.tint +
          '"><span>' +
          roman[i] +
          ' ' +
          icon(l.icon) +
          (n?.step === 3 ? 'Éclore' : l.name) +
          '</span>' +
          progress +
          '</button>'
        )
      })
      .join('') +
    '</div>'
  )
}
function prepare(d) {
  const current = sign(d.kind)
  const enough = canWeave()
  return (
    row(
      ...lights.map((l) =>
        button('dream-sign:' + l.kind, icon(l.icon) + l.name, l === current ? 'chosen' : ''),
      ),
    ) +
    row(
      '<label class="d-seed">Graine <input type="text" inputmode="numeric" maxlength="32" value="' +
        d.seed +
        '"></label>',
      enough
        ? button('dream-weave', 'Tisser au nid ' + roman[d.index], 'gold')
        : button('go:market', 'Réserve', 'gold'),
    ) +
    '<small class="d-cost">' +
    (enough
      ? '1 chitine évolutive et 1 gel morphogène par nid'
      : 'Stock insuffisant · Chitine évolutive et gel morphogène') +
    '</small>'
  )
}
function nurture(d, n) {
  const { prism, nests } = g.state.dream
  if (n.step === 3)
    return (
      hint(sign(n.kind).name + ' · Les trois lumières ont traversé la soie.') +
      row(button('dream-hatch', 'Faire éclore · Nid ' + roman[d.index], 'gold'))
    )
  const count = nests.filter((p, i) => receives(p, i, prism, routes())).length
  const need = lights[routes()[n.kind][n.step]]
  const path = g.form.dreamTip ? forecast(nests, routes(), prism) : null
  return (
    hint(
      path
        ? 'Chemin le plus court · Lumière au nid I<br>' + path.map((p) => lights[p].name).join(' → ')
        : 'Nid ' +
            roman[d.index] +
            ' · ' +
            (receives(n, d.index, prism, routes())
              ? need.name + ' alignée'
              : 'Lumière attendue · ' + need.name),
    ) +
    row(
      ib('dream-turn:-1', 'ChevronLeft', 'Prisme à gauche'),
      '<span class="d-dial">' + icon('Orbit') + ' Prisme</span>',
      ib('dream-turn:1', 'ChevronRight', 'Prisme à droite'),
      button('dream-hour', 'Avancer 1 h', 'gold', count === 0),
      ib('dream-tip', 'Sparkles', 'Afficher ou masquer le conseil'),
    ) +
    '<small>' +
    (count === 0
      ? 'Aucun nid éclairé · Tournez le prisme'
      : count === 1
        ? 'Un nid va progresser'
        : count + ' nids vont progresser') +
    ' · L’heure passe dans toute la demeure</small>'
  )
}
function arrival(d) {
  const s = g.state,
    e = s.entities[d.uid],
    home = destination(d.uid),
    cost = g.catalog.buildCosts.flying
  const mode = g.form.dreamMode
  if (mode !== 'single')
    return (
      hint(
        mode === 'portrait'
          ? 'Faites glisser pour tourner · F8 pour photographier'
          : 'Le ballet des songes · ' + Math.min(3, butterflies().length) + ' papillons',
      ) +
      row(
        button('dream-back', 'Reculer'),
        ib('dream-center', 'ScanEye', 'Recentrer'),
        ib('photo', 'Camera', 'Photo sans interface'),
      )
    )
  const paid = s.contracts.find((c) => c.id === 'dream')?.claimed
  const move = e.habitat
    ? button('go:whisper', 'Murmures')
    : s.mirror?.uid === d.uid
      ? button('go:mirror', 'Reprendre le sas')
      : home
        ? button('dream-house', 'Installer · ' + cell(home), 'gold')
        : s.credits >= cost
          ? button('dream-build', 'Bâtir une volière · ' + cost, 'gold')
          : button('go:habitat', 'Habitats')
  return (
    row(
      !paid ? button('claim:dream', '+ 95 crédits') : '',
      move,
      ib('go:habitat', 'House', 'Gérer les habitats'),
    ) +
    row(
      button('dream-return', 'Les nids'),
      button('dream-zoom', icon('Eye') + 'Portrait'),
      butterflies().length > 1 ? button('dream-flight', 'Ballet') : '',
      ib('go:mirror', 'ScanEye', 'Traverser le sas'),
    )
  )
}
let cancel
export function endDream() {
  cancel?.()
}
export function mountDream(hud, scene, dispatch) {
  endDream()
  const d = g.form.dream,
    n = g.state.dream.nests[d.index],
    e = g.state.entities[d.uid]
  const active = hud.contains(document.activeElement) && document.activeElement.dataset.act
  const title = e
    ? g.form.dreamMode === 'flight'
      ? 'Ballet des songes'
      : e.name
        ? escape(e.name)
        : 'Papillon des songes'
    : 'La Volière des songes'
  const line = e
    ? g.form.dreamMode === 'flight'
      ? 'Les ailes de la demeure'
      : sign(e.dream.kind).name + ' · ' + (e.habitat ? cell(e.habitat) : 'Premier envol')
    : n
      ? 'Nid ' + roman[d.index] + ' · ' + sign(n.kind).name + ' · ' + n.step + ' / 3 lumières'
      : 'Choisissez une robe et tissez une chrysalide'
  hud.innerHTML = `<section class="dream ${e ? 'd-flying' : ''}">
 <div class="d-touch"></div>
 <div class="d-head">
 ${row(mapButton(), ib('sanctuary', 'House', 'Retour au sanctuaire'), ib('open:saves', 'Save', 'Sauvegardes'), timeButton())}
 <div class="d-caption"><strong>${title}</strong><span>${line}</span></div>
 ${row(ib('dream-notes', 'BookOpen', 'Carnet des songes'), ib('photo', 'Camera', 'Photographie'), ib('open:help', 'CircleHelp', 'Aide'), ib('open:pause', 'Menu', 'Menu'))}
 </div>
 ${e ? '' : nestLabels(d)}
 <div class="d-foot">${e ? arrival(d) : n ? nurture(d, n) : prepare(d)}</div></section>`
  const seed = hud.querySelector('.d-seed input')
  if (seed) {
    const initial = () =>
      canWeave()
        ? '1 chitine évolutive et 1 gel morphogène par nid'
        : 'Stock insuffisant · Chitine évolutive et gel morphogène'
    function validate() {
      const ok = validSeed(seed.value)
      seed.setAttribute('aria-invalid', String(!ok))
      const button = hud.querySelector('[data-act="dream-weave"]')
      if (button) button.disabled = !ok
      hud.querySelector('.d-cost').textContent = ok ? initial() : 'Graine entière sur 64 bits requise.'
    }
    if (invalid.has(d)) seed.value = invalid.get(d)
    let before = d.seed
    seed.onfocus = () => {
      before = d.seed
      seed.select()
    }
    seed.oninput = () => {
      if (validSeed(seed.value)) {
        d.seed = seed.value
        invalid.delete(d)
      } else {
        invalid.set(d, seed.value)
        d.seed = before
      }
      validate()
      g.record('auto')
    }
    validate()
  }
  if (active) {
    const buttons = [...hud.querySelectorAll('button:enabled')]
    const next = buttons.find((b) => b.dataset.act === active) || buttons.find((b) => b.closest('.d-foot'))
    next?.focus({ preventScroll: true })
  }
  const zone = hud.querySelector('.d-touch')
  zone.onpointerdown = (ev) => {
    if (cancel || g.pending || ev.button !== 0) return
    zone.setPointerCapture(ev.pointerId)
    const start = ev.clientX
    let x = start,
      y = ev.clientY
    zone.onpointermove = (p) => {
      if (p.pointerId !== ev.pointerId) return
      if (e) scene.dreamGesture('pan', (p.clientX - x) * 0.012, (p.clientY - y) * 0.008)
      else scene.dreamGesture('dial', Math.max(-1.9, Math.min(1.9, (p.clientX - start) * 0.017)))
      x = p.clientX
      y = p.clientY
    }
    function finish(p) {
      if (p?.pointerId != null && p.pointerId !== ev.pointerId) return
      cancel = zone.onpointermove = zone.onpointerup = zone.onpointercancel = zone.onlostpointercapture = null
      window.removeEventListener('blur', finish)
      if (e) return
      scene.dreamGesture('dial', 0)
      if (p?.type !== 'pointerup') return
      const dx = p.clientX - start
      if (Math.abs(dx) > 32) return dispatch('dream-turn:' + Math.sign(dx))
      const gap = Math.min((innerHeight * 1.72) / 4.65, (innerWidth * 1.72) / 6.7)
      const slot = Math.round((p.clientX - innerWidth * 0.5) / gap) + 1
      if (slot >= 0 && slot < 3 && Math.abs(p.clientY - innerHeight * 0.5) < gap * 0.61)
        dispatch('dream-slot:' + slot)
    }
    cancel = finish
    zone.onpointerup = zone.onpointercancel = zone.onlostpointercapture = finish
    window.addEventListener('blur', finish)
  }
}
export async function dreamAction(key, id, { scene, act, go, updateHUD, notify }) {
  endDream()
  const f = g.form,
    d = f.dream
  const { nests, prism } = g.state.dream
  const index = d.index,
    n = nests[index]
  switch (key) {
    case 'dream-notes':
      return go('grimoire', 'dreams')
    case 'dream-slot': {
      if (index !== Number(id)) f.dream = dreamDraft(Number(id))
      break
    }
    case 'dream-sign':
      d.kind = id
      break
    case 'dream-kind':
      if (n) return
      d.kind = lights[beam(lights.indexOf(sign(d.kind)), Number(id))].kind
      break
    case 'dream-tip':
      if (!n || n.step === 3) return
      f.dreamTip = !f.dreamTip
      break
    case 'dream-turn':
      await act('dream_turn', { prism: beam(prism, Number(id)) })
      return sound('gem')
    case 'dream-hour':
      if (!changed()) return notify('Tournez le prisme pour éclairer au moins un nid.')
      await act('tick', { count: 1 })
      return sound('silk')
    case 'dream-weave':
      if (n || invalid.has(d)) return
      if (!canWeave()) return notify('Réserve · Il faut une chitine évolutive et un gel morphogène.')
      await act('dream_weave', { index, kind: d.kind, seed: d.seed })
      return sound('silk')
    case 'dream-hatch':
      if (n?.step !== 3) return
      await act('dream_hatch', { index })
      return sound('success')
    case 'dream-return': {
      const ready = nests.findIndex((p) => p?.step === 3)
      const active = nests.findIndex(Boolean)
      f.dream = dreamDraft(ready >= 0 ? ready : active >= 0 ? active : index)
      f.dreamMode = 'single'
      break
    }
    case 'dream-pan':
      return scene.dreamGesture('pan', Number(id) * 0.22, 0)
    case 'dream-center':
      return scene.dreamGesture('reset')
    case 'dream-back':
      f.dreamMode = 'single'
      break
    case 'dream-flight':
      f.dreamMode = 'flight'
      break
    case 'dream-zoom':
      f.dreamMode = 'portrait'
      break
    case 'dream-build': {
      let name = 'Volière des songes',
        i = 1
      while (Object.hasOwn(g.state.habitats, name)) name = 'Volière des songes ' + ++i
      return act('build_habitat', { name, rig: 'flying' }, 'Volière prête')
    }
    case 'dream-house':
      return act('transfer', { uid: d.uid, habitat: destination(d.uid) }, 'Papillon installé')
  }
  scene.showCreature()
  g.record('auto')
  updateHUD()
}
