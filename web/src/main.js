import './abime.css'
import { loomDraft, validLoom } from './loom-rules.js'
import { version } from '../package.json'
import { mountDream, dreamAction, endDream } from './dream.js'
import { dreamDraft, dreamKey, readyDreams } from './dream-rules.js'
import { crossingPanel, toggleHint } from './crossing.js'
import { gantryAction, gantryKey, gantryHud } from './gantry.js'
import { mountBasket, endBasket, basketAction, basketShortcut, primaryBasket } from './basket.js'
import { mountMill, endMill, millAction, primaryMill } from './mortar.js'
import { mountTide, tideAction, endTide } from './tide.js'
import { tideDraft, tideKey } from './tide-rules.js'
import { draft } from './astral.js'
import './edition.css'
import './estate.css'
import './comparator.css'
import './feedback.css'
import { actionCue, cue, clearCaption, hasSpecificSound } from './feedback.js'
import { counter, deliveryHud, selectedParcel } from './delivery.js'
import { beginMeasure, measureHud, weigh } from './weighing.js'
import { backupAction, forgetBackups } from './backup.js'
import { echoHud, reliquary } from './echo.js'
import { eggType } from './nursery.js'
import { standalone } from './transport.js'
import { compare } from './comparator.js'
import {
  estate,
  alertButton,
  mapButton,
  timeButton,
  gardenHud,
  bed,
  machines,
  clock,
  ledger,
  preferredBed,
} from './estate.js'
import { expeditionHud, readyCount, atlas, contracts, cargo, realms } from './expeditions.js'
import { laboratory, enterBook, bindBook, labAction, showResults } from './fieldwork.js'
import { briefing, report, milestones } from './garde.js'
import { terms, testament, origins, follow, pendingStep, willButton } from './bequest.js'
import { mirrorAction, mirrorHud, endScan, suspended } from './mirror.js'
import { mirrorKey } from './mirror-rules.js'
import { mountCrucible, stopGesture, crucibleAction } from './crucible.js'
import { conference } from './duplex.js'
import { whisperHud, duet } from './whispers.js'
import { whisperKey } from './concord.js'
import { wingHud, blueprint, sentry, wingAction, wingKey } from './wing.js'
import { confluenceAction } from './confluence.js'
import { galleryHud, galleryPanel } from './gallery.js'
import { rooms, wards, cellSource } from './wards.js'
import { createLock } from './seal.js'
import { trace } from './tracing.js'
import { $, btn, cap, cell, ib, icon, stations } from './ui.js'
import { game as g, read, store, settings, studies, keyHint } from './game.js'
import './access.css'
import { applyReading, controlsPanel, walkKeys } from './access.js'
import { connectControls } from './gamepad.js'
import { logical, normalizeBindings, rebind } from './controls.js'
import { bindPaging, keepPage } from './folio.js'
import { folio } from './field-guide.js'
import { impact, phoneNoise, residentVoice, sound, volume, quietAudio } from './sound.js'
import { pages, titles, other, preferences } from './pages.js'

const title = $('#title'),
  play = $('#play'),
  panel = $('#panel'),
  veil = $('#veil'),
  hud = $('#hud')
let call,
  modelModule,
  easel,
  retortModule,
  apparatus,
  lineModule,
  standard,
  skyModule,
  museum,
  pearlModule,
  grotto,
  forgeModule,
  foundryDesk,
  chimeModule,
  bells,
  roseModule,
  rosette,
  loomModule,
  loom,
  portraitModule,
  portraits,
  comparison,
  scene,
  playing = false,
  page = '',
  tab = '',
  toastTimer,
  focus = '',
  busy = false,
  activeIndex = 0,
  previousVolume = 38
let time = 0,
  lock = null
function notify(text) {
  clearTimeout(toastTimer)
  $('#toast').textContent = text
  $('#toast').hidden = false
  toastTimer = setTimeout(() => ($('#toast').hidden = true), 3600)
}
function utilities() {
  document.body.dataset.look = settings.artDirection
  applyReading(settings)
  document.body.classList.toggle('still', !settings.motion)
  $('#utilities').innerHTML =
    ib(
      'mute',
      settings.volume ? 'Volume2' : 'VolumeX',
      settings.volume ? 'Couper le son' : 'Activer le son',
    ) +
    ib('fullscreen', document.fullscreenElement ? 'Minimize' : 'Maximize', 'Plein écran') +
    '<span>v' +
    version +
    '</span>'
}
function menu() {
  const auto = read('auto')
  const actions = [
    ...(auto ? [['load:auto', 'Continuer']] : []),
    ['new', 'Nouvelle partie'],
    ['open:brief', 'La première garde'],
    ['open:estate', 'La demeure'],
    ['open:portal', 'Expéditions'],
    [
      'open:saves',
      auto || ['previous', 'slot1', 'slot2', 'slot3'].some(read)
        ? 'Charger une partie'
        : 'Importer une partie',
    ],
    ['open:grimoire', 'Grimoire'],
    ['open:settings', 'Paramètres'],
    ['open:credits', 'Crédits'],
  ]
  $('#menu').innerHTML = actions
    .map(([key, label], i) => btn(key, '<i></i><span>' + label + '</span><i></i>', i === 0 ? 'selected' : ''))
    .join('')
  activeIndex = 0
  utilities()
}
const available = () => [...document.querySelectorAll('#menu button:enabled')]
function select(i) {
  const buttons = available()
  if (i < 0 || activeIndex === i) return
  buttons[activeIndex].classList.remove('selected')
  buttons[i].classList.add('selected')
  activeIndex = i
  sound('hover')
}
$('#menu').onpointerover = (e) => select(available().indexOf(e.target.closest('button')))
$('#menu').onfocusin = (e) => select(available().indexOf(e.target))
for (let i = 0; i < 42; i++) {
  const ember = document.createElement('i')
  ember.style.cssText = `left:${Math.random() * 100}%;animation-delay:-${Math.random() * 18}s;animation-duration:${8 + Math.random() * 14}s`
  $('.ashes').append(ember)
}
menu()
document.addEventListener('fullscreenchange', utilities)
document.addEventListener('visibilitychange', () => quietAudio(document.hidden))
quietAudio(document.hidden)
function settingsChanged() {
  if (!settings.captions) clearCaption()
  store('settings', settings)
  utilities()
  volume(settings.volume, settings.effects, settings.ambienceLevel, settings.spatialAudio)
}

function updateHUD() {
  if (!playing) return
  const previous = hud.contains(document.activeElement) && document.activeElement.dataset.act
  renderHUD()
  if (previous && !hud.contains(document.activeElement)) {
    const restored = Array.from(hud.querySelectorAll('button:enabled')).find(
      (b) => b.dataset.act === previous,
    )
    restored?.focus({ preventScroll: true })
  }
}
function renderHUD() {
  endBasket()
  if (g.state.expedition) {
    hud.innerHTML = expeditionHud(focus)
    return
  }
  if (g.place === 'dream') return mountDream(hud, scene, dispatch)
  if (g.place === 'gantry') {
    hud.innerHTML = gantryHud(scene.gantry)
    return
  }
  if (g.place === 'basket') return mountBasket(hud, scene)
  if (g.place === 'mortar') return mountMill(hud, scene, dispatch)
  if (g.place === 'tide') return mountTide(hud, scene, dispatch)
  if (g.place === 'mirror') return mirrorHud(hud, scene, dispatch)
  if (g.place === 'crucible') return mountCrucible(hud, scene)
  if (g.place === 'whisper') {
    const previous = hud.contains(document.activeElement) && document.activeElement.dataset.act
    hud.innerHTML = whisperHud()
    if (previous) {
      const enabled = [...hud.querySelectorAll('button:enabled')]
      const next =
        enabled.find((b) => b.dataset.act === previous) ||
        enabled.find((b) => /^(second|present|claim|visit-ward)/.test(b.dataset.act))
      next?.focus({ preventScroll: true })
    }
    return
  }
  if (g.place === 'wing') {
    const previous = hud.contains(document.activeElement) && document.activeElement.dataset.act
    scene.syncWing()
    hud.innerHTML = wingHud()
    if (previous) {
      const current = [...hud.querySelectorAll('button:enabled')].find((b) => b.dataset.act === previous)
      const next = current || hud.querySelector('.wing-do, .wing-choices button')
      next?.focus({ preventScroll: true })
    }
    return
  }
  if (g.place === 'gallery') {
    const previous = hud.contains(document.activeElement) ? document.activeElement?.dataset.act : null
    hud.innerHTML = galleryHud()
    if (previous?.startsWith('walk-')) {
      const keep = [...hud.querySelectorAll('button:enabled')].find((el) => el.dataset.act === previous)
      ;(keep || hud.querySelector('.walk-rail button:enabled,[data-act=walk-enter]'))?.focus({
        preventScroll: true,
      })
    }
    return
  }
  if (g.place === 'depot') {
    hud.innerHTML = deliveryHud()
    return
  }
  if (g.place === 'crypt') {
    hud.innerHTML = echoHud()
    return
  }
  if (g.place === 'garden') {
    hud.innerHTML = gardenHud(focus)
    return
  }
  const rewards = readyCount()
  const e = g.entity
  const study = studies.find(([id]) => !g.studies.includes(id))
  const intent = g.escaping
    ? 'Reconfinez la créature échappée'
    : g.target
      ? 'Transférez le spécimen en habitat'
      : !e
        ? 'Invoquez votre première créature'
        : e.satiety < 25
          ? 'Donnez une ration au spécimen'
          : e.stimulation < 25
            ? 'Jouez avec le spécimen'
            : e.products
              ? 'Récoltez les ressources'
              : e.contamination >= 50
                ? 'Nettoyez la cellule'
                : e.energy < 50
                  ? 'Soignez votre créature'
                  : study?.[1] || g.rank
  const first = g.escaping || g.target
  const carried = g.held
    ? '<div class="carried">' +
      '<span>' +
      cap(g.byId[g.held].name) +
      '</span>' +
      btn('dose:-1', icon('Minus'), 'square', g.dose <= 1, 'Réduire la dose') +
      '<b>× ' +
      (g.remaining ? g.dose : 0) +
      '</b>' +
      btn('dose:1', icon('Plus'), 'square', g.dose >= g.remaining, 'Augmenter la dose') +
      ib('rotate', 'RotateCcw', 'Tourner la fiole') +
      ib('drop', 'Package', 'Ranger la fiole') +
      '</div>'
    : ''
  const prompt = g.held
    ? 'Verser au cercle'
    : focus === 'ritual' && first
      ? 'Transférer le spécimen'
      : focus === 'ritual'
        ? 'Préparer le rituel'
        : stations[focus]?.[2]
  const nav = Object.entries(stations)
    .map(([k, [label, glyph]], i) =>
      btn(
        'go:' + k,
        icon(glyph) +
          '<span>' +
          label +
          '</span><kbd>' +
          (i === 2 ? keyHint('Digit3') : (i + 1) % 10) +
          '</kbd>',
        (k === focus ? 'active ' : '') +
          (k === 'depot' && g.state.orders.some((o) => o.ready) ? 'delivered' : ''),
        false,
        label,
      ),
    )
    .join('')
  const needs =
    e && settings.diagnostics
      ? '<span class="quick-needs">' +
        [
          ['Satiété', e.satiety, e.satiety < 25],
          ['Stimulation', e.stimulation, e.stimulation < 25],
          ['Contamination', e.contamination, e.contamination >= 60],
        ]
          .map(
            ([name, value, warning]) =>
              `<span class="${warning ? 'urgent' : ''}">${name} <b>${value} %</b></span>`,
          )
          .join('') +
        '</span>'
      : ''
  const ring = g.state.exchange?.line
  const hints =
    ring && !ring.demo
      ? btn(
          'line-open',
          icon('PhoneCall') + (ring.up ? 'Reprendre l’appel' : 'Appel au standard'),
          'goal incoming',
          false,
          'Standard des curiosités',
        )
      : settings.hints
        ? g.state.journey
          ? willButton('goal')
          : btn('studies', icon('Compass') + intent, 'goal', false, 'Carnet d’études')
        : ''
  const guide = settings.hints
    ? `<div class="guide"><span>${icon('Footprints')} ${walkKeys(settings.bindings)}</span><span>${icon('Mouse')} Glisser pour regarder</span></div>`
    : ''
  hud.innerHTML = `<div class="upper"><div><div class="location">${stations[focus]?.[2] || 'Sanctuaire'}</div>${hints}${timeButton()}${alertButton(settings.diagnostics)}</div>
    <div class="right"><span class="currency">${icon('Coins')} ${g.state.credits}</span>
    ${mapButton()}${btn('open:contracts', icon('ScrollText') + (rewards ? `<b>${rewards}</b>` : ''), 'square contract-btn', false, 'Contrats')}
    ${ib('open:help', 'CircleHelp', 'Comment jouer')}${ib('open:pause', 'Menu', 'Pause')}</div></div>
    <div class="reticle${prompt ? ' available' : ''}${g.escaping ? ' danger' : ''}"></div>${carried}
    ${e ? btn('go:habitat', icon('Skull') + `<span>${cap(g.name)}<small>${e.escaped ? 'Évasion' : e.habitat ? cell(e.habitat) : 'En attente'} · ${settings.diagnostics ? 'Énergie ' : ''}${e.energy} %</small>${needs}</span>`, 'companion') : ''}
    <div class="lower">${prompt ? btn('use', '<kbd>' + keyHint('KeyE') + '</kbd>' + prompt, 'prompt') : ''}
    <nav>${nav}</nav></div>${guide}<div class="cycle">${icon('Hourglass')} Cycle ${g.cycles}</div>`
}
function draw(keep = false) {
  if (page === 'weigh') return renderMeasure()
  if (!page || page === 'observe' || page === 'trace' || page === 'compare' || page === 'admire') return
  if (playing) {
    const show = page === 'alchemy'
    scene.displayRelic(
      show && tab === 'relics'
        ? g.form.relic
        : show && tab === 'nursery' && g.available(eggType())
          ? 'egg-' + eggType()
          : undefined,
    )
  }
  const previous = keep ? document.activeElement?.dataset : null
  const scroll = keep ? $('.body')?.scrollTop : 0
  const isStation = page === 'myr' || !!stations[page] || page === 'bed' || page === 'devices'
  const special = {
    settings: () => preferences(playing ? scene.lightingAvailable() : undefined),
    bindings: () => controlsPanel(settings),
    portal: () => atlas(tab, playing),
    contracts,
    bag: () => cargo(false),
    return: () => cargo(true),
    lock: () => lock.template(),
    crossing: crossingPanel,
    estate: () => estate(playing, focus),
    bed,
    clock,
    devices: machines,
    log: ledger,
    crypt: reliquary,
    depot: () => counter(tab),
    gallery: galleryPanel,
    blueprint,
    myr: sentry,
    brief: briefing,
    origins,
    testament,
    sculpt: () => modelModule.template(),
    pearl: () => pearlModule.template(),
    turbine: () => forgeModule.template(),
    observatory: () => skyModule.template(),
    central: () => lineModule.template(),
    retort: () => retortModule.casework(),
    carillon: () => chimeModule.shell(),
    rose: () => roseModule.slab(),
    loom: () => loomModule.pattern(),
    cabinet: () => portraitModule.cabinetTemplate(settings.performanceHUD),
    lab: () => laboratory(playing),
    duplex: () => call.html(),
    report,
  }
  const content = special[page]
    ? special[page]()
    : isStation
      ? pages[page](tab, playing)
      : other(page, playing)
  veil.classList.toggle('atlas-view', page === 'portal' && !playing)
  panel.dataset.page = page
  veil.classList.toggle('side', playing && isStation)
  const sub =
    page === 'portal'
      ? 'Atlas dimensionnel'
      : playing && g.state.expedition
        ? realms[g.state.expedition.theme].title
        : playing && isStation
          ? 'La demeure  ·  Cycle ' + g.cycles
          : 'Abyssarium'
  panel.innerHTML = `<header><div><small>${sub}</small><h2 id="heading">${titles[page]}</h2></div>${ib('close', 'X', 'Fermer')}</header><div class="body">${content}</div>`
  if (page === 'lab') bindBook()
  $('.body').scrollTop = scroll || 0
  const keys = ['act', 'field', 'range', 'bind']
  const key = keys.find((k) => previous?.[k])
  if (key)
    Array.from(panel.querySelectorAll(`[data-${key}]`))
      .find((el) => el.dataset[key] === previous[key])
      ?.focus({ preventScroll: true })
  if (!keep) panel.querySelector('button').focus({ preventScroll: true })
}
function leavePortraits() {
  easel?.dispose()
  easel = null
  grotto?.dispose()
  grotto = null
  foundryDesk?.dispose()
  foundryDesk = null
  museum?.dispose()
  museum = null
  standard?.dispose()
  standard = null
  apparatus?.dispose()
  apparatus = null
  bells?.dispose()
  bells = null
  rosette?.dispose()
  rosette = null
  loom?.dispose()
  loom = null
  portraits?.dispose()
  portraits = null
}
function open(id, section = id) {
  leavePortraits()
  if (g.exercise) {
    if (['pause', 'saves'].includes(id) || (id === 'report' && g.exercise.done)) id = section = 'lab'
    if (['help', 'report'].includes(id) && !g.exercise.done) g.exercise.help = true
  }
  if (id === 'lab') enterBook()
  if (page === 'saves') forgetBackups()
  call?.dispose()
  call = null
  if (id === 'duplex') {
    call = conference(playing && g.place === 'whisper', {
      refresh: () => draw(true),
      notify,
      act,
      sound,
      react: (id, result) => {
        if (result !== 'retry') scene.respond(id, result)
        sound(['correct', 'bonded'].includes(result) ? 'success' : 'stone')
      },
    })
  }
  stopGesture()
  endDream()
  endTide()
  endMill()
  endScan()
  if (page === 'myr' || id === 'myr') scene.inspectMyr(id === 'myr')
  if (page === 'gallery' || id === 'gallery') scene.frameCell(id === 'gallery')
  if (page === 'depot' && id !== 'depot') scene.leaveChest()
  $('#toast').hidden = true
  if (g.place === 'whisper') duet.reset(duet.team)
  page = id
  tab = section
  scene?.pause(true, playing && (!!stations[id] || id === 'bed' || id === 'devices'))
  if (id === 'portal' && playing) scene.previewPortal(true)
  veil.hidden = false
  play.inert = title.inert = true
  draw()
}
function close() {
  leavePortraits()
  if (page === 'saves') forgetBackups()
  call?.dispose()
  call = null
  if (page === 'myr') scene.inspectMyr(false)
  if (page === 'gallery') scene.frameCell(false)
  if (page === 'depot') scene.leaveChest()
  scene?.displayRelic()
  page = tab = ''
  veil.hidden = true
  play.inert = title.inert = false
  scene?.pause(false)
  updateHUD()
}
async function go(id, section = id) {
  if (id === 'basket' && !g.state?.trail) return
  if (playing && g.blockedPlace(id)) {
    await go('grimoire', 'packs')
    notify('Une fiche est masquée dans cette salle. Sa progression est conservée.')
    return
  }
  stopGesture()
  endDream()
  endTide()
  endMill()
  endScan()
  if (!playing) return
  if (g.state.expedition) return open('return')
  const loading = scene.prepare(id)
  if (loading) {
    const curtain = $('#loading'),
      label = curtain.querySelector('span')
    const title = label.textContent,
      hidden = curtain.hidden
    const reveal = setTimeout(() => {
      label.textContent = 'Ouverture de la salle'
      curtain.hidden = false
    }, 170)
    try {
      await loading
    } finally {
      clearTimeout(reveal)
      label.textContent = title
      curtain.hidden = hidden
    }
  }
  if (page === 'depot') scene.leaveChest()
  scene.displayRelic()
  if (
    [
      'crypt',
      'garden',
      'depot',
      'gallery',
      'wing',
      'gantry',
      'whisper',
      'crucible',
      'mirror',
      'basket',
      'mortar',
      'tide',
      'dream',
    ].includes(id)
  ) {
    $('#toast').hidden = true
    if (id === 'dream') scene.enterDream()
    else if (id === 'basket') scene.enterBasket()
    else if (id === 'mortar') scene.enterMortar()
    else if (id === 'tide') scene.enterTide()
    else if (id === 'mirror') scene.enterMirror()
    else if (id === 'crucible') scene.enterCrucible()
    else if (id === 'whisper') {
      duet.reset()
      scene.enterWhisper()
    } else if (id === 'wing') scene.enterWing()
    else if (id === 'gantry') scene.enterGantry()
    else if (id === 'gallery') scene.enterGallery()
    else if (id === 'depot') scene.enterDepot()
    else if (id === 'crypt') scene.enterCrypt()
    else scene.enterGarden()
    g.record('auto')
    close()
    return
  }
  if (g.place !== 'hall') {
    scene.returnToHall()
    g.record('auto')
  }
  if (id === 'devices') {
    scene.visit('habitat')
    open('devices')
    return
  }
  if (id === 'habitat') {
    if (section !== 'rooms' && g.entity?.habitat) g.form.room = g.entity.habitat
    if (g.entity) g.form.rig = g.entity.genome.rig
  }
  scene.visit(id)
  open(id, section)
}
async function initGame() {
  if (!standalone || g.catalog) return g.init()
  const loading = $('#loading'),
    label = loading.querySelector('span')
  const hidden = loading.hidden
  loading.hidden = false
  label.textContent = 'Éveil du moteur · Chargement sur cet appareil'
  try {
    await g.init()
  } finally {
    loading.hidden = hidden
    label.textContent = 'Ouverture du sanctuaire'
  }
}
async function start(slot, scenario = 'classic', rules = {}) {
  $('#loading').hidden = false
  try {
    await initGame()
    if (!scene) {
      const { createScene } = await import('./scene.js')
      try {
        scene = createScene(
          $('#viewport'),
          (id) => {
            focus = id
            updateHUD()
          },
          notify,
          (ring, reverse) => dispatch((reverse ? 'reverse:' : 'forward:') + ring),
          () => dispatch('use'),
          (pan, reverse) => dispatch((reverse ? 'less:' : 'more:') + pan),
          (index) => dispatch('ward:' + index),
          dispatch,
        )
      } catch (err) {
        console.error(err)
        throw Error('Impossible de créer la scène. Vérifiez WebGL 2 et l’accélération graphique.')
      }
    }
    duet.reset()
    await g.act(slot ? 'load' : 'new', slot ? {} : { ...rules, scenario }, slot, scene.prepare)
    await scene.prepareLight()
    title.hidden = true
    play.hidden = false
    playing = true
    focus = ''
    time = 0
    close()
    scene.start()

    updateHUD()
    if (g.unsaved) notify('Stockage local indisponible. Sauvegarde impossible.')
  } finally {
    $('#loading').hidden = true
  }
}
function selectUid(uid) {
  g.uid = uid
  g.form.rig = g.entity.genome.rig
  if (g.entity.habitat) g.form.room = g.entity.habitat
  scene.showCreature()
}
function markSettings(k, v) {
  settings[k] = v
  if (k === 'manualClock') time = 0
  settingsChanged()
  const visual = [
    'artDirection',
    'weather',
    'motionBlur',
    'quality',
    'cinema',
    'shadows',
    'atmosphere',
    'ao',
    'temporal',
    'indirect',
    'glossy',
    'reflections',
    'bloom',
    'motion',
    'meshLOD',
  ].includes(k)
  if (k === 'performanceHUD' || visual) scene?.resetProfile()
  if (visual) scene?.resize()
  if (playing && ['artDirection', 'weather', 'quality'].includes(k)) {
    scene.prepareLight()
    updateHUD()
  }
}
window.addEventListener('resize', () => {
  // Read the new drawing buffer after the renderer has resized it.
  if (!playing || page !== 'settings') return
  requestAnimationFrame(() => {
    if (page === 'settings') draw(true)
  })
})
function put(id, n) {
  const stock = g.state.inventory[id] || 0
  if (n > stock) {
    notify('Stock insuffisant. Rendez-vous à la réserve.')
    return
  }
  if (n < 1) delete g.form.ingredients[id]
  else g.form.ingredients[id] = n
  g.dose = Math.max(1, Math.min(g.remaining, g.dose))
  g.record('auto')
  draw(true)
}
async function act(action, args, message) {
  const before = g.escaping
  const rescues = g.state.wing.scout.rescues
  const assists = g.state.wing.scout.assists || 0
  const flower = g.state.wing.growth
  const readyWings = readyDreams(g.state)
  const eggReady = g.state.egg?.ready
  const parcels = g.state.orders.filter((o) => o.ready).length
  const ringing = g.state.exchange?.line
  const oldLog = g.state.incidents.at(-1)
  const ready = g.state.plots.filter((p) => p?.ready).length
  const opening = Object.entries(g.state.breaches).filter(([, b]) => b.phase === 'warning')
  const watch = milestones().includes(false)
  const wasReady = pendingStep()?.ready
  const claims = readyCount()
  const result = await g.act(action, args)
  const incoming = action === 'tick' && !ringing && g.state.exchange?.line && !g.state.exchange.line.demo
  if (incoming) phoneNoise('ring')
  actionCue(action, args, result)
  if (!g.state.expedition) scene.showCreature(action === 'mill' && args.move === 'press')
  if (!g.held) scene.offering.drop()
  if (g.escaping && before !== g.escaping) {
    cue('escape', 0, g.visibleIds.includes(g.escaping) ? g.state.entities[g.escaping] : null, 'alert')
    notify('Évasion ! Rétablissez le courant puis reconfinez le spécimen.')
  } else if (g.unsaved) notify('Espace de sauvegarde insuffisant.')
  else if (opening.some(([room]) => g.state.breaches[room]?.phase === 'open')) {
    notify('Faille ouverte · 0 pour rejoindre la galerie')
    const room = opening.find(([id]) => g.state.breaches[id]?.phase === 'open')[0]
    const speaker = g.visibleIds.find((uid) => g.state.entities[uid].habitat === room)
    cue('warning', 0, g.state.entities[speaker], 'alert')
    impact('glass', 0.85, cellSource(g, room, true))
  } else if (action === 'wing_duet') {
    notify('Myr et Éclat · Faille isolée, résident soigné · −1 cristal')
    sound('success')
  } else if (g.state.wing.scout.rescues > rescues) {
    const extra = (g.state.wing.scout.assists || 0) - assists
    const n = g.state.wing.scout.rescues - rescues + extra
    notify(
      (extra ? 'Myr et Éclat · ' : 'Myr · ') +
        (n === 1 ? 'Une faille isolée' : n + ' failles isolées') +
        ' · 0 pour sceller',
    )
    sound('latch')
  } else if (parcels < g.state.orders.filter((o) => o.ready).length) {
    notify('Livraison au comptoir · 9 pour rejoindre le coffre')
    sound('gem')
  } else if (!eggReady && g.state.egg?.ready) notify('Éclosion prête · N pour ouvrir la nurserie')
  else if (readyDreams(g.state) > readyWings && g.place !== 'dream')
    notify('Éclosion en volière · Maj + N pour ouvrir les nids')
  else if (ready < g.state.plots.filter((p) => p?.ready).length)
    notify('Floraison dans la serre · 7 pour récolter')
  else if (flower !== g.state.wing.growth && g.state.wing.growth === g.catalog.wing.hours)
    notify('L’orchidée de verre a fleuri · U pour rejoindre le vivarium')
  else if (!wasReady && pendingStep()?.ready) notify('Une lettre vous attend · F3 ou Pause')
  else if (incoming) notify('Appel en attente · Pause → Standard')
  else if (action === 'tick' && g.state.legacy?.next === 2)
    notify('La cloche va sonner dans 2 h · Vérifiez la galerie')
  else if (action === 'tick' && g.state.incidents.at(-1)?.cycle > (oldLog?.cycle ?? -1))
    notify(g.state.incidents.at(-1).message)
  else if (message || readyCount() > claims) {
    const feedback = typeof message === 'function' ? message(result) : message
    notify(
      [feedback, readyCount() > claims ? 'Contrat rempli · ' + keyHint('KeyC') + ' pour encaisser' : '']
        .filter(Boolean)
        .join(' · '),
    )
  }
  updateHUD()
  if ((watch && !g.state.expedition && milestones().every(Boolean)) || (g.exercise?.done && !exerciseShown)) {
    if (g.exercise?.done) exerciseShown = true
    open('report')
    sound('success')
  } else if (page) draw(true)
  return result
}
async function manifest(action, args) {
  await g.act(action, args)
  if (action === 'restore_echo') scene.changeWorld()
  carry(null)
  close()
  $('#toast').hidden = true
  scene.manifest()
}
function carry(id) {
  g.held = id
  g.dose = id ? Math.max(1, Math.min(g.remaining, g.form.quantity)) : 1
  scene.offering.hold(id)
  g.record('auto')
  updateHUD()
}
function pour() {
  const id = g.held
  const n = g.form.ingredients[id] || 0
  if (n >= g.state.inventory[id]) return notify('Tout le stock est déjà dans le cercle.')
  scene.visit('ritual')
  scene.offering.pour()
  g.held = null
  const total = n + g.dose
  put(id, total)
  cue('pour')
  updateHUD()
  notify('Déposé · ' + g.byId[id].name + ' × ' + total)
}
function finishTrace(order, path) {
  $('#trace').hidden = true
  scene.trace(false)
  if (order) {
    g.form.glyphs = order
    g.form.partial = null
    g.form.path = path
    g.record('auto')
  }
  open('ritual')
  if (order) $('[data-act=invoke]').scrollIntoView({ block: 'nearest' })
}
function beginTrace() {
  close()
  page = 'trace'
  play.inert = true
  scene.pause(true)
  scene.trace(true)
  $('#trace').hidden = false
  trace($('#trace'), finishTrace)
}

function observe(value) {
  if (!scene.inspect(value)) {
    notify('Réactivez le pack associé dans le grimoire pour voir ce spécimen.')
    return
  }
  play.classList.toggle('observing', value)
  if (!value) {
    page = ''
    updateHUD()
    return
  }
  page = 'observe'
  const { genome } = g.entity
  hud.innerHTML = `<div class="upper"><div><div class="location">${cap(g.name)}</div>
  <div class="goal">${genome.family} · Stabilité ${Math.round(100 * genome.stability)} %</div>
  </div><div class="right">${ib('photo', 'Camera', 'Télécharger une photo PNG')}${ib('leave', 'X', 'Quitter l’observation')}</div></div>
  <div class="viewer">${ib('zoom:out', 'Minus', 'Dézoomer')}<span>Glisser pour pivoter</span>${ib('zoom:in', 'Plus', 'Zoomer')}</div>`
}

async function cross(forks = false) {
  const target = g.theme
  if (!playing) {
    await start(read('auto') ? 'auto' : null)
    if (g.state.expedition) return
  }
  const loading = $('#loading')
  const label = loading.querySelector('span')
  label.textContent = realms[target].title
  loading.hidden = false
  try {
    await g.act('depart', { theme: target, forks })
    $('#toast').hidden = true
    time = 0
    close()
    scene.changeWorld()
    sound('portal')
    updateHUD()
  } finally {
    loading.hidden = true
    label.textContent = 'Ouverture du sanctuaire'
  }
}
async function gather() {
  if (!focus.startsWith('shard')) return
  const index = Number(focus.slice(5))
  const ingredient = await g.act('collect', { index })
  close()
  scene.refreshRift(index)
  sound('gem')
  notify('Récolte · ' + g.byId[ingredient].name)
}
async function reachHome() {
  const sworn = !!g.state.expedition.fork
  const { count, bonus } = await g.act('return')
  // An early return can still have an uncollected shard in focus.
  focus = ''
  close()
  scene.changeWorld()
  scene.visit('ritual')
  sound('portal')
  time = 0
  notify(
    sworn
      ? count
        ? 'Retour · Une offrande rapportée'
        : 'Retour · Serment abandonné'
      : 'Retour · ' + count + ' / 3 éclats' + (bonus ? ' · +' + bonus + ' crédits' : ''),
  )
}
function renderMeasure() {
  scene.react()
  const prior = document.activeElement?.dataset.act
  hud.innerHTML = measureHud()
  if (prior) {
    const button = [...hud.querySelectorAll('button')].find((b) => b.dataset.act === prior)
    if (button && !button.disabled) button.focus({ preventScroll: true })
  }
}
function beginWeighing(id) {
  const ingredient =
    id ||
    g.weighing?.ingredient ||
    (g.state.inventory[g.held] && g.held) ||
    (g.state.inventory[g.form.ingredient] ? g.form.ingredient : g.stock[0]?.[0])
  if (
    id &&
    g.weighing &&
    g.weighing.ingredient !== id &&
    !confirm('Remplacer la pesée en cours ? Votre mélange au cercle sera conservé.')
  )
    return
  const dose = id ? g.form.quantity : g.held === ingredient ? g.dose : g.form.ingredients[ingredient] || 1
  beginMeasure(ingredient, dose)
  if (g.place !== 'hall') scene.returnToHall()
  close()
  scene.displayRelic('balance')
  page = 'weigh'
  play.classList.add('observing')
  renderMeasure()
  g.record('auto')
}
function finishMeasure(action) {
  const { count, target, ingredient } = g.weighing
  if (action === 'measure' && (count !== target || count > g.state.inventory[ingredient])) return
  if (action !== 'suspend') g.weighing = null
  play.classList.remove('observing')
  close()
  g.form.ingredient = ingredient
  if (action === 'measure') {
    put(ingredient, count)
    sound('success')
  } else g.record('auto')
  return go('ritual')
}
async function showDesk(section) {
  if (g.state.expedition) return open('return')
  if (g.place !== 'depot') await go('depot')
  if (section === 'new') {
    const f = g.form
    f.quantity = Math.max(
      1,
      Math.min(g.catalog.delivery.maxQuantity, g.state.market_stock[f.ingredient], f.quantity),
    )
  }
  scene.faceChest()
  open('depot', section)
}

let exerciseShown = false
async function beginExercise(trial, rules) {
  if (playing || g.exercise) return
  exerciseShown = false
  g.exercise = trial
  play.classList.add('exercise-mode')
  try {
    if (trial.type === 'shift') await start(null, 'relief', rules)
    else {
      await start()
      await g.act('dream_weave', { index: 0, kind: 'moon', seed: '42' })
      await g.act('dream_weave', { index: 2, kind: 'sun', seed: '43' })
      await go('dream')
    }
  } catch (e) {
    if (playing) await handle('home')
    g.exercise = null
    play.classList.remove('exercise-mode')
    open('lab')
    throw e
  }
}
async function endExercise(keep) {
  await handle('home')
  if (keep) {
    open('lab')
    showResults()
    draw()
  }
}
async function handle(command) {
  const [key, id] = command.split(':')
  if (playing && (key === 'model-open' || key === 'model-copy')) {
    if (g.state.expedition || g.state.journey?.mode !== 'creative') return
    const source = key === 'model-copy' ? id : null
    if (
      source &&
      (!g.registry.includes(source) ||
        g.state.entities[source].genome.version !== g.catalog.chapters.clay.version)
    )
      return
    if (!g.catalog.creatures.some((row) => g.available(row.id))) {
      await go('grimoire', 'packs')
      return notify('Rétablissez une fiche pour utiliser le cabinet.')
    }
    if (!source && g.form.maquette && !g.available(g.form.maquette.family)) {
      await go('grimoire', 'packs')
      return notify('La maquette est masquée. Rétablissez sa fiche avant de la reprendre.')
    }
    modelModule ??= await import('./clay.js')
    if (g.place !== 'hall') {
      scene.returnToHall()
      g.record('auto')
    }
    scene.visit('ritual')
    open('sculpt')
    try {
      easel = modelModule.sculpt({
        scene,
        dispatch,
        notify,
        source,
        finish: (args) => manifest('imprint', args),
      })
    } catch (error) {
      open('testament')
      throw error
    }
    return
  }
  if (page === 'sculpt' && key.startsWith('model-')) return easel?.action(key, id)
  if (playing && key === 'pearl-open' && g.state.nacre) {
    if (g.state.expedition) return open('return')
    pearlModule ??= await import('./pearl.js')
    const origin = [page, tab]
    open('pearl')
    try {
      grotto = pearlModule.chamber({ scene, dispatch, notify, origin })
    } catch (error) {
      if (origin[0]) open(...origin)
      else close()
      throw error
    }
    return
  }
  if (page === 'pearl' && key === 'pearl-home' && g.registry.includes(id)) {
    selectUid(id)
    return go('habitat')
  }
  if (page === 'pearl' && key.startsWith('pearl-')) return grotto?.action(key, id)
  if (playing && key === 'dynamo-open' && g.state.armature) {
    if (g.state.expedition) return open('return')
    forgeModule ??= await import('./turbine.js')
    const origin = [page, tab]
    open('turbine')
    try {
      foundryDesk = forgeModule.foundry({
        scene,
        dispatch,
        notify,
        origin,
        finish: async (args) => {
          if (g.place !== 'hall') scene.returnToHall()
          scene.visit('ritual')
          await manifest('ignite_machine', args)
        },
      })
    } catch (error) {
      if (origin[0]) open(...origin)
      else close()
      throw error
    }
    return
  }
  if (page === 'turbine' && key === 'dynamo-ledger') return go('grimoire', 'journal')
  if (page === 'turbine' && key === 'dynamo-packs') return go('grimoire', 'packs')
  if (page === 'turbine' && key.startsWith('dynamo-')) return foundryDesk?.action(key, id)
  if (playing && key === 'sky-open' && g.state.observatory) {
    if (g.state.expedition) return open('return')
    skyModule ??= await import('./observatory.js')
    const origin = [page, tab]
    open('observatory')
    try {
      museum = skyModule.openSky({
        scene,
        dispatch,
        notify,
        origin,
        finish: async (args) => {
          if (g.place !== 'hall') scene.returnToHall()
          scene.visit('ritual')
          await manifest('parallax', args)
        },
      })
    } catch (error) {
      if (origin[0]) open(...origin)
      else close()
      throw error
    }
    return
  }
  if (page === 'observatory' && key === 'sky-select') return go('grimoire', 'journal')
  if (page === 'observatory' && key === 'sky-packs') return go('grimoire', 'packs')
  if (page === 'observatory' && key.startsWith('sky-')) return museum?.action(key, id)
  if (playing && key === 'line-open' && g.state.exchange) {
    if (g.state.expedition) return open('return')
    lineModule ??= await import('./central.js')
    const origin = [page, tab]
    open('central')
    try {
      standard = lineModule.connect({
        scene,
        dispatch,
        notify,
        origin,
        finish: async (args) => {
          if (g.place !== 'hall') scene.returnToHall()
          scene.visit('ritual')
          await manifest('invite', args)
        },
      })
    } catch (error) {
      if (origin[0]) open(...origin)
      else close()
      throw error
    }
    return
  }
  if (page === 'central' && key === 'line-packs') return go('grimoire', 'packs')
  if (page === 'central' && key.startsWith('line-')) return standard?.action(key, id)
  if (playing && key === 'vat-open' && page === 'alchemy') {
    if (g.state.expedition) return open('return')
    retortModule ??= await import('./retort.js')
    open('retort')
    try {
      apparatus = retortModule.workbench({ scene, dispatch, notify })
    } catch (error) {
      open('alchemy')
      throw error
    }
    return
  }
  if (page === 'retort' && key.startsWith('vat-')) return apparatus?.action(key, id)
  if (playing && key === 'chime-open' && (page === 'grimoire' || page === 'habitat')) {
    if (g.state.expedition) return open('return')
    if (!g.state.recital && !g.catalog.creatures.some((row) => g.available(row.id)))
      return notify('Rétablissez une fiche pour utiliser le carillon.')
    chimeModule ??= await import('./chimes.js')
    const origin = [page, tab, command]
    open('carillon')
    try {
      bells = chimeModule.conduct({ scene, dispatch, notify, request: id, origin })
    } catch (error) {
      open(origin[0], origin[1])
      throw error
    }
    return
  }
  if (page === 'carillon' && key.startsWith('chime-')) return bells?.action(key, id)
  if (
    playing &&
    ((key === 'rose-open' && page === 'ritual') || (key === 'rose-copy' && page === 'grimoire'))
  ) {
    if (g.state.expedition) return open('return')
    const source = key === 'rose-copy' ? id : null
    if (source && (!g.state.figures?.[source] || !g.registry.includes(source))) return
    if (source && g.state.rose) return notify('Un cercle est en attente. Revenez au rituel pour le libérer.')
    roseModule ??= await import('./rose.js')
    if (g.place !== 'hall') {
      scene.returnToHall()
      g.record('auto')
    }
    scene.visit('ritual')
    open('rose')
    try {
      rosette = roseModule.bindRose({
        scene,
        dispatch,
        notify,
        source,
        finish: (args) => manifest('rose_step', args),
      })
    } catch (error) {
      scene.instrument(null)
      open('ritual')
      throw error
    }
    return
  }
  if (page === 'rose' && key.startsWith('rose-')) return rosette?.action(key, id)
  if ((key === 'loom-open' || key === 'loom-resume') && page === 'habitat' && tab === 'evolve') {
    const f = g.form
    const saved = key === 'loom-resume'
    const draft = saved ? f.weft : loomDraft(g.state, g.uid, f.second, f.seed)
    if (
      !validLoom(g.state, g.catalog, draft) ||
      ![draft.first, draft.second].every((uid) => g.visibleIds.includes(uid))
    )
      return notify('Vérifiez les deux parents et la graine entière de la lignée.')
    loomModule ??= await import('./loom.js')
    if (saved && draft.first !== g.uid) selectUid(draft.first)
    f.second = draft.second
    f.seed = draft.seed
    f.weft = draft
    if (!g.record('auto')) notify('Impossible de conserver le brouillon de tissage.')
    open('loom')
    try {
      loom = loomModule.atelier({ notify, dispatch, finish: (args) => manifest('weave', args) })
    } catch (error) {
      open('habitat', 'evolve')
      throw error
    }
    return
  }
  if (page === 'loom' && key.startsWith('loom-')) return loom?.action(key, id)
  if (key === 'cab-enter' && page === 'grimoire' && tab === 'heraldry') {
    if (!folio().row) return
    portraitModule ??= await import('./portraits.js')
    open('cabinet')
    try {
      portraits = portraitModule.cabinet({
        settings,
        notify,
        voice: residentVoice,
        select(step) {
          const { rows, index } = folio()
          if (step) {
            g.form.folio = rows[(index + step + rows.length) % rows.length].id
            keepPage(g)
            if (playing) g.record('auto')
          }
          const current = folio()
          if (!playing)
            current.sample = { genome: { rig: current.rig, family: current.row.id, seed: '42' }, anatomy: {} }
          return { ...current, live: playing && current.ids.length > 0 }
        },
      })
    } catch (error) {
      open('grimoire', 'heraldry')
      throw error
    }
    return
  }
  if (page === 'cabinet' && key.startsWith('cab-')) return portraits?.action(key)
  if (page === 'lab' && key.startsWith('lab-'))
    return labAction(key, id, { playing, redraw: draw, play: beginExercise, home: endExercise })
  if (key === 'dream-tip' && g.exercise && !g.exercise.done) g.exercise.help = true
  if ((key === 'dream-copy' || key === 'dream-visit') && g.state?.entities[id]?.dream) {
    const recipe = g.state.entities[id].dream
    const index = key === 'dream-copy' ? g.state.dream.nests.indexOf(null) : recipe.index
    if (index < 0) return notify('Les trois nids sont occupés. Faites d’abord éclore un papillon.')
    g.form.dream = dreamDraft(index, recipe, key === 'dream-copy' ? null : id)
    return go('dream')
  }
  if (key.startsWith('walk-') && playing && !page && g.place === 'gallery')
    return confluenceAction(key, id, { scene, act, updateHUD })
  if (key.startsWith('dream-') && playing && !page && g.place === 'dream')
    return dreamAction(key, id, { scene, act, go, updateHUD, notify })
  if ((key === 'tide-copy' || key === 'tide-visit') && g.state?.entities[id]?.tide) {
    g.form.tide = tideDraft(g.state.entities[id].tide, key === 'tide-visit' ? id : null)
    return go('tide')
  }
  if (key.startsWith('gantry-') && playing && !page && g.place === 'gantry')
    return gantryAction(key, id, { scene, act, updateHUD, handle, notify, open })
  if (key.startsWith('basket-') && playing && !page && g.place === 'basket')
    return basketAction(key, id, { scene, act, updateHUD, go })
  if (key.startsWith('mill-') && playing && !page && g.place === 'mortar') return millAction(key, id, act)
  if (key.startsWith('tide-') && playing && !page && g.place === 'tide')
    return tideAction(key, id, { scene, act, go, updateHUD })
  if (key === 'remake' && g.state.entities[id]?.astral) {
    g.form.astral = draft(g.state.entities[id].astral)
    return go('crucible')
  }
  if (key.startsWith('mirror-') && playing && !page && g.place === 'mirror')
    return mirrorAction(key, id, { scene, act, go, updateHUD })
  if (key.startsWith('astral-') && playing && !page && g.place === 'crucible')
    return crucibleAction(key, id, { act, updateHUD, go, sound, scene })
  if (key.startsWith('dx-') && page === 'duplex') return call.action(key, id)
  if (key.startsWith('backup-')) return backupAction(key, id, draw, notify)
  if (key === 'wing-build') {
    close()
    return handle('wing-edit:dome')
  }
  if (key.startsWith('wing-') && playing && !page && g.place === 'wing')
    return wingAction(key, id, { act, handle, notify, updateHUD })
  const { uid, form: f, state: s } = g
  switch (key) {
    case 'mute':
      if (settings.volume) previousVolume = settings.volume
      markSettings('volume', settings.volume ? 0 : previousVolume)
      break
    case 'fullscreen':
      if (document.fullscreenElement) await document.exitFullscreen()
      else if (document.documentElement.requestFullscreen) await document.documentElement.requestFullscreen()
      else notify('Plein écran indisponible dans ce navigateur.')
      break
    case 'profile-export':
      if (!scene?.exportProfile()) notify('Activez la mesure et jouez quelques secondes avant l’export.')
      break
    case 'reset-bindings':
      settings.bindings = normalizeBindings()
      markSettings('toggleSprint', false)
      draw(true)
      break
    case 'look':
      if (id === 'legacy' || id === 'abyss') {
        markSettings('artDirection', id)
        draw(true)
      }
      break
    case 'toggle':
      markSettings(id, !settings[id])
      draw(true)
      break
    case 'close':
      if (page === 'sculpt') return open('testament')
      if (page === 'pearl' && grotto?.origin[0]) {
        open(...grotto.origin)
        $('[data-act="pearl-open"]')?.focus()
        return
      }
      if (page === 'turbine' && foundryDesk?.origin[0]) {
        open(...foundryDesk.origin)
        $('[data-act="dynamo-open"]')?.focus()
        return
      }
      if (page === 'observatory' && museum?.origin[0]) {
        open(...museum.origin)
        $('[data-act="sky-open"]')?.focus()
        return
      }
      if (page === 'central' && standard?.origin[0]) {
        open(...standard.origin)
        $('[data-act="line-open"]')?.focus()
        return
      }
      if (page === 'retort') {
        open('alchemy')
        $('[data-act="vat-open"]')?.focus()
        return
      }
      if (page === 'carillon') {
        const [from, section, command] = bells.origin
        open(from, section)
        const button = [...panel.querySelectorAll('button')].find((b) => b.dataset.act === command)
        button?.focus()
        return
      }
      if (page === 'rose') {
        open('ritual')
        $('[data-act="rose-open"]')?.focus()
        return
      }
      if (page === 'loom') {
        open('habitat', 'evolve')
        $('[data-act="loom-resume"]')?.focus()
        return
      }
      if (page === 'cabinet') {
        open('grimoire', 'heraldry')
        $('[data-act="cab-enter"]').focus()
        return
      }
      if (page === 'bindings') return open('settings')
      close()
      break
    case 'home':
      endBasket()
      g.record('auto')
      playing = false
      clearCaption()
      scene.stop()
      close()
      if (g.exercise) {
        g.exercise = null
        play.classList.remove('exercise-mode')
      }
      // A menu visit must never borrow the last player's pack choices,
      // private portraits or journal entries.
      g.state = g.save = g.uid = null
      g.journal = []
      g.place = 'hall'
      g.reset()
      play.hidden = true
      title.hidden = false
      menu()
      break
    case 'whisper-ward':
      selectUid(wards(g).current.uid)
      return go('whisper')
    case 'portrait':
      if (g.place !== 'whisper' || !g.visibleIds.includes(g.uid)) return
      duet.reset()
      f.portrait = !f.portrait
      scene.frameFace(f.portrait)
      return updateHUD()
    case 'listen': {
      const ids = g.visibleIds
      if (ids.length < 2) return
      duet.reset(duet.team)
      selectUid(ids[(ids.indexOf(uid) + Number(id) + ids.length) % ids.length])
      g.record('auto')
      return updateHUD()
    }
    case 'duet':
      if (!g.entity?.bond.request) return
      scene.cancelGift()
      duet.reset(!duet.team)
      return updateHUD()
    case 'present':
    case 'second': {
      const bond = g.entity?.bond
      if (!bond?.request || g.place !== 'whisper' || page) return
      const choice = duet.present(key === 'present' ? 1 : 2, id)
      if (choice === 'ignore') return
      if (choice !== 'offer') {
        if (choice === 'retry') notify('Vos choix diffèrent. Écoutez le murmure et réessayez.')
        return updateHUD()
      }
      // Restore both inputs if a transport error interrupts the pair.
      let result
      try {
        result = await act('offer', { uid, charm: id, step: bond.step })
      } catch (error) {
        updateHUD()
        throw error
      }
      scene.respond(id, result)
      sound(result === 'wrong' ? 'stone' : result === 'bonded' ? 'success' : 'gem')
      if (!g.entity.bond.request) duet.reset()
      break
    }
    case 'recall':
      await act('recall', { uid }, 'Retour au cercle · Choisissez un habitat alimenté')
      sound('portal')
      break
    case 'salon-power':
      await act('set_power', { habitat: g.entity.habitat, enabled: true }, 'Courant rétabli')
      break
    case 'priority':
    case 'support': {
      const current = s.wing.scout
      await act(
        'wing_orders',
        {
          priority: key === 'priority' ? id : current.priority || 'deadline',
          support: key === 'support' ? !current.support : !!current.support,
        },
        'Ordres de garde enregistrés',
      )
      break
    }
    case 'rescue-pair': {
      const room = s.patrolQueue[0]
      await act('wing_duet', { room, deadline: s.breaches[room]?.deadline })
      break
    }
    case 'patrol':
      await act('wing_patrol', { enabled: !s.wing.scout.enabled })
      sound('latch')
      break
    case 'relief':
      await start(null, 'relief', {
        count: Number($('#relief-count').value),
        outage: $('#relief-outage').checked,
        scarce: $('#relief-scarce').checked,
      })
      break
    case 'will-pick':
      if (!playing && page === 'origins' && Object.hasOwn(g.catalog.chapters.modes, id)) {
        g.form.will = id
        draw(true)
      }
      break
    case 'will-start':
      if (!playing && page === 'origins') await start(null, 'journey', terms())
      break
    case 'will-route': {
      if (page !== 'testament') return
      const step = pendingStep()
      if (step?.row && !step.ready) await follow(step.row.route, { go, open, handle })
      break
    }
    case 'will-fill':
      if (page === 'testament') {
        await act('replenish', {}, 'Réserve complétée')
        sound('latch')
      }
      break
    case 'will-claim':
      if (page === 'testament') {
        await act('unseal', { index: Number(id) }, (reward) => 'Lettre ouverte · +' + reward + ' crédits')
        sound('success')
        $('.body').scrollTop = 0
        ;(
          panel.querySelector('[data-act="will-route"], [data-act^="will-claim:"]') ??
          panel.querySelector('[data-act="close"]')
        )?.focus({ preventScroll: true })
      }
      break
    case 'watch':
      await start(null, 'watch')
      break
    case 'new':
      if (read('auto')) open('confirm')
      else await start()
      break
    case 'start':
      await start()
      break
    case 'load':
      await start(id)
      break
    case 'save':
      if (read(id) && !confirm('Remplacer cette sauvegarde manuelle ?')) break
      notify(g.record(id) ? 'Partie sauvegardée.' : 'Sauvegarde impossible. Stockage saturé.')
      draw(true)
      break
    case 'open':
      if (id === 'grimoire' || id === 'portal' || id === 'origins') await initGame()
      open(id)
      break
    case 'travel':
      if (!playing) {
        await start(read('auto') ? 'auto' : null)
        if (g.state.expedition) return
      }
      await go(id)
      break
    case 'visit-ward':
    case 'room-ward':
      return handle('ward:' + rooms(s).indexOf(key === 'visit-ward' ? g.entity.habitat : f.room))
    case 'aisle':
    case 'ward': {
      const row = wards(g)
      const room = row.names[key === 'ward' ? Number(id) : row.start + Number(id) * 3]
      if (!room || s.expedition) break
      f.ward = room
      f.walk = null
      if (g.place !== 'gallery') await go('gallery')
      if (key === 'ward') open('gallery')
      else {
        scene.frameCell(false)
        updateHUD()
      }
      g.record('auto')
      break
    }
    case 'expand':
      await go('habitat', 'build')
      break
    case 'ward-call':
    case 'ward-tap': {
      if (page !== 'gallery' || g.place !== 'gallery' || f.walk) return
      const { current } = wards(g)
      const broken = current.breach?.aggravated
      const tapping = key === 'ward-tap'
      if (!current.resident && !tapping) return
      if (tapping) cue(broken ? 'brace' : 'knock', 0, null, null, cellSource(g, current.room, true))
      else cue(broken ? 'cracked' : 'enclosed', 0, current.resident, 'greet')
      scene.callWard(tapping)
      const reading = $('.ward-reading')
      if (reading) {
        reading.textContent = tapping
          ? broken
            ? 'Cadre de bois · choc mat'
            : 'Verre bombé · vibration longue'
          : broken
            ? 'Réponse par la brèche'
            : 'Réponse derrière le verre'
        reading.classList.toggle('tapped', tapping)
      }
      break
    }
    case 'ward-room':
      f.room = f.ward
      await go('habitat', 'rooms')
      break
    case 'ward-power':
      await act('set_power', { habitat: f.ward, enabled: true }, 'Courant rétabli')
      break
    case 'ward-feed':
      await act('feed', { uid: wards(g).current.uid }, 'Ration servie')
      break
    case 'ward-wash':
      await act('clean', { habitat: f.ward }, 'Habitat nettoyé')
      break
    case 'breach':
      await act('start_breach', { habitat: f.ward }, 'Faille détectée · Isolez la cellule')
      break
    case 'isolate':
      await act('isolate_breach', { habitat: f.ward }, 'Faille isolée · Composez le sceau')
      sound('latch')
      break
    case 'testimony':
      open('gallery')
      $('.voices')?.scrollIntoView({ block: 'center' })
      break
    case 'voice': {
      const result = await act(
        'answer_voice',
        { aisle: wards(g).start / 3, symbol: Number(id) },
        (r) =>
          ({
            wrong: 'L’écho se trouble · Reprenez par le second témoin',
            correct: 'Premier signe reçu',
            silence: 'La troisième voix s’apaise',
          })[r],
      )
      sound(result === 'silence' ? 'portal' : result === 'correct' ? 'gem' : 'latch')
      $('.voices')?.scrollIntoView({ block: 'center' })
      break
    }
    case 'mark': {
      await act(
        'press_symbol',
        { habitat: f.ward, symbol: Number(id) },
        (r) =>
          ({
            wrong: 'Signe incorrect · Reprenez au début',
            sealed: 'Faille scellée',
          })[r],
      )
      break
    }
    case 'bed':
      f.bed = Number(id)
      scene.visitBed(f.bed)
      open('bed')
      break
    case 'sow':
      await act('sow', { index: f.bed, kind: id }, g.catalog.crops[id].name + ' · Essence éveillée')
      sound('gem')
      scene.react()
      break
    case 'reap':
      await act(
        'reap',
        { index: f.bed },
        (r) => 'Récolte · ' + r.quantity + ' × ' + g.byId[r.ingredient].name,
      )
      sound('success')
      scene.react()
      break
    case 'sanctuary':
      scene.returnToHall()
      g.record('auto')
      close()
      break
    case 'repair':
      f.room = Object.keys(s.habitats)[Number(id)]
      await go('habitat', 'rooms')
      break
    case 'rescue':
      selectUid(id)
      await go('habitat')
      break
    case 'rooms':
      open('habitat', 'rooms')
      break
    case 'install':
      await act('install', { habitat: f.room, device: id }, 'Automate installé et activé')
      sound('success')
      break
    case 'device':
      await act(
        'set_device',
        { habitat: f.room, device: id, enabled: !s.devices[f.room][id].enabled },
        'Réglage enregistré',
      )
      break
    case 'threshold':
      await act(
        'set_threshold',
        { habitat: f.room, device: id, threshold: Number(command.split(':')[2]) },
        'Seuil enregistré',
      )
      break
    case 'go':
      await go(id)
      break
    case 'inventory':
      await go('market', 'bag')
      break
    case 'studies':
      await go('grimoire', 'studies')
      break
    case 'tab':
      tab = id
      draw()
      break
    case 'hold':
      carry(f.ingredient)
      close()
      break
    case 'dose':
      if (g.held) {
        g.dose = Math.max(1, Math.min(g.remaining, g.dose + Number(id)))
        g.record('auto')
        updateHUD()
      }
      break
    case 'rotate':
      if (g.held) scene.offering.rotate()
      break
    case 'drop':
      if (g.held) {
        carry(null)
        impact('glass', 0.24)
      }
      break
    case 'trace':
      beginTrace()
      break
    case 'cancel-trace':
      finishTrace()
      break
    case 'realm':
      g.theme = id
      if (playing) scene.previewPortal(true)
      draw(true)
      break
    case 'oath-hint':
      toggleHint()
      draw(true)
      break
    case 'vow':
    case 'lever': {
      const turns = s.expedition?.fork?.turns
      const result = await act('crossing', { move: key, key: Number(id), turns })
      sound(result === 'open' ? 'portal' : 'latch')
      scene.refreshRift()
      break
    }
    case 'cross-bridge':
      if (s.crossing?.open) {
        close()
        scene.trail()
      }
      break
    case 'oaths':
    case 'depart':
      await cross(key === 'oaths')
      break
    case 'return':
    case 'bag':
      open(key)
      break
    case 'leave-rift':
      await reachHome()
      break
    case 'ring':
      lock.select(Number(id))
      draw(true)
      break
    case 'turn': {
      lock.rotate(id)
      draw(true)
      if (settings.motion) {
        const wheel = $('.wheel.turning')
        const to = parseInt(wheel.style.getPropertyValue('--angle'), 10)
        wheel.animate(
          [to - 45 * Number(id), to].map((angle) => ({ transform: 'rotate(' + angle + 'deg)' })),
          { duration: 240, easing: 'ease-out' },
        )
      }
      break
    }
    case 'align':
      lock.assist()
      draw(true)
      break
    case 'unlock':
      if (lock.solved()) await gather()
      break
    case 'claim':
      await act('claim', { id }, (n) => 'Prime reçue · +' + n + ' crédits')
      sound('gem')
      break
    case 'feed':
    case 'rest':
    case 'play':
      await act(key, { uid }, { feed: 'Ration servie', play: 'Séance de jeu', rest: 'Repos en cours' }[key])
      scene.react()
      if (key === 'rest') sound('success')
      break
    case 'annotate':
      await act('annotate', { uid, note: $('#field-note').value }, 'Note enregistrée')
      break
    case 'photo':
      await scene.photograph()
      notify('Photo PNG envoyée au navigateur')
      break
    case 'rename':
      await act('rename', { uid, name: $('#nickname').value }, 'Nom enregistré')
      break
    case 'use':
      if (g.place === 'gantry') {
        const action = gantryKey('KeyE', scene.gantry)
        if (action) return handle(action)
        break
      }
      if (g.place === 'basket') {
        const command = primaryBasket()
        if (command) return handle(command)
        break
      }
      if (g.place === 'mortar') return handle(primaryMill())
      if (s.expedition) {
        if (s.expedition.fork) {
          if (s.expedition.collected.length) return open('return')
          if (focus === 'shard0') return open('crossing')
        }
        if (s.expedition.collected.length === 3) return open('return')
        if (!focus.startsWith('shard')) return scene.trail()
        if (s.expedition.collected.length === 2) {
          lock = createLock(s.expedition.theme)
          open('lock')
          return
        }
        return gather()
      }
      if (g.place === 'depot') {
        const parcel = selectedParcel()
        if (s.cargo?.includes(parcel?.id)) return go('wing')
        if (!parcel?.ready) return showDesk(parcel ? 'track' : 'new')
        return handle((parcel.opened ? 'store-order:' : 'open-order:') + parcel.id)
      }
      if (['dream', 'tide', 'mirror', 'crucible', 'whisper'].includes(g.place)) return open('help')
      if (g.place === 'wing') return handle('wing-use')
      if (g.place === 'gallery') return f.walk ? handle('walk-next') : open('gallery')
      if (g.place === 'crypt') {
        scene.faceAltar()
        return open('crypt')
      }
      if (g.place === 'garden') return handle('bed:' + preferredBed(focus))
      if (g.held) return pour()
      if (focus === 'ritual' && (g.escaping || g.target)) {
        selectUid(g.escaping || (!g.entity?.habitat ? g.uid : g.target))
        open('habitat')
      } else if (focus) open(focus)
      break
    case 'erase':
      f.glyphs = []
      f.path = []
      f.partial = null
      g.record('auto')
      draw(true)
      break
    case 'glyph':
      f.glyphs = f.glyphs.includes(id) ? f.glyphs.filter((x) => x !== id) : [...f.glyphs, id]
      f.path = []
      f.partial = null
      g.record('auto')
      draw(true)
      if (f.glyphs.length === 3) $('[data-act=invoke]').scrollIntoView({ block: 'nearest' })
      break
    case 'minus':
      put(id, f.ingredients[id] - 1)
      break
    case 'add':
    case 'plus': {
      const k = id || (s.inventory[f.ingredient] ? f.ingredient : g.stock[0]?.[0])
      put(k, (f.ingredients[k] || 0) + 1)
      break
    }
    case 'invoke':
      await manifest('summon', {
        ingredients: { ...f.ingredients },
        glyphs: [...f.glyphs],
        path: f.path,
        seed: f.seed,
        archetype: f.archetype || null,
      })
      break
    case 'shop':
    case 'trade':
      f.ingredient = id
      f.quantity = 1
      await go('market', 'trade')
      break
    case 'weigh':
      if (!s.expedition) beginWeighing(id)
      break
    case 'more':
    case 'less':
      if (weigh(id, key === 'more' ? 1 : -1)) {
        renderMeasure()
        sound(g.weighing.count === g.weighing.target ? 'gem' : 'latch')
      }
      break
    case 'measure':
    case 'discard':
    case 'suspend':
      await finishMeasure(key)
      break
    case 'desk':
      await showDesk(id)
      break
    case 'quote':
      f.ingredient = id
      await showDesk('new')
      break
    case 'shipment':
      f.orderId = id
      await showDesk('track')
      g.record('auto')
      break
    case 'count':
      f.quantity = Math.max(
        1,
        Math.min(g.catalog.delivery.maxQuantity, s.market_stock[f.ingredient], f.quantity + Number(id)),
      )
      draw(true)
      break
    case 'carry-gantry':
    case 'carry-orders':
      await act('carry_orders', { ids: s.orders.filter((o) => o.ready && !o.opened).map((o) => o.id) })
      sound('latch')
      return go(key === 'carry-gantry' ? 'gantry' : 'wing')
    case 'return-cargo':
      await act('unload_orders', { unpack: false }, 'Caisse reposée au comptoir')
      sound('latch')
      break
    case 'order-group': {
      const ids = await act(
        'order_group',
        { items: { [f.ingredient]: f.quantity, [id]: f.quantity } },
        'Deux lots expédiés',
      )
      f.orderId = ids[0]
      f.quantity = 1
      tab = 'track'
      g.record('auto')
      sound('latch')
      draw()
      break
    }
    case 'order':
      await act('order', { ingredient: f.ingredient, quantity: f.quantity }, 'Commande expédiée')
      sound('latch')
      tab = 'track'
      f.quantity = 1
      draw()
      break
    case 'cancel-order':
      await act('cancel_order', { id }, (n) => 'Remboursement · +' + n + ' crédits')
      break
    case 'open-order':
      await act('open_order', { id }, 'Coffre ouvert · Le lot peut être rangé.')
      sound('latch')
      break
    case 'store-order':
      await act(
        'store_order',
        { id },
        (r) => 'En réserve · ' + g.byId[r.ingredient].name + ' × ' + r.quantity,
      )
      sound('success')
      break
    case 'buy':
    case 'sell':
      await act(
        'trade',
        { ingredient: f.ingredient, quantity: f.quantity, buy: key === 'buy' },
        (n) => (key === 'buy' ? 'Achat' : 'Vente') + ' · ' + n + ' crédits',
      )
      break
    case 'offer':
      put(f.ingredient, Math.min(f.quantity, s.inventory[f.ingredient]))
      await go('ritual')
      break
    case 'attune':
      await act('attune', { uid: id })
      sound('portal')
      break
    case 'engrave':
      await act('engrave', { uid: id }, 'Empreinte gravée · Apparence conservée')
      sound('gem')
      break
    case 'farewell':
      await act('farewell', { uid: id }, 'Départ accompli · Habitat disponible')
      sound('portal')
      break
    case 'imprint':
      await act('imprint', { uid: s.crypt.source, version: id })
      cue('turn')
      break
    case 'release-seal':
      await act('release_seal', {}, 'Sceau délié · Offrande conservée')
      break
    case 'dial':
    case 'forward':
    case 'reverse': {
      const ring = Number(id)
      await act('turn_ring', { ring, step: key === 'reverse' ? -1 : 1 })
      const { rings, target, ready } = g.state.crypt
      cue(ready ? 'seal' : 'turn', (ring - 1) * 0.35)
      if (!ready && rings[ring] === target[ring]) sound('gem')
      break
    }
    case 'restore':
      await manifest('restore_echo', {})
      notify('Écho restauré · Transférez-le avec ' + keyHint('KeyE') + ' et consultez sa lignée avec L.')
      break
    case 'nursery':
      await go('alchemy', 'nursery')
      break
    case 'egg':
      f.eggType = id
      draw(true)
      break
    case 'incubate':
      await act('incubate', { archetype: f.eggType, seed: f.eggSeed }, 'Incubation commencée')
      sound('gem')
      break
    case 'hatch':
      await manifest('hatch', { archetype: s.egg.archetype, seed: s.egg.seed })
      break
    case 'relic':
      f.relic = id
      draw(true)
      break
    case 'forge':
      await act('craft_relic', { id: f.relic }, g.catalog.relics[f.relic].name + ' · Relique forgée')
      sound('gem')
      break
    case 'equip':
      await act(
        'equip_relic',
        { id: s.equipped === f.relic ? null : f.relic },
        s.equipped === f.relic ? 'Relique rangée' : 'Relique équipée',
      )
      sound('success')
      break
    case 'admire':
      if (tab === 'nursery' && !g.available(eggType())) return
      page = 'admire'
      veil.hidden = true
      play.inert = title.inert = false
      scene.pause(false)
      play.classList.add('observing')
      hud.innerHTML = `<div class="upper"><div class="location">${tab === 'nursery' ? 'Œuf astral · ' + cap(g.byId[eggType()].name) : g.catalog.relics[f.relic].name}</div>
        <div class="right">${ib('photo', 'Camera', 'Télécharger une photo PNG')}${ib('back-relics', 'X', 'Retour à l’atelier')}</div></div>
        <div class="viewer">Glisser pour pivoter</div>`
      break
    case 'back-relics':
      play.classList.remove('observing')
      updateHUD()
      open('alchemy', tab)
      break
    case 'gel':
    case 'recipe':
      f.recipe = id || 'morphogenic_gel'
      await go('alchemy')
      break
    case 'craft':
      await act('transform', { recipe_id: f.recipe }, 'Préparation ajoutée à la réserve.')
      break
    case 'care':
      await act('care', { uid }, 'Soin prodigué.')
      break
    case 'ability':
      await act('activate_ability', { uid }, 'Pouvoir activé.')
      sound('ritual')
      break
    case 'harvest':
      await act('harvest', { uid }, ([k, n]) => 'Récolte · ' + n + ' × ' + g.byId[k].name)
      break
    case 'tick':
      await act('tick', { count: Number(id) }, id + ' cycles écoulés.')
      break
    case 'wash':
    case 'clean':
      await act('clean', { habitat: key === 'wash' ? f.room : g.entity.habitat }, 'Habitat nettoyé.')
      break
    case 'move':
      await act('transfer', { uid, habitat: id }, 'Transfert effectué.')
      f.room = id
      close()
      scene.visit('habitat')
      break
    case 'family':
      f.lineage = id || g.uid
      await go('grimoire', 'lineage')
      break
    case 'lineage':
      f.lineage = id
      draw()
      break
    case 'dragon-compare':
    case 'kincompare':
    case 'compare': {
      if (g.registry.length < 2) return notify('Choisissez deux résidents visibles.')
      const previous = [page, tab]
      close()
      page = 'compare'
      play.classList.add('observing')
      comparison = compare(
        hud,
        scene,
        () => {
          comparison = null
          play.classList.remove('observing')
          updateHUD()
          open(...previous)
        },
        key === 'kincompare'
          ? [f.lineage, id]
          : key === 'dragon-compare'
            ? g.visibleIds.filter((uid) => s.entities[uid].astral).slice(-2)
            : [],
      )
      break
    }
    case 'end-compare':
    case 'traits':
    case 'differences':
    case 'pivot':
      comparison(key, id)
      break
    case 'inspect':
    case 'track':
      if (!g.registry.includes(id || g.uid))
        return notify('Ce résident est masqué dans les packs du grimoire.')
      if (id) selectUid(id)
      close()
      observe(true)
      break
    case 'zoom':
      scene.magnify(id === 'in' ? 0.25 : -0.25)
      break
    case 'leave':
      observe(false)
      break
    case 'power':
      await act('set_power', { habitat: f.room, enabled: !s.power[f.room] }, 'Alimentation modifiée.')
      break
    case 'tune': {
      const changes = Object.fromEntries(
        [...panel.querySelectorAll('[data-range]')].map((el) => [el.dataset.range, Number(el.value)]),
      )
      await act('tune_habitat', { name: f.room, changes }, 'Régulation ajustée.')
      break
    }
    case 'build': {
      const name = $('#roomName').value.trim()
      await act('build_habitat', { name, rig: f.rig }, 'Nouvel habitat prêt.')
      f.room = name
      open('habitat', g.entity ? 'habitat' : 'rooms')
      break
    }
    case 'mutate':
      await act('mutate', { uid, trait: f.trait, value: f.value }, 'Mutation inscrite dans le génome.')
      break
    case 'hybrid':
      await manifest('hybridize', { first: uid, second: f.second, seed: f.seed })
      break
    case 'show-packs':
      await go('grimoire', 'packs')
      break
    case 'veil': {
      const hidden = !s.content_filters?.includes(id)
      await act(
        'set_filter',
        { name: id, hidden },
        hidden ? 'Thème masqué · Résidents conservés.' : 'Thème rétabli.',
      )
      break
    }
    case 'mask-family': {
      if (!playing) break
      const hidden = !s.masked_families?.includes(id)
      await act(
        'mask_family',
        { family: id, hidden },
        hidden ? 'Fiche retirée · Résidents conservés.' : 'Fiche rétablie selon vos filtres.',
      )
      break
    }
    case 'collection':
      if (playing && g.catalog.collections[id]) {
        await act('set_collection', { key: id }, 'Collection mise à jour · Filtres conservés.')
      }
      break
    case 'pack':
      f.collectionKey = 'custom'
      await act('set_pack', { pack: id, enabled: !g.enabled.includes(id) }, 'Catalogue mis à jour.')
      break
    case 'folio':
      f.folio = id
      keepPage(g)
      if (playing) g.record('auto')
      draw(true)
      break
    case 'hear-resident': {
      const { sample } = folio()
      const heard = residentVoice(sample, 'greet', [0, 1.3, 0])
      if (!heard) notify('Vérifiez le volume et les effets sonores dans les paramètres.')
      break
    }
    case 'target':
      if (!playing || !g.available(id)) break
      f.archetype = id
      g.record('auto')
      await go('ritual')
      break
    case 'repeat': {
      if (!g.registry.includes(id)) return
      const { args } = g.journal.find((x) => x.uid === id)
      if (args.archetype && !g.available(args.archetype))
        return notify('Rétablissez cette fiche et son extension.')
      if (Object.entries(args.ingredients).some(([k, n]) => !(s.inventory[k] >= n)))
        return notify('Ingrédients manquants. Consultez la réserve.')
      Object.assign(f, {
        archetype: args.archetype || '',
        ingredients: { ...args.ingredients },
        seed: args.seed,
        glyphs: [...args.glyphs],
        path: args.path || [],
        partial: null,
      })
      g.record('auto')
      await go('ritual')
      break
    }
  }
}

async function dispatch(key) {
  if (busy || g.pending) return
  busy = true
  try {
    volume(settings.volume, settings.effects, settings.ambienceLevel, settings.spatialAudio)
    if (!hasSpecificSound(key)) sound('choose')
    await handle(key)
  } catch (err) {
    cue('reject')
    notify(err.message)
  } finally {
    busy = false
  }
}
document.addEventListener('click', (e) => {
  const button = e.target.closest('[data-act]')
  if (button && !button.disabled) dispatch(button.dataset.act)
  else if (e.target === veil) dispatch('close')
})
panel.addEventListener('input', (e) => {
  if (page === 'duplex') return call.input(e.target)
  const el = e.target,
    { range, key } = el.dataset
  if (range) {
    el.previousElementSibling.value = el.value
    if (range in settings) markSettings(range, Number(el.value))
    if (range === 'quantity') g.form.quantity = Number(el.value)
  }
  if (key) {
    g.form[key] = el.value
    if (key === 'seed') g.record('auto')
    if (key === 'eggSeed') {
      const ready = Object.entries(g.catalog.eggs[g.form.eggType].ingredients).every(
        ([id, n]) => g.state.inventory[id] >= n,
      )
      $('[data-act="incubate"]').disabled = !el.value || !ready
    }
    const submit = $('[data-act="invoke"]')
    if (submit)
      submit.disabled = !(el.value && g.form.glyphs.length === 3 && Object.keys(g.form.ingredients).length)
  }
  if (el.type === 'search') {
    const normalize = (s) =>
      s
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
    const q = normalize(el.value.trim())
    const rows = [...panel.querySelectorAll('.entry')]
    for (const row of rows) row.hidden = !normalize(row.textContent).includes(q)
    $('.empty').hidden = rows.some((row) => !row.hidden)
  }
})
bindPaging(panel)
panel.addEventListener('change', (e) => {
  const { field, bind } = e.target.dataset
  if (bind && page === 'bindings') {
    const [device, key] = bind.split(':')
    rebind(settings.bindings, device, key, e.target.value)
    settingsChanged()
    draw(true)
    return
  }
  if (!field) return
  const v = e.target.value
  if (['quality', 'textSize', 'weather'].includes(field)) markSettings(field, v)
  else if (field === 'uid') selectUid(v)
  else g.form[field] = field === 'value' && /^\d+$/.test(v) ? Number(v) : v
  if (field === 'folio' || field === 'yieldId') {
    keepPage(g)
    if (playing) g.record('auto')
  }
  if (field === 'ingredient') g.form.quantity = 1
  if (field === 'archetype' || field === 'uid') g.record('auto')
  draw(true)
})
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
  const view = !page || ['myr', 'observe', 'compare', 'admire', 'weigh'].includes(page)
  const code = playing && view ? logical(settings.bindings, e.code) : e.code
  if (e.target.matches?.('.a-seed input, .t-seed input, .d-seed input') && !['F2', 'F8'].includes(code)) {
    if (e.key === 'Enter' || e.key === 'Escape') e.target.blur()
    return
  }
  if (
    e.target.matches?.('input,textarea,select') &&
    !page &&
    playing &&
    !['Escape', 'F2', 'F8'].includes(code) &&
    !e.target.matches('input[type=range]')
  )
    return
  return shortcut(e, code)
})
function shortcut(e, code) {
  if (e.key === 'Escape') {
    if (!page && playing && g.place === 'gallery' && g.form.walk) return dispatch('walk-leave')
    if (!page && playing && g.place === 'dream' && g.form.dreamMode !== 'single')
      return dispatch('dream-back')
    if (!page && playing && g.place === 'tide' && g.form.tideMode !== 'single') return dispatch('tide-back')
    if (!page && playing && g.place === 'mirror' && g.form.mirrorZoom >= 0) return dispatch('mirror-zoom-out')
    if (!page && playing && g.place === 'whisper' && g.form.portrait) return dispatch('portrait')
    if (!page && playing && g.place === 'wing' && g.form.moving) return dispatch('wing-cancel')
    if (page === 'weigh') return dispatch('suspend')
    if (page === 'trace') return finishTrace()
    if (page === 'observe') return observe(false)
    if (page === 'admire') return dispatch('back-relics')
    if (page === 'compare') return comparison('escape')
    if (page || playing) dispatch(page ? 'close' : 'open:pause')
    return
  }
  if (
    playing &&
    (!page ||
      page === 'myr' ||
      page === 'observe' ||
      page === 'compare' ||
      page === 'admire' ||
      page === 'weigh') &&
    code === 'F8'
  ) {
    e.preventDefault()
    return dispatch('photo')
  }
  if (page === 'gallery') {
    if (code === 'ArrowLeft' || code === 'ArrowRight') {
      e.preventDefault()
      return dispatch('ward:' + (wards(g).current.index + (code === 'ArrowLeft' ? -1 : 1)))
    }
    if (/^Digit[1-6]$/.test(code) && wards(g).current.phase === 'isolated') {
      e.preventDefault()
      return dispatch('mark:' + (Number(code.slice(5)) - 1))
    }
  }
  if (page === 'lock' && (code === 'ArrowLeft' || code === 'ArrowRight')) {
    e.preventDefault()
    return dispatch(code === 'ArrowLeft' ? 'turn:-1' : 'turn:1')
  }
  if (page) return
  if (!playing) {
    const choices = available()
    if (['ArrowUp', 'ArrowDown'].includes(e.key)) {
      e.preventDefault()
      choices[(activeIndex + (e.key === 'ArrowDown' ? 1 : -1) + choices.length) % choices.length].focus()
    }
    if (e.key === 'Enter' && !e.target.closest('#utilities')) {
      e.preventDefault()
      choices[activeIndex].click()
    }
    return
  }
  if (g.place === 'basket') {
    if (code === 'Tab') return
    if (/^Digit[1-6]$/.test(code)) {
      e.preventDefault()
      const action = basketShortcut(code)
      if (action) return dispatch(action)
      return
    }
  }
  if (g.place === 'dream') {
    if (code === 'Tab') return
    const action = dreamKey(
      e.key.toLowerCase() === 'a' ? 'KeyA' : code,
      g.form.dream,
      g.state,
      g.form.dreamMode,
    )
    if (action) {
      e.preventDefault()
      return dispatch(action)
    }
  }
  if (g.place === 'tide') {
    if (code === 'Tab') return
    if (e.target.matches?.('input[type="range"]') && code.startsWith('Arrow')) return
    const action = tideKey(code, g.form.tide, g.state.flask)
    if (action) {
      e.preventDefault()
      return dispatch(action)
    }
    if (code === 'KeyE') return
  }
  if (g.place === 'mirror') {
    if (code === 'Tab') return
    const mirrorCode = e.key.toLowerCase() === 'q' ? 'KeyQ' : code
    const action = g.form.mirrorZoom < 0 && mirrorKey(mirrorCode, g.state.mirror, suspended())
    if (action) {
      e.preventDefault()
      return dispatch(action)
    }
  }
  if (g.place === 'crucible' && code === 'Tab') return
  if (g.place === 'whisper') {
    if (code === 'Tab') return
    if (code === 'KeyF') return dispatch('portrait')
    if (g.form.portrait && !['ArrowLeft', 'ArrowRight'].includes(code)) return
    const action = whisperKey(code, duet.team)
    if (action) {
      e.preventDefault()
      return dispatch(action)
    }
  }
  if (g.place === 'gantry' && ['KeyR', 'KeyG', 'KeyE'].includes(code)) {
    e.preventDefault()
    const command = gantryKey(code, scene.gantry)
    if (command) return dispatch(command)
    return
  }
  if (g.place === 'wing') {
    const action = wingKey(code)
    if (action) {
      e.preventDefault()
      return dispatch(action)
    }
    if (code === 'Tab') return
  }
  if (code === 'ShiftLeft') {
    scene.sprint('keyboard', true)
    return
  }
  const station = code.startsWith('Digit') && Object.keys(stations).at(Number(code.slice(5)) - 1)
  const cmd = {
    KeyM: g.state.expedition ? 'return' : 'open:estate',
    KeyT: g.state.expedition ? null : 'open:clock',
    KeyB: 'go:devices',
    KeyF: g.state.expedition ? null : 'go:tide',
    KeyX: g.state.expedition ? null : 'go:mirror',
    KeyY: g.state.expedition ? null : 'go:crucible',
    KeyO: g.state.expedition ? null : 'go:whisper',
    KeyU: g.state.expedition ? null : 'go:wing',
    KeyL: g.state.expedition ? null : 'family',
    KeyV: g.state.expedition ? null : 'weigh',
    KeyN: g.state.expedition ? null : e.shiftKey ? 'go:dream' : 'nursery',
    Tab: 'inventory',
    F3: g.state.journey && !g.state.expedition ? 'open:testament' : null,
    KeyC: 'open:contracts',
    KeyP: 'go:portal',
    KeyR: 'rotate',
    KeyG: 'drop',
    KeyE: 'use',
    KeyJ: 'go:grimoire',
    KeyK: 'studies',
    KeyI: 'go:market',
    KeyH: 'open:help',
    F2: 'open:saves',
  }[code]
  if (cmd || station) {
    e.preventDefault()
    dispatch(cmd || 'go:' + station)
  }
}
window.addEventListener('keyup', (e) => {
  if (logical(settings.bindings, e.code) === 'ShiftLeft') scene?.sprint('keyboard', false)
})
function virtualKey(code) {
  const key = code.replace(/^Key/, '')
  shortcut({ key, target: document.body, preventDefault() {} }, code)
}
connectControls({
  settings,
  playing: () => playing,
  modal: () => Boolean(page),
  blocked: () => busy || g.pending || !$('#loading').hidden,
  press: virtualKey,
  back: () => virtualKey('Escape'),
  sprint: (source, down) => scene?.sprint(source, down),
  sticks: (...values) => scene?.sticks(...values),
})
setInterval(async () => {
  if (
    !playing ||
    page ||
    ['dream', 'basket', 'mortar', 'tide', 'mirror', 'crucible', 'whisper'].includes(g.place) ||
    document.hidden ||
    busy ||
    g.pending ||
    (g.state.relief && g.state.cycles === 0 && !g.state.wing.scout.enabled) ||
    settings.manualClock ||
    ++time < 12
  )
    return
  time = 0
  try {
    await act('tick', { count: 1 })
  } catch (err) {
    notify(err.message)
    open('pause')
  }
}, 1000)
