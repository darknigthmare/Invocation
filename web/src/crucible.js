import './crucible.css'
import { game as g } from './game.js'
import { btn, ib, icon, cell } from './ui.js'
import { mapButton } from './estate.js'
import { sound as effect } from './sound.js'
import { draft, readCrown, sample, validSeed } from './astral.js'

const action = (key, text, glyph, accent = false, disabled = false) =>
  btn(key, (glyph ? icon(glyph) : '') + text, 'a-button' + (accent ? ' gilt' : ''), disabled)
const row = (...content) => '<div class="a-row">' + content.join('') + '</div>'
const stock = (id) => g.state.inventory[id] || 0
const available = (id) => stock(id) * 100 + g.state.vials[id]
const size = (d) => (d < 50 ? 75 : d > 70 ? 125 : 100)
function cost(a) {
  if (!stock(g.catalog.astral.crystal)) return 'Cristal abyssal manquant'
  if (a.dose > available(a.liquid)) return 'Liquide insuffisant'
  return ''
}
function perch() {
  const s = g.state
  return Object.keys(s.habitats).find(
    (k) =>
      s.habitats[k].includes('flying') && s.power[k] && !g.ids.some((id) => s.entities[id].habitat === k),
  )
}
function arrival(a) {
  const entity = g.state.entities[a.uid]
  const reward = g.state.contracts.find((c) => c.id === 'dragon')
  const home = perch()
  const price = g.catalog.buildCosts.flying
  const visit = entity.habitat
    ? action('go:whisper', 'Murmures', 'Feather', true)
    : home
      ? action('astral-house', 'Installer · ' + cell(home), 'House', true)
      : g.state.credits >= price
        ? action('astral-build', 'Bâtir une volière · ' + price, 'Castle', true)
        : action('go:habitat', 'Habitats', 'House')
  return `<div class="a-motto">Stabilité ${Math.round(entity.genome.stability * 100)} % · ${entity.anatomy.wings} ailes · ${a.dose} ml · Graine ${a.seed}</div>
    ${row(reward && !reward.claimed ? action('claim:dragon', '+ 65 crédits', 'Coins') : '', visit)}
    ${row(action('astral-new', 'Nouvelle fiole', 'FlaskConical'), action('remake:' + a.uid, 'Reproduire', 'RotateCcw'), ib('go:habitat', 'House', 'Gérer les habitats'))}`
}
function pour(a) {
  const balance = g.state.vials[a.liquid]
  const remainder =
    balance >= g.catalog.astral.minimum ? action('astral-rest', 'Reste · ' + balance + ' ml') : ''
  const liquids = g.catalog.astral.liquids.map((id, i) =>
    btn(
      'astral-liquid:' + id,
      icon(i ? 'Moon' : 'Flame') +
        '<span>' +
        (i ? 'Ectoplasme' : 'Ichor') +
        '<small>' +
        available(id) +
        ' ml</small></span>',
      'a-vial' + (id === a.liquid ? ' active' : ''),
    ),
  )
  return `<div class="a-choices">${liquids.join('')}</div>
  ${remainder}
  <div class="a-motto">Glissez vers le bas pour verser · Relâchez pour arrêter</div>
  <div class="a-gauge">${ib('astral-step:-1', 'Minus', 'Retirer un millilitre')}<div><div class="a-scale"><i></i></div><output></output></div>${ib('astral-step:1', 'Plus', 'Ajouter un millilitre')}</div>
  ${row(action('astral-target', '60 ml', 'Droplets'), action('astral-trace', 'Tracer la couronne', 'Crown', true, a.dose < g.catalog.astral.minimum), ib('astral-zero', 'RotateCcw', 'Reverser dans la fiole'))}`
}
function seal(a) {
  const { points, radius } = g.catalog.astral
  const crown = `<svg viewBox="0 0 1000 1000" role="img" aria-label="Couronne à cinq étoiles. Reliez les étoiles en zigzag depuis une des extrémités.">
  <g fill="none" stroke="#fdd597" stroke-width="2" opacity=".58"><circle cx="500" cy="500" r="446"/><circle cx="500" cy="500" r="464"/><circle cx="500" cy="500" r="326"/>
  ${Array.from({ length: 72 }, (_, i) => '<path d="M500 38v' + (i % 6 ? 22 : 47) + '" transform="rotate(' + i * 5 + ' 500 500)"/>').join('')}</g>
  <polyline stroke="#fae2ad" stroke-width="6" stroke-dasharray="14 14" points="${points.join(' ')}" fill="none"/>
  <polyline class="a-ink" fill="none" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>
  ${points
    .map(
      ([x, y], i) => `<g transform="translate(${x} ${y})" class="a-node">
    <circle r="${radius - 2}" stroke="currentColor" stroke-opacity=".46" stroke-width="3" fill="#14111b" fill-opacity=".72"/>
    <circle r="49" stroke="currentColor" fill="none" stroke-width="3"/>
    <path d="M0 -78 Q4 -8 60 0 Q4 8 0 78 Q-4 8 -60 0 Q-4 -8 0 -78Z" fill="currentColor"/>
    <text y="${i === 1 || i === 3 ? 107 : -76}" fill="currentColor" text-anchor="middle" font-size="40">${i + 1}</text></g>`,
    )
    .join('')}</svg>`
  return `<div class="a-seal">${crown}</div>`
}
function trace(a) {
  const warning = cost(a)
  return `<div role="status" class="a-motto"></div>
  ${row(ib('astral-pour', 'FlaskConical', 'Ajuster la dose'), action('astral-guide:forward', '1 → 5'), action('astral-guide:reverse', '5 → 1'), ib('astral-clear', 'RotateCcw', 'Effacer le tracé'))}
  ${row(
    warning
      ? action('go:market', warning + ' · Réserve', 'Warehouse')
      : action('astral-cast', 'Invoquer · 1 cristal', 'Sparkles', true, true),
    ib('astral-seed:-1', 'Minus', 'Graine précédente'),
    '<label class="a-seed">Graine <input type="text" inputmode="numeric" maxlength="21" value="' +
      a.seed +
      '"></label>',
    ib('astral-seed:1', 'Plus', 'Graine suivante'),
  )}`
}
function refresh(root, a) {
  const rules = g.catalog.astral
  if (a.stage === 'pour') {
    root.querySelector('.a-scale i').style.width = a.dose + '%'
    root.querySelector('output').textContent =
      a.dose +
      ' ml · ' +
      (a.dose < rules.minimum ? 'Minimum ' + rules.minimum + ' ml' : 'Taille ' + size(a.dose) + ' %')
    root.querySelector('[data-act="astral-trace"]').disabled = a.dose < rules.minimum
  }
  if (a.stage !== 'trace') return
  const { order, direction, wrong, score, grade, stability } = readCrown(a, rules)
  root.querySelector('.a-ink').setAttribute('points', a.path.join(' '))
  root.querySelectorAll('.a-node').forEach((el, i) => el.classList.toggle('lit', order.includes(i)))
  root.classList.toggle('wrong', wrong)
  const cast = root.querySelector('[data-act="astral-cast"]')
  const input = root.querySelector('.a-seed input')
  if (cast) cast.disabled = !direction || !validSeed(input.value)
  if (!validSeed(input.value)) {
    root.querySelector('.a-motto').textContent = 'Graine invalide · Entrez un entier sur 64 bits.'
    return
  }
  root.querySelector('.a-motto').textContent = direction
    ? 'Précision ' +
      score +
      ' % · ' +
      (grade === 3 ? '4' : '2') +
      ' ailes · Queue ' +
      (direction === 'forward' ? 'épineuse' : 'plumeuse') +
      ' · Stabilité ' +
      stability +
      ' %'
    : wrong
      ? 'Ordre interrompu · Effacez pour recommencer'
      : a.path.length === rules.limit
        ? 'Tracé complet sans couronne · Effacez pour recommencer'
        : 'Reliez les cinq étoiles ou choisissez un sens guidé · ' + order.length + ' / 5'
}

let cancel
export function stopGesture() {
  cancel?.()
}

export function mountCrucible(hud, scene) {
  stopGesture()
  const a = g.form.astral
  const { stage } = a
  const active = hud.contains(document.activeElement) && document.activeElement.dataset.act
  hud.innerHTML = `<section class="crucible ${stage} ${a.liquid === 'LIQ-001' ? 'ember' : 'water'}">
    <div class="a-zone"></div>
    ${stage === 'trace' ? seal(a) : ''}
    <div class="a-head">
      ${row(mapButton(), ib('sanctuary', 'House', 'Revenir au sanctuaire'), ib('open:saves', 'Save', 'Sauvegardes'))}
      <div class="a-title"><small>Creuset astral · ${stage === 'pour' ? 'I' : stage === 'trace' ? 'II' : 'III'}</small><strong>${stage === 'pour' ? 'La mesure' : stage === 'trace' ? 'La couronne' : 'Dragon des failles'}</strong></div>
      ${row(ib('photo', 'Camera', 'Photographie sans interface'), ib('astral-notes', 'BookOpen', 'Le carnet du Creuset'), ib('open:pause', 'Menu', 'Menu'))}
    </div>
    <div class="a-foot">${stage === 'pour' ? pour(a) : stage === 'trace' ? trace(a) : arrival(a)}</div>
  </section>`
  const root = hud.querySelector('.crucible')
  const input = root.querySelector('.a-seed input')
  if (input) {
    input.onfocus = () => input.select()
    input.oninput = () => {
      if (validSeed(input.value)) {
        a.seed = input.value
        g.record('auto')
      }
      refresh(root, a)
    }
    input.onblur = () => {
      input.value = a.seed
      refresh(root, a)
    }
  }
  refresh(root, a)
  if (active) {
    const choices = [...root.querySelectorAll('button:enabled')]
    const next =
      choices.find((el) => el.dataset.act === active) ||
      choices.find((el) => el.dataset.act.startsWith('astral-'))
    next?.focus({ preventScroll: true })
  }
  const zone = root.querySelector(stage === 'trace' ? '.a-seal' : '.a-zone')
  zone.onpointerdown = (e) => {
    if (e.button !== 0 || cancel || g.pending) return
    const id = e.pointerId
    zone.setPointerCapture(id)
    const box = zone.getBoundingClientRect()
    let x = e.clientX,
      tilt = 0,
      rate = 0,
      frame,
      last = performance.now(),
      amount = a.dose
    function move(event) {
      if (event.pointerId !== id) return
      if (stage === 'pour') {
        tilt = Math.min(1, Math.max(0, (event.clientY - e.clientY) / Math.min(140, box.height * 0.22)))
        rate = Math.max(0, (tilt - 0.65) * 79)
        scene.crucibleGesture(tilt)
      } else if (stage === 'trace') {
        const unit = (v) => Math.min(1000, Math.max(0, Math.round(v * 1000)))
        sample(
          a.path,
          [unit((event.clientX - box.left) / box.width), unit((event.clientY - box.top) / box.height)],
          g.catalog.astral.limit,
        )
        refresh(root, a)
      } else {
        scene.crucibleGesture((event.clientX - x) * 0.012)
        x = event.clientX
      }
    }
    function flow(now) {
      if (!root.isConnected || g.pending || document.hidden) return finish()
      amount = Math.min(100, amount + (rate * Math.max(0, Math.min(200, now - last))) / 1000)
      last = now
      if (a.dose !== Math.round(amount)) {
        if (Math.floor(a.dose / 5) !== Math.floor(amount / 5)) effect('splash')
        a.dose = Math.round(amount)
        refresh(root, a)
        scene.crucibleGesture(tilt)
      }
      frame = requestAnimationFrame(flow)
    }
    function finish(event) {
      if (event?.pointerId != null && event.pointerId !== id) return
      cancelAnimationFrame(frame)
      cancel = zone.onpointermove = zone.onpointerup = zone.onpointercancel = zone.onlostpointercapture = null
      window.removeEventListener('blur', finish)
      if (stage === 'pour') scene.crucibleGesture(0)
      if (g.form.astral === a) g.record('auto')
    }
    cancel = finish
    window.addEventListener('blur', finish)
    zone.onpointermove = move
    zone.onpointerup = zone.onpointercancel = zone.onlostpointercapture = finish
    if (stage === 'pour') frame = requestAnimationFrame(flow)
    move(e)
  }
}

export async function crucibleAction(key, id, { act, updateHUD, go, sound, scene }) {
  stopGesture()
  const a = g.form.astral
  const rules = g.catalog.astral
  switch (key) {
    case 'astral-notes':
      return go('grimoire', 'chronicle')
    case 'astral-liquid':
      if (a.liquid !== id) Object.assign(a, draft(), { liquid: id, seed: a.seed })
      break
    case 'astral-rest':
      a.dose = g.state.vials[a.liquid]
      break
    case 'astral-zero':
      a.dose = 0
      break
    case 'astral-step':
      a.dose = Math.min(100, Math.max(0, a.dose + Number(id)))
      break
    case 'astral-target':
      a.dose = rules.target
      break
    case 'astral-pour':
      a.stage = 'pour'
      break
    case 'astral-trace':
      a.stage = 'trace'
      break
    case 'astral-clear':
      a.path = []
      break
    case 'astral-guide':
      a.path = rules.points.map((p) => p.slice())
      if (id === 'reverse') a.path.reverse()
      sound('gem')
      break
    case 'astral-seed': {
      const seed = BigInt(a.seed) + BigInt(id)
      if (seed >= -(2n ** 63n) && seed < 2n ** 64n) a.seed = String(seed)
      break
    }
    case 'astral-cast': {
      const { liquid, dose, path, seed } = a
      await act('distill', { liquid, dose, path, seed })
      sound('ritual')
      return
    }
    case 'astral-new':
      g.form.astral = draft()
      break
    case 'astral-build': {
      let name = 'Volière',
        n = 1
      while (Object.hasOwn(g.state.habitats, name)) name = 'Volière ' + ++n
      return act('build_habitat', { name, rig: 'flying' }, 'Volière prête')
    }
    case 'astral-house':
      await act('transfer', { uid: a.uid, habitat: perch() }, 'Dragon installé')
      g.uid = a.uid
      return go('whisper')
  }
  scene.showCreature()
  g.record('auto')
  updateHUD()
}
