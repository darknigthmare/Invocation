import { forecast, weather } from './climate.js'
import { readyDreams } from './dream-rules.js'
import { rooms, breachLabel } from './wards.js'
import { game as g, settings, read, keyHint } from './game.js'
import { btn, ib, cap, cell, icon, escape, stations, field, options } from './ui.js'

const plots = ['I', 'II', 'III']
const flora = {
  moon: ['Moon', 'La nuit'],
  ember: ['Flame', 'Le jour'],
  star: ['Sparkles', 'À l’aube et au crépuscule'],
}
const devices = { feeder: 'Apple', cleaner: 'Droplets', backup: 'Zap' }
const landmarks = [
  ['dream', 50, 6],
  ['garden', 50, 22],
  ['alchemy', 21, 38],
  ['habitat', 79, 38],
  ['market', 21, 72],
  ['grimoire', 79, 72],
  ['ritual', 50, 57],
  ['portal', 50, 91],
  ['crypt', 50, 39],
  ['depot', 21, 55],
  ['gallery', 79, 55],
  ['wing', 50, 74],
  ['crucible', 21, 21],
  ['mirror', 21, 89],
  ['tide', 79, 89],
  ['whisper', 79, 21],
]
const chip = (act, ico, label) => btn(act, icon(ico) + label, 'tool')
const hourLabel = (h) => String(h).padStart(2, '0') + ' h'
const timeInfo = (h) =>
  h >= 20 || h < 5
    ? ['Moon', 'Nuit']
    : h < 8
      ? ['Sunrise', 'Aube']
      : h < 17
        ? ['Sun', 'Jour']
        : ['Sunset', 'Crépuscule']
const orchids = () => Number(g.state.wing.growth === g.catalog.wing.hours)
const parcels = () => g.state.orders.filter((o) => o.ready).length
const pending = () => g.state.plots.filter((p) => p?.ready).length
const progress = (p) => (p.ready ? 'À récolter' : Math.floor(p.growth * 100) + ' %')
const timeUntil = (target, current) => (target - current + 24) % 24 || 24
export function timeButton() {
  const { hour, day } = g.state.clock
  const [symbol, phase] = timeInfo(hour)
  const front = weather(g.state.clock, settings)
  const outside = front.id === 'off' ? '' : `<span class="time-weather"> · ${front.label}</span>`
  return btn(
    'open:clock',
    icon(symbol) + `<span>Jour ${day} · ${hourLabel(hour)}${outside}</span>`,
    'time-button',
    false,
    phase + ' · Avancer le temps',
  )
}

export function mapButton() {
  const count =
    readyDreams(g.state) + pending() + orchids() + parcels() + Object.keys(g.state.breaches).length
  return btn(
    'open:estate',
    icon('Map') + (count ? `<b>${count}</b>` : ''),
    'square contract-btn',
    false,
    'Plan de la demeure',
  )
}

export function estate(playing, focus) {
  const here = playing ? (g.place !== 'hall' ? g.place : focus) : ''
  const playingText = playing
    ? ''
    : read('auto')
      ? 'Choisissez une salle pour reprendre votre partie. Une expédition en cours reprend à son dernier point de sauvegarde.'
      : 'Choisissez une salle pour commencer votre partie.'
  const pins = landmarks
    .map(([key, x, y]) => {
      const [label, symbol] =
        key === 'dream'
          ? ['Songes', 'Sparkles']
          : key === 'wing'
            ? ['Aile de verre', 'Network']
            : key === 'whisper'
              ? ['Murmures', 'Feather']
              : key === 'crucible'
                ? ['Creuset', 'FlaskConical']
                : key === 'tide'
                  ? ['Marées', 'Waves']
                  : key === 'mirror'
                    ? ['Sas', 'ScanEye']
                    : stations[key]
      const ready =
        playing &&
        (key === 'dream'
          ? readyDreams(g.state)
          : key === 'mirror'
            ? Number(!!g.state.mirror)
            : key === 'garden'
              ? pending()
              : key === 'gallery'
                ? Object.keys(g.state.breaches).length
                : key === 'wing'
                  ? orchids()
                  : key === 'depot' && parcels())
      return `<button data-act="travel:${key}" class="pin ${here === key ? 'current' : ''}" style="left:${x}%;top:${y}%" ${here === key ? 'aria-current="location"' : ''}>${icon(symbol)}${label}${ready ? '<b>+' + ready + '</b>' : ''}</button>`
    })
    .join('')
  return `<div class="floorplan"><img src="/demeure.webp" alt="">${pins}</div>
    ${playing ? `<div class="map-foot">${timeButton()}${btn('go:devices', icon('Cog') + ' Automates')}${btn('open:log', icon('Bell') + ' Registre')}</div>` : `<p class="map-note">${playingText}</p>`}`
}

export function gardenHud(focus) {
  const nearby = focus.startsWith('bed') ? Number(focus[3]) : -1
  const { plots: beds, credits } = g.state
  const index = nearby >= 0 ? nearby : beds.findIndex((p) => p?.ready)
  const prompt =
    index < 0
      ? 'Examiner les vasques'
      : (beds[index]?.ready ? 'Récolte prête' : 'Examiner') + ' · Vasque ' + plots[index]
  const buttons = beds
    .map((p, i) => {
      const label = p ? g.catalog.crops[p.kind].name : 'Vasque ' + plots[i]
      return btn(
        'bed:' + i,
        icon(p ? flora[p.kind][0] : 'Sprout') +
          `<span>${label}<small>${p ? progress(p) : 'Disponible'}</small></span>`,
        (i === nearby ? 'active ' : '') + (p?.ready ? 'ripe' : ''),
      )
    })
    .join('')
  const hints = settings.hints
    ? `<div class="garden-tip">${pending() ? 'Une récolte vous attend' : 'Trois vasques sous la verrière'}</div>`
    : ''
  return `<div class="upper"><div><div class="location">Serre des Veilles</div>${timeButton()}${alertButton()}${hints}</div>
    <div class="right"><span class="currency">${icon('Coins')} ${credits}</span>${mapButton()}${ib('photo', 'Camera', 'Photo sans interface')}${ib('open:pause', 'Menu', 'Pause')}</div></div>
    <div class="reticle"></div><div class="lower garden-nav">${btn('use', '<kbd>' + keyHint('KeyE') + '</kbd>' + prompt, 'prompt')}
    <nav>${btn('sanctuary', icon('House') + '<span>Sanctuaire</span>')}${buttons}${btn('open:clock', icon('Hourglass') + '<span>Attendre</span>')}</nav></div>`
}
export function preferredBed(focus) {
  const beds = g.state.plots
  const ready = beds.findIndex((p) => p?.ready)
  return focus.startsWith('bed') ? Number(focus[3]) : ready >= 0 ? ready : Math.max(0, beds.indexOf(null))
}

export function bed() {
  const index = g.form.bed
  const plot = g.state.plots[index]
  const crops = g.catalog.crops
  const tabs = g.state.plots
    .map((p, i) =>
      btn('bed:' + i, 'Vasque ' + plots[i] + (p?.ready ? ' ✦' : ''), i === index ? 'active' : ''),
    )
    .join('')
  const header = `<div class="tabs">${tabs}</div><div class="bed-header">${timeButton()}<span>${icon('Coins')} ${g.state.credits}</span></div>`
  if (!plot)
    return (
      header +
      `<h4>Choisir une essence</h4>
    <p>${g.state.equipped === 'hourglass' ? 'Le sablier accélère chaque nouvelle plantation.' : 'Les fleurs captent la lumière des astres. La récolte rejoint votre réserve.'}</p>
    <div class="flowers">${Object.entries(crops)
      .map(([id, c]) => {
        const [glyph, light] = flora[id]
        return btn(
          'sow:' + id,
          `${icon(glyph)}<span>${c.name}<small>${cap(g.byId[c.ingredient].name)} × ${c.quantity}</small><small>${light} · base ×2</small></span><b>${c.cost ? c.cost + ' ' + icon('Coins') : 'Libre'}</b>`,
          'cultivar ' + id,
          g.state.credits < c.cost,
        )
      })
      .join('')}</div>
    <small>Un lys de lune peut toujours être invoqué gratuitement.</small>`
    )
  const crop = crops[plot.kind]
  return (
    header +
    `<div class="bloom ${plot.kind}">${icon(flora[plot.kind][0])}<h4>${crop.name}</h4>
    <p>${escape(crop.description)}</p>${plot.boosted ? '<small>Croissance accélérée par le sablier</small>' : ''}<div class="row"><span>Floraison</span><b>${progress(plot)}</b></div>
    <progress max="1" value="${plot.growth}"></progress>
    <p>${cap(g.byId[crop.ingredient].name)} × ${crop.quantity}</p></div>` +
    (plot.ready
      ? btn('reap', icon('Sparkles') + 'Récolter', 'primary')
      : btn('tick:' + plot.remaining, icon('Hourglass') + 'Attendre · ' + plot.remaining + ' h', 'primary') +
        '<small>Le temps passera aussi pour les autres vasques et les créatures.</small>') +
    chip('close', 'Eye', 'Observer la serre')
  )
}

export function clock() {
  const { day, hour } = g.state.clock
  const [symbol, phase] = timeInfo(hour)
  const next = (target) => timeUntil(target, hour)
  const times = [1, 3, 6, 12]
  const wait = (n, title) => btn('tick:' + n, title + ' · +' + n + ' h', 'tool')
  return `<div class="timepiece"><div class="sundial" style="--angle:${(hour - 12) * 15}deg"><i></i>${icon(symbol)}<strong>${hourLabel(hour)}</strong><small>${phase} · Jour ${day}</small></div>
  ${forecast(g.state.clock, settings)}
  <div class="tabs">${times.map((n) => btn('tick:' + n, '+' + n + ' h')).join('')}</div>
  <div class="duo">${wait(next(6), 'Aube')}${wait(next(18), 'Soir')}</div>
  ${g.state.wing.growth !== null ? chip('go:wing', 'Sprout', 'Orchidée de verre · ' + (orchids() ? 'Prête' : g.state.wing.power ? 'Encore ' + (g.catalog.wing.hours - g.state.wing.growth) + ' h' : 'Courant coupé')) : ''}
  ${g.state.egg ? chip('nursery', 'Moon', g.state.egg.ready ? 'Éclosion prête' : 'Nurserie · Encore ' + g.state.egg.remaining + ' h') : ''}
  ${g.state.orders.map((o) => chip('shipment:' + o.id, 'Package', cap(g.byId[o.ingredient].name) + (o.ready ? ' · Livré' : ' · Dans ' + o.remaining + ' h'))).join('')}
  ${emergencies()}${settings.manualClock ? '<p>Horloge manuelle · Choisissez la durée à attendre. Vous pouvez réactiver le défilement dans les réglages.</p>' : ''}
  <p>Une heure correspond à un cycle. Le temps agit sur les essences, les résidents et les pannes.</p>
  ${g.state.plots.map((p, i) => (p ? `<div class="row"><span>${plots[i]} · ${g.catalog.crops[p.kind].name}</span><b>${p.ready ? 'Prête' : p.remaining + ' h restantes'}</b></div>` : '')).join('')}
  ${btn('close', 'Reprendre', 'primary')}</div>`
}

function deviceSettings(key, spec, unit, occupant, powered) {
  const threshold = unit.threshold ?? spec.defaultThreshold
  const label = key === 'backup' ? 'Délai de secours' : 'Seuil de déclenchement'
  const suffix = key === 'backup' ? 'h' : '%'
  const rules = {
    feeder: `Ration si la satiété descend sous ${threshold} %.`,
    cleaner: `Nettoyage dès ${threshold} % de contamination.`,
    backup: `Courant rétabli après ${threshold} h de panne.`,
  }
  let status = unit.enabled ? 'Actif' : 'En veille'
  if (unit.enabled && key !== 'backup' && !powered) status = 'Hors tension'
  let sensor = ''
  if (occupant && key === 'feeder') sensor = ` · Satiété ${occupant.satiety} %`
  if (occupant && key === 'cleaner') sensor = ` · Contamination ${occupant.contamination} %`
  const choices = spec.thresholds.map((value) => {
    const active = threshold === value
    const name = `${value} ${suffix}`
    const title = value === spec.defaultThreshold ? name + ' par défaut' : name
    return `<button data-act="threshold:${key}:${value}" class="${active ? 'active' : ''}"
      aria-pressed="${active}" aria-label="${title}" title="${title}">${name}</button>`
  })
  return `<p>${rules[key]}</p>
    <div class="tabs" role="group" aria-label="${label} · ${escape(spec.name)}">${choices.join('')}</div>
    <small>${status}${sensor} · ${unit.uses} intervention${unit.uses > 1 ? 's' : ''}</small>`
}

export function machines() {
  const { state: s, catalog: c, form: f } = g
  const room = f.room
  const occupant = s.entities[g.visibleIds.find((id) => s.entities[id].habitat === room)]
  return (
    field(
      'Cellule',
      'room',
      options(
        Object.keys(s.habitats).map((key) => [key, safeName(key)]),
        room,
      ),
    ) +
    `<div class="row"><span>${s.power[room] ? 'Sous tension' : 'Courant coupé'}</span><b>${icon('Coins')} ${s.credits}</b></div>
  <div class="machines">${Object.entries(c.devices)
    .map(([key, d]) => {
      const unit = s.devices[room]?.[key]
      const action = unit ? (unit.enabled ? 'Désactiver' : 'Activer') : 'Installer · ' + d.cost + ' crédits'
      return `<article><h4>${icon(devices[key])} ${d.name}</h4>
      ${unit ? deviceSettings(key, d, unit, occupant, s.power[room]) : `<p>${escape(d.description)}</p>`}
      ${btn((unit ? 'device:' : 'install:') + key, action, 'tool', !unit && s.credits < d.cost)}</article>`
    })
    .join(
      '',
    )}</div><div class="duo">${chip('rooms', 'Castle', 'Cellules')}${chip('open:log', 'Bell', 'Registre')}</div>`
  )
}
function safeName(key) {
  return key === 'physical' ? 'Enclos physique' : key === 'spectral' ? 'Chambre spectrale' : key
}

function alerts(detailed = false) {
  const { habitats, power, outages, entities, devices } = g.state
  const names = rooms(g.state)
  const warnings = Object.entries(g.state.breaches).map(([room, b]) => [
    b.phase === 'open' ? 1 : b.phase === 'isolated' ? 9 : 1 + b.remaining,
    'ward:' + names.indexOf(room),
    'Faille · ' + cell(room),
    detailed && b.phase === 'open'
      ? 'Isoler la faille'
      : detailed && b.phase === 'isolated'
        ? `Sceller · ${b.progress} / 3`
        : breachLabel(b),
  ])
  if (!g.state.wing.power && g.state.wing.growth !== null && !orchids())
    warnings.push([
      8,
      'go:wing',
      'Orchidée de verre',
      detailed ? 'Rétablir le courant' : 'Croissance suspendue',
    ])
  // Link by index in this snapshot. Custom room names can contain colons.
  Object.keys(habitats).forEach((room, i) => {
    if (power[room]) return
    const elapsed = outages[room] || 0
    const occupied = Object.values(entities).some((e) => e.habitat === room)
    const backup = devices[room]?.backup
    let status = detailed ? 'Rétablir le courant' : 'Cellule libre'
    if (backup?.enabled) {
      const delay = backup.threshold ?? g.catalog.devices.backup.defaultThreshold
      status = 'Relais dans ' + Math.max(1, delay - elapsed) + ' h'
    } else if (occupied) status = 'Évasion dans ' + Math.max(1, 3 - elapsed) + ' h'
    warnings.push([
      occupied ? 1 + Math.max(1, 3 - elapsed) : 7,
      'repair:' + i,
      'Panne · ' + cell(room),
      status,
    ])
  })
  for (const uid of g.visibleIds) {
    const e = entities[uid]
    const name = cap(e.name || g.byId[e.genome.family].name)
    if (e.escaped) warnings.push([0, 'rescue:' + uid, 'Évasion · ' + name, 'Reconfiner'])
    else if (e.habitat && e.contamination >= 60)
      warnings.push([5, 'rescue:' + uid, 'Contamination · ' + name, 'Nettoyer'])
  }
  return warnings.sort(([a], [b]) => a - b).map(([, ...warning]) => warning)
}
export function alertButton(detailed = false) {
  const warnings = alerts(detailed)
  if (!warnings.length) return ''
  const count = icon('Bell') + warnings.length + (warnings.length > 1 ? ' alertes' : ' alerte')
  if (!detailed) return btn('open:log', count, 'alarm')
  const [, title, hint] = warnings[0]
  return btn(
    'open:log',
    `<span>${count}</span><span>${title}<small>${hint}</small></span>`,
    'alarm alarm-detail',
  )
}
function emergencies() {
  return alerts()
    .map(([act, title, hint]) =>
      btn(act, `<span>${title}<small>${hint}</small></span>${icon('ChevronRight')}`, 'entry alarm'),
    )
    .join('')
}
export function ledger() {
  const entries = [...g.state.incidents].reverse()
  return `<div class="duo">${chip('go:devices', 'Cog', 'Automates')}${chip('go:garden', 'Sprout', 'Serre')}</div>
  ${emergencies()}${entries.length ? entries.map((e) => `<article class="event"><small>Cycle ${e.cycle}${e.habitat ? ' · ' + cell(e.habitat) : ''}</small><p>${escape(e.message)}</p></article>`).join('') : '<p>Le registre est vierge. Les récoltes, alertes et interventions y seront consignées.</p>'}`
}
