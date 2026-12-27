import { buttons, commands, keyLabel, physical } from './controls.js'
import { btn, icon, options } from './ui.js'

export const sizes = [
  ['100', 'Standard'],
  ['115', 'Grand · 115 %'],
  ['130', 'Très grand · 130 %'],
]

export function applyReading(settings) {
  const scale = sizes.find(([value]) => value === String(settings.textSize))?.[0] || '100'
  document.body.classList.toggle('contrast', !!settings.contrast)
  document.body.classList.toggle('large-text', scale !== '100')
  document.body.style.setProperty('--reading', String(Number(scale) / 100))
}
const movement = { KeyW: 'Avancer', KeyA: 'Gauche', KeyS: 'Reculer', KeyD: 'Droite' }
export function walkKeys(bindings) {
  const codes = Object.keys(movement)
  return codes.every((code) => bindings.key[code] === code)
    ? 'ZQSD / WASD'
    : codes.map((code) => keyLabel(bindings.key[code])).join(' ')
}

export function controlsPanel(settings) {
  const actions = [['', 'Aucune'], ...Object.entries(commands)]
  const pad = Object.entries(buttons.pad),
    mouse = Object.entries(buttons.mouse)
  const keys = physical.map((code) => [code, keyLabel(code)])
  function group(device, title, rows, choices, description) {
    return `<fieldset class="mapping"><legend>${title}</legend><p>${description}</p>${rows
      .map(
        ([key, label]) =>
          `<label>${label}<select data-bind="${device}:${key}">${options(choices, settings.bindings[device][key])}</select></label>`,
      )
      .join('')}</fieldset>`
  }
  return `<div class="bindings">
    <button class="preference" data-act="toggle:toggleSprint" aria-pressed="${settings.toggleSprint}">
      ${icon('Footprints')}Course par bascule<i aria-hidden="true"></i>
    </button>
    <p>${settings.toggleSprint ? 'Appuyez une fois pour courir, puis à nouveau pour marcher.' : 'Maintenez la commande de course pour accélérer.'}</p>
    ${group('mouse', 'Souris', mouse, actions, 'Ces boutons agissent dans la vue 3D. Le clic gauche reste dédié au regard et aux gestes précis.')}
    ${group('pad', 'Manette', pad, actions, 'Sticks gauche et droit pour marcher et regarder. Croix haut et bas pour naviguer, gauche et droite pour régler. A valide, B revient et Menu ouvre la pause. Utilisez une manette standard.')}
    ${group('key', 'Clavier', Object.entries({ ...movement, ...commands }), keys, 'Touches physiques du clavier QWERTY. Deux raccourcis échangent leur place si la touche est déjà utilisée. Les gestes propres aux ateliers restent prioritaires.')}
    ${btn('reset-bindings', icon('RotateCcw') + 'Commandes par défaut', 'tool')}
    ${btn('open:settings', 'Retour aux paramètres', 'primary')}
  </div>`
}
