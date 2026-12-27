import { summary } from './crossing.js'
import { islands, paths } from './bridges.js'
import { game, settings, read, keyHint } from './game.js'
import { btn, cap, icon, ib, escape } from './ui.js'

export const realms = {
  void: {
    title: 'Les Îles du Néant',
    theme: 'Vide astral',
    glyph: 'Orbit',
    story:
      'Les arches du vieux sanctuaire dérivent au-dessus du vide. Suivez les ponts jusqu’aux trois éclats de matière stellaire.',
  },
  inferno: {
    title: 'Les Forges écarlates',
    theme: 'Enfer organique',
    glyph: 'Flame',
    story:
      'Sous l’éclipse, le feu remonte entre les dalles. Les anciennes forges abritent encore un cœur magmatique.',
  },
  frost: {
    title: 'Le Givre éternel',
    theme: 'Glace spectrale',
    glyph: 'Snowflake',
    story:
      'Quand l’aurore s’étend sur les ruines, la lumière se fige. Récoltez ses fragments dans les hauteurs.',
  },
}
const roman = ['I', 'II', 'III']
const asset = (id) => cap(game.byId[id].name)
export function atlas(_, playing) {
  const current = game.theme
  const destination = realms[current]
  const progress = playing ? game.state.expeditions : {}
  const resume = !playing && read('auto')
  const cards = Object.entries(realms)
    .map(([id, r], i) =>
      btn(
        'realm:' + id,
        `<span class="landscape"></span><span class="serial">${roman[i]}</span><span class="world-name">${icon(r.glyph)}${r.title}</span>`,
        'destination ' + id + (current === id ? ' chosen' : ''),
      ),
    )
    .join('')
  return `<div class="atlas"><div class="realms">${cards}</div>
    <div class="lore ${current}"><small>${destination.theme}${progress[current] ? ' · ' + progress[current] + (progress[current] > 1 ? ' traversées complètes' : ' traversée complète') : ''}</small>
    <p>${destination.story}</p>
    <div class="spoils">${game.catalog.realms[current].map((id) => '<span>' + icon('Gem') + asset(id) + '</span>').join('')}</div>
    <div class="departure">
    <div>${icon('Coins')} +${playing ? game.state.expeditionBonus : Number(resume?.expeditionBonus) || game.catalog.expeditionBonus} crédits <small>au retour avec les trois éclats</small></div>
    ${btn('depart', icon('Telescope') + (resume ? 'Rejoindre la partie' : 'Franchir le seuil'), 'primary')}</div>
    ${btn('oaths', icon('Star') + 'Carrefour des feux · Deux ponts, un butin', 'vow-launch')}
    ${resume ? '<small>Reprise de la sauvegarde automatique. Une traversée en cours reprendra dans son propre monde.</small>' : ''}
    </div></div>`
}

export function expeditionHud(focus) {
  const { theme, collected } = game.state.expedition
  const { title } = realms[theme]
  const loot = game.catalog.realms[theme]
  const near = focus.startsWith('shard') ? Number(focus.slice(5)) : -1
  const { fork } = game.state.expedition
  const total = fork ? 1 : 3
  const complete = collected.length === total
  const action =
    fork && near === 0
      ? fork.side
        ? 'Reprendre l’énigme'
        : 'Choisir un serment'
      : near >= 0
        ? 'Recueillir · ' + asset(loot[near])
        : complete
          ? 'Rentrer au sanctuaire'
          : 'Suivre la piste'
  const petals = loot
    .map(
      (id, i) =>
        `<span class="discovery ${collected.includes(i) ? 'found' : ''}" title="${asset(id)}">${icon('Gem')}</span>`,
    )
    .join('')
  return `<div class="expedition ${theme}">
    <div class="upper"><div><div class="location">${title}</div><div class="finds">${fork ? icon(fork.side === 2 ? 'Star' : 'CircleDashed') + (fork.side === 2 ? 'Est' : fork.side === 1 ? 'Ouest' : 'Carrefour') : petals} ${collected.length} / ${total}</div></div>
    <div class="right">${ib('photo', 'Camera', 'Télécharger une photo PNG')}${ib('open:help', 'CircleHelp', 'Comment jouer')}${ib('open:pause', 'Menu', 'Pause')}</div></div>
    <div class="reticle"></div>
    ${
      settings.hints
        ? `<div class="map" aria-label="Plan de l’expédition"><svg viewBox="-13 -12 26 22">
      <path d="${paths.map((p) => `M${p.x} ${p.z}L${p.tx} ${p.tz}`).join(' ')}" fill="none" stroke="#cfb38a" stroke-width=".65"/>
      <circle cx="0" cy="7" r="1.3" stroke="#cfb38a" stroke-width=".3" fill="#121619"/>
      ${islands
        .slice(1)
        .map(
          ([x, z], i) =>
            `<path d="M0 -1.5L1.2 0L0 1.5L-1.2 0Z" fill="${collected.includes(i) || (fork?.side && fork.side !== i) ? '#777' : 'var(--hue)'}" transform="translate(${x} ${z})"/>`,
        )
        .join('')}
      <path id="pin" d="M0 -1.5L1 1L0 .65L-1 1Z" stroke="#19120d" stroke-width=".21" fill="white"/>
    </svg></div>`
        : ''
    }
    <div class="lower"><div class="trail"></div>
    ${btn('use', '<kbd>' + keyHint('KeyE') + '</kbd><span id="trail-label">' + action + '</span>', 'prompt')}
    <div class="exp-actions">${btn('return', icon('House') + ' Sanctuaire', 'tool')}${btn('bag', icon('Package') + ' Butin', 'tool')}</div></div>
    </div>`
}

export function cargo(returning) {
  if (game.state.expedition.fork) return summary()
  const { theme, collected } = game.state.expedition
  const full = collected.length === 3
  return `<div class="${theme}"><h4>${realms[theme].title}</h4>
    <div class="rows">${game.catalog.realms[theme].map((id, i) => `<div class="row"><span>${asset(id)}</span><b>${collected.includes(i) ? 'Acquis' : 'À trouver'}</b></div>`).join('')}</div>
    <p>${full ? `Expédition complète. La prime de ${game.state.expeditionBonus} crédits vous attend au retour.` : 'Vous garderez les ressources trouvées. Un retour anticipé met fin à la traversée sans prime.'}</p>
    ${returning || full ? btn('leave-rift', 'Rentrer au sanctuaire', 'primary') : ''}${btn('close', 'Continuer l’exploration', 'tool')}</div>`
}
export function readyCount() {
  return game.state.contracts.filter((c) => !c.claimed && c.progress >= c.target).length
}
export function contracts() {
  const { contracts, credits } = game.state
  const missions = [...contracts].sort(
    (a, b) =>
      Number(a.claimed) - Number(b.claimed) ||
      Number(b.progress >= b.target) - Number(a.progress >= a.target),
  )
  return `<div class="ledger"><div class="row"><span>${contracts.filter((c) => c.claimed).length} / ${contracts.length} primes reçues</span><b>${icon('Coins')} ${credits}</b></div>${missions
    .map((c) => {
      const ready = c.progress >= c.target
      const action = c.claimed
        ? icon('Check') + ' Reçue'
        : ready
          ? 'Encaisser · ' + c.reward
          : '+' + c.reward + ' crédits'
      return `<article class="${c.claimed ? 'signed' : ''}"><h4>${escape(c.title)}</h4><p>${escape(c.description)}</p><div class="row">
      <progress value="${c.progress}" max="${c.target}"></progress><small>${c.progress} / ${c.target}</small>
      ${btn('claim:' + c.id, action, ready && !c.claimed ? 'collect' : '', c.claimed || !ready)}</div></article>`
    })
    .join('')}</div>`
}
