import { game, settings } from './game.js'
import { playCue, stopCues } from './sound.js'
import { ritualClock } from './ritual-clock.js'

const labels = ['Anticipation', 'Apparition', 'Stabilisation', 'Résidu']
const voices = {
  kawaii: ['Scintillement', 'Éclats de cristal', 'Tintement clair', 'Dernière étincelle'],
  chibi: ['Petit appel', 'Trois rebonds', 'Pépiement', 'Deux petits bonds'],
  joke: ['Sifflement', 'Chute et choc', 'Ressort qui vibre', 'Dernier choc'],
  infernal: ['Souffle et étincelles', 'Déferlement de flammes', 'La pierre résonne', 'Braises crépitantes'],
  spectral: ['Un murmure approche', 'Le voile se déchire', 'Écho suspendu', 'Le murmure s’éloigne'],
  cosmic: ['Bourdonnement grave', 'Onde profonde', 'Résonance céleste', 'L’onde se dissipe'],
  organic: ['Pulsation sourde', 'Les fibres craquent', 'Battements rapprochés', 'Un dernier souffle'],
  mechanical: ['Cliquetis croissant', 'Décharge électrique', 'Verrous engagés', 'Extinction du relais'],
}
const captions = {
  pour: 'Le liquide coule dans le cercle',
  feed: 'La ration tombe dans la mangeoire',
  play: 'Le jouet rebondit',
  care: 'Brume de soin',
  clean: 'Jet de nettoyage',
  harvest: 'Récolte recueillie',
  transfer: 'La porte de la cellule se referme',
  escape: 'Alarme d’évasion',
  warning: 'La faille gronde',
  hatch: 'La coquille se fend',
  reject: 'Signal de refus',
  turn: 'Déclic du mécanisme',
  seal: 'Le sceau se verrouille',
  powerOff: 'Arrêt du générateur',
  powerOn: 'Le générateur redémarre',
}

// These commands have their own feedback once the action has succeeded.
const specific = new Set([
  'invoke',
  'hatch',
  'hybrid',
  'restore',
  'threshold',
  'salon-power',
  'feed',
  'play',
  'care',
  'harvest',
  'move',
  'wash',
  'clean',
  'breach',
  'ward-wash',
  'ward-power',
  'ward-feed',
  'mark',
  'power',
  'dream-turn',
  'dream-hatch',
  'tide-turn',
  'dial',
  'forward',
  'reverse',
])
export function hasSpecificSound(command) {
  return specific.has(command.split(':')[0]) || (command === 'use' && !!game.held)
}

let timeout
export function clearCaption() {
  clearTimeout(timeout)
  document.querySelector('#audio-caption').hidden = true
}

// Captions are independent from Web Audio support, gesture unlock and mute.
export function cue(id, pan = 0) {
  if (document.hidden) return
  const caption = document.querySelector('#audio-caption')
  if (settings.captions && captions[id]) {
    clearCaption()
    caption.textContent = captions[id]
    caption.hidden = false
    timeout = setTimeout(clearCaption, 2100)
  }
  playCue(id, undefined, pan)
}

export function actionCue(action, args, result) {
  if (['feed', 'care', 'play', 'clean', 'harvest', 'transfer'].includes(action)) cue(action)
  if (action === 'start_breach') cue('warning')
  if (action === 'set_power') cue(args.enabled ? 'powerOn' : 'powerOff')
  if (action === 'dream_hatch') cue('hatch')
  if (action === 'dream_turn' || action === 'set_threshold') cue('turn')
  if (action === 'press_symbol') cue(result === 'wrong' ? 'reject' : result === 'sealed' ? 'seal' : 'turn')
}

export function manifestationClock() {
  const panel = document.querySelector('#rite')
  return ritualClock(
    (frame) => {
      const { phase, family, id } = frame
      clearCaption()
      panel.hidden = false
      panel.dataset.family = family
      panel.dataset.phase = id
      panel.querySelector('strong').textContent = labels[phase]
      panel.querySelector('small').textContent =
        game.name.charAt(0).toUpperCase() +
        game.name.slice(1) +
        ' · Stabilité ' +
        Math.round(100 * game.entity.genome.stability) +
        ' %'
      panel.querySelector('em').textContent = settings.captions ? voices[family][phase] : ''
      panel.querySelectorAll('i').forEach((el, i) => {
        el.className = i === phase ? 'current' : i < phase ? 'complete' : ''
      })
      playCue(id, family)
    },
    () => {
      panel.hidden = true
      stopCues()
    },
  )
}
