import './portraits.css'
import * as T from 'three'
import { createOptics } from './optics.js'
import { lamps } from './portrait-light.js'
import { portraitStage, expressions } from './portrait-stage.js'
import { pinMap, pinTemplate } from './portrait-pins.js'
import { steps, take } from './portrait-trial.js'
import { createRenderProbe } from './render-profile.js'
import { residentCaption } from './resident-voice.js'
import { $, btn, cap, ib, icon, species } from './ui.js'

const options = (list) => list.map((s, i) => '<option value="' + i + '">' + s + '</option>').join('')
const field = (key, label, list) =>
  `<label class="salon-setting"><span>${label}</span><select id="salon-${key}">${options(list)}</select></label>`
function exportFile(data, file) {
  const url = URL.createObjectURL(data)
  const a = document.createElement('a')
  a.download = 'Abyssarium-' + file
  a.href = url
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 12000)
}

export function cabinetTemplate(performanceHUD) {
  return `<section class="pavillon">
  <div class="salon-stage">
    <canvas tabindex="0" aria-label="Portrait en trois dimensions. Faites glisser ou utilisez les flèches pour tourner et incliner."></canvas>
    <div class="salon-heading">
      <small id="salon-family"></small>
      <h3 id="salon-title"></h3>
      <span id="salon-variant"></span>
    </div>
    <div class="salon-page">
      ${ib('cab-prev', 'ChevronLeft', 'Portrait précédent')}
      <span id="salon-count"></span>
      ${ib('cab-next', 'ChevronRight', 'Portrait suivant')}
    </div>
    <div class="salon-tools">
      ${ib('cab-reset', 'RotateCcw', 'Revenir de face')}
      ${ib('cab-closeup', 'Eye', 'Alterner vue entière et gros plan')}
      ${ib('cab-photo', 'Camera', 'Photographie sans interface · F8')}
    </div>
    ${pinTemplate()}
    <output id="salon-notice"></output>
  </div>
  <div class="salon-controls">
    ${field(
      'light',
      'Lumière',
      lamps.map((x) => x.name),
    )}
    ${field(
      'pose',
      'Attitude',
      expressions.map((x) => x.label),
    )}
    <label class="salon-setting"><span>Cadrage</span><input aria-label="Cadrage" type="range" min="0" max="100" value="0" id="salon-zoom"></label>
    ${btn('cab-voice', icon('Volume2') + 'Écouter', 'tool')}
    ${btn('cab-play', icon('Hourglass') + 'Figer', 'tool')}
  </div>
  <div class="salon-footer">
    <small>Glisser pour tourner · ↑ ↓ incliner · 1 2 3 lumière · F8 photo</small>
    ${btn('close', 'Retour aux blasons', 'tool')}
  </div>
  ${
    performanceHUD
      ? `<div class="salon-bench">${btn('cab-start', icon('Orbit') + 'Comparer les détails · 2 × ' + steps + ' images', 'tool')}
   <output id="salon-status"></output>${btn('cab-data', icon('Save') + 'Exporter', 'tool', true)}</div>`
      : ''
  }
 </section>`
}

export function cabinet({ select, settings, voice, notify }) {
  const canvas = $('.salon-stage canvas')
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.outputColorSpace = T.SRGBColorSpace
  const optics = createOptics(
    renderer,
    () => ({ place: 'portrait', time: pose.time }),
    () => {
      dirty = true
    },
  )
  const quality = settings.quality === 'auto' ? (innerWidth < 740 ? 0.8 : 1) : Number(settings.quality)
  const view = portraitStage(settings.cinema && quality >= 0.8)
  const { scene, camera } = view
  const message = $('#salon-notice'),
    status = $('#salon-status')
  const pose = {
    time: 1.75,
    dt: 0,
    yaw: 0.29,
    tilt: 0,
    zoom: 0,
    angle: 0,
    mood: 0,
    look: [0, 0],
    quality,
    full: true,
    w: 1,
    h: 1,
  }
  let current,
    last,
    frame,
    drag,
    dirty = true,
    still = !settings.motion,
    lost = false,
    disposed = false
  let trial = null,
    results = null,
    probe = null
  const pins = pinMap(view, (group) => {
    if (group) {
      // A dorsal insertion is hidden on a face-on portrait.
      pose.yaw =
        group === 'wings' || group === 'tail'
          ? Math.PI - 0.42
          : group === 'legs' || group === 'arms'
            ? 0.82
            : 0
      pose.tilt = group === 'crest' ? 0.28 : 0
    }
    dirty = true
  })
  let timer
  function say(text) {
    clearTimeout(timer)
    message.textContent = text
    timer = setTimeout(() => {
      message.textContent = ''
    }, 2600)
  }
  function pause() {
    $('[data-act="cab-play"]').innerHTML = icon('Hourglass') + (still ? 'Animer' : 'Figer')
  }
  function change(step) {
    current = select(step)
    const { row, sample, rows, index, live, rig } = current
    optics.resetHistory()
    view.set(sample)
    pins.change()
    $('#salon-count').textContent = index + 1 + ' / ' + rows.length
    $('#salon-family').textContent = row.id + ' · ' + species[rig]
    $('#salon-title').innerHTML = cap(row.name)
    $('#salon-variant').textContent = live ? 'Résident de la demeure' : 'Étude · Graine 42'
    pose.look = [0, 0]
    dirty = true
    if (status) {
      results = null
      status.textContent = ''
      $('[data-act="cab-data"]').disabled = true
    }
    say('')
  }
  function draw(values) {
    const level = view.pose({ ...values, focus: pins.focus() })
    renderer.shadowMap.enabled = settings.cinema && settings.shadows && values.quality >= 0.75
    renderer.shadowMap.type = T.PCFSoftShadowMap
    const options = still || values.dt === 0 ? { ...settings, freeze: true } : settings
    optics.render(scene, camera, 0.113, values.quality, options, view.field)
    pins.draw(camera)
    return level
  }
  function run(ms) {
    if (disposed || lost) return
    frame = requestAnimationFrame(run)
    if (document.hidden) return
    if (trial) {
      sample(ms)
      return
    }
    const dt = Math.min(0.09, (ms - (last ?? ms)) / 1000)
    last = ms
    if (still && !dirty) return
    pose.dt = still ? 0.84 : dt
    if (!still) pose.time += dt
    draw(pose)
    dirty = false
  }
  function resize() {
    const area = canvas.getBoundingClientRect()
    if (!area.width || !area.height) return
    const ratio = Math.min(
      quality * Math.min(1.75, devicePixelRatio),
      Math.sqrt(3000000 / (area.width * area.height)),
    )
    const w = Math.max(1, Math.floor(ratio * area.width)),
      h = Math.max(1, Math.floor(ratio * area.height))
    if (pose.w === w && pose.h === h) return
    if (trial) cancel()
    pose.w = w
    pose.h = h
    renderer.setSize(w, h, false)
    dirty = true
  }
  function photo() {
    const area = canvas.getBoundingClientRect()
    const ratio = Math.min(Math.sqrt(4000000 / (area.width * area.height)), Math.max(1, devicePixelRatio))
    const w = Math.max(1, Math.floor(area.width * ratio)),
      h = Math.max(1, Math.floor(area.height * ratio))
    const key = current.row.id + '-lumiere-' + (pose.angle + 1)
    try {
      renderer.setSize(w, h, false)
      draw({ ...pose, w, h, quality: 1, full: true, dt: 0 })
      canvas.toBlob((file) =>
        file ? exportFile(file, key + '.png') : notify('Impossible de prendre la photographie.'),
      )
    } finally {
      renderer.setSize(pose.w, pose.h, false)
      dirty = true
    }
  }
  function lock(active) {
    for (const element of document.querySelectorAll('.salon-controls,.salon-page,.salon-tools,.salon-map')) {
      element.inert = active
    }
    $('[data-act="cab-start"]').textContent = active
      ? 'Interrompre'
      : 'Comparer les détails · 2 × ' + steps + ' images'
    $('[data-act="cab-data"]').disabled = active || !results
  }
  function cancel(done = false) {
    if (!trial) return
    trial = null
    probe.reset()
    lock(false)
    if (!done) status.textContent = 'Parcours interrompu.'
    last = null
    dirty = true
  }
  function beginTrial() {
    pins.hide()
    results = null
    probe ??= createRenderProbe(renderer)
    trial = { passes: [], index: 0 }
    lock(true)
    repeat()
  }
  function repeat() {
    probe.reset()
    view.set(current.sample)
    trial.active = take({ probe, render: (fixed) => draw({ ...pose, ...fixed, full: trial.index === 0 }) })
    trial.flush = 0
  }
  function sample(ms) {
    const { active, index, passes } = trial
    if (!active.tick(ms)) {
      if (active.progress % 10 === 0)
        status.textContent = (index ? 'Adaptatif' : 'Complet') + ' · ' + active.progress + ' / ' + steps
      return
    }
    const data = active.finish()
    if (data.gpu.pending && trial.flush++ < 4) return
    passes.push(data)
    if (!index) {
      trial.index = 1
      repeat()
      return
    }
    results = {
      format: 'abyssarium.portraits/1',
      family: current.row.id,
      width: pose.w,
      height: pose.h,
      quality,
      light: pose.angle,
      passes: { ...optics.passes },
      full: passes[0],
      lod: passes[1],
    }
    const text = passes.map((d) => d.medianMs.toFixed(1) + ' / ' + d.p95Ms.toFixed(1)).join(' → ')
    status.textContent = 'Médiane / P95 en ms · ' + text
    cancel(true)
  }
  function setZoom(z) {
    pose.zoom = T.MathUtils.clamp(z, 0, 1)
    $('#salon-zoom').value = String(Math.round(pose.zoom * 100))
    dirty = true
  }
  function turn(dx, dy) {
    pose.yaw += dx
    pose.tilt = T.MathUtils.clamp(pose.tilt + dy, -0.123, 0.51)
    dirty = true
  }
  function action(key) {
    if (lost) return
    if (key === 'cab-start' && status) {
      if (trial) cancel()
      else beginTrial()
      return
    }
    if (trial) return
    if (key === 'cab-data' && results)
      exportFile(
        new Blob([JSON.stringify(results, null, 2)], { type: 'application/json' }),
        current.row.id + '-details.json',
      )
    if (['cab-map', 'cab-back', 'cab-forward'].includes(key)) return pins.action(key)
    if (key === 'cab-photo') photo()
    if (key === 'cab-reset') {
      pins.hide()
      pose.yaw = pose.tilt = 0
      pose.look = [0, 0]
      setZoom(0)
    }
    if (key === 'cab-closeup') setZoom(pose.zoom > 0.6 ? 0 : 1)
    if (key === 'cab-prev' || key === 'cab-next') change(key === 'cab-prev' ? -1 : 1)
    if (key === 'cab-voice') {
      const reaction = expressions[pose.mood].sound
      if (!settings.volume || !settings.effects) say('Le son est coupé.')
      else if (voice(current.sample, reaction, [0, 1.3, 0])) say(residentCaption(current.sample, reaction))
      else say('Voix indisponible. Réessayez dans un instant.')
    }
    if (key === 'cab-play') {
      still = !still
      pause()
    }
    dirty = true
  }
  const light = $('#salon-light'),
    mood = $('#salon-pose')
  function keydown(e) {
    if (trial || lost || (e.target.matches('input,select') && e.code !== 'F8')) return
    if (e.code === 'KeyI' && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault()
      return action('cab-map')
    }
    if (
      ['F8', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Digit1', 'Digit2', 'Digit3'].includes(e.code)
    ) {
      e.preventDefault()
      if (e.code === 'F8' && !e.repeat) return action('cab-photo')
      if (e.code.startsWith('Digit')) {
        optics.resetHistory()
        light.selectedIndex = pose.angle = Number(e.code.slice(5)) - 1
        dirty = true
      } else
        turn(
          (Number(e.code === 'ArrowRight') - Number(e.code === 'ArrowLeft')) * 0.145,
          (Number(e.code === 'ArrowUp') - Number(e.code === 'ArrowDown')) * 0.065,
        )
    }
  }
  light.onchange = () => {
    optics.resetHistory()
    pose.angle = light.selectedIndex
    dirty = true
  }
  mood.onchange = () => {
    pose.mood = mood.selectedIndex
    dirty = true
  }
  $('#salon-zoom').oninput = (e) => setZoom(Number(e.target.value) / 100)
  canvas.onpointerdown = (e) => {
    if (trial || drag || e.button !== 0) return
    canvas.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
  }
  canvas.onpointermove = (e) => {
    if (trial) return
    const b = canvas.getBoundingClientRect()
    if (drag && drag.id === e.pointerId) {
      turn(((e.clientX - drag.x) * 5.5) / b.width, ((e.clientY - drag.y) * 1.4) / b.height)
      drag.x = e.clientX
      drag.y = e.clientY
    } else if (!still && e.pointerType === 'mouse')
      pose.look = [(2 * (e.clientX - b.x)) / b.width - 1, 1 - (2 * (e.clientY - b.y)) / b.height]
  }
  canvas.onlostpointercapture =
    canvas.onpointerup =
    canvas.onpointercancel =
      (e) => {
        if (drag?.id === e.pointerId) drag = null
      }
  canvas.onwheel = (e) => {
    if (!trial) {
      e.preventDefault()
      setZoom(pose.zoom - Math.sign(e.deltaY) * 0.08)
    }
  }
  function visibility() {
    if (document.hidden) {
      cancel()
      last = null
    }
  }
  function loss() {
    lost = true
    cancel()
    message.textContent = 'Affichage 3D interrompu. Revenez aux blasons.'
  }
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  document.addEventListener('keydown', keydown)
  document.addEventListener('visibilitychange', visibility)
  canvas.addEventListener('webglcontextlost', loss)
  change(0)
  pause()
  resize()
  frame = requestAnimationFrame(run)
  return {
    action,
    dispose() {
      disposed = true
      clearTimeout(timer)
      cancelAnimationFrame(frame)
      probe?.reset()
      observer.disconnect()
      document.removeEventListener('keydown', keydown)
      document.removeEventListener('visibilitychange', visibility)
      canvas.removeEventListener('webglcontextlost', loss)
      view.dispose()
      optics.release()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
