// The same hour has the same weather everywhere in the house, including
// after a transfer to another browser. This never touches simulation RNG.
export const weatherNames = {
  house: 'Selon la direction artistique',
  live: 'Variable au fil des heures',
  clear: 'Ciel dégagé',
  mist: 'Brume',
  rain: 'Pluie',
  storm: 'Orage',
  snow: 'Neige',
  off: 'Désactivée',
}
const air = {
  off: [0, 0, 0, 0, 0, 0],
  clear: [0.19, 0, 0, 0.07, 0.07, 0.18],
  mist: [0.67, 0, 0, 0.96, 0.58, 0.12],
  rain: [0.82, 0.81, 0, 0.51, 0.95, 0.53],
  storm: [0.97, 1, 0, 0.65, 1, 0.97],
  snow: [0.87, 0, 0.86, 0.54, 0.42, 0.45],
}
const fronts = [
  'mist',
  'clear',
  'rain',
  'storm',
  'rain',
  'mist',
  'clear',
  'snow',
  'snow',
  'mist',
  'rain',
  'clear',
  'rain',
  'storm',
  'mist',
  'mist',
  'clear',
  'rain',
  'mist',
  'snow',
  'clear',
  'storm',
  'rain',
]
const { min, max, sin, cos, PI } = Math
function regime(options) {
  const k = options.weather
  if ((k !== 'house' && Object.hasOwn(air, k)) || k === 'live') return k
  return options.artDirection === 'abyss' ? 'live' : 'off'
}
export function outdoors(options) {
  return regime(options) !== 'off'
}
export function weather(clock, settings) {
  const { hour = 18, day = 1, daylight = 0.5 } = clock || {}
  const age = 24 * (day - 1) + hour
  const sky = regime(settings)
  const block = Math.floor(age / 5)
  const a = sky === 'live' ? fronts[block % fronts.length] : sky
  const b = sky === 'live' ? fronts[(block + 1) % fronts.length] : sky
  const f = max(0, ((age % 5) - 2) / 3)
  const weight = f * f * (3 - 2 * f)
  const [cloud, rain, snow, mist, wet, wind] = air[a].map((p, i) => p + (air[b][i] - p) * weight)
  const angle = ((hour - 6) * PI) / 12
  const altitude = sin(angle)
  const light = min(1, max(0, (altitude + 0.27) / 0.6))
  const low = Math.exp(-((altitude / 0.29) ** 2))
  const id = weight > 0.5 ? b : a
  return {
    id,
    label: weatherNames[id],
    day,
    hour,
    daylight,
    age,
    low,
    light,
    azimuth: cos(angle),
    altitude,
    cloud,
    rain,
    snow,
    mist,
    wet,
    wind,
  }
}
export function forecast(clock, settings) {
  const current = weather(clock, settings)
  if (current.id === 'off') return ''
  const hour = (current.hour + 5) % 24
  const next = weather({ hour, day: current.day + Number(hour < current.hour) }, settings)
  return `<p class="weather-bulletin"><span>Dehors <b>${current.label}</b></span>${regime(settings) === 'live' ? `<span>Vers ${String(hour).padStart(2, '0')} h <b>${next.label}</b></span>` : ''}</p>`
}
export function chooseDirection(settings) {
  const active = settings.artDirection === 'abyss'
  const button = (key, title, mood, pressed) =>
    `<button data-act="look:${key}" class="art-option" aria-pressed="${pressed}"><strong>${title}</strong><span>${mood}</span></button>`
  return `<h3 class="pref-group">Direction artistique</h3>
    <div class="art-looks" role="group" aria-label="Direction artistique">
    ${button('legacy', 'Lueurs', 'Douce et colorée', !active)}
    ${button('abyss', 'Abîme', 'Sombre et réaliste', active)}</div>
    <p class="art-detail">${active ? 'Pierre humide, métal oxydé et lumière des bougies.' : 'Vitraux lumineux et couleurs de la version originale.'} Vous pouvez changer de style à tout moment.</p>`
}

// One broad brightening followed by a distant roll. Camera freezes,
// reduced motion and reduced flashes receive no light transient.
export function distantStorm(air, seconds, options) {
  if (air?.id !== 'storm' || !options.motion || options.freeze) return null
  const cycle = Math.floor(seconds / 25.6)
  const offset = seconds - cycle * 25.6 - 6.64 - 3.13 * Math.sin(cycle * 73.31)
  return {
    illumination: options.softFlashes ? 0 : Math.exp(-((offset / 0.52) ** 2)) * 0.29 * air.rain,
    roll: offset >= 1.36 && offset < 1.83 ? cycle : -1,
  }
}
