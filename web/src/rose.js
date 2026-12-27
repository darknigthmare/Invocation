import './rose.css'
import { game as g } from './game.js'
import { $ } from './ui.js'
import { sound } from './sound.js'
import { cue } from './feedback.js'
import { crown } from './rose-table.js'
import { leaves, lineText } from './rose-book.js'
import {
  amounts,
  allowed,
  distance2,
  faceLinks,
  ink,
  join,
  lastStone,
  moveStone,
  newRose,
  problem,
  validRose,
  wheel,
} from './rose-rules.js'
export { slab } from './rose-book.js'

export function bindRose({ scene, dispatch, finish, notify, source }) {
  const rules = g.catalog.rose
  const pad = $('#rose-pad'),
    book = $('.rose-book'),
    page = $('.rose-leaf')
  const message = $('#rose-line'),
    cursor = $('.rose-cursor')
  const table = scene.instrument(crown)
  const archive = g.state.rose?.source || source
  const fresh = () => newRose(g.state, g.form, rules, g.rig)
  let d = validRose(g.form.rosette, g.catalog) ? g.form.rosette : fresh()
  if (g.state.rose && !archive)
    d = { ...d, plan: structuredClone(g.state.rose.record.plan), stroke: [], tool: 'bind' }
  const record = () => g.state.rose?.record || (archive && g.state.figures[archive])
  let flat = false,
    pointer,
    ended = false
  const rollback = []
  function save() {
    if (archive) return
    if (!validRose(d, g.catalog)) throw Error('Le tracé est incomplet.')
    g.form.rosette = d
    if (!g.record('auto') && !g.exercise) notify('Espace de sauvegarde insuffisant.')
  }
  function preview(msg = '') {
    const ref = record()
    table.place(ref?.plan || d.plan, ref ? 3 : d.slot, ref ? [] : d.stroke, ref?.beats)
    cursor.hidden = !!ref || d.tool !== 'trace' || !d.stroke.length
    if (!cursor.hidden) {
      const xy = table.project(d.stroke.at(-1))
      cursor.style.transform = `translate(${xy[0]}px,${xy[1]}px)`
    }
    message.textContent = msg || lineText(d, ref, g.state.rose)
    pad.dataset.tool = ref ? 'frozen' : d.tool
  }
  function layout() {
    table.fit(pad.getBoundingClientRect(), flat)
    preview()
  }
  function draw(reset = false, msg = '') {
    const saved = document.activeElement?.dataset
    const y = page.scrollTop
    const { nav, content, footer } = leaves(d, archive)
    $('.rose-tabs').innerHTML = nav
    $('.rose-tabs').hidden = !nav
    page.innerHTML = content
    $('.rose-turn').innerHTML = footer
    if (saved?.act || saved?.rose) {
      const same = [...book.querySelectorAll('button:enabled,select,input')].find((x) =>
        saved.act ? x.dataset.act === saved.act : x.dataset.rose === saved.rose,
      )
      same?.focus({ preventScroll: !reset })
    }
    page.scrollTop = reset ? 0 : y
    preview(msg)
  }
  function mark() {
    rollback.push(structuredClone(d))
    if (rollback.length > 32) rollback.shift()
  }
  function change(reset = false, msg = '') {
    save()
    draw(reset, msg)
  }
  function note(id, slot = d.slot) {
    const [x, y] = d.plan.nodes[slot]
    sound('rose-' + id, [(x - 500) * 0.0042, 0.25, (y - 500) * 0.0042])
  }
  function strike(i) {
    if (d.tool === 'trace') {
      mark()
      const error = join(d, i, rules)
      if (error) {
        rollback.pop()
        return preview(error)
      }
      note('wire')
    } else d.slot = i
    change()
  }
  function free() {
    return !ended && !g.pending && !record()
  }
  function seek(x, y) {
    return table.locate(x, y)
  }
  function trace(x, y) {
    if (!free()) return
    const p = seek(x, y)
    if (!p) return
    if (d.tool === 'place') {
      const error = moveStone(d.plan, d.slot, p, d.snap, rules)
      preview(error)
      return
    }
    if (d.tool !== 'trace') return
    const { error, written } = ink(d, p, rules)
    if (written) note('wire')
    if (error) pointer.error = error
    else pointer.error = ''
    preview(error)
  }
  function begin(e) {
    if (e.button !== 0 || pointer || !free()) return
    const p = seek(e.clientX, e.clientY)
    if (!p) return
    const plan = d.plan
    const index = plan.nodes.findIndex((n) => distance2(n, p) <= 72 ** 2)
    if (d.tool === 'supply') {
      if (index !== -1) strike(index)
      return
    }
    if (d.tool === 'bind') return
    if (d.tool === 'trace') {
      if (plan.edges.length === 6) return
      const start = d.stroke.at(-1) || plan.nodes[lastStone(plan)]
      if (distance2(p, start) > 84 ** 2) {
        if (index !== -1) return strike(index)
        return preview('Partez de la pierre cerclée ou reprenez le point lumineux.')
      }
    }
    e.preventDefault()
    mark()
    pad.focus({ preventScroll: true })
    pad.setPointerCapture(e.pointerId)
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }
    if (d.tool === 'place') {
      if (index !== -1) d.slot = index
      else trace(e.clientX, e.clientY)
      preview()
    }
  }
  function drag(e) {
    if (pointer?.id !== e.pointerId || !free()) return
    if (!pointer.moved && Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y) < 4) return
    pointer.moved = true
    const list = d.tool === 'trace' && e.getCoalescedEvents?.()
    if (list?.length) for (const sample of list) trace(sample.clientX, sample.clientY)
    else trace(e.clientX, e.clientY)
  }
  function lift(e) {
    if (!pointer || (e && pointer.id !== e.pointerId)) return
    if (e?.type === 'pointerup' && pointer.moved) trace(e.clientX, e.clientY)
    const release = pointer
    pointer = null
    if (pad.hasPointerCapture(release.id)) pad.releasePointerCapture(release.id)
    if (d.tool === 'place') note('turn')
    if (!ended) change(false, release.error)
  }
  pad.addEventListener('pointerdown', begin)
  pad.addEventListener('pointermove', drag)
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) pad.addEventListener(name, lift)
  book.oninput = (e) => {
    if (e.target.dataset.rose !== 'seed' || !free()) return
    const seed = e.target.value
    if (!/^-?[0-9]{0,20}$/.test(seed)) {
      e.target.value = d.plan.seed
      return
    }
    d.plan.seed = seed
    save()
    message.textContent = lineText(d, null, null)
    $('.rose-turn button').disabled = !!problem(d.plan, g.state, g.catalog)
  }
  book.onchange = (e) => {
    if (!free()) return
    const k = e.target.dataset.rose,
      v = e.target.value
    if (!k || k === 'seed') return
    mark()
    if (k === 'sector') {
      d.plan.nodes = wheel(Number(v))
      d.plan.edges = []
      d.plan.target = null
      d.slot = 1
      d.stroke = []
      note('turn')
    }
    if (k === 'cup') {
      d.plan.bowls[d.slot] = v ? [v, 1] : null
      note('grain')
    }
    if (k === 'target') d.plan.target = v || null
    change()
  }
  const resize = new ResizeObserver(layout)
  resize.observe(pad)
  async function action(key, id) {
    if (pointer) lift()
    if (key === 'rose-flat') {
      flat = !flat
      return layout()
    }
    const pending = g.state.rose
    if (pending) {
      const args = { token: pending.token, position: pending.record.beats.length }
      if (key === 'rose-finish') return finish({ ...args, move: 'finish' })
      if (!['rose-beat', 'rose-cancel'].includes(key)) return
      const move = key === 'rose-cancel' ? 'cancel' : id
      await g.act('rose_step', { ...args, move })
      note(move)
      return draw(true, move === 'cancel' ? 'Les ingrédients sont revenus en réserve.' : '')
    }
    if (key === 'rose-arm') {
      if (!archive && problem(d.plan, g.state, g.catalog)) return
      const args = archive
        ? { source: archive }
        : { plan: { ...d.plan, seed: BigInt(d.plan.seed).toString() } }
      await g.act('rose_arm', args)
      if (!g.held) scene.offering.drop()
      cue('seal')
      draw(true)
      return
    }
    if (!free()) return
    if (key === 'rose-tool') {
      if (!['place', 'supply', 'trace', 'bind'].includes(id)) return
      if (d.stroke.length && id !== 'trace') return preview('Terminez le trait ou effacez-le avec la gomme.')
      d.tool = id
      if (id === 'trace') d.slot = lastStone(d.plan)
      return change(true)
    }
    if (key === 'rose-undo') {
      if (!rollback.length) return preview('Aucune modification à défaire.')
      d = rollback.pop()
      return change()
    }
    if (key === 'rose-stone') return strike(Number(id))
    const p = d.plan
    mark()
    let info = ''
    if (key === 'rose-spin') {
      const node = p.nodes[d.slot]
      node[2] = (node[2] + Number(id) + 8) % 8
      note('turn')
    } else if (key === 'rose-nudge') {
      const [x, y] = p.nodes[d.slot],
        [dx, dy] = id.split(',').map(Number)
      info = moveStone(p, d.slot, [x + dx, y + dy], d.snap, rules)
    } else if (key === 'rose-snap') d.snap = !d.snap
    else if (key === 'rose-dose') {
      const entry = p.bowls[d.slot]
      if (entry) {
        const n = entry[1] + Number(id)
        if (n === 0) p.bowls[d.slot] = null
        else if (n <= rules.capacity && (n < entry[1] || amounts(p)[entry[0]] < g.state.inventory[entry[0]]))
          entry[1] = n
        note('grain')
      }
    } else if (key === 'rose-erase') {
      if (!d.stroke.length) p.edges.pop()
      d.slot = lastStone(p)
      d.stroke = []
    } else if (key === 'rose-align') {
      faceLinks(p)
      note('turn')
    } else if (key === 'rose-stencil') {
      for (let i = p.edges.length; i < 6; i++) {
        const next = allowed(p).find((k) => !join(d, k, rules))
        if (next === undefined) {
          info = 'Contournez la pierre sur le chemin à la main.'
          break
        }
      }
      note('wire')
    } else if (key === 'rose-mode') {
      p.mode = id
      p.target = null
    }
    change(false, info)
  }
  function keyboard(e) {
    if (e.ctrlKey || e.altKey || e.metaKey || e.target.matches?.('input,textarea,select') || g.pending) return
    let cmd = e.code === 'F8' ? 'photo' : ''
    if (free()) {
      if (/^Digit[1-6]$/.test(e.code)) cmd = 'rose-stone:' + (Number(e.code[5]) - 1)
      if (e.code === 'Backspace') cmd = d.tool === 'trace' ? 'rose-erase' : 'rose-undo'
      if (d.tool === 'place') {
        const step = e.shiftKey ? 2 : 17
        if (e.code === 'KeyR') cmd = 'rose-spin:' + (e.shiftKey ? -1 : 1)
        if (e.code.startsWith('Arrow')) {
          const dir = {
            ArrowLeft: [-step, 0],
            ArrowRight: [step, 0],
            ArrowUp: [0, -step],
            ArrowDown: [0, step],
          }[e.code]
          if (dir) cmd = 'rose-nudge:' + dir.join(',')
        }
      }
    }
    if (cmd) {
      e.preventDefault()
      e.stopPropagation()
      dispatch(cmd)
    }
  }
  document.addEventListener('keydown', keyboard, true)
  const pause = () => lift()
  window.addEventListener('blur', pause)
  layout()
  if (!archive) save()
  draw()
  return {
    action,
    dispose() {
      lift()
      ended = true
      resize.disconnect()
      window.removeEventListener('blur', pause)
      document.removeEventListener('keydown', keyboard, true)
      scene.instrument(null)
    },
  }
}
