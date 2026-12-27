import './chimes.css'
import { game as g, settings } from './game.js'
import { $, escape } from './ui.js'
import { bellImpact, residentVoice } from './sound.js'
import { belfry } from './belfry.js'
import { setup, turnPage, masked, bells } from './chime-book.js'
import { practice, lookup, keys, choice, performers } from './chime-score.js'
export { shell } from './chime-book.js'

export function conduct({ scene, dispatch, notify, request, origin }) {
  const rules = g.catalog.carillon
  const active = g.catalog.creatures.filter((r) => g.available(r.id)).map((r) => r.id)
  active.sort((a, b) => g.byId[a].name.localeCompare(g.byId[b].name, 'fr'))
  const fromPower = request?.startsWith('ABL-')
  const projection = fromPower && lookup(rules, active, request)
  const uid = projection
    ? null
    : g.visibleIds.includes(request)
      ? request
      : (performers(g.state, g.visibleIds)[0] ?? null)
  const d = {
    uid,
    family: active.includes('INF-3') ? 'INF-3' : active[0],
    study: 0,
    stage: 0,
    target: 1,
    stroke: 0,
    confirm: false,
    ...(projection || {}),
  }
  if (fromPower && !projection && !g.state.recital)
    throw Error('Aucun interprète de cette famille n’est actif.')
  const enclosure = $('#chime-frame'),
    sheet = $('#chime-sheet'),
    end = $('#chime-end')
  const bars = $('.chime-bars'),
    hits = $('.chime-hits')
  let stage
  function resize() {
    if (!stage) return
    const box = enclosure.getBoundingClientRect()
    stage.resize(box)
    for (const [i, hit] of [...hits.children].entries()) {
      const [x, y] = stage.project(i)
      hit.style.left = x - box.x + 'px'
      hit.style.top = y - box.y + 'px'
      hit.style.height = Math.max(42, Math.min(box.width / 4, box.height * 0.32)) + 'px'
    }
  }
  const monitor = new ResizeObserver(resize)
  monitor.observe(enclosure)
  function paint(reset = true, move = null) {
    const run = g.state.recital
    if (run && !run.hidden)
      Object.assign(d, {
        uid: run.uid,
        stage: run.stage,
        ...(run.family ? { family: run.family, study: run.study } : {}),
      })
    const hidden = !!run?.hidden || !active.length
    const actor = hidden
      ? null
      : d.uid
        ? g.state.entities[d.uid]
        : (run?.model ?? practice(rules, g.rig, d.family, d.study))
    const entity = actor && run ? { ...actor, powers: run.powers } : actor
    const saved = document.activeElement?.dataset
    const oldY = sheet.scrollTop
    const open = sheet.querySelector('details')?.open
    const {
      body,
      end: actions,
      hint,
    } = hidden ? masked(!!run) : run ? turnPage(d, run, entity) : setup(d, entity, active)
    sheet.innerHTML = body
    end.innerHTML = actions
    const live = run && !hidden
    const choosing = live && run.options.length > 0
    bars.hidden = !live
    bars.innerHTML = live ? bells(d, run) : ''
    hits.innerHTML = choosing
      ? rules.bells
          .map(
            (label, i) =>
              `<button type="button" tabindex="-1" aria-hidden="true" data-act="chime-target:${i}" class="${i === d.target ? 'marked' : ''}"></button>`,
          )
          .join('')
      : ''
    $('.chime-subject').innerHTML = actor ? escape(g.label(actor)) : ''
    $('#chime-label').textContent = hint
    if (!reset && open && sheet.querySelector('details')) sheet.querySelector('details').open = true
    if (!reset && (saved?.act || saved?.chime)) {
      const same = [
        ...document.querySelectorAll(
          '#chime-book button:enabled,#chime-book select,.chime-bars button:enabled',
        ),
      ].find((x) => (saved.act ? x.dataset.act === saved.act : x.dataset.chime === saved.chime))
      same?.focus({ preventScroll: true })
    }
    sheet.scrollTop = reset ? 0 : oldY
    if (reset && move !== null) end.querySelector('button')?.focus({ preventScroll: true })
    $('.chime-grid').classList.toggle('veiled', hidden)
    if (hidden) return
    if (!stage) stage = scene.instrument(belfry)
    stage.place(
      actor,
      run || { lights: [4, 4, 4], wards: [2, 2, 2], moves: [], waves: [] },
      rules.schools[rules.schoolsById[actor.genome.family]],
      d.target,
      move,
    )
    resize()
    if (move !== null) {
      const [k, amount, surge] = run.waves.at(run.moves.length - 1)
      if (move >= 6) residentVoice(actor, 'play')
      bellImpact(move, k, amount, surge, run.result.loss, settings.motion)
    }
  }
  async function action(key, id) {
    const run = g.state.recital
    if (key !== 'chime-end') d.confirm = false
    if (key === 'chime-stage' && !run) {
      d.stage = Number(id)
      paint(false)
    }
    if (key === 'chime-begin' && !run) {
      const args = d.uid ? { uid: d.uid } : { family: d.family, study: d.study }
      await g.act('chime_begin', { ...args, stage: d.stage, live: id === 'live' })
      d.target = g.state.recital.waves[0][0]
      d.stroke = 0
      paint()
      bars.querySelector('button[aria-pressed=true]')?.focus({ preventScroll: true })
    }
    if (!run) return
    const turn = run.moves.length
    if (key === 'chime-end') {
      if (!run.hidden && turn > 0 && turn < 6 && !d.confirm) {
        d.confirm = true
        paint(false)
        return
      }
      await g.act('chime_step', { key: run.key, turn, move: 'close' })
      d.confirm = false
      if (d.uid && !g.visibleIds.includes(d.uid)) d.uid = null
      paint()
      return
    }
    if (run.hidden || turn === 6) return
    if (key === 'chime-target') {
      d.target = Number(id)
      paint(false)
    }
    if (key === 'chime-stroke') {
      if (Number(id) === 2 && run.air < 2) return notify('Il faut deux souffles pour employer ce don.')
      d.stroke = Number(id)
      paint(false)
    }
    if (key === 'chime-play' && choice(run, d.target, d.stroke) && !run.blocked) {
      const move = d.stroke * 3 + d.target
      await g.act('chime_step', { key: run.key, turn, move })
      const after = g.state.recital
      d.target = after.waves[turn + 1]?.[0] ?? d.target
      if (d.stroke === 2 && after.air < 2) d.stroke = 0
      paint(true, move)
      if (g.unsaved) notify('Espace de sauvegarde insuffisant.')
    }
  }
  function keyboard(e) {
    if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return
    const code = e.code
    if (code === 'F8' || code === 'F2') {
      e.preventDefault()
      e.stopPropagation()
      if (code === 'F8' && !stage) return
      return dispatch(code === 'F8' ? 'photo' : 'open:saves')
    }
    if (e.target.matches?.('select,input,textarea') || !g.state.recital) return
    const cmd = keys(code)
    if (cmd) {
      e.preventDefault()
      e.stopPropagation()
      dispatch(cmd)
    }
  }
  sheet.onchange = (e) => {
    const { chime } = e.target.dataset
    if (!chime || g.pending || g.state.recital) return
    d[chime] = chime === 'study' ? Number(e.target.value) : e.target.value || null
    paint(false)
  }
  try {
    paint()
  } catch (error) {
    monitor.disconnect()
    scene.instrument(null)
    throw error
  }
  document.addEventListener('keydown', keyboard, true)
  return {
    action,
    origin,
    dispose() {
      monitor.disconnect()
      document.removeEventListener('keydown', keyboard, true)
      scene.instrument(null)
    },
  }
}
