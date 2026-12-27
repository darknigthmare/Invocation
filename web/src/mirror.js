import './mirror.css'
import { commands } from './airlock-commands.js'
import { game as g, keyHint } from './game.js'
import { btn, ib, cap, cell, escape, icon } from './ui.js'
import { mapButton } from './estate.js'
import { sound, heartbeat } from './sound.js'
import { symbols, gates, stages, destinations, scanStroke } from './mirror-rules.js'

const row = (...values) => '<div class="m-row">' + values.join('') + '</div>'
const line = (text) => '<div class="m-line">' + text + '</div>'
const action = (id, text, glyph, accent = false, disabled = false) =>
  btn('mirror-' + id, (glyph ? icon(glyph) : '') + text, 'm-btn' + (accent ? ' m-gold' : ''), disabled)
const linked = (id, text, glyph) => btn(id, icon(glyph) + text, 'm-btn')
const reading = ({ symbol, beats }) =>
  (symbol == null ? '?' : icon(symbols[symbol][1]) + symbols[symbol][0]) + ' · ' + (beats ?? '?') + ' batt.'
const subject = () => (g.entity.name ? escape(g.entity.name) : cap(g.byId[g.entity.genome.family].name))
export function suspended() {
  const m = g.state.mirror
  return !!m && (!g.state.power[m.room] || !g.visibleIds.includes(m.uid))
}
function reception() {
  const ids = g.visibleIds
  if (!ids.length)
    return (
      line('Un résident doit franchir le sas pour révéler son double.') +
      (g.state.inventory['MIN-001'] && (g.available('INF-3') || g.available('SPE-1'))
        ? row(
            g.available('INF-3') ? action('first:INF-3', 'Diablotin', 'Flame', true) : '',
            g.available('SPE-1') ? action('first:SPE-1', 'Fantôme', 'Moon', true) : '',
          ) + line('Invocation · 1 obsidienne spectrale')
        : linked('go:ritual', 'Cercle rituel', 'Orbit')) +
      (g.ids.length ? linked('mirror-packs', 'Packs', 'BookOpen') : '')
    )
  const room = g.form.mirrorRoom
  const rooms = destinations(g.state, g.uid)
  const report = g.state.reports[g.uid]
  const active = g.state.contracts.find((r) => r.id === 'mirror')
  const nav = (list, cmd, label, title) =>
    row(
      list.length > 1 ? ib('mirror-' + cmd + ':-1', 'ArrowLeft', title + ' · précédent') : '',
      '<span class="m-label">' + label + '</span>',
      list.length > 1 ? ib('mirror-' + cmd + ':1', 'ArrowRight', title + ' · suivant') : '',
    )
  const reward = active && !active.claimed && active.progress >= active.target
  const cost = g.catalog.buildCosts[g.entity.genome.rig]
  return (
    (report
      ? line('Premier passage · ' + cell(report.room) + ' · Cycle ' + report.cycle)
      : line('Une des deux images cache le Ravisseur de voix.')) +
    row(
      nav(ids, 'subject', subject(), 'Spécimen'),
      rooms.length ? nav(rooms, 'room', cell(room), 'Destination') : '',
    ) +
    row(
      reward ? linked('claim:mirror', '+ 75 crédits', 'Coins') : '',
      !room
        ? g.state.credits >= cost
          ? action('build', 'Bâtir une cellule · ' + cost, 'House', true)
          : linked('go:habitat', 'Habitats', 'House')
        : !g.state.power[room]
          ? action('restore', 'Rétablir le courant', 'Zap', true)
          : action('open', room === g.entity.habitat ? 'Inspecter' : 'Réserver le sas', 'ScanEye', true),
      g.entity.habitat ? ib('go:whisper', 'Feather', 'Rejoindre le salon') : '',
      ib('mirror-book', 'BookOpen', 'Registre du sas'),
      ib('go:habitat', 'House', 'Gérer les habitats'),
    )
  )
}
function controls(m) {
  const cancel = ib('mirror-cancel', 'X', 'Annuler la traversée et libérer la destination')
  if (suspended())
    return (
      line('Traversée suspendue · ' + cell(m.room)) +
      row(
        !g.visibleIds.includes(m.uid)
          ? action('packs', 'Packs et filtres', 'BookOpen')
          : action('restore', 'Rétablir le courant', 'Zap', true),
        cancel,
      )
    )
  if (m.airlock) {
    const { z, gate, returning, folded } = m.airlock
    const label = z === 0 ? 'Chambre centrale' : z > 0 ? 'Quai A' : 'Quai B'
    const lamps = ['A', 'B']
      .map(
        (k) =>
          `<b class="${gate === k ? 'opened' : ''}">${icon(gate === k ? 'Check' : 'Lock')} ${k} · ${gate === k ? 'ouverte' : 'verrouillée'}</b>`,
      )
      .join('')
    return `<div class="m-gates" data-z="${z}" data-gate="${gate}">${lamps}</div>
    ${line((returning ? 'Retour' : 'Aller') + ' · ' + label + ' · ' + (folded ? 'Ailes repliées' : 'Ailes déployées'))}
    <progress class="m-trip" aria-label="Aller et retour" value="${m.step}" max="${commands.length}"></progress>
    ${row(ib('mirror-angle', 'Camera', 'Changer d’angle'), action('advance', commands[m.step], returning ? 'ArrowLeft' : 'ArrowRight', true), cancel)}`
  }
  if (m.stage !== 'scan') {
    const side = m.readings.findIndex((v) => v.symbol === m.target.symbol)
    return (
      line(
        m.step
          ? 'Transfert vers ' + cell(m.room)
          : 'Le vrai résident est à ' + gates[side].toLowerCase() + '. Le double se révèle.',
      ) +
      '<div class="m-track" aria-label="Étape ' +
      (m.step + 1) +
      ' sur 4">' +
      stages
        .map((s, i) => '<i class="' + (i < m.step ? 'done' : i === m.step ? 'current' : '') + '"></i>')
        .join('') +
      '</div>' +
      row(
        ib('mirror-focus:' + (1 - side), 'Eye', 'Examiner le Ravisseur'),
        action('advance', stages[m.step], 'ArrowRight', true),
        m.step === 0 && g.entity.genome.rig === 'flying'
          ? action('flight', 'Grand sas · aller-retour', 'Feather')
          : '',
        cancel,
      )
    )
  }
  const ready = m.pulse && m.prism
  const help = ready
    ? 'Les deux indices doivent correspondre. Choisissez le vrai résident.'
    : !m.prism
      ? m.mistakes && !m.pulse
        ? 'Le double vous a trompé. Reprenez les deux mesures.'
        : 'Balayez les deux silhouettes ou activez le prisme.'
      : 'Écoutez les battements de gauche, puis de droite.'
  return (
    line(help) +
    row(
      action('probe:prism', 'Prisme', m.prism ? 'Check' : 'Gem', !m.prism),
      action('probe:pulse', m.pulse ? 'Réécouter' : 'Pouls', 'Waves', m.prism && !m.pulse),
      cancel,
    ) +
    row(
      ...m.readings.map((r, i) =>
        action('choose:' + i, '<span>' + gates[i] + '</span><b>' + reading(r) + '</b>', null, ready, !ready),
      ),
    )
  )
}

let release
export function endScan() {
  release?.()
  heartbeat([])
}

export function mirrorHud(hud, scene, dispatch) {
  release?.()
  const m = g.state.mirror
  const active = hud.contains(document.activeElement) && document.activeElement.dataset.act
  const zoom = g.form.mirrorZoom
  const near = zoom === 0 || zoom === 1
  const have = !!g.visibleIds.length && (!m || g.visibleIds.includes(m.uid))
  const header =
    m && have && !near
      ? '<small>' + subject() + ' · ' + cell(m.room) + '</small>'
      : '<small>La veille · XIV</small>'
  const title = m?.airlock ? 'Le grand sas' : near ? 'Vue de ' + gates[zoom].toLowerCase() : 'Sas des doubles'
  const badge =
    m?.stage === 'scan' && have && !near
      ? '<span class="m-reference">Empreinte ' + reading(m.target) + '</span>'
      : ''
  const body = near
    ? line('Glissez pour tourner · ' + keyHint('F8') + ' pour photographier') +
      row(
        action('zoom-out', 'Reculer', 'ArrowLeft'),
        ib('mirror-focus:' + (1 - zoom), 'Eye', 'Voir l’autre côté'),
      )
    : m
      ? controls(m)
      : reception()
  hud.innerHTML = `<section class="m-hall ${near ? 'm-near' : ''}">
 <div class="m-field"></div>
 <div class="m-head">
 ${row(mapButton(), ib('sanctuary', 'House', 'Retour au sanctuaire'), ib('open:saves', 'Save', 'Sauvegardes'))}
 <div class="m-title">${header}<strong>${title}</strong>${badge}</div>
 ${row(ib('photo', 'Camera', 'Photo sans interface'), ib('open:help', 'CircleHelp', 'Aide'), ib('open:pause', 'Menu', 'Menu'))}
 </div>
 <div class="m-foot" aria-live="polite">${body}</div>
 ${have && !near && (!m || m.stage === 'scan') ? '<div class="m-lenses">' + ib('mirror-focus:0', 'Eye', 'Examiner à gauche') + ib('mirror-focus:1', 'Eye', 'Examiner à droite') + '</div>' : ''}
 </section>`
  if (active) {
    const buttons = [...hud.querySelectorAll('button:enabled')]
    const next =
      buttons.find((b) => b.dataset.act === active) || buttons.find((b) => b.classList.contains('m-gold'))
    next?.focus({ preventScroll: true })
  }
  const field = hud.querySelector('.m-field')
  field.onpointerdown = (e) => {
    if (release || g.pending || e.button !== 0) return
    if (!near && (m?.stage !== 'scan' || suspended())) return
    field.setPointerCapture(e.pointerId)
    const box = field.getBoundingClientRect()
    const points = []
    let last = e.clientX
    function move(event) {
      if (event.pointerId !== e.pointerId) return
      if (near) {
        scene.mirrorGesture('turn', (event.clientX - last) * 0.012)
        last = event.clientX
        return
      }
      const x = (event.clientX - box.left) / box.width
      const y = (event.clientY - box.top) / box.height
      points.push([x, y])
      scene.mirrorGesture('sweep', x)
    }
    function finish(event) {
      if (event?.pointerId != null && event.pointerId !== e.pointerId) return
      release =
        field.onpointermove =
        field.onpointerup =
        field.onlostpointercapture =
        field.onpointercancel =
          null
      window.removeEventListener('blur', finish)
      scene.mirrorGesture('sweep', null)
      if (event?.type === 'pointerup' && !near) {
        points.push([(event.clientX - box.left) / box.width, (event.clientY - box.top) / box.height])
        if (scanStroke(points)) dispatch('mirror-probe:prism')
      }
    }
    release = finish
    window.addEventListener('blur', finish)
    field.onpointermove = move
    field.onpointerup = field.onlostpointercapture = field.onpointercancel = finish
    move(e)
  }
}

export function selectMirror() {
  const m = g.state.mirror
  const ids = g.visibleIds
  if (m) g.uid = m.uid
  else if (ids.length && !ids.includes(g.uid)) g.uid = ids[0]
  if (!g.entity) return
  const rooms = destinations(g.state, g.uid)
  if (m || !rooms.includes(g.form.mirrorRoom)) g.form.mirrorRoom = m?.room || rooms[0]
  g.form.rig = g.entity.genome.rig
}

export async function mirrorAction(key, id, { scene, act, go, updateHUD }) {
  endScan()
  const f = g.form,
    m = g.state.mirror,
    uid = g.uid
  const room = m?.room || f.mirrorRoom
  const turn = (ids, item) => ids[(ids.indexOf(item) + Number(id) + ids.length) % ids.length]
  switch (key) {
    case 'mirror-first':
      await act('summon', {
        ingredients: { 'MIN-001': 1 },
        archetype: id,
        seed: '42',
        glyphs: ['origin', 'form', 'stability'],
        path: [],
      })
      sound('ritual')
      break
    case 'mirror-subject':
      g.uid = turn(g.visibleIds, uid)
      f.mirrorRoom = null
      break
    case 'mirror-room':
      f.mirrorRoom = turn(destinations(g.state, uid), room)
      break
    case 'mirror-build': {
      let name = 'Loge du sas',
        n = 1
      while (Object.hasOwn(g.state.habitats, name)) name = 'Loge du sas ' + ++n
      await act('build_habitat', { name, rig: g.entity.genome.rig }, 'Nouvel habitat prêt.')
      f.mirrorRoom = name
      break
    }
    case 'mirror-book':
      return go('grimoire', 'investigations')
    case 'mirror-packs':
      return go('grimoire', 'packs')
    case 'mirror-restore':
      return act('set_power', { habitat: room, enabled: true }, 'Courant rétabli')
    case 'mirror-open':
      return act('mirror_open', { uid, room })
    case 'mirror-probe':
      if (!m[id]) await act('mirror_probe', { probe: id })
      if (id === 'pulse') {
        scene.mirrorGesture('listen')
        heartbeat(g.state.mirror.readings.map((x) => x.beats))
      } else sound('gem')
      return
    case 'mirror-choose': {
      const success = await act('mirror_choose', { side: Number(id) })
      heartbeat([])
      sound(success ? 'rupture' : 'stone')
      return
    }
    case 'mirror-cancel':
      heartbeat([])
      return act('mirror_cancel', {}, 'Destination libérée')
    case 'mirror-angle':
      scene.mirrorGesture('switch')
      return
    case 'mirror-flight':
      f.mirrorZoom = -1
      await act('mirror_flight')
      sound('latch')
      return
    case 'mirror-advance': {
      const end = m.airlock ? commands.length : stages.length
      const gate = m.airlock && [2, 4, 5, 7, 10, 12, 13, 15].includes(m.step + 1)
      const step = await act('mirror_advance', m.airlock ? { expected: m.step } : {}, (n) =>
        n === end ? 'Traversée terminée' : '',
      )
      sound(step === end ? 'success' : gate || step === 1 ? 'latch' : 'bridge')
      if (step === end) f.room = room
      return
    }
    case 'mirror-focus':
    case 'mirror-zoom-out':
      f.mirrorZoom = key === 'mirror-focus' ? Number(id) : -1
      scene.mirrorGesture('inspect', f.mirrorZoom)
      updateHUD()
      return
  }
  selectMirror()
  scene.showCreature()
  g.record('auto')
  updateHUD()
}
