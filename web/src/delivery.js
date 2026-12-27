import './delivery.css'
import { game as g, settings, keyHint } from './game.js'
import { btn, ib, icon, cap, field, options } from './ui.js'
import { timeButton, mapButton, alertButton } from './estate.js'

const houses = {
  mineralist: ['Gem', 'La Taille noire'],
  herbalist: ['Sprout', 'Les Herbiers de Lune'],
  biologist: ['Dna', 'Le Cabinet des mues'],
  occultist: ['Orbit', 'La Guilde du seuil'],
  technician: ['Cog', 'Les Forges du levant'],
}
const money = (n) => `<b>${icon('Coins')} ${n}</b>`
const carrying = (o) => g.state.cargo?.includes(o.id)
const stateLabel = (o) =>
  carrying(o) ? 'En caisse' : o.opened ? 'À ranger' : o.ready ? 'Au comptoir' : 'Dans ' + o.remaining + ' h'
const item = (id) => cap(g.byId[id].name)
const limit = () => g.catalog.delivery.capacity
const scheduled = (id) => g.state.orders.find((o) => o.ingredient === id)
const line = (label, text) => `<div class="row"><span>${label}</span>${text}</div>`
const action = (id, label, glyph) => btn(id, icon(glyph) + label, 'tool')

export function selectedParcel() {
  const { orders } = g.state
  return orders.find((o) => o.id === g.form.orderId) || orders.find((o) => o.ready) || orders[0]
}

export function parcelStatus() {
  const o = selectedParcel()
  return !o ? 'idle' : o.opened ? 'open' : o.ready ? 'ready' : 'pending'
}

export function orderLink(id) {
  const o = scheduled(id)
  if (o) return action('shipment:' + o.id, 'Suivre le colis · ' + stateLabel(o), 'Package')
  const { orderPrice, delay } = g.catalog.market[id]
  return action(
    'quote:' + id,
    'Par livraison · ' + orderPrice + ' crédits / unité · ' + delay + ' h',
    'Package',
  )
}

export function deliveryHud() {
  const o = selectedParcel()
  const prompt =
    o && carrying(o)
      ? 'Porter la caisse'
      : o?.opened
        ? 'Ranger le lot'
        : o?.ready
          ? 'Ouvrir le coffre'
          : o
            ? 'Suivre le colis'
            : 'Passer commande'
  const hint = o
    ? `${item(o.ingredient)} × ${o.quantity} · ${stateLabel(o)}`
    : 'Livraisons de cinq maisons marchandes'
  const ready = g.state.orders.filter((o) => o.ready).length
  return `<div class="upper"><div><div class="location">Comptoir des Brumes</div>${timeButton()}${alertButton()}
    ${settings.hints || o ? '<div class="parcel-hint">' + hint + '</div>' : ''}</div>
    <div class="right">${mapButton()}${ib('photo', 'Camera', 'Photo sans interface')}${ib('open:pause', 'Menu', 'Pause')}</div></div>
    <div class="lower garden-nav echo-nav depot-nav">
    ${btn('use', '<kbd>' + keyHint('KeyE') + '</kbd>' + prompt, 'prompt')}
    <nav>${btn('sanctuary', icon('House') + '<span>Sanctuaire</span>')}
    ${btn('desk:new', icon('ScrollText') + '<span>Commander</span>')}
    ${btn('desk:track', icon('Package') + '<span>Colis · ' + g.state.orders.length + '</span>', ready ? 'ripe' : '')}
    ${btn('inventory', icon('Warehouse') + '<span>Réserve</span>')}</nav></div>`
}

function invoice() {
  const { ingredient: id } = g.form
  const { market, ingredients, delivery } = g.catalog
  const { orderPrice, delay, price, supplier } = market[id]
  const { market_stock: stock, orders, credits } = g.state
  const [stamp, house] = houses[supplier]
  const max = Math.min(stock[id], delivery.maxQuantity)
  const n = Math.min(Math.max(1, max), g.form.quantity)
  const total = n * orderPrice
  const existing = scheduled(id)
  const block = existing
    ? 'Une commande de ce produit est déjà en cours.'
    : orders.length >= limit()
      ? 'Les trois emplacements sont occupés.'
      : !max
        ? 'Le marchand a épuisé ce stock.'
        : total > credits
          ? 'Solde insuffisant pour cette quantité.'
          : ''
  const choices = ingredients.map((r) => [r.id, r.id + ' · ' + r.name])
  const second = choices.filter(([key]) => key !== id && !scheduled(key) && stock[key] > 0)
  const mate = second.find(([key]) => key === g.form.parcelMate)?.[0] || second[0]?.[0]
  const pair = mate ? total + n * market[mate].orderPrice : 0
  const group =
    !block && mate && orders.length <= limit() - 2
      ? `
    <div class="waybill mixed-order"><h4>Commande groupée · deux lots</h4>
    ${field('Second produit', 'parcelMate', options(second, mate))}
    ${line('Chaque produit', '<b>× ' + n + '</b>')}
    ${line('Groupage possible dans', '<b>' + Math.max(delay, market[mate].delay) + ' h</b>')}
    ${btn('order-group:' + mate, 'Commander les deux · ' + pair + ' crédits', 'primary', pair > credits || stock[mate] < n)}
    <small>${pair > credits ? 'Solde insuffisant.' : stock[mate] < n ? 'Stock insuffisant pour le second produit.' : 'À leur arrivée, réunissez les lots fermés dans une caisse à porter en réserve.'}</small></div>`
      : ''
  return `<div class="waybill">
    <div class="supplier">${icon(stamp)}<div><small>Maison marchande</small><h4>${house}</h4></div></div>
    ${field('Marchandise', 'ingredient', options(choices, id))}
    <div class="parcel-quantity"><span>Quantité <small>Stock marchand · ${stock[id]}</small></span>
    ${btn('count:-1', icon('Minus'), 'square', n <= 1, 'Réduire la quantité')}<strong>${n}</strong>
    ${btn('count:1', icon('Plus'), 'square', n >= max, 'Augmenter la quantité')}</div>
    ${line('Délai', '<b>' + delay + ' h</b>')}
    ${line('Prix immédiat', money(price * n))}
    ${line('Économie', money((price - orderPrice) * n))}
    ${btn('order', 'Commander · ' + total + ' crédits', 'primary', !!block)}
    ${block ? '<p>' + block + '</p>' : '<small>Débit immédiat. Annulation et remboursement possibles avant l’arrivée.</small>'}
    </div>
    ${group}
    ${existing ? action('shipment:' + existing.id, 'Voir le colis', 'Package') : ''}
    ${action('go:market', 'Rechercher au marché', 'Search')}`
}

function manifest() {
  const { orders } = g.state
  const current = selectedParcel()
  if (!current)
    return `<div class="empty-desk">${icon('Package')}<h4>Aucun colis en attente</h4>
    <p>Les maisons marchandes livrent ici en quatre à dix heures.</p></div>
    ${action('desk:new', 'Passer commande', 'ScrollText')}${action('inventory', 'Ma réserve', 'Warehouse')}`
  const { id, ingredient, supplier, ordered, arrival, remaining, total, opened, ready, quantity } = current
  const [stamp, house] = houses[supplier]
  const rows = orders
    .map((o) =>
      btn(
        'shipment:' + o.id,
        `${icon(o.opened ? 'Check' : o.ready ? 'Package' : 'Hourglass')}
      <span>${item(o.ingredient)} × ${o.quantity}</span><small>${stateLabel(o)}</small>`,
        'parcel-row' + (o.id === id ? ' chosen' : '') + (o.ready ? ' ready' : ''),
      ),
    )
    .join('')
  const sealed = orders.filter((o) => o.ready && !o.opened)
  const grouping = g.state.cargo
    ? action('go:gantry', g.state.crate ? 'Retrouver ma caisse au sol' : 'Reprendre à pied', 'Footprints') +
      action('go:wing', 'Maquette de l’aile', 'Package') +
      action('return-cargo', 'Reposer les lots au comptoir', 'RotateCcw')
    : sealed.length >= 2
      ? btn('carry-orders', icon('Package') + 'Grouper et porter · ' + sealed.length + ' lots', 'primary') +
        action('carry-gantry', 'Grouper et porter à pied', 'Footprints') +
        '<small>Les lots livrés et fermés voyageront ensemble. Déballez-les dans la réserve de l’aile.</small>'
      : ''
  const control = carrying(current)
    ? ''
    : ready
      ? btn(
          (opened ? 'store-order:' : 'open-order:') + id,
          icon(opened ? 'Warehouse' : 'Lock') + (opened ? 'Ranger dans la réserve' : 'Ouvrir le coffre'),
          'primary',
        )
      : btn('tick:' + remaining, icon('Hourglass') + 'Attendre · ' + remaining + ' h', 'primary') +
        '<small>Le temps passe aussi pour les résidents et les plantations.</small>' +
        action('cancel-order:' + id, 'Annuler · Récupérer ' + total + ' crédits', 'RotateCcw')
  return `<div class="parcel-list">${rows}</div>
    <div class="waybill"><div class="supplier">${icon(stamp)}<div><small>${house}</small>
    <h4>${item(ingredient)} × ${quantity}</h4></div></div>
    <div class="journey"><div class="route-label"><span>Expédié</span><span>Livré</span><span>Ouvert</span></div>
    <div class="route"><i style="width:${opened ? 100 : 50 * (1 - remaining / (arrival - ordered))}%"></i><b></b><b></b><b></b></div></div>
    ${line('Montant réglé', money(total))}${line('En réserve', '<b>× ' + (g.state.inventory[ingredient] || 0) + '</b>')}
    ${grouping}${control}</div>${action('close', 'Observer le coffre', 'Eye')}`
}

export function counter(tab) {
  const browse = tab === 'new'
  return `<div class="tabs">${btn('desk:new', 'Commander', browse ? 'active' : '')}
    ${btn('desk:track', 'Colis · ' + g.state.orders.length + ' / ' + limit(), browse ? '' : 'active')}</div>
    <div class="parcel-meta">${timeButton()}${money(g.state.credits)}</div>
    ${browse ? invoice() : manifest()}`
}
