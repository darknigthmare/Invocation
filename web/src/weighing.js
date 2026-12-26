import { game as g } from './game.js'
import { btn, cap, icon, ib } from './ui.js'
import './weighing.css'

// A scoop is one whole game unit. Neither the stock nor the previous
// ritual draft changes until the player accepts the balanced measure.
export function beginMeasure(id, amount) {
  const available = Math.min(10, g.state.inventory[id] || 0)
  if (!available) throw Error('Aucune unité en réserve pour cette pesée.')
  if (g.weighing?.ingredient !== id) {
    g.weighing = { ingredient: id, count: 0, target: Math.min(available, Math.max(1, amount)) }
    g.record('auto')
  }
}

export function weigh(key, step) {
  const w = g.weighing
  const max = Math.min(10, g.state.inventory[w.ingredient])
  const next = w[key] + step
  if (next < (key === 'count' ? 0 : 1) || next > max) return false
  w[key] = next
  g.record('auto')
  return true
}

export function measureHud() {
  const { ingredient, count, target } = g.weighing
  const stock = g.state.inventory[ingredient]
  const current = g.form.ingredients[ingredient] || 0
  const diff = target - count
  const cue =
    diff === 0
      ? 'Équilibre atteint'
      : diff > 0
        ? 'Ajoutez ' + diff * 10 + ' g'
        : 'Retirez ' + -diff * 10 + ' g'
  function stepper(key, label, n, min) {
    return `<div class="pan-control">
      ${btn('less:' + key, icon('Minus'), 'square', n <= min, label + ' · Retirer 10 g')}
      <span><small>${label}</small><strong>${n * 10} g</strong></span>
      ${btn('more:' + key, icon('Plus'), 'square', n >= Math.min(10, stock), label + ' · Ajouter 10 g')}
    </div>`
  }
  return `<div class="upper"><div><div class="location">${cap(g.byId[ingredient].name)}</div>
    <div class="measure-stock">En réserve · ${stock} &nbsp; / &nbsp; Au cercle · ${current}</div></div>
    <div class="right">${ib('photo', 'Camera', 'Photo de la balance') + ib('suspend', 'X', 'Reprendre plus tard')}</div></div>
    <div class="weighbar ${diff ? '' : 'level'}">
      <div class="scale-status" role="status">${icon('Scale')} ${cue}</div>
      <div class="scale-pans">${stepper('target', 'Poids cible', target, 1)}${stepper('count', 'Ingrédient', count, 0)}</div>
      <div class="scale-end">${btn('discard', 'Annuler la pesée')}
        ${btn('measure', 'Fixer la dose · × ' + count, 'primary', diff !== 0)}</div>
    </div>`
}
