import { flaskControls, apparatus, pourGesture } from './flask.js'
import { cue } from './feedback.js'
import './tide.css'
import { game as g, keyHint } from './game.js'
import { btn, cell, escape, ib, icon } from './ui.js'
import { sample, validSeed } from './astral.js'
import { destinations } from './mirror-rules.js'
import { mapButton } from './estate.js'
import { sound } from './sound.js'
import {
  tideDraft,
  guide,
  angleStep,
  dialTurns,
  recognise,
  traceAdvice,
  formula,
  motifName,
  shortage,
} from './tide-rules.js'

const row = (...values) => '<div class="t-row">' + values.join('') + '</div>'
const button = (command, name, glyph, accent = false, disabled = false) =>
  btn(command, (glyph ? icon(glyph) : '') + name, 't-btn' + (accent ? ' hot' : ''), disabled)
const hint = (s) => '<div class="t-line">' + s + '</div>'
const clamp = (v, min, max) => Math.max(min, Math.min(v, max))
const tau = Math.PI * 2
const available = (id) => 100 * (g.state.inventory[id] || 0) + g.state.vials[id]
export const shoal = () => g.visibleIds.filter((id) => g.state.entities[id].tide)
function room(uid) {
  const s = g.state
  if (s.mirror?.uid === uid) return null
  return destinations(s, uid).find((id) => s.power[id] && id !== s.mirror?.room)
}
const stockLink = () =>
  '<span class="t-stock">' + ib('go:market', 'Warehouse', 'Ouvrir la réserve') + '</span>'
function blend(a) {
  if (g.state.flask) return flaskControls(g.state.flask)
  const current = shortage(g.state, a)
  const fluid = (id, amount, label) =>
    '<button data-act="tide-take:' +
    id +
    '" class="t-mix"' +
    (g.state.inventory[id] ? '' : ' disabled') +
    '><b>' +
    label +
    ' <strong>' +
    amount +
    ' ml</strong></b><small>' +
    available(id) +
    ' ml · ' +
    (g.state.inventory[id] ? 'Saisir' : 'Fond') +
    '</small></button>'
  return (
    row(
      fluid('LIQ-001', a.ichor, 'Ichor'),
      '<input aria-label="Dose d’ichor en millilitres" type="range" min="20" max="80" step="1" value="' +
        a.ichor +
        '">',
      fluid('LIQ-002', 100 - a.ichor, 'Ectoplasme'),
    ) +
    hint('Tournez la roue ou utilisez − et +. Quatre tours purifient le mélange.') +
    row(
      ib('tide-turn:-1', 'Minus', 'Retirer un tour'),
      '<strong class="t-turn"></strong>',
      ib('tide-turn:1', 'Plus', 'Ajouter un tour'),
      button('tide-trace', 'Tracer le sceau', 'Orbit', true),
      stockLink(),
    ) +
    '<small class="t-cost">' +
    (current || 'Coût à l’invocation · 100 ml et 1 obsidienne spectrale') +
    '</small>'
  )
}
// Keep rejected text visible across HUD refreshes. Only a committed seed
// belongs in the portable recipe, never a valid prefix of an overflowing number.
const rejectedSeeds = new WeakMap()
function tracing() {
  return (
    '<div class="t-line t-result" aria-live="polite"></div>' +
    row(
      button('tide-blend', 'Mélange', 'ArrowLeft'),
      button('tide-guide:ring', 'Anneau', 'Orbit'),
      button('tide-guide:eight', 'Huit', 'Waves'),
      button('tide-guide:trefoil', 'Trèfle', 'Sparkles'),
      ib('tide-clear', 'RotateCcw', 'Effacer le trait'),
    ) +
    row(
      '<label class="t-seed">Graine <input type="text" inputmode="numeric" maxlength="32" value="' +
        g.form.tide.seed +
        '"></label>',
      button('tide-cast', 'Invoquer', 'Sparkles', true, true),
      stockLink(),
    )
  )
}
function arrival(a) {
  const s = g.state,
    e = s.entities[a.uid],
    home = room(a.uid)
  const mode = g.form.tideMode
  if (mode !== 'single')
    return (
      hint(
        mode === 'portrait'
          ? 'Glissez pour tourner · ' + keyHint('F8') + ' pour photographier'
          : 'Les raies de la demeure · ' + Math.min(3, shoal().length) + ' spécimens',
      ) +
      row(
        button('tide-back', 'Reculer', 'ArrowLeft'),
        ib('tide-center', 'ScanEye', 'Recentrer la vue'),
        ib('photo', 'Camera', 'Photo sans interface'),
      )
    )
  const paid = s.contracts.find((c) => c.id === 'tide')?.claimed
  const cost = g.catalog.buildCosts.serpentine
  const move = e.habitat
    ? button('go:whisper', 'Murmures', 'Feather')
    : s.mirror?.uid === a.uid
      ? button('go:mirror', 'Reprendre le sas', 'ScanEye')
      : home
        ? button('tide-house', 'Installer · ' + cell(home), 'House', true)
        : s.credits >= cost
          ? button('tide-build', 'Bâtir un bassin · ' + cost, 'Castle', true)
          : button('go:habitat', 'Habitats', 'House')
  return (
    hint(
      (e.habitat
        ? cell(e.habitat)
        : e.tidePlaced
          ? 'En attente'
          : !e.tide.pollution
            ? 'Premier transfert sans pollution'
            : 'Premier transfert · +' + e.tide.pollution + ' de contamination') +
        ' · ' +
        e.anatomy.eyes +
        ' yeux · ' +
        e.anatomy.scale_percent +
        ' %',
    ) +
    row(
      !paid ? button('claim:tide', '+ 85 crédits', 'Coins') : '',
      move,
      ib('go:habitat', 'House', 'Gérer les habitats'),
    ) +
    row(
      button('tide-new', 'Mélanger', 'FlaskConical'),
      button('tide-zoom', 'Portrait', 'Eye'),
      shoal().length > 1 ? button('tide-shoal', 'Banc', 'Waves') : '',
      ib('go:mirror', 'ScanEye', 'Traverser le sas'),
    )
  )
}
function refresh(root, a) {
  const { pollution, coat, spines } = formula(a)
  const label = root.querySelector('.t-label')
  if (a.stage === 'arrived') return
  label.textContent =
    coat + ' · ' + (spines ? 'Queue épineuse' : 'Queue lisse') + ' · Pollution ' + pollution + ' %'
  label.classList.toggle('pure', !pollution)
  if (g.state.flask && a.stage === 'blend') return
  const cost = shortage(g.state, a)
  root.querySelector('.t-stock').hidden = !cost
  if (a.stage === 'blend') {
    root.querySelector('.t-turn').textContent = a.turns + ' tour' + (a.turns === 1 ? '' : 's')
    root
      .querySelectorAll('.t-mix strong')
      .forEach((el, i) => (el.textContent = (i ? 100 - a.ichor : a.ichor) + ' ml'))
    root.querySelector('.t-cost').textContent =
      cost || 'Coût à l’invocation · 100 ml et 1 obsidienne spectrale'
    return
  }
  const motif = recognise(a.path)
  const seed = root.querySelector('.t-seed input')
  const invalid = !validSeed(seed.value)
  seed.setAttribute('aria-invalid', String(invalid))
  const text = motif
    ? motifName(motif) +
      (motif === 'ring' ? ' · 2 yeux · 100 %' : motif === 'eight' ? ' · 4 yeux · 125 %' : ' · 4 yeux · 150 %')
    : traceAdvice(a.path)
  const pin = root.querySelector('.t-pin')
  pin.setAttribute('visibility', a.path.length && !motif ? 'visible' : 'hidden')
  if (a.path.length) pin.setAttribute('transform', 'translate(' + a.path[0].join(' ') + ')')
  root.querySelector('.t-result').textContent = invalid ? 'Graine entière sur 64 bits requise.' : cost || text
  root.querySelector('[data-act="tide-cast"]').disabled = !!cost || invalid || !motif
  root.querySelector('polyline').setAttribute('points', a.path.join(' '))
  root.querySelector('.t-ink').classList.toggle('recognised', !!motif)
}
let cancel
export function endTide() {
  cancel?.()
}
export function mountTide(hud, scene, dispatch) {
  endTide()
  const a = g.form.tide
  const stage = a.stage,
    arrived = stage === 'arrived'
  const active = hud.contains(document.activeElement) && document.activeElement.dataset.act
  const glyph =
    stage === 'trace'
      ? '<svg class="t-ink" viewBox="0 0 1000 1000" role="img" aria-label="Sceau des marées"><polyline /><g class="t-pin"><circle r="31"/><circle r="12" fill="#ffdd98" /></g></svg>'
      : ''
  const entity = g.state.entities[a.uid]
  const caption = arrived
    ? g.form.tideMode === 'shoal'
      ? 'Banc des marées'
      : entity.name
        ? escape(entity.name)
        : 'Raie spectrale'
    : 'Les Marées de verre'
  const tag =
    g.form.tideMode === 'shoal' && arrived
      ? 'Glissez pour tourner les raies'
      : arrived
        ? formula(a).coat +
          ' · ' +
          motifName(entity.tide.motif) +
          ' · Stabilité ' +
          Math.round(entity.genome.stability * 100) +
          ' %'
        : ''
  hud.innerHTML = `<section class="tide t-${stage}">
 <div class="t-zone">${glyph}</div>
 <div class="t-head">
 ${row(mapButton(), ib('sanctuary', 'House', 'Retour au sanctuaire'), ib('open:saves', 'Save', 'Sauvegardes'))}
 <div class="t-title"><small>${stage === 'blend' ? 'I · Alchimie' : stage === 'trace' ? 'II · Tracé libre' : 'III · Les Marées de verre'}</small><strong>${caption}</strong><span class="t-label">${tag}</span></div>
 ${row(ib('tide-notes', 'BookOpen', 'Atlas des marées'), ib('photo', 'Camera', 'Photographie'), ib('open:help', 'CircleHelp', 'Aide'), ib('open:pause', 'Menu', 'Menu'))}
 </div>
 <div class="t-foot">${arrived ? arrival(a) : stage === 'trace' ? tracing() : blend(a)}</div>
 </section>`
  const root = hud.querySelector('.tide')
  const slider = root.querySelector('input[type=range]')
  if (slider)
    slider.oninput = () => {
      a.ichor = Number(slider.value)
      scene.tideGesture('dial', 0)
      refresh(root, a)
      g.record('auto')
    }
  const seed = root.querySelector('.t-seed input')
  if (seed) {
    if (rejectedSeeds.has(a)) seed.value = rejectedSeeds.get(a)
    let previous = a.seed
    seed.onfocus = () => {
      previous = a.seed
      seed.select()
    }
    seed.oninput = () => {
      if (validSeed(seed.value)) {
        rejectedSeeds.delete(a)
        a.seed = seed.value
      } else {
        rejectedSeeds.set(a, seed.value)
        a.seed = previous
      }
      g.record('auto')
      refresh(root, a)
    }
  }
  refresh(root, a)
  if (active) {
    const buttons = [...root.querySelectorAll('button:enabled')]
    const next =
      buttons.find((b) => b.dataset.act === active) ||
      buttons.find((b) => b.dataset.act.startsWith('tide-') && b.closest('.t-foot'))
    next?.focus({ preventScroll: true })
  }
  const zone = root.querySelector('.t-zone')
  if (stage === 'blend' && g.state.flask) {
    zone.classList.add('t-apparatus')
    zone.innerHTML = apparatus(g.state.flask)
    return pourGesture(zone, g.state.flask, dispatch, (fn) => {
      cancel = fn
    })
  }
  zone.onpointerdown = (e) => {
    if (cancel || g.pending || e.button !== 0) return
    zone.setPointerCapture(e.pointerId)
    const rect = zone.getBoundingClientRect()
    let prev = null,
      rotation = 0,
      lastX = e.clientX,
      lastY = e.clientY
    const initial = a.turns
    function move(ev) {
      if (ev.pointerId !== e.pointerId) return
      const x = (ev.clientX - rect.left) / rect.width - 0.5
      const y = (ev.clientY - rect.top) / rect.height - 0.5
      if (arrived) {
        scene.tideGesture('pan', (ev.clientX - lastX) * 0.012, (ev.clientY - lastY) * 0.008)
        lastX = ev.clientX
        lastY = ev.clientY
      } else if (stage === 'blend') {
        const angle = Math.hypot(x, y) < 0.085 ? null : Math.atan2(y, x)
        rotation += angleStep(prev, angle)
        prev = angle
        rotation = clamp(rotation, -initial * tau, (8 - initial) * tau)
        const turns = dialTurns(initial, rotation)
        if (turns !== a.turns) {
          a.turns = turns
          cue('turn')
          refresh(root, a)
        }
        scene.tideGesture('dial', initial + rotation / tau - a.turns)
      } else {
        const p = [x, y].map((n) => clamp(Math.round((n + 0.5) * 1000), 0, 1000))
        sample(a.path, p, 256)
        refresh(root, a)
      }
    }
    function finish(ev) {
      if (ev?.pointerId != null && ev.pointerId !== e.pointerId) return
      if (ev?.type === 'pointerup') move(ev)
      cancel = zone.onpointermove = zone.onpointerup = zone.onlostpointercapture = zone.onpointercancel = null
      window.removeEventListener('blur', finish)
      if (stage === 'blend') scene.tideGesture('dial', 0)
      if (!arrived) g.record('auto')
    }
    cancel = finish
    window.addEventListener('blur', finish)
    zone.onpointermove = move
    zone.onpointerup = zone.onlostpointercapture = zone.onpointercancel = finish
    move(e)
  }
}
export async function tideAction(key, id, { scene, act, go, updateHUD }) {
  endTide()
  const f = g.form,
    a = f.tide
  if (['tide-take', 'tide-pour', 'tide-drop', 'tide-pick', 'tide-return'].includes(key)) {
    const move = key.slice(5)
    const args =
      move === 'take' ? { move, liquid: id } : move === 'pour' ? { move, ml: Number(id) } : { move }
    const result = await act('handle_flask', args)
    sound(move === 'pour' || move === 'drop' ? 'splash' : 'latch')
    if (move === 'return' && result.poured >= 20 && result.poured <= 80) {
      a.ichor = result.liquid === 'LIQ-001' ? result.poured : 100 - result.poured
      scene.showCreature()
      g.record('auto')
      updateHUD()
    }
    return
  }
  switch (key) {
    case 'tide-notes':
      return go('grimoire', 'atlas')
    case 'tide-turn':
      a.turns = clamp(a.turns + Number(id), 0, 8)
      cue('turn')
      break
    case 'tide-dose':
      a.ichor = clamp(a.ichor + Number(id), 20, 80)
      break
    case 'tide-trace':
      a.stage = 'trace'
      break
    case 'tide-blend':
      a.stage = 'blend'
      break
    case 'tide-guide':
      a.path = guide(id)
      sound('gem')
      break
    case 'tide-clear':
      a.path = []
      break
    case 'tide-cast': {
      if (rejectedSeeds.has(a) || shortage(g.state, a) || !recognise(a.path)) return
      const { ichor, turns, path, seed } = a
      await act('tide_cast', { ichor, turns, path, seed })
      sound('ritual')
      return
    }
    case 'tide-new':
      f.tide = tideDraft()
      f.tideMode = 'single'
      break
    case 'tide-zoom':
      f.tideMode = f.tideMode === 'portrait' ? 'single' : 'portrait'
      break
    case 'tide-back':
      f.tideMode = 'single'
      break
    case 'tide-shoal':
      f.tideMode = 'shoal'
      break
    case 'tide-center':
      return scene.tideGesture('reset')
    case 'tide-pan':
      return scene.tideGesture('pan', 0.2 * Number(id), 0)
    case 'tide-build': {
      let name = 'Bassin de verre',
        n = 1
      while (Object.hasOwn(g.state.habitats, name)) name = 'Bassin de verre ' + ++n
      return act('build_habitat', { name, rig: 'serpentine' }, 'Bassin prêt')
    }
    case 'tide-house':
      return act('transfer', { uid: a.uid, habitat: room(a.uid) }, 'Raie installée')
  }
  scene.showCreature()
  g.record('auto')
  updateHUD()
}
