import './clay.css'
import { game as g, settings } from './game.js'
import { $, btn, ib, icon, options, species } from './ui.js'
import { traits, values } from './pages.js'
import { blank, duplicate, journal, moulds, validModel, validSeed, variation } from './clay-rules.js'
import { studio, scaleView } from './clay-stage.js'
import { expressions } from './portrait-stage.js'
import { lamps } from './portrait-light.js'
import { residentCaption } from './resident-voice.js'
import { residentVoice, sound } from './sound.js'

const temper = { curious: 'Curieux', docile: 'Docile', territorial: 'Territorial', solitary: 'Solitaire' }
const metal = {
  ash: '#888a99',
  obsidian: '#423953',
  verdigris: '#348b79',
  ember: '#b84931',
  violet: '#9362b9',
  ivory: '#f2dbac',
}
const input = (key, label, rows, value) => `<label class="clay-input">${label}
<select data-clay="${key}" ${rows.length === 1 ? 'disabled' : ''}>${options(rows, value)}</select></label>`

export function template() {
  return `<section class="clay-grid">
    <div class="clay-stage">
      <div class="clay-header"><small id="clay-family"></small><h3 id="clay-title"></h3></div>
      <div id="clay-lens" tabindex="0" role="group" aria-label="Maquette en trois dimensions. Faites glisser ou utilisez les flèches pour tourner. Touchez une articulation pour retrouver son réglage.">
      <div id="clay-ruler" hidden aria-hidden="true">${[4, 3, 2, 1, 0].map((n, i) => '<span style="top:' + i * 25 + '%">' + n + ' m</span>').join('')}</div>
      </div>
      <output id="clay-readout" role="status"></output>
      <div class="clay-tools">
        ${ib('model-reset', 'RotateCcw', 'Revenir de face')}
        ${ib('model-scale', 'Scale', 'Échelle fixe · Repère en mètres')}
        ${ib('model-close', 'Eye', 'Vue entière ou gros plan')}
        ${ib('model-light', 'Sun', 'Éclairage suivant')}
        ${ib('model-pose', 'Drama', 'Attitude suivante')}
        ${ib('model-voice', 'Volume2', 'Écouter la voix')}
        ${ib('photo', 'Camera', 'Photo sans interface · F8')}
      </div>
    </div>
    <div class="clay-bench">
      <div class="clay-top">
        ${btn('model-surprise', icon('Sparkles') + 'Variation', 'tool')}
        ${ib('model-undo', 'ArrowLeft', 'Annuler la dernière modification')}
        ${ib('model-redo', 'ArrowRight', 'Rétablir la modification')}
      </div>
      <div id="clay-tools"></div>
      <div class="clay-foot">${btn('model-birth', icon('Dna') + 'Donner vie', 'primary')}</div>
    </div>
    </section>`
}

function form(model, page, pool, rig, raised) {
  const anatomy = model.anatomy
  const allowed = moulds(g.catalog, rig)
  const fields = (keys) =>
    keys
      .filter((k) => allowed[k])
      .map((k) =>
        input(
          k,
          traits[k],
          allowed[k].map((v) => [v, values[v] ?? v]),
          anatomy[k],
        ),
      )
      .join('')
  const family = pool.filter((x) => g.rig[x.id] === rig).map((x) => [x.id, x.id + ' · ' + x.name])
  const rigs = Object.keys(g.catalog.modules).filter((r) => pool.some((x) => g.rig[x.id] === r))
  return `<div class="clay-pair">
    ${input(
      'rig',
      'Morphologie',
      rigs.map((r) => [r, (raised.includes(r) ? '✓ ' : '') + species[r]]),
      rig,
    )}
    ${input(
      'temper',
      'Caractère',
      g.catalog.chapters.clay.tempers.map((t) => [t, temper[t]]),
      model.temper,
    )}
    </div>
    ${input('family', 'Famille', family, model.family)}
    <div class="clay-pages">
      <button data-act="model-part:shape" aria-pressed="${page === 'shape'}">${icon('Feather')} Silhouette</button>
      <button data-act="model-part:coat" aria-pressed="${page === 'coat'}">${icon('Aperture')} Matière</button>
    </div>
    ${
      page === 'shape'
        ? `<div class="clay-pair">${fields(['head', 'eyes', 'arms', 'legs', 'wings', 'tail', 'scale_percent'])}</div>
    <small>Chaque famille garde ses ornements. Touchez un membre pour trouver son réglage.</small>`
        : `<div class="clay-swatch" role="group" aria-label="Teinte">${allowed.palette
            .map(
              (color) =>
                `<button data-act="model-hue:${color}" aria-pressed="${color === anatomy.palette}">
        <i style="--ink:${metal[color]}"></i>${values[color]}</button>`,
            )
            .join('')}</div>
      ${fields(['surface'])}
      <label class="clay-input">Graine · motifs et pouvoirs
      <input id="clay-seed" type="text" inputmode="numeric" maxlength="20" value="${model.seed}"></label>
      <small>De 0 à 18 446 744 073 709 551 615. Le motif dépend aussi de la famille et de la matière.</small>`
    }
    <p>${raised.length} / 8 silhouettes éveillées · Création sans frais</p>`
}

export function sculpt({ scene, dispatch, notify, finish, source }) {
  const pool = g.catalog.creatures.filter((x) => g.available(x.id))
  const from = source && g.state.entities[source]
  const draft = g.form.maquette
  const first = g.available('INF-3') ? 'INF-3' : pool[0].id
  const template = from
    ? duplicate(from)
    : validModel(g.state, g.catalog, draft) && g.available(draft.family)
      ? draft
      : blank(g.catalog, first, g.rig[first])
  const history = journal(template)
  const tools = $('#clay-tools'),
    readout = $('#clay-readout'),
    lens = $('#clay-lens')
  let stage,
    tab = 'shape',
    geometry,
    timer,
    hand,
    disposed = false
  const controller = new AbortController()
  const listen = (el, action, fn, capture = false) =>
    el.addEventListener(action, fn, { signal: controller.signal, capture })
  function resize() {
    if (!stage) return
    const r = lens.getBoundingClientRect()
    stage.size(r)
    const ruler = $('#clay-ruler')
    const { aim, pitch } = scaleView(r.width, r.height)
    ruler.hidden = !stage.pose.fixed
    active('scale').setAttribute('aria-pressed', String(stage.pose.fixed))
    ruler.style.top = r.height * 0.5 + (aim - 4) * pitch + 'px'
    ruler.style.height = pitch * 4 + 'px'
  }
  const monitor = new ResizeObserver(resize)
  const active = (key) => $('[data-act="model-' + key + '"]')
  function status(text) {
    clearTimeout(timer)
    readout.textContent = text
    timer = setTimeout(() => {
      readout.textContent = ''
    }, 2600)
  }
  function subject() {
    const m = history.value
    const genome = {
      family: m.family,
      seed: m.seed,
      version: g.catalog.chapters.clay.version,
      stability: 1,
      rig: g.rig[m.family],
    }
    return { genome, anatomy: m.anatomy, personality: m.temper }
  }
  function paint(emphasis) {
    const m = history.value
    const rig = g.rig[m.family]
    const scroll = tools.scrollTop
    tools.innerHTML = form(m, tab, pool, rig, g.state.legacy.shapes)
    tools.scrollTop = scroll
    if (emphasis) {
      const el = $('[data-clay="' + emphasis + '"]')
      if (el) {
        el.parentElement.classList.add('clay-picked')
        if (!el.disabled) el.focus({ preventScroll: true })
        const r = el.getBoundingClientRect(),
          box = tools.getBoundingClientRect()
        if (r.top < box.top + 14 || r.bottom > box.bottom) el.scrollIntoView({ block: 'center' })
      }
    }
    active('undo').disabled = !history.undoable
    active('redo').disabled = !history.redoable
    active('birth').disabled = false
    $('#clay-family').textContent = m.family + ' · ' + species[rig] + ' · ' + m.anatomy.scale_percent + ' %'
    const name = g.byId[m.family].name
    $('#clay-title').textContent = name[0].toUpperCase() + name.slice(1)
    if (m !== geometry) {
      stage.set(subject(), !!geometry)
      geometry = m
    }
    resize()
    g.form.maquette = m
    if (!g.record('auto')) notify('Stockage local indisponible. Maquette conservée pour cette session.')
  }
  function replace(next, pick) {
    if (!validModel(g.state, g.catalog, next) || !g.available(next.family)) return
    if (!history.push(next)) return
    paint(pick)
    sound('latch')
  }
  function change(key, v) {
    const m = history.value
    if (key === 'rig') {
      const id = pool.find((x) => g.rig[x.id] === v)?.id
      if (!id) return
      const next = blank(g.catalog, id, v)
      next.temper = m.temper
      next.seed = m.seed
      for (const field of Object.keys(g.catalog.loom.extra)) next.anatomy[field] = m.anatomy[field]
      stage.reset()
      return replace(next, key)
    }
    if (['family', 'temper'].includes(key)) return replace({ ...m, [key]: v }, key)
    const value = typeof m.anatomy[key] === 'number' ? Number(v) : v
    replace({ ...m, anatomy: { ...m.anatomy, [key]: value } }, key)
  }
  function checkSeed(el) {
    const ok = validSeed(el.value)
    active('birth').disabled = !ok
    el.setAttribute('aria-invalid', String(!ok))
    if (!ok) status('Graine hors limites · entier sur 64 bits')
    else readout.textContent = ''
    return ok
  }
  function setSeed(el) {
    if (checkSeed(el) && el.value !== history.value.seed) {
      replace({ ...history.value, seed: el.value })
    }
  }
  function keydown(e) {
    if (e.ctrlKey || e.altKey || e.metaKey) return
    if (['F2', 'F8'].includes(e.code)) {
      e.preventDefault()
      e.stopPropagation()
      const el = $('#clay-seed')
      if (el && !checkSeed(el)) return
      if (el) setSeed(el)
      return dispatch(e.code === 'F2' ? 'open:saves' : 'photo')
    }
    if (e.target.matches('input')) {
      if (e.key === 'Enter') {
        e.preventDefault()
        e.stopPropagation()
        setSeed(e.target)
      }
      return
    }
    if (e.target !== lens) return
    if (e.code.startsWith('Arrow')) {
      e.preventDefault()
      e.stopPropagation()
      stage.turn(
        e.code === 'ArrowRight' ? 0.2 : e.code === 'ArrowLeft' ? -0.2 : 0,
        e.code === 'ArrowUp' ? 0.09 : e.code === 'ArrowDown' ? -0.09 : 0,
      )
    }
  }
  function point(e) {
    if (e.pointerId !== hand?.id) return
    if (!hand.dragged) {
      const k = stage.nearest(e.clientX, e.clientY, Math.max(28, Math.min(88, lens.clientWidth * 0.1)))
      if (k) {
        tab = 'shape'
        paint(k)
        status(
          traits[k] + ' · ' + (values[history.value.anatomy[k]] ?? history.value.anatomy[k] ?? 'Ornement'),
        )
      }
    }
    hand = null
  }
  async function action(key, id) {
    const m = history.value
    if (key === 'model-undo' || key === 'model-redo') {
      history.go(key === 'model-undo' ? -1 : 1)
      paint()
      return
    }
    if (key === 'model-birth') {
      const el = $('#clay-seed')
      if (el && !checkSeed(el)) return
      if (el) setSeed(el)
      if (!validModel(g.state, g.catalog, history.value) || !g.available(history.value.family)) return
      return finish({ ...history.value, number: g.state.legacy.casts })
    }
    if (key === 'model-surprise') return replace(variation(g.catalog, m, g.rig[m.family]))
    if (key === 'model-part') {
      tab = id
      paint()
      tools.scrollTop = 0
      return
    }
    if (key === 'model-hue') return change('palette', id)
    const pose = stage.pose
    if (key === 'model-reset') stage.reset()
    if (key === 'model-scale') {
      pose.fixed = !pose.fixed
      pose.zoom = 0
      status(pose.fixed ? 'Échelle fixe · Plan médian' : 'Cadrage automatique')
      resize()
    }
    if (key === 'model-close') {
      pose.fixed = false
      pose.zoom = pose.zoom ? 0 : 0.87
      resize()
    }
    if (key === 'model-light') {
      pose.angle = (pose.angle + 1) % lamps.length
      status(lamps[pose.angle].name)
    }
    if (key === 'model-pose') {
      pose.mood = (pose.mood + 1) % expressions.length
      status(expressions[pose.mood].label)
    }
    if (key === 'model-voice') {
      const e = subject(),
        voice = expressions[pose.mood].sound
      residentVoice(e, voice, [0, 1.3, 0])
      if (settings.captions) status(residentCaption(e, voice))
    }
    stage.wake()
  }
  function dispose() {
    if (disposed) return
    disposed = true
    clearTimeout(timer)
    monitor.disconnect()
    controller.abort()
    scene.instrument(null)
    stage = null
  }
  try {
    stage = scene.instrument((_, wake) =>
      studio(wake, settings.cinema && Number(settings.quality || 1) !== 0.55),
    )
    paint()
    monitor.observe(lens)
    listen(document, 'keydown', keydown, true)
    listen(tools, 'change', (e) => {
      const el = e.target
      if (el.dataset.clay) change(el.dataset.clay, el.value)
      if (el.id === 'clay-seed') setSeed(el)
    })
    listen(tools, 'input', (e) => {
      if (e.target.id === 'clay-seed') checkSeed(e.target)
    })
    listen(lens, 'pointerdown', (e) => {
      if (hand || e.button !== 0) return
      lens.setPointerCapture(e.pointerId)
      hand = { id: e.pointerId, x: e.clientX, y: e.clientY, dragged: false }
    })
    listen(lens, 'pointermove', (e) => {
      if (hand?.id === e.pointerId) {
        const dx = e.clientX - hand.x,
          dy = e.clientY - hand.y
        if (!hand.dragged && Math.abs(dx) + Math.abs(dy) < 5) return
        hand.x = e.clientX
        hand.y = e.clientY
        hand.dragged = true
        stage.turn((dx * 5) / lens.clientWidth, (dy * 1.6) / lens.clientHeight)
      } else if (settings.motion && !hand) {
        const r = lens.getBoundingClientRect()
        stage.gaze((2 * (e.clientX - r.left)) / r.width - 1, 1 - (2 * (e.clientY - r.top)) / r.height)
      }
    })
    listen(lens, 'pointerup', point)
    listen(lens, 'lostpointercapture', () => {
      hand = null
    })
    listen(lens, 'pointerleave', () => stage.gaze(0, 0))
    return { dispose, action }
  } catch (error) {
    dispose()
    throw error
  }
}
