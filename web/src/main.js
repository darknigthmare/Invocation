import './edition.css'
import { expeditionHud, readyCount, atlas, contracts, cargo, realms } from './expeditions.js'
import { createLock } from './seal.js'
import { trace } from './tracing.js'
import { $, btn, cap, cell, ib, icon, stations } from './ui.js'
import { game as g, read, store, settings, studies } from './game.js'
import { sound, volume } from './sound.js'
import { pages, titles, other } from './pages.js'

const title = $('#title'),
  play = $('#play'),
  panel = $('#panel'),
  veil = $('#veil'),
  hud = $('#hud')
let scene,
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
  document.body.classList.toggle('still', !settings.motion)
  $('#utilities').innerHTML =
    ib(
      'mute',
      settings.volume ? 'Volume2' : 'VolumeX',
      settings.volume ? 'Couper le son' : 'Activer le son',
    ) +
    ib('fullscreen', document.fullscreenElement ? 'Minimize' : 'Maximize', 'Plein écran') +
    '<span>v0.2.0</span>'
}
function menu() {
  const auto = read('auto')
  const actions = [
    ...(auto ? [['load:auto', 'Continuer']] : []),
    ['new', 'Nouvelle partie'],
    ['open:portal', 'Expéditions'],
    ...(auto || ['slot1', 'slot2', 'slot3'].some(read) ? [['open:saves', 'Charger une partie']] : []),
    ['open:grimoire', 'Grimoire'],
    ['open:settings', 'Paramètres'],
    ['open:credits', 'Crédits'],
  ]
  $('#menu').innerHTML = actions
    .map(([key, label], i) =>
      btn(
        key,
        '<i></i><span>' + label + '</span><i></i>',
        i === 0 ? 'selected' : '',
        key === 'open:saves' && !auto && !['slot1', 'slot2', 'slot3'].some(read),
      ),
    )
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
function settingsChanged() {
  store('settings', settings)
  utilities()
  volume(settings.volume)
}

function updateHUD() {
  if (!playing) return
  if (g.state.expedition) {
    hud.innerHTML = expeditionHud(focus)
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
      cap(g.byId[g.held].name) +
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
        icon(glyph) + '<span>' + label + '</span><kbd>' + (i + 1) + '</kbd>',
        k === focus ? 'active' : '',
      ),
    )
    .join('')
  const hints = settings.hints
    ? btn('studies', icon('Compass') + intent, 'goal', false, 'Carnet d’études')
    : ''
  const guide = settings.hints
    ? `<div class="guide"><span>${icon('Footprints')} ZQSD / WASD</span><span>${icon('Mouse')} Glisser pour regarder</span></div>`
    : ''
  hud.innerHTML = `<div class="upper"><div><div class="location">${focus ? stations[focus][2] : 'Sanctuaire'}</div>${hints}</div>
    <div class="right"><span class="currency">${icon('Coins')} ${g.state.credits}</span>
    ${btn('open:contracts', icon('ScrollText') + (rewards ? `<b>${rewards}</b>` : ''), 'square contract-btn', false, 'Contrats')}
    ${ib('open:help', 'CircleHelp', 'Comment jouer')}${ib('open:pause', 'Menu', 'Pause')}</div></div>
    <div class="reticle"></div>${carried}
    ${e ? btn('go:habitat', icon('Skull') + `<span>${cap(g.name)}<small>${e.escaped ? 'Évasion' : e.habitat ? cell(e.habitat) : 'En attente'} · ${e.energy} %</small></span>`, 'companion') : ''}
    <div class="lower">${prompt ? btn('use', '<kbd>E</kbd>' + prompt, 'prompt') : ''}
    <nav>${nav}</nav></div>${guide}<div class="cycle">${icon('Hourglass')} Cycle ${g.cycles}</div>`
}
function draw(keep = false) {
  if (!page || page === 'observe' || page === 'trace') return
  const previous = keep ? document.activeElement?.dataset.act : null
  const scroll = keep ? $('.body')?.scrollTop : 0
  const isStation = !!stations[page]
  const special = {
    portal: () => atlas(tab, playing),
    contracts,
    bag: () => cargo(false),
    return: () => cargo(true),
    lock: () => lock.template(),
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
  $('.body').scrollTop = scroll || 0
  if (previous)
    Array.from(panel.querySelectorAll('button'))
      .find((b) => b.dataset.act === previous)
      ?.focus({ preventScroll: true })
  if (!keep) panel.querySelector('button').focus({ preventScroll: true })
}
function open(id, section = id) {
  $('#toast').hidden = true
  page = id
  tab = section
  scene?.pause(true, playing && !!stations[id])
  if (id === 'portal' && playing) scene.previewPortal(true)
  veil.hidden = false
  play.inert = title.inert = true
  draw()
}
function close() {
  page = tab = ''
  veil.hidden = true
  play.inert = title.inert = false
  scene?.pause(false)
  updateHUD()
}
function go(id, section = id) {
  if (!playing) return
  if (g.state.expedition) return open('return')
  if (id === 'habitat') {
    if (g.entity?.habitat) g.form.room = g.entity.habitat
    if (g.entity) g.form.rig = g.entity.genome.rig
  }
  scene.visit(id)
  open(id, section)
}
async function start(slot) {
  $('#loading').hidden = false
  try {
    await g.init()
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
        )
      } catch (err) {
        console.error(err)
        throw Error('Impossible de créer la scène. Vérifiez WebGL 2 et l’accélération graphique.')
      }
    }
    await g.act(slot ? 'load' : 'new', {}, slot)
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
  settingsChanged()
  if (k === 'quality') scene?.resize()
}
function put(id, n) {
  const stock = g.state.inventory[id] || 0
  if (n > stock) {
    notify('Stock insuffisant. Rendez-vous à la réserve.')
    return
  }
  if (n < 1) delete g.form.ingredients[id]
  else g.form.ingredients[id] = n
  draw(true)
}
async function act(action, args, message) {
  const before = g.escaping
  const claims = readyCount()
  const result = await g.act(action, args)
  if (!g.state.expedition) scene.showCreature()
  if (!g.held) scene.offering.drop()
  if (g.escaping && before !== g.escaping)
    notify('Évasion ! Rétablissez le courant puis reconfinez le spécimen.')
  else if (g.unsaved) notify('Espace de sauvegarde insuffisant.')
  else if (message || readyCount() > claims) {
    const feedback = typeof message === 'function' ? message(result) : message
    notify(
      [feedback, readyCount() > claims ? 'Contrat rempli · C pour encaisser' : '']
        .filter(Boolean)
        .join(' · '),
    )
  }
  updateHUD()
  if (page) draw(true)
  return result
}
async function manifest(action, args) {
  await g.act(action, args)
  carry(null)
  close()
  scene.manifest()
  sound('ritual')
  notify('Manifestation · ' + g.name + ' · Stabilité ' + Math.round(g.entity.genome.stability * 100) + ' %')
}
function carry(id) {
  g.held = id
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
  put(id, n + 1)
  g.record('auto')
  sound('ritual')
  updateHUD()
  notify('Déposé · ' + g.byId[id].name + ' × ' + (n + 1))
}
function finishTrace(order) {
  $('#trace').hidden = true
  scene.trace(false)
  if (order) g.form.glyphs = order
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

async function cross() {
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
    await g.act('depart', { theme: target })
    $('#toast').hidden = true
    sound('portal')
    time = 0
    close()
    scene.changeWorld()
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
  const { count, bonus } = await g.act('return')
  // An early return can still have an uncollected shard in focus.
  focus = ''
  close()
  scene.changeWorld()
  scene.visit('ritual')
  sound('portal')
  time = 0
  notify('Retour · ' + count + ' / 3 éclats' + (bonus ? ' · +' + bonus + ' crédits' : ''))
}
async function handle(command) {
  const [key, id] = command.split(':')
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
    case 'toggle':
      markSettings(id, !settings[id])
      draw(true)
      break
    case 'close':
      close()
      break
    case 'home':
      playing = false
      scene.stop()
      close()
      play.hidden = true
      title.hidden = false
      menu()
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
      if (id === 'grimoire' || id === 'portal') await g.init()
      open(id)
      break
    case 'go':
      go(id)
      break
    case 'studies':
      go('grimoire', 'studies')
      break
    case 'tab':
      tab = id
      draw()
      break
    case 'hold':
      carry(f.ingredient)
      close()
      break
    case 'rotate':
      if (g.held) scene.offering.rotate()
      break
    case 'drop':
      if (g.held) carry(null)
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
    case 'depart':
      await cross()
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
      sound('success')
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
      if (s.expedition) {
        if (s.expedition.collected.length === 3) return open('return')
        if (!focus.startsWith('shard')) return scene.trail()
        if (s.expedition.collected.length === 2) {
          lock = createLock(s.expedition.theme)
          open('lock')
          return
        }
        return gather()
      }
      if (g.held) return pour()
      if (focus === 'ritual' && (g.escaping || g.target)) {
        selectUid(g.escaping || (!g.entity?.habitat ? g.uid : g.target))
        open('habitat')
      } else if (focus) open(focus)
      break
    case 'glyph':
      f.glyphs = f.glyphs.includes(id) ? f.glyphs.filter((x) => x !== id) : [...f.glyphs, id]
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
        seed: f.seed,
        archetype: f.archetype || null,
      })
      break
    case 'shop':
    case 'trade':
      f.ingredient = id
      f.quantity = 1
      go('market', 'trade')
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
      go('ritual')
      break
    case 'gel':
    case 'recipe':
      f.recipe = id || 'morphogenic_gel'
      go('alchemy')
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
    case 'inspect':
    case 'track':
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
    case 'pack':
      await act('set_pack', { pack: id, enabled: !g.active.includes(id) }, 'Catalogue mis à jour.')
      break
    case 'target':
      f.archetype = id
      go('ritual')
      break
    case 'repeat': {
      const { args } = g.journal.find((x) => x.uid === id)
      if (args.archetype && !g.active.includes(g.byId[args.archetype].pack))
        return notify('Réactivez le pack associé.')
      if (Object.entries(args.ingredients).some(([k, n]) => !(s.inventory[k] >= n)))
        return notify('Ingrédients manquants. Consultez la réserve.')
      Object.assign(f, {
        archetype: args.archetype || '',
        ingredients: { ...args.ingredients },
        seed: args.seed,
        glyphs: [...args.glyphs],
      })
      go('ritual')
      break
    }
  }
}

async function dispatch(key) {
  if (busy || g.pending) return
  busy = true
  try {
    volume(settings.volume)
    sound('choose')
    await handle(key)
  } catch (err) {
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
  const el = e.target,
    { range, key } = el.dataset
  if (range) {
    el.previousElementSibling.value = el.value
    if (range in settings) markSettings(range, Number(el.value))
    if (range === 'quantity') g.form.quantity = Number(el.value)
  }
  if (key) {
    g.form[key] = el.value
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
panel.addEventListener('change', (e) => {
  const { field } = e.target.dataset
  if (!field) return
  const v = e.target.value
  if (field === 'quality') markSettings(field, v)
  else if (field === 'uid') selectUid(v)
  else g.form[field] = field === 'value' && /^\d+$/.test(v) ? Number(v) : v
  draw(true)
})
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
  if (e.key === 'Escape') {
    if (page === 'trace') return finishTrace()
    if (page === 'observe') return observe(false)
    if (page || playing) dispatch(page ? 'close' : 'open:pause')
    return
  }
  if (playing && (!page || page === 'observe') && e.code === 'F8') {
    e.preventDefault()
    return dispatch('photo')
  }
  if (page === 'lock' && (e.code === 'ArrowLeft' || e.code === 'ArrowRight')) {
    e.preventDefault()
    return dispatch(e.code === 'ArrowLeft' ? 'turn:-1' : 'turn:1')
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
  const station = e.code.startsWith('Digit') && Object.keys(stations)[Number(e.code.slice(5)) - 1]
  const cmd = {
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
  }[e.code]
  if (cmd || station) {
    e.preventDefault()
    dispatch(cmd || 'go:' + station)
  }
})
setInterval(async () => {
  if (!playing || page || document.hidden || busy || g.pending || ++time < 12) return
  time = 0
  try {
    await act('tick', { count: 1 })
  } catch (err) {
    notify(err.message)
    open('pause')
  }
}, 1000)
