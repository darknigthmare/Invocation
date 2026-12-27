import { $, btn, cap, escape, icon, options } from './ui.js'
import { game as g } from './game.js'

export function template() {
  return `<section class="line-grid">
    <div class="line-left">
      <div id="line-frame" aria-hidden="true">
        <div id="line-marks"></div>
        <span id="line-turn" hidden></span>
      </div>
      ${btn('photo', icon('Camera'), 'square line-photo', false, 'Photographier le standard · F8')}
      <output id="line-caption" aria-live="polite"></output>
    </div>
    <div class="line-right">
      <div class="line-tabs" aria-label="Registres du standard"></div>
      <section id="line-desk" tabindex="-1"></section>
      <div id="line-foot"></div>
    </div>
  </section>`
}
const button = (id, label, disabled = false) => btn('line-' + id, label, '', disabled)
const row = (text, value) => `<div class="line-meta"><span>${text}</span><b>${value}</b></div>`
const box = (id, name, list, chosen) =>
  `<label class="line-label">${name}<select id="line-${id}">${options(list, chosen)}</select></label>`
const title = (n) => `<h3>${n}</h3>`
const prose = (n) => `<p>${n}</p>`
function strip(call) {
  const flags = call.slip
    .map(
      ({ digit, label }) =>
        `<span class="${label === 'Grève' ? 'line-strike' : ''}"><b>${digit}</b><small>${escape(label)}</small></span>`,
    )
    .join('')
  return `<div class="line-strip" data-size="${call.slip.length}" role="group" aria-label="Le billet">${flags}</div>`
}
const hangup = (held = false) => button('hang', held ? 'Libérer la ligne' : 'Raccrocher')

export function sheet({ tab, family, chapter, roster, receipt, confirm, matches }) {
  const state = g.state.exchange
  const { guests, cases, bonus, rates, period } = g.catalog.telephone
  const { line, keepsakes, trophies } = state
  const item = guests[family]
  const voice = cap(g.byId[family].name)
  const pending = line || state.held
  const people = roster.map((f) => [f, g.byId[f].name])
  const caller = box('caller', 'Correspondant', people, family)
  const subjects = box(
    'chapter',
    'Incident',
    cases.map((c, i) => [i, c.title]),
    chapter,
  )
  const selected = cases[chapter]
  const know = Object.hasOwn(keepsakes, family)
  const keys = ['Appels', 'Objets', 'Fréquence']
  $('.line-tabs').innerHTML = keys
    .map((label, i) => `<button data-act="line-tab:${i}" aria-pressed="${i === tab}">${label}</button>`)
    .join('')
  let description,
    primary,
    second,
    disabled = false
  if (tab === 2) {
    description =
      row('Horloge de la demeure', state.rate + ' %') +
      title('Fréquence des appels') +
      `<div class="line-rates">${rates.map((k) => `<button data-act="line-rate:${k}" aria-pressed="${k === state.rate}">${k} %</button>`).join('')}</div>` +
      prose(
        `Une occasion toutes les ${period} h de jeu quand la ligne est libre et le pack visible. À fréquence constante, ${state.rate} appels sur 100 occasions.`,
      ) +
      prose(
        'À 0 %, les appels entrants sont suspendus. Une communication en cours sera conservée. Les essais libres restent disponibles quand la ligne est libre.',
      ) +
      row('Occasions', state.slots) +
      row('Appels reçus', state.calls) +
      row('Incidents résolus', trophies.length + ' / ' + cases.length)
    primary = ['tab:0', 'Revenir aux appels']
  } else if (tab === 1) {
    const charged = keepsakes[family]
    const balance = g.state.inventory['MIN-001'] ?? 0
    description =
      row('Objets retrouvés', Object.keys(keepsakes).length + ' / ' + roster.length) +
      title(escape(item.item)) +
      caller +
      `<div class="line-collection" aria-label="Objets et correspondants">${roster
        .map((f, i) => {
          const obtained = Object.hasOwn(keepsakes, f)
          const tag = keepsakes[f] ? 'Invité' : obtained ? 'Disponible' : 'À retrouver'
          const text = escape(guests[f].item + ' · ' + tag)
          return `<button data-act="line-page:${f}" title="${text}" aria-label="${text}" class="${obtained ? 'found' : ''}" aria-pressed="${family === f}">${String(i + 1).padStart(2, '0')}${obtained ? icon(keepsakes[f] ? 'Check' : 'Sparkles') : ''}</button>`
        })
        .join('')}</div>` +
      prose(
        charged
          ? 'Votre correspondant est déjà venu dans la demeure. Le souvenir est conservé dans ce registre.'
          : know
            ? 'Une invitation unique, contre une obsidienne spectrale. Le correspondant rejoint la demeure avec 60 points de confiance.'
            : `Aidez ce correspondant au cours d’un véritable appel pour retrouver cet objet.`,
      ) +
      row('Obsidienne spectrale', balance + ' en réserve')
    primary =
      know && !charged
        ? ['invite', confirm ? 'Confirmer · 1 obsidienne' : 'Inviter dans la demeure']
        : ['tab:0', 'Revenir aux appels']
    disabled = know && !charged && !balance
  } else if (receipt) {
    description =
      row(receipt.demo ? 'Essai terminé' : 'Communication établie', receipt.digits) +
      title(voice) +
      `<blockquote>${escape(selected.answer)}</blockquote>` +
      (receipt.demo
        ? prose('Aucun objet ni crédit en essai libre.')
        : row('Crédits', receipt.bonus ? '+' + receipt.bonus : 'Déjà reçus') +
          row('Objet', receipt.token ? escape(item.item) : 'Déjà retrouvé')) +
      row('Incidents résolus', trophies.length + ' / ' + cases.length)
    primary = receipt.token ? ['tab:1', 'Voir l’objet'] : ['again', 'Nouvel essai']
    if (receipt.token) second = button('again', 'Terminer')
  } else if (state.held) {
    description =
      row('Ligne en attente', 'Suspendue') +
      title('Communication conservée') +
      prose(
        state.rate
          ? 'Une fiche a été masquée. Rétablissez-la dans les packs pour poursuivre cet appel.'
          : 'Les appels ont été suspendus. Choisissez une fréquence positive pour reprendre la communication.',
      ) +
      prose(
        confirm
          ? 'Le numéro en cours sera perdu.'
          : 'Vous pouvez raccrocher sans perdre les objets déjà obtenus.',
      )
    primary = confirm
      ? ['hang', 'Confirmer la coupure']
      : state.rate
        ? ['packs', 'Ouvrir les packs']
        : ['tab:2', 'Choisir la fréquence']
    second = confirm ? button('cancel', 'Annuler') : hangup(true)
  } else if (!pending) {
    description =
      row('Ligne libre', state.rate + ' %') +
      title('Salle des essais') +
      prose(
        `Un essai libre permet d’apprendre le cadran. Un vrai appel rapporte un objet par correspondant et ${bonus} crédits par incident résolu pour la première fois.`,
      ) +
      caller +
      subjects +
      row('Incidents résolus', trophies.length + ' / ' + cases.length) +
      prose(
        'La ligne reçoit les appels en cours de jeu. Repérez le téléphone dans le hall ou ouvrez le menu Pause.',
      )
    primary = ['demo', 'Lancer un essai libre']
  } else if (confirm) {
    description =
      row('Correspondant', voice) +
      title('Libérer la ligne') +
      prose(
        'Le numéro en cours sera perdu et le prochain appel sera différent. Vos objets et vos crédits sont conservés.',
      )
    primary = ['hang', 'Confirmer la coupure']
    second = button('cancel', 'Annuler')
  } else if (!line.up) {
    description =
      row(line.demo ? 'Essai libre' : 'Appel entrant', line.demo ? 'Sans gain' : 'Cycle ' + line.when) +
      title(voice) +
      `<div class="line-ring">${icon('PhoneCall')}<strong>Double sonnerie</strong></div>` +
      prose(
        'Touchez le combiné ou utilisez la touche E pour décrocher. Son message et ses indices s’affichent à l’écrit.',
      ) +
      row('Ligne', line.demo ? 'Essai' : state.calls) +
      row('Fréquence', state.rate + ' %')
    primary = ['lift', 'Décrocher']
    second = hangup()
  } else {
    const code = line.digits
    const input = Array.from({ length: 3 }, (_, i) => code[i] ?? '–').join(' ')
    const miss =
      matches === null
        ? ''
        : `<p class="line-error" role="status">Poste introuvable. ${matches} chiffre${matches !== 1 ? 's' : ''} bien placé${matches !== 1 ? 's' : ''} sur 3.</p>`
    description =
      row(line.demo ? 'Essai libre' : 'En ligne', voice) +
      title(escape(selected.title)) +
      `<blockquote>${escape(selected.quote)}</blockquote>` +
      strip(line) +
      prose(escape(selected.clue)) +
      miss +
      `<div class="line-number"><strong role="status" aria-label="Numéro composé">${input}</strong>${button('erase', 'Effacer', !code)}</div>
       <div class="line-keypad" aria-label="Clavier de secours">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 0].map((n) => button('digit:' + n, n, code.length === 3)).join('')}</div>` +
      `<div class="line-extra">${button('listen', icon('Volume2') + 'Réécouter')}${hangup()}</div>`
    primary = ['send', 'Relier les postes']
    disabled = code.length !== 3
  }
  $('#line-desk').innerHTML = description
  $('#line-foot').innerHTML = (second || '') + btn('line-' + primary[0], primary[1], 'primary', disabled)
}
