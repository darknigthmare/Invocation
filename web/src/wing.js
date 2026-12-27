import './wing.css'
import { game as g, keyHint } from './game.js'
import { alertButton, mapButton, timeButton } from './estate.js'
import { btn, cell, ib, icon } from './ui.js'
import { adjacent, roomAt, targets, nextStep, veinIndex } from './wing-plan.js'
import { sound } from './sound.js'

const rooms = {
  gate: ['Sas', 'Landmark', 'le sas'],
  store: ['Réserve', 'Warehouse', 'la réserve'],
  dome: ['Vivarium', 'Sprout', 'le vivarium'],
  lab: ['Verrière', 'FlaskConical', 'la verrière'],
}
const coord = (i) => 'ABC'[i % 3] + (1 + Math.floor(i / 3))

export function wingView() {
  const w = g.state.wing
  const moving = g.form.moving
  return [
    w,
    w.rooms[moving || w.at],
    targets(w.rooms, moving),
    veinIndex(w, g.catalog.wing),
    !!g.state.cargo && !g.state.crate,
    g.state.crate,
  ]
}

function objective(w, bonus) {
  if (g.state.crate) return ['go:gantry', 'Reprendre la caisse au sol']
  const { hours } = g.catalog.wing
  const destination = !w.power
    ? 'gate'
    : g.state.cargo
      ? 'store'
      : w.seed || w.growth !== null
        ? 'dome'
        : 'store'
  if (w.at === 'lab' && w.power && !g.state.cargo) return ['go:tide', 'Entrer dans les Marées']
  const step = nextStep(w, destination)
  if (step) return ['wing-walk:' + step, 'Rejoindre ' + rooms[step][2]]
  if (!w.power) return ['wing-power', 'Rétablir le courant']
  if (g.state.cargo) return ['wing-unpack', 'Déballer la caisse · ' + g.state.cargo.length + ' lots']
  if (w.seed) return ['wing-plant', 'Planter l’orchidée']
  if (w.growth === null) return ['wing-seed', 'Prendre une graine']
  if (w.growth < hours) return ['open:clock', 'Attendre la floraison · ' + (hours - w.growth) + ' h']
  return ['wing-harvest', 'Récolter · ' + (bonus ? 3 : 2) + ' obsidiennes']
}

function heading(w, vein) {
  const active = vein === w.rooms.dome
  const status = w.power ? 'Sous tension' : 'Courant coupé'
  const crop = w.seed
    ? 'Graine en main'
    : w.growth === null
      ? ''
      : w.growth === g.catalog.wing.hours
        ? 'Orchidée en fleur'
        : 'Orchidée · ' + w.growth + ' / ' + g.catalog.wing.hours + ' h'
  return `<div class="upper wing-top"><div><div class="location">Aile de verre</div>
    <div class="wing-day">${timeButton()}<span class="${w.power ? 'lit' : 'unlit'}">${icon('Zap')}${status}</span></div>
    ${btn('open:blueprint', icon('Gem') + 'Veine ' + coord(vein) + ' · ' + (active ? 'Bonus actif' : '+1 obsidienne') + icon('CircleHelp'), 'vein' + (active ? ' active' : ''))}
    ${btn('open:myr', icon('Eye') + 'Myr · ' + patrolStatus(w) + icon('ChevronRight'), 'wing-scout')}
    ${g.state.cargo ? btn('go:depot', icon('Package') + 'Caisse · ' + g.state.cargo.length + ' lots', 'wing-scout') : ''}
    ${crop ? '<div class="wing-crop">' + icon('Sprout') + crop + '</div>' : ''}
    ${alertButton()}</div>
    <div class="right">${ib('go:gantry', 'Footprints', 'Parcourir les passerelles à pied')}${ib('sanctuary', 'House', 'Revenir au sanctuaire')}${mapButton()}${ib('photo', 'Camera', 'Photo sans interface')}${ib('open:pause', 'Menu', 'Pause')}</div></div>`
}
function itinerary(w, vein) {
  const [action, label] = objective(w, w.rooms.dome === vein)
  const claim = w.harvests && !g.state.claimed.includes('architect')
  const walk = Object.entries(rooms)
    .filter(([id]) => Object.hasOwn(w.rooms, id))
    .map(([id, [name, glyph]]) => {
      const current = id === w.at
      const step = nextStep(w, id)
      const info = current ? 'Ici' : step === id ? 'Entrer' : 'Via ' + rooms[step][0].toLowerCase()
      return btn(
        'wing-walk:' + id,
        icon(glyph) + '<span>' + name + '<small>' + coord(w.rooms[id]) + ' · ' + info + '</small></span>',
        current ? 'here' : '',
        current,
      )
    })
    .join('')
  return `<div class="wing-commands">
      ${w.at === 'gate' && w.power ? btn('wing-power', icon('Zap') + 'Couper le courant', 'breaker') : ''}
      ${btn(action, '<kbd>' + keyHint('KeyE') + '</kbd>' + label, 'wing-do')}
      ${claim ? btn('open:contracts', icon('Coins') + 'Prime · 45', 'wing-claim') : ''}
    </div>
    <div class="wing-route">${walk}
      ${btn('wing-edit:dome', icon('Move') + '<span>Aménager<small>Déplacer</small></span>', 'renovate')}
    </div>`
}
function building(w, moving, legal, vein) {
  const choices = legal
    .map((i) => {
      const exchange = roomAt(w.rooms, i)
      return btn(
        'wing-slot:' + i,
        (i === vein ? icon('Gem') : '') + (exchange ? 'Échanger' : coord(i)),
        (i === vein ? 'bonus ' : '') + (exchange ? 'swap' : ''),
        false,
        exchange ? 'Échanger les pièces · ' + coord(i) : 'Déplacer en ' + coord(i),
      )
    })
    .join('')
  const room = (id) =>
    btn(
      'wing-edit:' + id,
      icon(rooms[id][1]) + '<span>' + rooms[id][0] + '</span>',
      id === moving ? 'here' : '',
    )
  const add = moving === 'lab' && !Object.hasOwn(w.rooms, 'lab')
  const remove = moving === 'lab' && !add ? btn('wing-remove-lab', 'Démonter') : ''
  return `<div class="wing-place" role="status">${add ? 'Installer la verrière' : 'Déplacer ' + rooms[moving][2] + ' · ' + coord(w.rooms[moving])}</div>
    <div class="wing-choices">${choices}${remove}</div>
    <div class="wing-route edit">${room('store')}${room('dome')}${room('lab')}${btn('wing-cancel', icon('X') + 'Terminer')}</div>`
}
export function wingHud() {
  const [w, , legal, vein] = wingView()
  const moving = g.form.moving
  return (
    heading(w, vein) +
    `<div class="wing-bottom" data-room="${w.at}" data-moving="${moving || ''}">
    ${moving ? building(w, moving, legal, vein) : itinerary(w, vein)}</div>`
  )
}

export function blueprint() {
  const [w, , , vein] = wingView()
  const grid = Array.from({ length: 9 }, (_, i) => {
    const id = roomAt(w.rooms, i)
    const label = id ? rooms[id][0] : i === vein ? 'Veine' : ''
    return `<div class="${i === vein ? 'mineral ' : ''}${id === w.at ? 'here' : ''}">
      <small>${coord(i)}</small>${id ? icon(rooms[id][1]) : i === vein ? icon('Gem') : ''}${label}</div>`
  }).join('')
  return `<div class="blueprint">
    <div class="wing-grid">${grid}</div>
    <div><h3>L’orchidée de verre</h3>
    <p>Les ponts relient les pièces voisines. Suivez-les avec les flèches ou touchez un bâtiment. Prenez une graine à la réserve et plantez-la au vivarium. La fleur donne deux obsidiennes après ${g.catalog.wing.hours} h sous tension.</p>
    <p>Glissez le vivarium sur la veine violette en <strong>${coord(vein)}</strong> avant la récolte pour obtenir une troisième obsidienne. La veine se déplace ensuite. Le sas alimente toutes les pièces. Les ponts restent praticables dans le noir.</p>
    <p><strong>Verrière</strong> installe un accès aux Marées. Avant son retrait, faites sortir Myr et gardez un chemin entre chaque pièce et le sas.</p>
    <p>Le bouton d’empreintes permet de traverser les ponts à pied. La balise guide vers la caisse, le sas ou la prochaine tâche. Un mouvement manuel rend la main.</p>
    <p>Avec <strong>Aménager</strong>, choisissez une pièce puis un socle turquoise. Les colonnes vont de A à C, les rangées de 1 à 3 en partant du fond. Échanger deux pièces conserve leur contenu.</p>
    ${btn('wing-build', 'Aménager le vivarium', 'primary')}${btn('close', 'Reprendre', 'tool')}</div></div>`
}

export function wingKey(code) {
  const w = g.state.wing
  const moving = g.form.moving
  if (code === 'KeyR') return moving ? 'wing-cancel' : 'wing-edit:dome'
  if (moving) {
    if (/^Digit[1-9]$/.test(code)) return 'wing-slot:' + (Number(code.slice(-1)) - 1)
    if (['ArrowLeft', 'ArrowRight'].includes(code))
      return (
        'wing-edit:' +
        ['store', 'dome', 'lab'][
          (['store', 'dome', 'lab'].indexOf(moving) + (code === 'ArrowRight' ? 1 : 2)) % 3
        ]
      )
  } else {
    const delta = { ArrowUp: -3, ArrowRight: 1, ArrowDown: 3, ArrowLeft: -1 }[code]
    if (delta) return 'wing-slot:' + (w.rooms[w.at] + delta)
  }
}

export async function wingAction(key, id, { act, handle, notify, updateHUD }) {
  const [w, , legal, vein] = wingView()
  const moving = g.form.moving
  const edit = (room) => {
    g.form.moving = room
    updateHUD()
  }
  if (g.state.crate && ['wing-edit', 'wing-remove-lab'].includes(key))
    return notify('Reprenez la caisse ou reposez les lots au comptoir avant de déplacer une pièce.')
  if (key === 'wing-edit') return edit(id)
  if (key === 'wing-remove-lab') {
    await act('wing_remove_lab', {}, 'Verrière démontée')
    edit(null)
    sound('bridge')
    return
  }
  if (key === 'wing-cancel') return edit(null)
  if (key === 'wing-use') return moving ? edit(null) : handle(objective(w, vein === w.rooms.dome)[0])
  if (key === 'wing-slot') {
    const slot = Number(id)
    const room = roomAt(w.rooms, slot)
    if (moving) {
      if (moving === room) return edit(null)
      if (!legal.includes(slot))
        return notify('Gardez un chemin jusqu’au sas. Choisissez un socle turquoise.')
      await act('wing_move', { room: moving, slot })
      edit(null)
      sound('bridge')
      return
    }
    if (!room) return notify('Emplacement libre · Choisissez Aménager pour déplacer une pièce.')
    return handle('wing-walk:' + room)
  }
  if (key === 'wing-walk') {
    if (w.at === id) return
    if (!adjacent(w.rooms[w.at], w.rooms[id]))
      return notify('Passez d’abord par ' + rooms[nextStep(w, id)][2] + '.')
    await act('wing_walk', { room: id })
    sound('step')
    return
  }
  if (key === 'wing-power') {
    await act(
      'wing_power',
      {},
      w.power ? 'Croissance suspendue · Les ponts restent ouverts' : 'Courant rétabli',
    )
    sound('latch')
  } else if (key === 'wing-unpack') {
    await act('unload_orders', { unpack: true }, (items) =>
      Object.entries(items)
        .map(([id, n]) => g.byId[id].name + ' × ' + n)
        .join(' · '),
    )
    sound('success')
  } else if (key === 'wing-seed') {
    await act('wing_seed', {}, 'Graine d’orchidée de verre')
    sound('gem')
  } else if (key === 'wing-plant') {
    await act('wing_plant', {}, 'Orchidée plantée · Floraison dans ' + g.catalog.wing.hours + ' h')
    sound('success')
  } else if (key === 'wing-harvest') {
    await act('wing_harvest', {}, (r) => '+' + r.quantity + ' obsidiennes spectrales')
    sound('gem')
  }
}

function patrolStatus({ scout, power }) {
  if (!scout.enabled)
    return scout.at !== 'gate' || scout.leg || scout.rounds || scout.rescues
      ? 'Au repos'
      : 'Confier une ronde'
  return power ? 'En ronde' : 'En attente'
}

export function sentry() {
  const w = g.state.wing
  const { scout: s, power } = w
  const goal = ['store', 'dome', 'gate'][s.leg]
  const queue = g.state.patrolQueue
  const crystals = g.state.inventory['MIN-002'] || 0
  const priority = s.priority || 'deadline'
  const orders = [
    ['deadline', 'Échéance'],
    ['frail', 'Fragilité'],
    ['outage', 'Panne'],
    ['forecast', 'Prévision'],
  ]
  const help = {
    deadline: 'D’abord la faille qui va s’ouvrir le plus tôt.',
    frail:
      'D’abord le résident qui a le moins d’énergie après déduction de son stress et de sa contamination.',
    outage: 'D’abord les cellules dont le courant est coupé.',
    forecast:
      'Myr protège la cellule la plus fragile sans retarder une urgence. Une panne réduit sa marge de 30 points. Éclat intervient si Myr manque de temps ou pour la première intervention en duo de la relève.',
  }
  const duty = queue.length ? 'Isoler une faille · ' + cell(queue[0]) : 'Rejoindre ' + rooms[goal][2]
  const support = !!g.state.patrolAssist
  const spark = s.spark || { at: 'gate', leg: 0, rounds: 0, duets: 0 }
  const next = ['dome', 'store', 'gate'][spark.leg]
  const move = nextStep({ rooms: w.rooms, at: spark.at }, next)
  const duet =
    queue.length === 1 &&
    power &&
    s.enabled &&
    s.support &&
    crystals > 0 &&
    Object.values(g.state.entities).some((e) => e.habitat === queue[0] && !e.escaped)
  const itinerary = support
    ? 'Intervention · ' + cell(queue[1])
    : 'Vers ' + rooms[next][2] + (move && move !== next ? ' par ' + rooms[move][2] : '')
  const assignment = (i) =>
    !power || !s.enabled ? 'En attente' : !i ? 'Myr' : i === 1 && support ? 'Éclat' : 'À couvrir'
  const act = s.enabled
    ? 'Suspendre la ronde'
    : s.at !== 'gate' || s.rounds || s.leg || s.rescues
      ? 'Reprendre la ronde'
      : 'Commencer la ronde'
  return `<div class="myr">
    <div class="row"><span>${icon('Eye')} ${rooms[s.at][0]} · ${coord(w.rooms[s.at])}</span><b>${s.enabled ? patrolStatus(w) : 'Au repos'}</b></div>
    ${btn('patrol', icon(s.enabled ? 'Hourglass' : 'Shield') + act, 'primary')}
    <div class="myr-stats"><span><strong>${s.rounds}</strong> Rondes</span><span><strong>${s.rescues}</strong> Failles isolées</span></div>
    <h3>Prochaine tâche</h3><p>${duty}. ${power ? '' : 'Rétablissez le courant au sas pour que Myr puisse repartir.'}</p>
    <h3>Ordre de garde</h3>
    <div class="tabs" role="group" aria-label="Priorité de Myr">${orders
      .map(
        ([k, label]) =>
          `<button data-act="priority:${k}" aria-pressed="${priority === k}" class="${priority === k ? 'active' : ''}">${label}</button>`,
      )
      .join('')}</div>
    <p>${help[priority]} La dernière heure avant ouverture reste prioritaire.</p>
    <button class="preference" data-act="support" aria-pressed="${!!s.support}">${icon('Sparkles')} Éclat en renfort<i aria-hidden="true"></i></button>
    <p>Une seconde faille dans la même heure coûte un cristal abyssal. Stock · ${crystals}. Secondes interventions · ${s.assists || 0}.</p>
    ${
      s.support || s.spark
        ? `<section class="spark-route">
      <div class="row"><span>${icon('Sparkles')} Éclat · ${rooms[spark.at][0]} · ${coord(w.rooms[spark.at])}</span>
      <b>${s.support && power && s.enabled ? 'En ronde' : 'Au repos'}</b></div>
      <p>${s.support && power && s.enabled ? itinerary + '. ' : ''}Rondes · ${spark.rounds} · Soins en duo · ${spark.duets}</p>
      ${duet ? btn('rescue-pair', icon('Heart') + 'Secourir en duo · 1 h · 1 cristal', 'tool') + '<small>' + cell(queue[0]) + ' · Une isolation et un soin. Jusqu’à 20 points de contamination et 15 de stress en moins. La ronde normale isole gratuitement.</small>' : ''}
      </section>`
        : ''
    }
    ${s.support && !crystals ? '<p>Sans cristal, Éclat poursuit sa ronde. Seule Myr peut intervenir.</p>' : ''}
    ${priority === 'forecast' && s.enabled && power && s.support && crystals > 0 && queue.length > 1 ? '<p class="patrol-plan">' + (g.state.patrolAssist === 'mission' ? 'Renfort prévu pour la mission · 1 cristal.' : support ? 'Ronde trop courte · Éclat interviendra pour 1 cristal.' : 'Myr peut couvrir les alertes à temps. Cristal conservé.') + '</p>' : ''}
    ${queue.length ? '<h3>Ordre prévu à la prochaine heure</h3>' + queue.map((room, i) => `<div class="row"><span>${i + 1} · ${cell(room)} · ${g.state.breaches[room].remaining} h</span><b>${assignment(i)}</b></div>`).join('') : ''}
    ${btn('tick:1', icon('Hourglass') + 'Avancer d’une heure', 'tool')}
    <p>Myr franchit un pont par heure. Sa ronde relie la réserve, le vivarium et le sas. Si une faille menace de s’ouvrir, elle consacre cette heure à l’isoler à distance, même pendant vos expéditions.</p>
    <p>En cas de coupure, elle attend sur place. Les failles déjà ouvertes et tous les sceaux restent à votre charge.</p>
    <div class="duo">${btn('photo', icon('Camera') + 'Portrait', 'tool')}${btn('go:gallery', icon('ScanEye') + 'Galerie', 'tool')}</div>
    ${btn('close', 'Revoir la maquette', 'tool')}</div>`
}
