import './gantry.css'
import { game as g, keyHint } from './game.js'
import { ib, btn, icon, escape } from './ui.js'
import { sound } from './sound.js'
import { wingAction } from './wing.js'
import { cargoMass } from './gantry-floor.js'

const labels = { gate: 'Sas', dome: 'Vivarium', lab: 'Verrière', store: 'Réserve' }
const hint = (code) => '<kbd>' + escape(keyHint(code)) + '</kbd>'
function main(view) {
  const { room, goal, near, grounded, carrying, settled, guided } = view
  const w = g.state.wing
  if (guided) return ['guide', 'Arrêter']
  if (near) return ['lift', 'Reprendre']
  if (room !== goal || grounded || !settled) return ['guide', 'Suivre la balise']
  if (!w.power) return ['power', 'Rétablir le courant']
  if (carrying) return ['unpack', 'Déballer']
  if (room === 'store') return ['seed', 'Prendre la graine']
  if (w.seed) return ['plant', 'Planter']
  if (w.growth === g.catalog.wing.hours) return ['harvest', 'Récolter']
  return ['wait', 'Attendre la floraison']
}
export function gantryHud(stage) {
  if (!stage) return ''
  const view = stage.snapshot()
  const { room, goal, near, grounded, carrying, catching } = view
  const { wing: w, cargo, orders } = g.state
  const [action, title] = main(view)
  const badge = grounded ? 'Caisse · ' + labels[goal] : labels[goal]
  const parcels = orders.filter((row) => cargo?.includes(row.id))
  const mass = cargoMass(parcels).toFixed(1).replace('.', ',')
  const details = cargo
    ? cargo.length + ' lots · ' + mass + ' kg'
    : w.seed
      ? 'Graine en main'
      : w.growth != null
        ? 'Orchidée · ' + w.growth + ' h'
        : 'Aile de verre'
  const controls = carrying
    ? btn('gantry-place', hint('KeyG') + 'Poser') + btn('gantry-throw', hint('KeyR') + 'Lancer')
    : near
      ? btn('gantry-turn', hint('KeyR') + 'Tourner')
      : ''
  const power =
    w.power && room === 'gate' && view.settled ? ib('gantry-power', 'Zap', 'Couper le courant') : ''
  return `<section class="gantry" data-room="${room}">
    <div class="gantry-mark"><div>${labels[room]}</div><span>${details}</span>
    ${!w.power ? '<small>Courant coupé</small>' : ''}</div>
    <div class="gantry-dial" style="--course:${-view.bearing}rad"><i></i>${badge}<span id="gantry-range">${view.distance.toFixed(1).replace('.', ',')} m</span></div>
    <div class="gantry-tools">${power}${ib('go:wing', 'Map', 'Maquette de l’aile')}${ib('photo', 'Camera', 'Photo sans interface')}${ib('open:pause', 'Menu', 'Pause')}</div>
    <div class="gantry-dot"></div>
    <div class="gantry-footer">
      <div class="gantry-tools">${ib('go:depot', 'Package', 'Comptoir')}${ib('sanctuary', 'House', 'Revenir au sanctuaire')}</div>
      <div class="gantry-actions">${catching ? '<span role="status">Caisse en mouvement</span>' : controls + btn('gantry-' + action, hint('KeyE') + title, 'gantry-main')}</div>
    </div>
  </section>`
}
export function gantryKey(code, stage) {
  if (!stage) return ''
  const v = stage.snapshot()
  if (v.catching) return ''
  if (code === 'KeyG') return v.carrying ? 'gantry-place' : ''
  if (code === 'KeyR') return v.carrying ? 'gantry-throw' : v.near ? 'gantry-turn' : ''
  return code === 'KeyE' ? 'gantry-' + main(v)[0] : ''
}

export async function gantryAction(key, id, ctx) {
  const { scene, act, updateHUD, open } = ctx
  const stage = scene.gantry
  if (!stage) return
  const v = stage.snapshot()
  const ids = g.state.cargo
  if (key === 'gantry-pass' && stage.passing === id) {
    return act('wing_walk', { room: id })
  }
  if (v.catching) return
  if (key === 'gantry-guide') {
    stage.follow()
    return updateHUD()
  }
  if (key === 'gantry-wait') return open('clock')
  if ((key === 'gantry-place' || key === 'gantry-throw') && v.carrying) {
    const pose = stage.drop(key === 'gantry-throw')
    try {
      await act('place_orders', { ids, pose }, 'Caisse posée · Approchez pour la reprendre')
    } catch (error) {
      stage.recover()
      throw error
    }
    return
  }
  if (key === 'gantry-turn' && v.near) {
    stage.rotate()
    try {
      await act('turn_orders', { ids, previous: g.state.crate.turn, ...stage.position() })
    } catch (error) {
      stage.recover()
      throw error
    }
    return
  }
  if (key === 'gantry-lift' && v.near) {
    await act('lift_orders', { ids, ...stage.position() })
    stage.lift()
    sound('latch')
    return
  }
  if (!v.settled) return
  if (key === 'gantry-power' && v.room === 'gate') return wingAction('wing-power', '', ctx)
  if (key === 'gantry-' + main(v)[0]) {
    const name = key.slice(7)
    if (!['unpack', 'seed', 'plant', 'harvest'].includes(name)) return
    await wingAction('wing-' + name, '', ctx)
    if (name === 'unpack') stage.present()
  }
}
