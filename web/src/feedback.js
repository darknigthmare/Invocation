import { game, settings } from './game.js'
import { playCue, stopCues, residentCaption, residentVoice, impact } from './sound.js'
import { cellSource } from './wards.js'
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
  inspectDesk: 'La mascotte sonde une cachette',
  foundMote: 'Tintement de luciole',

  pour: 'Le liquide coule dans le cercle',
  feed: 'La ration tombe dans la mangeoire',
  play: 'Le jouet rebondit',
  care: 'Brume de soin',
  clean: 'Jet de nettoyage',
  harvest: 'Récolte recueillie',
  rest: 'Le résident se repose',
  greet: 'Le résident vous répond',
  enclosed: 'Voix à travers la vitre',
  cracked: 'Voix à travers la brèche',
  knock: 'Le verre résonne',
  brace: 'Le cadre vibre',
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
  'vat-play',
  'vat-step',
  'vat-drag',
  'vat-return',
  'dynamo-call',
  'dynamo-turn',
  'dynamo-lift',
  'dynamo-fit',
  'dynamo-drop',
  'sky-call',
  'sky-stamp',
  'sky-undo',
  'sky-capture',
  'sky-seek',
  'sky-tick',
  'sky-pull',
  'line-lift',
  'line-send',
  'line-hang',
  'line-digit',
  'line-pull',
  'line-erase',
  'line-demo',
  'line-listen',
  'vat-siphon',
  'vat-control',
  'basket-search',
  'basket-begin',
  'basket-finish',
  'hear-resident',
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
  'ward-call',
  'ward-tap',
  'mark',
  'power',
  'chime-play',
  'rose-beat',
  'rose-cancel',
  'rose-spin',
  'rose-dose',
  'rose-stencil',
  'rose-align',
  'rose-finish',
  'rose-arm',
  'loom-pick',
  'loom-select',
  'loom-root',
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

// Never overwrite a spoken cue or a puzzle hint with weather.
export function weatherCaption(text) {
  if (!settings.captions || document.hidden) return
  const caption = document.querySelector('#audio-caption')
  if (!caption.hidden) return
  clearCaption()
  caption.textContent = text
  caption.hidden = false
  timeout = setTimeout(clearCaption, 2000)
}

// Captions are independent from Web Audio support, gesture unlock and mute.
export function cue(id, pan = 0, entity, reaction = id, origin) {
  if (document.hidden) return
  origin ??= cellSource(game, entity?.habitat)
  const answer = residentCaption(entity, reaction)
  if (answer) residentVoice(entity, reaction, origin)
  const caption = document.querySelector('#audio-caption')
  if (settings.captions && captions[id]) {
    clearCaption()
    caption.textContent = [captions[id], answer].filter(Boolean).join(' · ')
    caption.hidden = false
    timeout = setTimeout(clearCaption, 2100)
  }
  if (id === 'inspectDesk' || id === 'foundMote') return
  if (id === 'knock' || id === 'brace') impact(id === 'knock' ? 'pane' : 'wood', 0.54, origin)
  else playCue(id, undefined, pan, origin)
}

export function actionCue(action, args, result) {
  if (['feed', 'care', 'play', 'rest', 'transfer'].includes(action)) {
    const e = game.state.entities[args.uid]
    if (game.visibleIds.includes(args.uid)) cue(action, 0, e)
    if (action === 'transfer') impact('metal', 0.54)
  }
  if (action === 'offer') cue('greet', 0, game.state.entities[args.uid])
  if (action === 'clean' || action === 'harvest') cue(action)
  if (action === 'start_breach') {
    const id = game.visibleIds.find((id) => game.state.entities[id].habitat === args.habitat)
    cue('warning', 0, game.state.entities[id], 'alert')
  }
  if (action === 'isolate_breach') impact('metal', 0.48)
  if (action === 'press_symbol' && result === 'sealed') impact('seal', 0.64)
  if (action === 'tide_turn') impact('water', 0.43)
  if (action === 'open_order') impact('wood', 0.65)
  if (action === 'trade' && args.quantity) impact('metal', 0.25)
  if (action === 'set_power') cue(args.enabled ? 'powerOn' : 'powerOff')
  if (action === 'dream_hatch') cue('hatch', 0, game.entity)
  if (action === 'tide_cast' || action === 'distill') cue('hatch', 0, game.entity)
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
      const call = phase === 1 ? residentCaption(game.entity, 'apparition') : ''
      panel.querySelector('em').textContent = settings.captions
        ? [voices[family][phase], call].filter(Boolean).join(' · ')
        : ''
      panel.querySelectorAll('i').forEach((el, i) => {
        el.className = i === phase ? 'current' : i < phase ? 'complete' : ''
      })
      playCue(id, family)
      if (phase === 1) {
        residentVoice(game.entity, 'apparition', [0, 1.3, 0])
        impact('seal', frame.softened ? 0.27 : 0.62, [0, 0.16, 0])
      } else if (phase === 2) impact('stone', 0.29, [0, 0.15, 0])
    },
    () => {
      panel.hidden = true
      stopCues()
    },
    { readable: true },
  )
}
