import { game as g, read, keyHint } from './game.js'
import { rooms } from './wards.js'
import { btn, icon } from './ui.js'

const tasks = ['Sceller une faille', 'Nourrir un résident', 'Réclamer la prime de veilleur']
export function milestones() {
  const s = g.state
  if (s.scenario !== 'watch') return []
  return [s.sealed > 0, Object.values(s.entities).some((e) => e.meals > 0), s.claimed.includes('warden')]
}
export function shiftButton() {
  const flags = milestones()
  if (!flags.length) return ''
  return btn(
    'open:report',
    icon('ScrollText') +
      (flags.every(Boolean) ? 'Garde accomplie' : 'Ma garde · ' + flags.filter(Boolean).length + ' / 3'),
    'shift-link',
  )
}
function checklist(flags) {
  return `<ol class="shift-list">${tasks.map((task, i) => `<li class="${flags[i] ? 'done' : ''}"><b>${flags[i] ? icon('Check') : i + 1}</b>${task}</li>`).join('')}</ol>`
}
export function briefing() {
  return `<div class="brief-story"><div class="garde-art"><img src="/garde.webp" alt="Un diablotin, un fantôme et un cerbère dans la galerie"><small>Galerie des Veilleurs · 18 h</small></div>
    <p>« La cloche de la deuxième cellule sonne sans battant. La dernière fois, il a fallu trois heures pour que le verre cède. Commencez par le fantôme. »</p>
    <div class="signature">Sélène, veilleuse de jour</div>
    </div><div class="brief-steps">${checklist([])}
    <p>Trois résidents, 430 crédits et deux obsidiennes en réserve. Touchez la cellule II ou appuyez sur <kbd>${keyHint('KeyE')}</kbd>, puis choisissez « Isoler la faille ». Avec <kbd>O</kbd>, écoutez le fantôme au Salon des murmures. La partie continue après la garde.</p>
    ${read('auto') ? '<p class="overwrite">Commencer remplacera la sauvegarde automatique. Les emplacements manuels seront conservés.</p>' : ''}
    ${btn('watch', icon('Shield') + 'Prendre la garde', 'primary')}
    ${btn('close', 'Retour au menu', 'tool')}</div>`
}
export function report() {
  const flags = milestones()
  const s = g.state
  const breach = Object.keys(s.breaches)[0]
  const names = rooms(s)
  const resident = Object.values(s.entities).find((e) => e.habitat)
  const destination =
    !flags[0] && breach
      ? 'ward:' + names.indexOf(breach)
      : !flags[0] || !flags[1]
        ? resident
          ? 'ward:' + names.indexOf(resident.habitat)
          : 'go:habitat'
        : 'open:contracts'
  const done = flags.every(Boolean)
  const text = done
    ? '« La cloche s’est tue. Ce soir, j’ai laissé la clé du sanctuaire à votre nom. »'
    : !flags[0]
      ? 'Isolez la faille puis reproduisez les trois signes dans l’ordre. Le sceau fonctionne même sans électricité.'
      : !flags[1]
        ? 'Approchez-vous d’une cellule occupée et choisissez Nourrir.'
        : 'Dans les contrats, encaissez 40 crédits pour Veilleur des seuils.'
  return `<div class="garde-art"><img src="/garde.webp" alt=""><small>${done ? 'Relève assurée' : 'Ordre de mission'}</small></div>
    ${checklist(flags)}
    <p>${text}</p>
    ${done ? '<div class="signature">Sélène, veilleuse de jour</div><p>Votre partie continue. Vous pouvez explorer la demeure et garder vos résidents.</p>' : ''}
    ${done ? btn('close', 'Poursuivre la partie', 'primary') : btn(destination, destination === 'open:contracts' ? 'Voir les contrats' : destination === 'go:habitat' ? 'Ouvrir les habitats' : 'Rejoindre la cellule', 'primary')}
    ${btn('open:log', icon('Bell') + 'Registre de la demeure', 'tool')}`
}
