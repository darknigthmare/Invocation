import { game as g, read, keyHint } from './game.js'
import { willButton } from './bequest.js'
import { rooms } from './wards.js'
import { btn, icon } from './ui.js'

const tasks = ['Sceller une faille', 'Nourrir un résident', 'Réclamer la prime de veilleur']
export function milestones() {
  const s = g.state
  if (s.relief)
    return [(s.wing.scout.assists || 0) > 0, s.relief.pending.length === 0, s.claimed.includes('warden')]
  if (s.scenario !== 'watch') return []
  return [s.sealed > 0, Object.values(s.entities).some((e) => e.meals > 0), s.claimed.includes('warden')]
}
export function shiftButton() {
  if (g.state.journey) return willButton('shift-link', true)
  const flags = milestones()
  if (!flags.length) return ''
  return btn(
    'open:report',
    icon('ScrollText') +
      (flags.every(Boolean) ? 'Garde accomplie' : 'Ma garde · ' + flags.filter(Boolean).length + ' / 3'),
    'shift-link',
  )
}
function checklist(flags, relief) {
  const objectives = relief
    ? [
        'Faire intervenir Myr et Éclat ensemble',
        'Sceller les failles de départ · ' + (relief.count - relief.pending.length) + ' / ' + relief.count,
        tasks[2],
      ]
    : tasks
  return `<ol class="shift-list">${objectives.map((task, i) => `<li class="${flags[i] ? 'done' : ''}"><b>${flags[i] ? icon('Check') : i + 1}</b>${task}</li>`).join('')}</ol>`
}
export function briefing() {
  return `<div class="brief-story"><div class="garde-art"><img src="/garde.webp" alt="Un diablotin, un fantôme et un cerbère dans la galerie"><small>Galerie des Veilleurs · 18 h</small></div>
    <p>« La cloche de la deuxième cellule sonne sans battant. La dernière fois, il a fallu trois heures pour que le verre cède. Commencez par le fantôme. »</p>
    <div class="signature">Sélène, veilleuse de jour</div>
    </div><div class="brief-steps">${checklist([])}
    <p>Trois résidents, 430 crédits et deux obsidiennes en réserve. Touchez la cellule II ou appuyez sur <kbd>${keyHint('KeyE')}</kbd>, puis choisissez « Isoler la faille ». Avec <kbd>O</kbd>, écoutez le fantôme au Salon des murmures. La partie continue après la garde.</p>
    ${read('auto') ? '<p class="overwrite">Commencer remplacera la sauvegarde automatique. Les emplacements manuels seront conservés.</p>' : ''}
    ${btn('watch', icon('Shield') + 'Prendre la garde', 'primary')}
    ${btn('open:origins', icon('Feather') + 'Modes et récits · 11 départs', 'tool')}
    <details class="relief"><summary>Personnaliser une relève</summary>
      <p>« Deux cloches ont sonné ensemble. Je vous confie le prisme de Myr. Faites appel à son éclat avant que les vitres ne cèdent. »</p>
      <label>Failles au départ<select id="relief-count"><option value="2">Deux · garde jumelée</option><option value="3">Trois · grande veille</option></select></label>
      <label><input type="checkbox" id="relief-outage"> Panne dans la chambre spectrale</label>
      <label><input type="checkbox" id="relief-scarce"> Un seul cristal abyssal au lieu de trois</label>
      <p>Rejoignez l’aile de verre avec <kbd>${keyHint('KeyU')}</kbd>. Activez la ronde de Myr et son renfort Éclat. Avancez d’une heure, terminez les sceaux et réclamez la prime.</p>
      ${btn('relief', icon('Sparkles') + 'Commencer la relève', 'primary')}
    </details>
    ${btn('open:duplex', icon('Network') + 'Rejoindre un duo', 'tool')}
    ${btn('open:lab', icon('NotebookPen') + 'Carnet d’essais', 'tool')}
    ${btn('close', 'Retour au menu', 'tool')}</div>`
}
export function report() {
  const flags = milestones()
  const s = g.state
  const breach = s.relief?.pending[0] || Object.keys(s.breaches)[0]
  const names = rooms(s)
  const resident = Object.values(s.entities).find((e) => e.habitat)
  let destination =
    !flags[0] && breach
      ? 'ward:' + names.indexOf(breach)
      : !flags[0] || !flags[1]
        ? resident
          ? 'ward:' + names.indexOf(resident.habitat)
          : 'go:habitat'
        : 'open:contracts'
  const done = flags.every(Boolean)
  let text = done
    ? '« La cloche s’est tue. Ce soir, j’ai laissé la clé du sanctuaire à votre nom. »'
    : !flags[0]
      ? 'Isolez la faille puis reproduisez les trois signes dans l’ordre. Le sceau fonctionne même sans électricité.'
      : !flags[1]
        ? 'Approchez-vous d’une cellule occupée et choisissez Nourrir.'
        : 'Dans les contrats, encaissez 40 crédits pour Veilleur des seuils.'
  if (s.relief && !done) {
    if (!flags[0]) {
      const need = Math.max(0, 2 - s.patrolQueue.length)
      destination = need ? 'go:gallery' : 'go:wing'
      text = need
        ? 'Pour réveiller Éclat, il faut deux alertes simultanées. Refermez les brèches ouvertes puis déclenchez deux failles dans des cellules occupées et alimentées.'
        : 'Dans l’aile de verre, ouvrez Myr. Lancez sa ronde, activez Éclat en renfort avec un cristal abyssal en réserve et avancez d’une heure.'
    } else if (!flags[1]) {
      text =
        'Rejoignez chaque cellule de départ et composez son sceau. Vous pouvez rétablir le courant depuis la cellule.'
      destination = 'ward:' + names.indexOf(breach)
    } else destination = 'open:contracts'
  }
  return `<div class="garde-art"><img src="/garde.webp" alt=""><small>${done ? 'Relève assurée' : 'Ordre de mission'}</small></div>
    ${s.relief ? `<h3>La relève des Veilleurs</h3><p>${s.relief.count} failles · ${s.relief.outage ? 'Panne initiale' : 'Toutes les cellules alimentées au départ'} · ${s.relief.scarce ? 'Réserve réduite' : 'Réserve normale'}</p>` : ''}
    ${checklist(flags, s.relief)}
    <p>${text}</p>
    ${done ? '<div class="signature">Sélène, veilleuse de jour</div><p>Votre partie continue. Vous pouvez explorer la demeure et garder vos résidents.</p>' : ''}
    ${done ? btn('close', 'Poursuivre la partie', 'primary') : btn(destination, destination === 'go:wing' ? 'Rejoindre Myr' : destination === 'go:gallery' ? 'Ouvrir la galerie' : destination === 'open:contracts' ? 'Voir les contrats' : destination === 'go:habitat' ? 'Ouvrir les habitats' : 'Rejoindre la cellule', 'primary')}
    ${btn('open:log', icon('Bell') + 'Registre de la demeure', 'tool')}`
}
