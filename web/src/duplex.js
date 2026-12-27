import './duplex.css'
import { createRelay } from './duplex-relay.js'
import { standalone } from './transport.js'
import { btn, icon, escape } from './ui.js'
import { createLink, packet, letter, openLetter } from './duplex-wire.js'
import { game as g } from './game.js'

const seals = {
  moon: ['Moon', 'Lune', 'Repos'],
  feather: ['Feather', 'Plume', 'Jeu'],
  sun: ['Sun', 'Soleil', 'Calme'],
}
const results = {
  retry: 'Les deux signes diffèrent. Écoutez de nouveau le murmure.',
  wrong: 'Vous êtes d’accord, mais le résident demande autre chose.',
  correct: 'Les deux voix se rejoignent. Le résident accepte votre talisman.',
  bonded: 'Dernier accord. Vous pouvez désormais rappeler ce résident au cercle.',
}
const stages = {
  idle: 'Hors ligne',
  opening: 'Ouverture…',
  waiting: 'Sceau à transmettre',
  connecting: 'En attente du partenaire',
  ready: 'Canal relié',
  lost: 'Canal interrompu',
}
const cost = (outcome) => ['correct', 'bonded'].includes(outcome)
const mark = (id) => id.slice(0, 6).toUpperCase()
const form = (id, label, value = '', readonly = false) => `<label class="dx-label">${label}
<textarea spellcheck="false" autocomplete="off" id="dx-${id}" rows="2" maxlength="32768" ${readonly ? 'readonly' : ''}>${escape(value)}</textarea></label>`
const outgoing = (id, label, token) => form(id, label, token, true) + btn('dx-copy:' + id, 'Copier', 'tool')
const choices = (host) =>
  `<div class="dx-choices">${(host ? ['moon', 'feather', 'sun'] : ['sun', 'moon', 'feather']).map((key) => btn((host ? 'dx-begin:' : 'dx-vote:') + key, icon(seals[key][0]) + seals[key][host ? 1 : 2], 'dx-gift')).join('')}</div>`

// Only this panel can receive messages. A network reply is always a proposal.
// The host still confirms the payment against their current signed world.
export function conference(host, { refresh, notify, act, react, sound }) {
  let link,
    stage = 'idle',
    token = '',
    proposal,
    card,
    done = false,
    letters = false,
    local = !standalone,
    fresh = false
  let code = '',
    mail = ''
  const guestKey = 'abyssarium.1.duetReply'
  if (!host) {
    try {
      const cached = packet(JSON.parse(sessionStorage.getItem(guestKey)))
      if (cached.kind === 'reply') proposal = cached
    } catch {
      /* No pending response. */
    }
  }
  const redraw = () => {
    if (!done) refresh()
  }
  const current = () => {
    if (!host) return card
    const pact = g.state.duplex
    if (!pact || fresh) return
    const { id, stock, answer: need, outcome } = pact
    if (outcome) return { kind: 'receipt', id, stock, need, outcome }
    const bond = g.state.entities[pact.uid]?.bond
    if (!bond?.request || bond.request !== pact.wanted || pact.step !== bond.step || pact.cycle !== g.cycles)
      return
    return { kind: 'call', id, clue: bond.clue, stock }
  }
  function publish() {
    const value = host ? current() : proposal
    return value && link?.send(value)
  }
  function receive(message) {
    if (done) return
    if (host) {
      const call = current()
      if (!call || message.kind !== 'reply' || message.id !== call.id) return
      if (call.kind === 'receipt') {
        if (message.need === call.need) publish()
        return
      }
      if (proposal) return
      proposal = message
    } else {
      if (message.kind === 'reply') return
      if (
        message.kind === 'receipt' &&
        (!proposal || message.id !== proposal.id || message.need !== proposal.need)
      )
        return
      if (message.id !== proposal?.id) proposal = null
      if (card?.kind === 'receipt' && message.id === card.id && message.kind !== 'receipt') return
      card = message
    }
    sound(message.kind === 'receipt' && cost(message.outcome) ? 'success' : 'gem')
    redraw()
    return true
  }
  function disconnect() {
    link?.close()
    link = undefined
    token = code = ''
    stage = 'idle'
  }
  async function connect() {
    const text = code.trim()
    disconnect()
    stage = 'opening'
    redraw()
    try {
      link = (local ? createRelay : createLink)({
        receive,
        status(next) {
          if (stage === next || done) return
          stage = next
          if (stage === 'ready') {
            token = code = ''
            if (host) publish()
          }
          redraw()
        },
      })
      token = host ? await link.invite() : await link.join(text)
      if (stage === 'opening') stage = 'waiting'
    } catch {
      disconnect()
      letters = !local
      notify(
        local
          ? 'Code expiré ou serveur indisponible. Demandez une nouvelle invitation.'
          : 'Le canal direct ne s’est pas ouvert. Vérifiez le sceau ou échangez des lettres.',
      )
    }
    redraw()
  }
  function handshake() {
    if (stage === 'ready') return btn('dx-cut', 'Déconnecter', 'tool')
    if (stage === 'opening') return '<p>Préparation du sceau sur cet appareil.</p>'
    if (local) {
      if (token && stage === 'waiting')
        return (
          outgoing('out', 'Code privé à transmettre à J2 · 3 minutes', token) +
          btn('dx-cut', 'Annuler l’invitation', 'tool')
        )
      return `<p>${host ? 'Invitez J2 sur la même adresse du jeu, puis indiquez-lui « Première garde → Rejoindre un duo ».' : 'Sur le même serveur que J1, entrez son code privé à dix caractères.'}</p>
      <small>Serveur local · Deux places · 15 minutes par liaison. Seuls le murmure, les réponses et le solde de cristaux transitent.</small>
      ${host ? '' : form('in', 'Code de J1', code)}
      ${btn('dx-link', icon('Network') + (host ? 'Créer un code' : 'Rejoindre J1'), 'tool')}`
    }
    const invitation = host ? 'invitation' : 'réponse de connexion'
    const incoming = host ? 'Réponse de connexion de J2' : 'Invitation de J1'
    if (token) {
      return (
        outgoing('out', 'Votre ' + invitation + ' · à transmettre en privé', token) +
        (host && stage === 'waiting'
          ? form('in', incoming, code) + btn('dx-accept', 'Relier les deux appareils', 'primary')
          : '') +
        btn('dx-cut', 'Recommencer la liaison', 'tool')
      )
    }
    return `<p>${host ? 'Invitez J2 depuis « Première garde → Rejoindre un duo ». Transmettez votre sceau, puis collez la réponse ici.' : 'Collez le sceau de J1, puis renvoyez-lui votre réponse de connexion.'}</p>
    <small>Sur le même réseau, de préférence. Le sceau peut contenir des adresses réseau. Gardez-le entre vous. Aucune caméra, aucun micro.</small>
    ${host ? '' : form('in', incoming, code)}
    ${btn('dx-link', icon('Network') + (host ? 'Créer une invitation' : 'Préparer la réponse'), 'tool')}`
  }
  function correspondence() {
    const value = host ? current() : proposal
    return `<p>Si la liaison directe échoue, transmettez cette lettre en privé. Elle ne contient ni sauvegarde, ni note de joueur.</p>
    ${value ? outgoing('letter', value.kind === 'reply' ? 'Votre réponse' : value.kind === 'receipt' ? 'Votre reçu' : 'Le murmure à envoyer', letter(value)) : ''}
    ${form('mail', 'Lettre reçue', mail)}
    ${btn('dx-open', 'Lire la lettre', 'tool')}`
  }
  function hostView() {
    const pact = g.state.duplex
    if (pact && !pact.outcome) {
      const call = current()
      return (
        (call
          ? `<blockquote>${escape(call.clue)}</blockquote>
        <p>J1 · ${seals[pact.charm][1]} <span>◆</span> J2 · ${proposal ? seals[proposal.need][2] : 'En attente'}</p>
        ${proposal ? btn('dx-confirm', proposal.need === pact.charm ? 'Valider · 1 cristal si la réponse convient' : 'Comparer · sans dépense', 'primary') : '<small>Le choix est enregistré. Après une coupure, rétablissez la liaison ou lisez la lettre de J2.</small>'}`
          : '<p>La demande a changé ou la cellule est indisponible. Annulez ce tour pour recommencer.</p>') +
        btn('dx-cancel', 'Annuler le choix sans frais', 'tool')
      )
    }
    const bond = g.entity?.bond
    if (!bond?.request) return '<p>Revenez au salon et choisissez un résident qui vous appelle.</p>'
    const stock = g.state.inventory['MIN-002'] || 0
    return `<blockquote>${escape(bond.clue)}</blockquote>
    <p>Choisissez un talisman. J2 interprète le besoin.</p>
    ${stock ? choices(true) : '<p>Procurez-vous un cristal au marché pour ouvrir un tour.</p>'}
    <small>Un accord accepté coûte 1 cristal de J1 et donne 5 points de confiance au total. Le duo sur un seul écran reste gratuit.</small>`
  }
  function guestView() {
    if (!card)
      return '<p>Recevez le murmure de J1 par le canal direct ou par lettre. Votre partie reste intacte.</p>'
    return (
      `<blockquote>${escape(card.clue)}</blockquote>` +
      (proposal
        ? `<p>Votre réponse · ${seals[proposal.need][2]}</p>${btn('dx-repeat', 'Renvoyer le même choix', 'tool')}
      <small>J1 comparera les signes. Vous pouvez reprendre après une coupure.</small>`
        : '<p>Quel besoin exprime le résident ?</p>' + choices(false))
    )
  }
  function receipt(value) {
    return `<div class="dx-result ${cost(value.outcome) ? 'dx-good' : ''}" role="status">
    ${icon(cost(value.outcome) ? 'Sparkles' : 'Moon')}<p>${results[value.outcome]}</p>
    <small>${cost(value.outcome) ? '−1 cristal · confiance +5' : 'Aucune dépense'} · Solde de J1 · ${value.stock}</small></div>
    ${host ? btn('dx-next', g.entity?.bond.request ? 'Écouter la suite' : 'Tour terminé', 'tool') : btn('dx-repeat', 'Vérifier le reçu', 'tool')}`
  }
  function html() {
    const value = current()
    const stock = host ? g.state.inventory['MIN-002'] || 0 : value?.stock
    return `<div class="dx">
    <div class="dx-play">
      <div class="dx-kicker">${host ? 'J1 · Le talisman' : 'J2 · Le besoin'} <b>${value ? 'Nº ' + mark(value.id) : ''}</b></div>
      <div class="dx-sigil ${value?.kind === 'receipt' ? 'lit' : ''}">${icon(host ? 'Moon' : 'Sun')}</div>
      <small>${stock === undefined ? 'Salon des murmures' : 'Réserve de J1 · ' + stock + (stock === 1 ? ' cristal' : ' cristaux')}</small>
      ${value?.kind === 'receipt' ? receipt(value) : host ? hostView() : guestView()}
    </div>
    <div class="dx-link">
    <div class="dx-kicker" role="status" data-link="${stage}">${icon('Network')}${stages[stage]}</div>
    ${letters ? correspondence() : handshake()}
    ${!standalone && !letters && ['idle', 'lost'].includes(stage) ? btn('dx-mode', local ? 'Essayer le canal direct' : 'Utiliser le serveur local', 'tool') : ''}
    ${btn('dx-switch', letters ? 'Revenir à la liaison' : 'Échanger des lettres hors ligne', 'tool')}
    </div></div>`
  }
  async function action(key, id) {
    if (done) return
    if (key === 'dx-copy') {
      const input = document.getElementById('dx-' + id)
      input.select()
      try {
        await navigator.clipboard.writeText(input.value)
        notify('Copié. Partagez ce sceau uniquement avec votre partenaire.')
      } catch {
        notify('Texte sélectionné. Copiez-le depuis votre appareil.')
      }
      return
    }
    if (key === 'dx-mode' && !standalone) {
      disconnect()
      local = !local
    }
    if (key === 'dx-switch') letters = !letters
    if (key === 'dx-cut') disconnect()
    if (key === 'dx-link') return connect()
    if (key === 'dx-accept') {
      try {
        await link.accept(code.trim())
        if (stage !== 'ready') stage = 'connecting'
      } catch {
        notify('Réponse de connexion invalide. Vérifiez le sceau de J2.')
      }
    }
    if (key === 'dx-open') {
      const value = openLetter(mail.trim())
      mail = ''
      if (!receive(value)) notify('Cette lettre ne correspond à aucun tour en attente.')
    }
    if (key === 'dx-next' && host) {
      fresh = true
      proposal = null
    }
    if (key === 'dx-begin' && host) {
      await act('duplex_begin', { uid: g.uid, step: g.entity.bond.step, charm: id })
      proposal = null
      fresh = false
      publish()
    }
    if (key === 'dx-cancel' && host) {
      await act('duplex_cancel', { ticket: g.state.duplex.id })
      proposal = null
    }
    if (key === 'dx-vote' && !host && card?.kind === 'call' && !proposal) {
      proposal = packet({ kind: 'reply', id: card.id, need: id })
      try {
        sessionStorage.setItem(guestKey, JSON.stringify(proposal))
      } catch {
        /* In-memory voting still works. */
      }
      if (!publish()) notify('Choix conservé. Rétablissez le canal ou envoyez votre lettre.')
    }
    if (key === 'dx-repeat' && !host && proposal) {
      notify(publish() ? 'Votre choix a été renvoyé.' : 'Rétablissez le canal ou transmettez une lettre.')
    }
    if (key === 'dx-confirm' && host && proposal) {
      const { id: ticket, need } = proposal
      const result = await act('duplex_answer', { ticket, need })
      if (result !== 'duplicate') react(need, result)
      publish()
    }
    redraw()
  }
  return {
    html,
    action,
    input(el) {
      if (el.id === 'dx-in') code = el.value
      if (el.id === 'dx-mail') mail = el.value
    },
    dispose() {
      done = true
      disconnect()
    },
  }
}
