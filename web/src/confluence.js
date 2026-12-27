import './confluence.css'
import { game as g, settings } from './game.js'
import { encounter, invite, demonstration } from './encounter.js'
import { btn, ib, cap, icon } from './ui.js'
import { sound, residentVoice, residentCaption } from './sound.js'

const phases = ['Les deux rives', 'Les salutations', 'Le passage', 'Le retour']
const gestures = ['bow', 'space']
const names = ['Saluer', 'S’écarter']
const buttons = ['Appeler le banc', 'Répondre au duo', 'Traverser', 'Nouvelle rencontre']
const call = (key, text, glyph, selected = false, disabled = false) => {
  const button = btn('walk-' + key, icon(glyph) + text, selected ? 'walk-lit' : '', disabled)
  return key.startsWith('choose:')
    ? button.replace('<button ', '<button aria-pressed="' + selected + '" ')
    : button
}

function member(row, i, walk) {
  const { signal, reply, helped, entity: e } = row
  const name = cap(e.name || g.byId[e.genome.family].name)
  const choice = walk.gestures[i]
  const note =
    walk.stop === 1
      ? signal === 'space'
        ? 'Prend ses distances'
        : 'S’incline vers vous'
      : walk.stop === 0
        ? e.anatomy.scale_percent + ' % · ' + (e.genome.rig === 'quadruped' ? 'Quadrupède' : 'Bipède')
        : reply
          ? 'Salut reçu'
          : 'Reste en retrait'
  const next = walk.members.length && Object.keys(g.state.walkers).length > 2 && !walk.stop
  const response = walk.stop >= 2
  return `<div class="walk-member">
    <div class="walk-name">
       <span>${i ? 'II' : 'I'}</span><b>${name}</b>
       ${next ? ib('walk-cycle:' + i, 'ChevronRight', 'Choisir un autre résident · ' + (i + 1)) : ''}
    </div>
    <div class="walk-signal ${response && reply ? 'walk-match' : ''}">${response ? icon(reply ? 'Heart' : 'Moon') : ''}${note}</div>
    ${
      walk.stop === 1
        ? `<div class="walk-row">${gestures.map((sign, k) => call('choose:' + i + k, names[k], k ? 'Footprints' : 'Smile', choice === sign)).join('')}</div>`
        : response && row.uid
          ? `<small>Accords · ${helped}</small>`
          : ''
    }
 </div>`
}
export function confluenceHud() {
  const walk = g.form.walk
  const { rows, rest, preview, visits } = encounter(g.state, walk)
  const { stop, side } = walk
  const ready = walk.gestures.every(Boolean)
  const heading = preview ? 'Répétition · Sans effet sur la partie' : 'Rencontres · ' + visits
  const pause = rest > 0 && stop < 2
  const note = pause
    ? 'Repos · encore ' + rest + ' h'
    : stop === 0
      ? preview
        ? 'Deux échos de la galerie'
        : 'Chacun arrive de sa rive'
      : stop === 1
        ? 'Un geste pour chacun'
        : stop === 2
          ? rows.every((x) => x.reply)
            ? 'Les deux se répondent'
            : 'Le banc s’écarte'
          : preview
            ? 'Fin de la répétition'
            : 'Repos · ' + rest + ' h'
  const rehearsal = preview && Object.keys(g.state.walkers).length >= 2
  const visual = walk.overhead ? 'Aperture' : 'Eye'
  return `<div class="walk-screen" data-stop="${stop}">
     <div class="walk-top">
       <div class="walk-row">${ib('walk-leave', 'ArrowLeft', 'Revenir à la galerie')}${ib('open:saves', 'Save', 'Sauvegardes')}</div>
       <div class="walk-title"><small>${heading}</small><div class="location">La Confluence</div>
       <span role="status" class="walk-voice">${settings.captions && stop === 1 && g.form.walkVoice ? g.form.walkVoice : ''}</span></div>
       <div class="walk-row">${ib('walk-angle', visual, 'Changer de point de vue')}${ib('photo', 'Camera', 'Photographier')}${ib('open:pause', 'Menu', 'Pause')}</div>
     </div>
     <div class="walk-rail">
       ${member(rows[0], 0, walk)}
       <div class="walk-mid" aria-live="polite">
         <small>${phases[stop]} · ${stop + 1} / 4</small>
         <div>${note}</div>
         <div class="walk-row">
         ${!stop && !pause ? ib('walk-side', side === 1 ? 'Sun' : 'Moon', side === 1 ? 'Passer côté lune' : 'Passer côté soleil') : ''}
         ${pause ? call('practice', 'Répéter', 'Footprints', true) : call('next', buttons[stop], stop === 3 ? 'RotateCcw' : stop === 1 ? 'Heart' : 'ArrowRight', true, stop === 1 && !ready)}
         ${!stop && !pause && demonstration(g.state) && (rehearsal || !preview) ? ib('walk-practice', preview ? 'Users' : 'Drama', preview ? 'Choisir les résidents' : 'Répéter avec deux échos') : ''}
         </div>
       </div>
       ${member(rows[1], 1, walk)}
     </div>
  </div>`
}

export async function confluenceAction(key, id, { scene, act, updateHUD }) {
  const { form: f, state } = g
  const w = f.walk
  f.walkVoice = null
  if (key === 'walk-enter') f.walk = invite(state)
  else if (!w) return
  else if (key === 'walk-leave') f.walk = null
  else if (key === 'walk-angle') w.overhead = !w.overhead
  else if (key === 'walk-practice') f.walk = invite(state, !!w.members.length)
  else if (key === 'walk-side' && !w.stop) w.side *= -1
  else if (key === 'walk-cycle' && !w.stop && w.members.length) {
    const i = Number(id)
    const roster = Object.keys(state.walkers).filter((uid) => uid !== w.members[1 - i])
    w.members[i] = roster[(roster.indexOf(w.members[i]) + 1) % roster.length]
  } else if (key === 'walk-choose' && w.stop === 1 && /^[01][01]$/.test(id)) {
    const i = Number(id[0])
    const { entity } = encounter(state, w).rows[i]
    w.gestures[i] = gestures[Number(id[1])]
    const reaction = id[1] === '0' ? 'greet' : 'rest'
    residentVoice(entity, reaction, [i ? 1.8 : -1.8, 1.4, 0])
    if (settings.captions) f.walkVoice = residentCaption(entity, reaction)
  } else if (key === 'walk-next') {
    const { preview, rest } = encounter(state, w)
    if (w.stop < 2 && rest) return
    const stop = w.stop
    if (stop === 1) {
      if (!w.gestures.every(Boolean)) return
      if (!preview) await act('meet', { members: w.members, gestures: w.gestures, cycle: state.cycles })
    }
    if (stop === 3) f.walk = invite(g.state)
    else w.stop = stop + 1
    sound(w.stop === 2 ? 'gem' : 'bridge')
  } else return
  scene.showCreature()
  g.record('auto')
  updateHUD()
}
