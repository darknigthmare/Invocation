import './loom.css'
import { game as g, settings } from './game.js'
import { traits, values, personality } from './pages.js'
import { $, btn, cap, ib, icon, escape } from './ui.js'
import { sound } from './sound.js'
import { impediment, preview, validLoom } from './loom-rules.js'
import { loomView } from './loom-view.js'

export function pattern() {
  return `<section class="loom">
    <div class="loom-stage">
      <canvas tabindex="0" aria-label="Tourner le modèle à la souris ou avec les flèches. Tirez une navette vers le corps pour choisir un fil."></canvas>
      <div class="loom-heading"><small id="loom-mode"></small><h3 id="loom-name"></h3><span id="loom-kind"></span></div>
      <div class="loom-tools">${ib('loom-spin:-1', 'ChevronLeft', 'Tourner vers la gauche')}${ib('loom-photo', 'Camera', 'Photo sans interface · F8')}${ib('loom-spin:1', 'ChevronRight', 'Tourner vers la droite')}</div>
      <nav class="loom-faces" aria-label="Comparer les apparences">
        ${btn('loom-view:0', 'Parent A')}${btn('loom-view:1', 'Aperçu')}${btn('loom-view:2', 'Parent B')}
      </nav>
      <span class="loom-letter aa">A</span><span class="loom-letter bb">B</span>
    </div>
    <div class="loom-book">
      <div class="loom-sample"></div>
      <section class="loom-sheet" aria-label="Traits à tisser">
        <div class="loom-warp"></div>
        <div class="loom-fixed"></div>
      </section>
      <div class="loom-hem"></div>
    </div>
  </section>`
}
const marks = ['A', 'B']
const tint = ['aa', 'bb']
const viewing = ['Parent A', 'Aperçu du descendant', 'Parent B']
const label = (k) => (k === 'scale_percent' ? 'Taille' : traits[k] || k)
const display = (k, v) => (k === 'scale_percent' ? v + ' %' : (values[v] ?? v))

export function atelier({ notify, dispatch, finish }) {
  const d = g.form.weft
  const ids = [d.first, d.second]
  const donors = ids.map((uid) => g.state.entities[uid])
  const cost = g.catalog.loom.cost
  const shortage = impediment(g.state, d, cost)
  const name = (entity) => (entity.name ? escape(entity.name) : cap(g.byId[entity.genome.family].name))
  let result = preview(g.state, g.catalog, d)
  let focus = result.left[0]?.key ?? result.variable[0]?.key ?? 'head'
  let active = 1,
    aim = focus,
    labelHint = ''
  let undo = []
  const canvas = $('.loom-stage canvas')
  const view = loomView(canvas, settings, (side) => dispatch('loom-select:' + side), notify)
  const opt = (key, title, i, selected, detail) =>
    `<button data-act="${key}" aria-label="${escape(detail)}" class="${tint[i]}" aria-pressed="${selected}">${title}</button>`
  function drawStage() {
    const actor = [donors[0], result.actor, donors[1]][active]
    const stem = result.list.find((row) => row.key === aim)
    view.select(actor, aim, active === 1 ? (stem?.origin ?? 0) : active === 0 ? 1 : 2, active)
    $('#loom-mode').textContent = viewing[active] + ' · ' + actor.genome.family
    $('#loom-name').innerHTML = name(actor)
    $('#loom-kind').textContent =
      personality[actor.personality] + ' · ' + (actor.anatomy.scale_percent ?? 100) + ' %'
    $('.loom-faces')
      .querySelectorAll('button')
      .forEach((el, i) => el.setAttribute('aria-pressed', String(i === active)))
  }
  function draw() {
    const { variable, left, list } = result
    const saved = document.activeElement?.dataset.act
    const count = variable.length - left.length
    $('.loom-sample').innerHTML = `
      <div class="loom-title"><h3>Famille et tempérament</h3><small>Graine ${d.seed}</small></div>
      <div class="loom-parents">${donors
        .map((p, i) =>
          opt(
            'loom-root:' + i,
            '<b>' +
              marks[i] +
              '</b><span>' +
              name(p) +
              '<small>' +
              personality[p.personality] +
              ' · ' +
              p.genome.family +
              '</small></span>',
            i,
            d.root === ids[i],
            'Famille ' + marks[i] + ' · ' + g.label(p),
          ),
        )
        .join('')}</div>
      <div class="loom-title"><h3>Traits au choix</h3><b>${count} / ${variable.length}</b></div>
      <div class="loom-progress" style="--width:${variable.length ? (100 * count) / variable.length : 100}%"></div>
      <p>${variable.length ? 'Choisissez A ou B sur chaque ligne. Vous pouvez aussi tirer la navette vers le corps.' : 'Les traits sont identiques ou ne viennent que d’un seul parent.'}</p>`
    $('.loom-warp').innerHTML = variable
      .map(({ a, b, key, origin }) => {
        const sides = [a, b].map((v, i) =>
          opt(
            'loom-pick:' + key + i,
            '<b>' + marks[i] + '</b><span>' + escape(display(key, v)) + '</span>',
            i,
            origin === i + 1,
            label(key) + ' · ' + marks[i] + ' · ' + display(key, v),
          ),
        )
        return `<div data-trait="${key}" class="loom-row${key === focus ? ' chosen' : ''}">
        ${sides[0]}
        <button data-act="loom-aim:${key}" aria-pressed="${key === focus}" class="loom-mid">${label(key)}<i>${origin ? marks[origin - 1] : '·'}</i></button>
        ${sides[1]}</div>`
      })
      .join('')
    $('.loom-fixed').innerHTML = list
      .filter((r) => r.fixed)
      .map(
        ({ key, value, origin }) =>
          '<span>' +
          label(key) +
          ' · <b>' +
          escape(display(key, value)) +
          '</b> ' +
          (origin === 3 ? 'A+B' : marks[origin - 1]) +
          '</span>',
      )
      .join('')
    const canBegin = !shortage && !left.length
    const cue = left.length ? 'Fil suivant · ' + label(focus) : 'Trame complète'
    $('.loom-hem').innerHTML = `
      <div class="loom-status"><span aria-live="polite">${escape(labelHint || cue)}</span>
        ${btn('loom-undo', icon('RotateCcw') + 'Défaire', '', !undo.length)}
      </div>
      <div class="loom-end">${btn('close', 'Suspendre')}${btn('loom-finish', 'Tisser · ' + cost + ' gels', 'primary', !canBegin)}</div>
      <small>${escape(shortage || 'Réserve · ' + (g.state.inventory['LIQ-003'] || 0) + ' gels · Le tissage fatiguera les deux parents.')}</small>`
    drawStage()
    if (saved) {
      const button = Array.from($('.loom').querySelectorAll('button')).find((b) => b.dataset.act === saved)
      if (button && !button.disabled) button.focus({ preventScroll: true })
    }
  }
  function history() {
    undo.push({ root: d.root, choices: { ...d.choices }, focus })
    if (undo.length > 48) undo.shift()
  }
  function write() {
    result = preview(g.state, g.catalog, d)
    active = 1
    if (!g.record('auto')) notify('Tissage non enregistré. Vérifiez le stockage local.')
    draw()
  }
  function showFocus() {
    const row = $('.loom-row.chosen')
    if (row) row.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }
  function pick(key, side, follow) {
    const row = result.variable.find((r) => r.key === key)
    if (!row || !ids[side]) return
    if (d.choices[key] !== ids[side]) history()
    d.choices[key] = ids[side]
    aim = key
    const free = result.variable.find((r) => !d.choices[r.key])
    focus = free?.key || key
    labelHint = label(key) + ' · ' + marks[side] + ' · ' + display(key, side ? row.b : row.a)
    if (!free) labelHint += ' · Complet'
    sound(side ? 'shuttle-b' : 'shuttle-a')
    write()
    if (follow) showFocus()
  }
  function action(key, id) {
    const index = Number(id)
    if (key === 'loom-spin') return view.turn(index * 0.47, 0)
    if (key === 'loom-photo') return view.photo()
    if (key === 'loom-view' && [0, 1, 2].includes(index)) {
      active = index
      return drawStage()
    }
    if (key === 'loom-aim' && result.variable.some((r) => r.key === id)) {
      labelHint = 'Fil actif · ' + label(id)
      active = 1
      focus = aim = id
      draw()
      return showFocus()
    }
    if (key === 'loom-select') return pick(focus, index, true)
    if (key === 'loom-pick') return pick(id.slice(0, -1), Number(id.at(-1)), false)
    if (key === 'loom-root' && ids[index]) {
      if (d.root !== ids[index]) history()
      d.root = ids[index]
      labelHint = 'Famille du parent ' + marks[index]
      sound('latch')
      return write()
    }
    if (key === 'loom-undo' && undo.length) {
      const last = undo.pop()
      d.root = last.root
      d.choices = last.choices
      aim = focus = last.focus
      labelHint = 'Choix annulé'
      return write()
    }
    if (key === 'loom-finish' && !shortage && !result.left.length && validLoom(g.state, g.catalog, d)) {
      return finish(structuredClone(d))
    }
  }
  function keyboard(e) {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
    if (
      ['ArrowRight', 'ArrowLeft', 'ArrowUp', 'ArrowDown'].includes(e.code) &&
      document.activeElement === canvas
    ) {
      e.preventDefault()
      view.turn(
        0.134 * (Number(e.code === 'ArrowRight') - Number(e.code === 'ArrowLeft')),
        0.046 * (Number(e.code === 'ArrowUp') - Number(e.code === 'ArrowDown')),
      )
      return
    }
    const key = {
      KeyA: 'loom-select:0',
      KeyB: 'loom-select:1',
      F8: 'loom-photo',
      Digit1: 'loom-view:0',
      Digit2: 'loom-view:1',
      Digit3: 'loom-view:2',
      Backspace: 'loom-undo',
    }[e.code]
    if (key) {
      e.preventDefault()
      dispatch(key)
    }
  }
  document.addEventListener('keydown', keyboard)
  draw()
  return {
    action,
    dispose() {
      document.removeEventListener('keydown', keyboard)
      view.dispose()
    },
  }
}
