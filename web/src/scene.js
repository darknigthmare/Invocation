import * as T from 'three'
import { roomLoader } from './room-loader.js'
import { selectMirror, endScan } from './mirror.js'
import { wingView } from './wing.js'
import { roomAt } from './wing-plan.js'
import { createGallery } from './gallery-view.js'
import { createEgg } from './egg.js'
import { createRelic } from './relics.js'
import { createStudio } from './studio.js'
import { distantStorm, weather } from './climate.js'
import { manifestationClock, weatherCaption } from './feedback.js'
import { ritualFamily } from './ritual-clock.js'
import { createManifestation } from './manifestation.js'
import { createOffering } from './offering.js'
import { createPortal } from './portal.js'
import { createRift } from './rift.js'
import { navigateRift } from './navigation.js'
import { createBalance } from './balance.js'
import { parcelStatus, selectedParcel } from './delivery.js'
import { createCrypt } from './crypt.js'
import { createSources } from './light-field.js'
import { createOptics } from './optics.js'
import { createHall } from './hall.js'
import { createCreature, detailCreatures } from './creatures.js'
import { game, settings } from './game.js'
import { logical, runningMode } from './controls.js'
import { createRenderProbe } from './render-profile.js'
import { adaptiveDetail, profile } from './performance.js'
import { ambience, sound, heartbeat, acousticFrame, weatherSound } from './sound.js'

export function createScene(viewport, onFocus, onError, onDial, onChest, onPan, onWard, dispatch) {
  const { art, prepare } = roomLoader()
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.outputColorSpace = T.SRGBColorSpace
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(62, 1, 0.04, 80)
  camera.rotation.order = 'YXZ'
  const currentPlace = () =>
    dial?.scene
      ? 'instrument'
      : studio
        ? 'studio'
        : rift
          ? 'rift'
          : inGallery() && gallery.walking
            ? 'confluence'
            : game.place
  let front,
    climate,
    direction,
    lastRain = '',
    roll = -1
  function forecast() {
    const at = game.state?.clock
    if (
      !front ||
      front.day !== at?.day ||
      front.hour !== at?.hour ||
      settings.weather !== climate ||
      settings.artDirection !== direction
    ) {
      climate = settings.weather
      direction = settings.artDirection
      front = weather(at, settings)
    }
    return front
  }
  const optics = createOptics(
    renderer,
    () => ({
      clock: game.state?.clock,
      place: currentPlace(),
      air: forecast(),
      time: settings.motion ? t : 0,
      paused,
    }),
    (state) => {
      dirty = true
      document.body.dataset.lens = state
      if (state === 'fallback')
        onError('Les matières détaillées n’ont pas pu être chargées. Le rendu d’origine reste disponible.')
    },
  )
  const hall = createHall(scene)
  const sources = createSources()
  sources.hall.glass = hall.glass
  const manifestation = createManifestation(scene)
  const ritual = manifestationClock()
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) clear()
    last = performance.now()
    meter.suspend()
    auto.suspend()
  })
  let studio, relic, relicId, relicPose, dial
  const stand = new T.Group()
  stand.position.set(0, 1.36, 0)
  scene.add(stand)
  function displayRelic(id) {
    if (relicId === id) return
    dirty = true
    if (relic) {
      stand.remove(relic.group)
      relic.dispose()
      relic = null
    }
    const resetLens = relicId === 'balance'
    relicId = id
    if (id) {
      if (!relicPose) {
        relicPose = { p: camera.position.clone(), q: camera.quaternion.clone() }
        offering.drop()
        camera.position.set(0, 1.53, 3.05)
        camera.lookAt(stand.position)
        ritual.cancel()
      }
      relic =
        id === 'balance' ? createBalance() : id.startsWith('egg-') ? createEgg(id.slice(4)) : createRelic(id)
      stand.rotation.y = 0
      stand.add(relic.group)
    } else if (relicPose) {
      camera.position.copy(relicPose.p)
      camera.quaternion.copy(relicPose.q)
      offering.hold(game.held)
      relicPose = null
    }
    if (id === 'balance' || resetLens) resize()
  }
  let garden,
    daylight = 0.5
  const inGarden = () => game.place === 'garden'
  const inCrypt = () => game.place === 'crypt'
  let dream
  const inDream = () => game.place === 'dream'
  function enterDream() {
    clearProjection()
    clear()
    dream ??= art.createDream()
    game.place = mode = focus = 'dream'
    game.form.dreamMode = 'single'
    game.form.dreamTip = false
    const { uid } = game.form.dream
    if (uid) game.uid = uid
    offering.drop()
    ambience('dream')
    dream.resize(camera.aspect)
    syncDream()
    onFocus(focus)
  }
  function syncDream() {
    const { dream: d, dreamMode } = game.form
    const entities = game.state.entities
    const subjects = d.uid ? [entities[d.uid]] : []
    if (d.uid && dreamMode === 'flight') {
      const shown = new Set([subjects[0].dream.kind])
      const rest = game.visibleIds.filter((id) => id !== d.uid && entities[id].dream).reverse()
      for (const id of rest) {
        const e = entities[id]
        if (!shown.has(e.dream.kind)) {
          subjects.push(e)
          shown.add(e.dream.kind)
        }
      }
      for (const id of rest)
        if (subjects.length < 3 && !subjects.includes(entities[id])) subjects.push(entities[id])
    }
    dream.sync(game.state.dream, game.catalog.dream.routes, d, subjects, dreamMode)
    dirty = true
  }
  let desk
  const atDesk = () => game.place === 'basket'
  function enterBasket() {
    clearProjection()
    clear()
    desk ??= art.createBasket()
    game.place = mode = focus = 'basket'
    offering.drop()
    ambience('hall')
    desk.resize(camera.aspect)
    desk.sync(game.state, game.uid, settings.motion, true)
    dirty = true
    onFocus(focus)
  }
  let mill
  const inMill = () => game.place === 'mortar'
  function enterMortar() {
    clearProjection()
    clear()
    mill ??= art.createMortar()
    game.place = mode = focus = 'mortar'
    offering.drop()
    ambience('crucible')
    mill.resize(camera.aspect)
    mill.sync(game.state.mortar, false, settings.motion)
    dirty = true
    onFocus(focus)
  }
  let tide
  const inTide = () => game.place === 'tide'
  function enterTide() {
    clearProjection()
    clear()
    tide ??= art.createTide()
    game.place = mode = focus = 'tide'
    game.form.tideMode = 'single'
    const { uid } = game.form.tide
    if (uid) game.uid = uid
    offering.drop()
    ambience('tide')
    tide.resize(camera.aspect)
    syncTide()
    onFocus(focus)
  }
  function syncTide() {
    const { tide: a, tideMode } = game.form
    const entities = game.state.entities
    const subjects = a.uid ? [entities[a.uid]] : []
    if (a.uid && tideMode === 'shoal')
      subjects.push(
        ...game.visibleIds
          .filter((id) => id !== a.uid && entities[id].tide)
          .slice(-2)
          .map((id) => entities[id]),
      )
    tide?.sync(a, subjects, tideMode)
    dirty = true
  }
  let mirror
  const inMirror = () => game.place === 'mirror'
  function enterMirror() {
    clearProjection()
    clear()
    mirror ??= art.createMirrorView()
    game.place = mode = focus = 'mirror'
    game.form.mirrorZoom = -1
    game.form.mirrorRoom = null
    offering.drop()
    ambience('mirror')
    mirror.inspect(-1)
    mirror.resize(camera.aspect)
    syncMirror()
    onFocus(focus)
  }
  function syncMirror() {
    selectMirror()
    const { uid, state, visibleIds } = game
    mirror?.sync(uid, visibleIds.includes(uid) ? game.entity : null, state.mirror, state.reports[uid])
    dirty = true
  }
  let crucible
  const inCrucible = () => game.place === 'crucible'
  function enterCrucible() {
    clearProjection()
    clear()
    crucible ??= art.createCrucible()
    game.place = mode = focus = 'crucible'
    const { uid } = game.form.astral
    if (uid) game.uid = uid
    offering.drop()
    ambience('crucible')
    crucible.resize(camera.aspect)
    syncCrucible()
    onFocus(focus)
  }
  function syncCrucible() {
    const a = game.form.astral
    crucible?.sync(a, game.state.entities[a.uid])
    dirty = true
  }
  let salon
  const inSalon = () => game.place === 'whisper'
  let gantry
  const onBridges = () => game.place === 'gantry'
  function enterGantry() {
    clearProjection()
    clear()
    gantry?.dispose()
    game.form.moving = null
    gantry = art.createGantry(
      game,
      settings,
      () => {
        if (onBridges()) onFocus('gantry')
      },
      dispatch,
    )
    game.place = mode = focus = 'gantry'
    offering.drop()
    ambience('wing')
    gantry.resize(camera.aspect)
    gantry.update(0, quality())
    dirty = true
    onFocus(focus)
  }
  let wing, myr
  const inWing = () => game.place === 'wing'
  let gallery
  const inGallery = () => game.place === 'gallery'
  const inDepot = () => game.place === 'depot'
  let depot,
    depotScene,
    chestView = false
  let crypt, cryptScene, projection, projectedKey
  const rings = []
  const dialRay = new T.Raycaster()
  function cursor(e) {
    const box = canvas.getBoundingClientRect()
    return new T.Vector2(
      (2 * (e.clientX - box.left)) / box.width - 1,
      1 - (2 * (e.clientY - box.top)) / box.height,
    )
  }
  function pickObject(e) {
    if (
      paused ||
      !(relicId === 'balance' || inWing() || inGallery() || inDepot() || (inCrypt() && game.state.crypt))
    )
      return
    const ndc = cursor(e)
    if (inWing()) return wing?.pick(ndc, dialRay)
    if (inGallery()) return gallery?.pick(ndc, dialRay)
    dialRay.setFromCamera(ndc, camera)
    if (relicId === 'balance') return relic.pick(dialRay)
    if (inDepot()) return dialRay.intersectObject(depot.chest, true).length ? 'chest' : null
    return dialRay.intersectObjects(rings, false)[0]?.object.userData.cryptRing
  }
  const portal = createPortal(scene)
  const stations = [...hall.stations, { id: 'portal', x: 0, y: 2.75, z: 4.95, view: [0, 1.2] }]
  let rift,
    traveller,
    portalPreview = false,
    responding = 0
  let dirty = true
  const offering = createOffering(scene, camera, () => {
    dirty = true
  })
  const { domElement: canvas } = renderer
  viewport.append(canvas)
  canvas.addEventListener('webglcontextlost', () =>
    onError('Contexte 3D perdu. Rechargez la partie sauvegardée.'),
  )
  const keys = new Set(),
    stick = { x: 0, z: 0 },
    pointer = {},
    ray = new T.Vector3(),
    ahead = new T.Vector3()
  let running = false,
    paused = false,
    focus = '',
    t = 0,
    last = 0,
    steps = 0,
    beast,
    signature,
    mode = 'ritual',
    nextFrame
  const auto = adaptiveDetail(),
    meter = profile(),
    readout = document.querySelector('#meter')
  const measuredPasses = {}
  let lastReadout = -Infinity,
    costs
  const pad = { x: 0, z: 0, yaw: 0, pitch: 0 },
    sprint = runningMode()
  function resetProfile() {
    meter.reset()
    costs?.reset()
    readout.hidden = true
    lastReadout = -Infinity
  }
  function exportProfile() {
    const report = meter.report()
    if (!report) return false
    Object.assign(report, costs.report())
    report.settings = Object.fromEntries(
      [
        'meshLOD',
        'cinema',
        'atmosphere',
        'ao',
        'temporal',
        'indirect',
        'glossy',
        'shadows',
        'bloom',
        'reflections',
        'motion',
        'motionBlur',
      ].map((k) => [k, !!settings[k]]),
    )
    report.settings.artDirection = settings.artDirection
    report.settings.weather = settings.weather
    report.cinematic = lightingAvailable()
    report.passes = { ...measuredPasses }
    const download = document.createElement('a')
    download.download = 'Abyssarium-temps-image.json'
    download.href = URL.createObjectURL(
      new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' }),
    )
    download.click()
    setTimeout(() => URL.revokeObjectURL(download.href), 30000)
    return true
  }
  function measure(ms) {
    if (!settings.performanceHUD || paused) return
    const view = studio
      ? 'duo'
      : relicId ||
        (studying
          ? 'portrait'
          : rift
            ? game.theme
            : inGallery() && gallery.walking
              ? 'confluence'
              : inMirror() && mirror.flight
                ? 'airlock'
                : inWing() && myr.detail
                  ? 'myr'
                  : game.place)
    costs ??= createRenderProbe(renderer)
    if (meter.record(ms, view, canvas.width, canvas.height, quality())) {
      costs.reset()
      lastReadout = -Infinity
    }
    if (ms - lastReadout < 500) return
    lastReadout = ms
    const data = meter.report()
    readout.hidden = false
    if (!data) {
      readout.textContent = 'Mesure en cours…'
      return
    }
    const { gpu } = costs.report()
    const chip = gpu.available ? (gpu.medianMs == null ? '…' : gpu.medianMs.toFixed(1) + ' ms') : 'n.d.'
    const tail = (value, n) => (value == null ? data.frames + '/' + n : value.toFixed(1) + ' ms')
    const compact = innerWidth < 720
    readout.textContent =
      data.fps.toFixed(1) +
      ' i/s · ' +
      (compact ? '' : data.medianMs.toFixed(1) + ' ms · ') +
      'P95 ' +
      tail(data.p95Ms, 20) +
      ' · P99 ' +
      tail(data.p99Ms, 100) +
      ' · GPU ' +
      chip +
      (compact ? '' : ' · ' + data.width + '×' + data.height)
  }
  const lamp = new T.PointLight(0xff3514, 0, 8)
  lamp.position.set(0, 1.2, 0.9)
  scene.add(lamp)
  // Keep the 3D view still behind the menus. On slow GPUs adapt the internal
  // resolution without scaling text, hit areas, or the user's camera.
  let side = false,
    drawing = false,
    studying = false,
    zoom = 1
  const quality = () => (settings.quality === 'auto' ? auto.quality : Number(settings.quality))
  const lightingAvailable = () => optics.available(quality(), settings)
  function resize() {
    meter.suspend()
    optics.resetHistory()
    dirty = true
    camera.aspect = innerWidth / innerHeight
    studio?.resize(camera.aspect)
    gallery?.resize()
    salon?.resize(camera.aspect)
    crucible?.resize(camera.aspect)
    dream?.resize(camera.aspect)
    mill?.resize(camera.aspect)
    desk?.resize(camera.aspect)
    tide?.resize(camera.aspect)
    mirror?.resize(camera.aspect)
    wing?.resize(camera.aspect)
    gantry?.resize(camera.aspect)
    myr?.resize()
    camera.fov = Math.min(86, 62 / Math.min(1, camera.aspect ** 0.55))
    if (studying) camera.fov /= zoom
    if (inDepot() && chestView) faceChest()
    if (relicId === 'balance') {
      const narrow = Math.min(1, camera.aspect / 1.24)
      camera.fov = Math.min(85, 52 / Math.sqrt(narrow))
      camera.position.set(
        0,
        2.45,
        Math.max(2.85, 1.48 / (camera.aspect * Math.tan((camera.fov * Math.PI) / 360))),
      )
      camera.lookAt(0, 1.18, 0)
    }
    if (drawing) {
      camera.position.set(
        0,
        0.047 + 2.9 / Math.tan((camera.fov * Math.PI) / 360) / Math.min(1, camera.aspect),
        0,
      )
      camera.rotation.set(-Math.PI / 2, 0, 0, 'YXZ')
    }
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(1.75, devicePixelRatio) * quality())
    renderer.setSize(innerWidth, innerHeight)
  }
  window.addEventListener('resize', resize)
  function composition() {
    dirty = true
    // Keep the focus in the unobstructed part of the screen.
    if (side && innerWidth > 820) {
      const offset = (Math.min(480, innerWidth * 0.95) + innerWidth * 0.03) / 2
      camera.setViewOffset(innerWidth, innerHeight, -offset, 0, innerWidth, innerHeight)
    } else camera.clearViewOffset()
  }
  window.addEventListener('resize', composition)
  // Every room switch, menu and loss of focus releases the current gesture.
  function clear() {
    ritual.cancel()
    keys.clear()
    sprint.clear()
    pad.x = pad.z = pad.yaw = pad.pitch = 0
    meter.suspend()
    auto.suspend()
    stick.x = stick.z = 0
    pointer.id = null
    cancelGift()
    canvas.style.cursor = ''
    document.querySelector('#joystick i').style.transform = ''
  }
  window.addEventListener('blur', clear)
  window.addEventListener('keydown', (e) => {
    if (
      !running ||
      paused ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      e.target.matches?.('select,input,textarea')
    )
      return
    const code = logical(settings.bindings, e.code)
    if (['Tab', 'Space'].includes(e.code) && ['KeyA', 'KeyW', 'KeyS', 'KeyD', 'ShiftLeft'].includes(code))
      e.preventDefault()
    keys.add(code)
  })
  window.addEventListener('keyup', (e) => keys.delete(logical(settings.bindings, e.code)))
  function pan(dx, dy) {
    dirty = true
    if (dx || dy) traveller?.cancel()
    const gain = 0.000065 * settings.sensitivity
    if (onBridges() && !studio && !relic) return gantry.turn(-dx * gain, -dy * gain)
    if (inGallery()) return gallery.pan(-dx * gain * camera.aspect * 2.15, dy * gain * 2.8)
    if (relic) {
      stand.rotation.y += dx * gain * 2.7
      return
    }
    if (studio) return studio.rotate(dx * gain * 2.7)
    if (studying && beast) {
      beast.group.rotation.y += dx * gain * 2.7
    } else camera.rotation.y -= dx * gain
    camera.rotation.x = T.MathUtils.clamp(camera.rotation.x - dy * gain, -1.47, 1.47)
  }
  function magnify(step) {
    dirty = true
    zoom = T.MathUtils.clamp(zoom + step, 0.85, 2.4)
    camera.fov = Math.min(86, 62 / Math.min(1, camera.aspect ** 0.55)) / zoom
    camera.updateProjectionMatrix()
  }
  canvas.addEventListener('wheel', (e) => {
    if (studying) magnify(-Math.sign(e.deltaY) * 0.1)
  })
  canvas.addEventListener('pointerdown', (e) => {
    if (paused || pointer.id != null || e.button !== 0) return
    if (inSalon()) {
      if (!salon.grab(cursor(e), dialRay)) return
      canvas.style.cursor = 'grabbing'
      dirty = true
    }
    pointer.source = inWing() ? roomAt(game.state.wing.rooms, pickObject(e)) : null
    pointer.drag = false
    Object.assign(pointer, { id: e.pointerId, x: e.clientX, y: e.clientY, travel: 0 })
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointermove', (e) => {
    if (pointer.id == null && e.pointerType === 'mouse') {
      const match = inSalon() && !paused ? salon.pick(cursor(e), dialRay) : pickObject(e)
      canvas.style.cursor = match != null ? 'pointer' : ''
    }
    if (e.pointerId !== pointer.id || paused) return
    pointer.travel += Math.hypot(e.clientX - pointer.x, e.clientY - pointer.y)
    if (inSalon()) {
      salon.drag(cursor(e), dialRay)
      dirty = true
    } else if (inWing()) {
      if (!pointer.drag && pointer.travel > 9 && ['store', 'dome', 'lab'].includes(pointer.source)) {
        pointer.drag = true
        dispatch('wing-edit:' + pointer.source)
        canvas.style.cursor = 'grabbing'
      }
    } else pan(e.clientX - pointer.x, e.clientY - pointer.y)
    pointer.x = e.clientX
    pointer.y = e.clientY
  })
  canvas.addEventListener('pointerup', (e) => {
    if (e.pointerId !== pointer.id || e.button !== 0) return
    if (inSalon()) {
      const charm = salon.release(cursor(e), dialRay, pointer.travel <= 9)
      canvas.style.cursor = ''
      dirty = true
      if (charm) dispatch('present:' + charm)
      return
    }
    if (inWing()) {
      const slot = pickObject(e)
      canvas.style.cursor = ''
      if (pointer.drag) {
        if (game.form.moving !== pointer.source) return
        return dispatch(slot == null ? 'wing-cancel' : 'wing-slot:' + slot)
      }
      if (pointer.travel <= 9 && slot != null) dispatch('wing-slot:' + slot)
      return
    }
    if (pointer.travel > 6) return
    if (onBridges() && !paused && gantry.pick(cursor(e), dialRay)) return onChest()
    const index = pickObject(e)
    if (index != null && inGallery()) return onWard(index)
    if (index === 'count' || index === 'target') return onPan(index, e.shiftKey)
    if (index === 'chest') return onChest()
    if (index != null) onDial(index, e.shiftKey)
  })
  canvas.addEventListener('pointercancel', (e) => {
    if (e.pointerId === pointer.id && inWing() && pointer.drag) dispatch('wing-cancel')
  })
  canvas.addEventListener('lostpointercapture', (e) => {
    if (e.pointerId !== pointer.id) return
    if (inSalon()) cancelGift()
    pointer.id = null
  })
  const joystick = document.getElementById('joystick')
  const moveStick = (e) => {
    if (!joystick.hasPointerCapture(e.pointerId)) return
    const rect = joystick.getBoundingClientRect()
    stick.x = T.MathUtils.clamp(((e.clientX - rect.x) / rect.width) * 2 - 1, -1, 1)
    stick.z = T.MathUtils.clamp(((e.clientY - rect.y) / rect.height) * 2 - 1, -1, 1)
    joystick.firstElementChild.style.transform = `translate(${stick.x * 25}px,${stick.z * 25}px)`
  }
  joystick.onpointerdown = (e) => {
    joystick.setPointerCapture(e.pointerId)
    moveStick(e)
  }
  joystick.onpointermove = moveStick
  joystick.onlostpointercapture = clear
  function move(dt, raw = dt) {
    if (inWing() || inSalon() || inCrucible() || inDream() || atDesk() || inMill() || inTide() || inMirror())
      return
    const key = (k) => Number(keys.has(k))
    const dx = key('KeyD') - key('KeyA') + stick.x + pad.x,
      dz = key('KeyS') - key('KeyW') + stick.z + pad.z
    if (onBridges()) {
      gantry.turn(
        (key('ArrowLeft') - key('ArrowRight') - pad.yaw) * 1.71 * dt,
        (key('ArrowUp') - key('ArrowDown') - pad.pitch) * 1.29 * dt,
      )
      return gantry.travel(dx, dz, dt, raw, sprint.active(settings.toggleSprint))
    }
    if (inGallery()) {
      if (dx || dz || keys.size || pad.yaw || pad.pitch)
        gallery.pan(
          (dx + pad.yaw + key('ArrowRight') - key('ArrowLeft')) * dt * 4,
          (dz + pad.pitch + key('ArrowDown') - key('ArrowUp')) * dt * 4,
        )
      return
    }
    if (pad.yaw || pad.pitch) pan(pad.yaw * dt * 550, pad.pitch * dt * 415)
    camera.rotation.y += (key('ArrowLeft') - key('ArrowRight')) * dt * 1.7
    camera.rotation.x = T.MathUtils.clamp(
      camera.rotation.x + (key('ArrowUp') - key('ArrowDown')) * dt * 1.3,
      -1.47,
      1.47,
    )
    const length = Math.hypot(dx, dz)
    if (length > 0.02 || [...keys].some((k) => k.startsWith('Arrow'))) traveller?.cancel()
    const assisted = traveller?.steer(Math.min(0.35, raw)) || 0
    if (length > 0.02 || assisted > 0) {
      const theta = camera.rotation.y,
        c = Math.cos(theta),
        s = Math.sin(theta)
      const velocity = ((sprint.active(settings.toggleSprint) ? 4.7 : 2.9) * dt) / Math.max(1, length)
      const p = camera.position,
        x = p.x + (dx * c + dz * s) * velocity,
        z = p.z + (dz * c - dx * s) * velocity
      const world = rift || (inGarden() ? garden : inCrypt() ? crypt : inDepot() ? depot : hall)
      if (length > 0.02) {
        if (world.canWalk(x, p.z)) p.x = x
        if (world.canWalk(p.x, z)) p.z = z
      }
      const previous = Math.floor(steps)
      steps += (assisted + velocity * length) * 1.55
      if (Math.floor(steps) > previous) sound('step')
    }
    camera.position.y = 1.65 + (settings.motion && length > 0.02 ? Math.sin(steps * Math.PI) * 0.032 : 0)
    if (traveller) {
      traveller.hud()
      return
    }
    camera.getWorldDirection(ahead)
    let id = '',
      best = -1
    if (inGarden() || inCrypt() || inDepot()) {
      game[game.place + 'Pose'] = {
        x: camera.position.x,
        z: camera.position.z,
        pitch: camera.rotation.x,
        yaw: camera.rotation.y,
      }
      if (!inGarden()) return
      garden.beds.forEach(([x, z], i) => {
        ray.set(x, 1.42, z).sub(camera.position)
        const distance = ray.length(),
          weight = ray.normalize().dot(ahead)
        if (distance < 3.6 && weight > 0.55 && weight > best) {
          id = 'bed' + i
          best = weight
        }
      })
    } else
      for (const a of stations) {
        ray.set(a.x, a.y, a.z).sub(camera.position)
        const distance = ray.length(),
          weight = ray.normalize().dot(ahead)
        if (distance < (a.id === 'ritual' ? 5.2 : 4.15) && weight > 0.66 && weight > best) {
          id = a.id
          best = weight
        }
      }
    if (id !== focus) {
      focus = id
      onFocus(id)
    }
  }
  function syncSalon() {
    const ids = game.visibleIds
    if (!ids.includes(game.uid) && ids.length) game.uid = ids[0]
    salon.sync(game.uid, ids.length ? game.entity : null)
    dirty = true
  }
  function enterWhisper() {
    clearProjection()
    clear()
    salon ??= art.createWhisperView()
    game.place = mode = focus = 'whisper'
    offering.drop()
    game.form.portrait = false
    salon.frameFace(false)
    ambience('whisper')
    salon.resize(camera.aspect)
    syncSalon()
    onFocus(focus)
  }
  function cancelGift() {
    if (!salon) return
    salon.cancel()
    dirty = true
  }
  function enterWing() {
    clearProjection()
    clear()
    wing ??= art.createWingView()
    myr ??= art.createMyr(wing.scene)
    myr.inspect(false)
    game.form.moving = null
    game.place = mode = focus = 'wing'
    offering.drop()
    ambience('wing')
    wing.resize(camera.aspect)
    syncWing()
    onFocus(focus)
  }
  function syncWing() {
    if (!inWing() || !wing) return
    wing.sync(...wingView())
    dirty = true
  }
  function enterGallery() {
    clearProjection()
    clear()
    gallery ??= createGallery()
    game.place = mode = focus = 'gallery'
    offering.drop()
    ambience('gallery')
    gallery.frameCell(false)
    dirty = true
    onFocus(focus)
  }
  function frameCell(value) {
    if (!inGallery() || !gallery) return
    gallery.frameCell(value)
    dirty = true
  }
  function faceChest() {
    chestView = true
    camera.position.set(0, 2.4, camera.aspect < 0.9 ? 2.7 : 2)
    camera.lookAt(0, 1.45, 0)
    dirty = true
  }
  function leaveChest() {
    if (!chestView) return
    chestView = false
    const pose = game.depotPose
    camera.position.set(pose.x, 1.65, pose.z)
    camera.rotation.set(pose.pitch, pose.yaw, 0, 'YXZ')
    dirty = true
  }
  function enterDepot(restore = false) {
    clearProjection()
    clear()
    if (!depot) {
      depotScene = new T.Scene()
      depot = art.createDepot(depotScene)
    }
    game.place = mode = focus = 'depot'
    offering.drop()
    ambience('depot')
    camera.far = 80
    camera.updateProjectionMatrix()
    const pose = restore && game.depotPose
    if (
      pose &&
      [pose.x, pose.z, pose.pitch, pose.yaw].every(Number.isFinite) &&
      depot.canWalk(pose.x, pose.z)
    ) {
      camera.position.set(pose.x, 1.65, pose.z)
      camera.rotation.set(T.MathUtils.clamp(pose.pitch, -1.47, 1.47), pose.yaw, 0, 'YXZ')
    } else {
      camera.position.set(0, 1.65, 3.6)
      camera.lookAt(0, 1.86, 0)
    }
    move(0)
    onFocus(focus)
    dirty = true
  }
  function faceAltar() {
    camera.position.set(0, 1.65, 4.4)
    camera.lookAt(0, 1.35, 0)
    move(0)
    dirty = true
  }
  function enterCrypt(restore = false) {
    clear()
    if (!crypt) {
      cryptScene = new T.Scene()
      crypt = createCrypt(cryptScene)
      cryptScene.traverse((node) => {
        if (node.userData.cryptRing != null) rings.push(node)
      })
    }
    game.place = 'crypt'
    mode = 'crypt'
    offering.drop()
    ambience('crypt')
    camera.far = 80
    camera.updateProjectionMatrix()
    const pose = restore && game.cryptPose
    focus = 'crypt'
    onFocus(focus)
    if (
      pose &&
      [pose.x, pose.z, pose.yaw, pose.pitch].every(Number.isFinite) &&
      crypt.canWalk(pose.x, pose.z)
    ) {
      camera.position.set(pose.x, 1.65, pose.z)
      camera.rotation.set(T.MathUtils.clamp(pose.pitch, -1.47, 1.47), pose.yaw, 0, 'YXZ')
    } else faceAltar()
    refreshProjection()
  }
  function clearProjection() {
    projection?.dispose()
    projection = null
    projectedKey = null
  }
  function refreshProjection() {
    dirty = true
    const seal = game.state.crypt
    const source = seal && game.state.entities[seal.source]
    if (!source || !game.shown(source)) return clearProjection()
    const anatomy = seal.appearance || source.anatomy
    const key = JSON.stringify([seal.source, source.genome.seed, anatomy])
    if (key !== projectedKey) {
      clearProjection()
      projection = createCreature(
        source.genome.rig,
        Number(BigInt(source.genome.seed) % 4294967296n),
        anatomy,
        source.genome.family,
      )
      projection.group.position.y = 0.21
      projection.group.scale.setScalar(Math.min(1, 108 / (anatomy.scale_percent || 100)))
      cryptScene.add(projection.group)
      projectedKey = key
    }
    const marks = seal.rings.filter((symbol, i) => symbol === seal.target[i]).length
    projection.resonance.value = 0.52 + marks * 0.16
  }
  function enterGarden(restore = false) {
    clearProjection()
    clear()
    garden ??= art.createGarden()
    game.place = 'garden'
    mode = 'garden'
    offering.drop()
    ambience('garden')
    camera.far = 120
    camera.updateProjectionMatrix()
    const pose = restore && game.gardenPose
    if (
      pose &&
      [pose.x, pose.z, pose.yaw, pose.pitch].every(Number.isFinite) &&
      garden.canWalk(pose.x, pose.z)
    ) {
      camera.position.set(pose.x, 1.65, pose.z)
      camera.rotation.set(T.MathUtils.clamp(pose.pitch, -1.47, 1.47), pose.yaw, 0, 'YXZ')
    } else {
      camera.position.set(0, 1.65, 7)
      camera.rotation.set(0.065, 0, 0, 'YXZ')
    }
    focus = ''
    onFocus('')
    move(0)
    dirty = true
  }
  function visitBed(i) {
    const [x, z] = garden.beds[i]
    const [cx, cz] = [
      [-1.48, 3.55],
      [1.48, 3.55],
      [0, -1.62],
    ][i]
    camera.position.set(cx, 1.65, cz)
    camera.lookAt(x, 1.47, z)
    move(0)
    dirty = true
  }
  function returnToHall() {
    game.place = 'hall'
    changeWorld()
  }
  function showCreature(strike = false) {
    if (onBridges()) {
      dirty = true
      return
    }
    if (atDesk()) {
      desk?.sync(game.state, game.uid, settings.motion)
      dirty = true
      return
    }
    if (inMill()) {
      mill?.sync(game.state.mortar, strike === true, settings.motion)
      dirty = true
      return
    }
    if (inDream()) return syncDream()
    if (inTide()) return syncTide()
    if (inMirror()) return syncMirror()
    if (inCrucible()) return syncCrucible()
    if (inSalon()) return syncSalon()
    if (inWing()) return syncWing()
    if (inGallery()) {
      gallery.sync()
      dirty = true
      return
    }
    if (inCrypt()) return refreshProjection()
    const e = game.entity
    const enabled = game.shown(e)
    const key = enabled ? JSON.stringify([game.uid, e.anatomy, e.echo_of]) : ''
    if (signature !== key || e?.habitat) ritual.cancel()
    if (signature !== key) {
      if (beast) {
        scene.remove(beast.group)
        beast.dispose()
        beast = null
      }
      if (enabled) {
        beast = createCreature(
          e.genome.rig,
          Number(BigInt(e.genome.seed) % 4294967296n),
          e.anatomy,
          e.genome.family,
        )
        if (e.echo_of) beast.resonance.value = 0.29
        scene.add(beast.group)
      }
      signature = key
    }
    dirty = true
    if (!beast) return
    const housed = e.habitat != null
    beast.group.position.set(housed ? 8 : 0, housed ? 0.1 : 0.05, housed ? -3 : 0)
    beast.group.rotation.y = housed ? -Math.PI / 2 : 0
    beast.enclose(housed ? 'hall' : null)
  }
  function visit(id) {
    optics.resetHistory()
    clear()
    dirty = true
    mode = id
    const a = stations.find((s) => s.id === id)
    const [x, z] = id === 'habitat' ? [4.28, -3] : a.view
    camera.position.set(x, 1.65, z)
    camera.lookAt(
      a.x,
      id === 'ritual' ? (game.entity && !game.entity.habitat ? 1.24 : 0.88) : id === 'habitat' ? 1.43 : a.y,
      a.z,
    )
    focus = ''
    move(0)
  }
  // The held vial belongs to the camera in the hall. When rendering the
  // separate expedition scene Three.js won't update that parent chain.
  const emitter = new T.Vector3()
  let restoreDetail
  function renderWorld(photo = false) {
    if (!photo) {
      const room = currentPlace()
      const sky = forecast()
      const soundRoll = paused ? -1 : (distantStorm(sky, t, settings)?.roll ?? -1)
      weatherSound(room, sky, camera.rotation.y, settings.spatialAudio, soundRoll)
      const drops =
        sky.rain > 0.07
          ? room === 'garden'
            ? 'Pluie sur la verrière'
            : room === 'gantry' || room === 'confluence' || room === 'crucible'
              ? 'Pluie battante'
              : 'Pluie au loin'
          : sky.snow > 0.1
            ? 'Vent dans la neige'
            : ''
      if (!paused) {
        if (soundRoll >= 0 && soundRoll !== roll) {
          roll = soundRoll
          weatherCaption('Roulement de tonnerre')
        } else if (drops && lastRain !== drops) weatherCaption(drops)
        lastRain = drops
      }
    }
    if (photo || paused || !settings.performanceHUD || !costs) return renderPasses(photo)
    const frame = costs.measure(renderPasses)
    for (const k of Object.keys(measuredPasses)) delete measuredPasses[k]
    Object.assign(measuredPasses, optics.passes)
    return frame
  }
  function renderStage(world, lens, q, options, source) {
    const shadow = renderer.shadowMap
    const { enabled, type } = shadow
    shadow.enabled = settings.shadows && settings.cinema && q >= 0.75
    shadow.type = T.PCFSoftShadowMap
    try {
      return optics.render(world, lens, 0.104, q, options, source)
    } finally {
      shadow.enabled = enabled
      shadow.type = type
    }
  }
  function renderPasses(photo = false) {
    const current =
      rift?.scene || (inGarden() ? garden.scene : inCrypt() ? cryptScene : inDepot() ? depotScene : scene)
    if (current !== scene) camera.updateMatrixWorld()
    const q = quality()
    if (dial?.scene) {
      const lens = photo ? dial.picture : dial.camera
      const reset = () => detailCreatures(dial.scene, dial.camera, q, !settings.meshLOD)
      if (photo) restoreDetail = reset
      detailCreatures(dial.scene, lens, q, photo || !settings.meshLOD)
      return renderStage(dial.scene, lens, q, { ...settings, freeze: true, capture: photo })
    }
    if (dial) {
      // The board lives in the hall. Preserve the walking camera and keep
      // any item in the player's hand outside the overhead shot.
      const lens = photo ? dial.picture : dial.camera
      hall.detail(photo ? 1 : q)
      hall.ribbons.visible = !lightingAvailable()
      const show = beast?.group.visible
      const visible = camera.visible
      try {
        camera.visible = false
        if (beast) beast.group.visible = false
        acousticFrame(lens, stand.position, game.state.clock.daylight)
        return optics.render(
          scene,
          lens,
          0.105,
          q,
          { ...settings, freeze: true, capture: photo },
          sources.hall,
        )
      } finally {
        if (beast) beast.group.visible = show
        camera.visible = visible
      }
    }
    const view =
      studio ||
      (onBridges() ? gantry : null) ||
      (inDream()
        ? dream
        : atDesk()
          ? desk
          : inMill()
            ? mill
            : inTide()
              ? tide
              : inMirror()
                ? mirror
                : inCrucible()
                  ? crucible
                  : inSalon()
                    ? salon
                    : inWing()
                      ? myr.detail
                        ? myr
                        : wing
                      : inGallery()
                        ? gallery
                        : null)
    const world = view?.scene || current
    const lens = view?.camera || camera
    if (photo) restoreDetail = () => detailCreatures(world, lens, q, !settings.meshLOD)
    detailCreatures(world, lens, q, photo || !settings.meshLOD)
    const hallView = current === scene && !view
    if (hallView) {
      hall.detail(photo ? 1 : q)
      const point = stations.find((s) => s.id === focus)
      if (relic) emitter.copy(stand.position)
      else if (beast && !drawing && (!point || point.id === (game.entity?.habitat ? 'habitat' : 'ritual'))) {
        emitter.copy(beast.group.position)
        emitter.y += 1.2
      } else if (point) emitter.set(point.x, point.y, point.z)
      else emitter.set(0, 1.2, 0)
    }
    const aisle = inGallery() && !studio ? gallery : null
    acousticFrame(
      view?.camera || camera,
      hallView ? emitter : aisle?.speaker,
      game.state.clock.daylight,
      aisle?.glazing,
    )
    const opticsOptions = photo || paused ? { ...settings, freeze: true, capture: photo } : settings
    if (studio) return optics.render(studio.scene, studio.camera, 0.115, q, opticsOptions)
    if (inDream()) return optics.render(dream.scene, dream.camera, 0.096, q, opticsOptions, sources.dream)
    if (
      onBridges() ||
      atDesk() ||
      inMill() ||
      (inMirror() && mirror.flight) ||
      (inGallery() && gallery.walking)
    ) {
      const stage = onBridges() ? gantry : atDesk() ? desk : inMill() ? mill : inMirror() ? mirror : gallery
      return renderStage(
        stage.scene,
        stage.camera,
        q,
        opticsOptions,
        inGallery() ? sources.confluence : undefined,
      )
    }
    if (inTide()) return optics.render(tide.scene, tide.camera, 0.096, q, opticsOptions, sources.tide)
    if (inMirror()) return optics.render(mirror.scene, mirror.camera, 0.103, q, opticsOptions, sources.mirror)
    if (inCrucible())
      return optics.render(crucible.scene, crucible.camera, 0.105, q, opticsOptions, sources.crucible)
    if (inSalon()) return optics.render(salon.scene, salon.camera, 0.095, q, opticsOptions, sources.chamber)
    if (inWing() && myr.detail) return optics.render(myr.scene, myr.camera, 0.12, q, opticsOptions)
    if (inWing()) return optics.render(wing.scene, wing.camera, 0.095, q, opticsOptions)
    if (inGallery())
      return optics.render(gallery.scene, gallery.camera, 0.09, q, opticsOptions, sources.gallery)
    if (current === scene) {
      // The inexpensive ribbons remain available on the direct render path.
      hall.ribbons.visible = !lightingAvailable()
      sources.hall.direction.set(-hall.slope.x, -hall.slope.y, -1).normalize()
      sources.hall.power = 1.05 + daylight * 1.15
    }
    const sun = rift ? sources.rift : sources[game.place]
    optics.render(current, camera, rift || inGarden() ? 0.12 : 0.105, q, opticsOptions, sun)
  }
  async function photograph() {
    meter.suspend()
    auto.suspend()
    const ratio = renderer.getPixelRatio()
    // Keep fine detail even in Performance mode. Cap the export at 4 MP.
    const exportRatio = Math.min(Math.sqrt(4000000 / (innerWidth * innerHeight)), Math.max(1, ratio))
    let snapshot
    const portrait = inWing() && myr.detail
    try {
      if (portrait) myr.resize(true)
      if (onBridges()) gantry.detail(quality(), true)
      if (exportRatio !== ratio) renderer.setPixelRatio(exportRatio)
      renderWorld(true)
      snapshot = new Promise((resolve) => canvas.toBlob(resolve, 'image/png'))
    } finally {
      restoreDetail?.()
      restoreDetail = null
      hall.detail(quality())
      if (portrait) myr.resize()
      if (onBridges()) gantry.detail(quality(), false)
      if (exportRatio !== ratio) renderer.setPixelRatio(ratio)
      dirty = true
    }
    const blob = await snapshot
    if (!blob) throw Error('Impossible de créer la photo.')
    const link = document.createElement('a')
    link.href = URL.createObjectURL(blob)
    link.download = `Abyssarium-${dial ? (dial.title ?? 'Rose-des-liens') : studio ? 'duo' : relicId || (rift ? game.theme : inDream() ? 'Songes' : atDesk() ? 'Lucioles' : inMill() ? 'Mortier' : inTide() ? 'Marees' : inMirror() ? 'Sas' : inCrucible() ? 'Creuset' : inSalon() ? 'Murmures' : onBridges() ? 'Passerelles' : inWing() ? (portrait ? 'Myr' : 'aile') : inGallery() ? (gallery.walking ? 'Confluence' : 'galerie') : inCrypt() ? 'crypte' : inDepot() ? 'comptoir' : inGarden() ? 'serre' : studying ? game.entity.genome.family : 'sanctuaire')}-${Date.now()}.png`
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 30000)
  }
  function frame(ms) {
    if (!running) return
    nextFrame = requestAnimationFrame(frame)
    if (document.hidden) return
    // A fixed still life needs no repeated shader passes. In reduced motion
    // a pose or inventory change, resize, drag or camera input wakes it.
    if (
      !settings.motion &&
      !dirty &&
      !traveller?.active && // keep walking to the target without a held key
      !(onBridges() && gantry.active) &&
      !keys.size &&
      !stick.x &&
      !stick.z &&
      !pad.x &&
      !pad.z &&
      !pad.yaw &&
      !pad.pitch
    ) {
      // The four cues still have a real duration even when the actor
      // appears immediately and no further graphical pass is necessary.
      if (ritual.active) ritual.sample(ms)
      meter.suspend()
      auto.suspend()
      last = ms
      return
    }
    const raw = Math.max(0, (ms - last) / 1000)
    if (
      paused &&
      !dirty &&
      !(
        (dial || portalPreview || myr?.detail || relic || inCrypt() || inDepot() || inGallery()) &&
        settings.motion
      ) &&
      responding <= ms
    )
      return
    if (paused && !dirty && raw < 0.045) return
    dirty = false
    last = ms
    if (settings.quality === 'auto' && !paused && auto.sample(raw)) resize()
    measure(ms)
    const dt = Math.min(0.09, raw)
    t += dt
    const instant = settings.motion ? t : 0
    if (dial) {
      dial.update(instant, quality(), settings.motion ? dt : 0)
      if (!dial.scene) hall.update(instant, dt, 0, game.state.clock.daylight)
      renderWorld()
      return
    }
    if (studio) {
      studio.rotate((Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))) * dt * 2)
      studio.update(instant, settings.motion ? dt : 0)
      renderWorld()
      return
    }
    if (relic) {
      stand.rotation.y += (Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))) * dt * 2
      if (relicId === 'balance') {
        const { count, target } = game.weighing
        relic.update(settings.motion ? t : 0, settings.motion ? dt : 0, count, target)
      } else relic.update(settings.motion ? t : 0, settings.motion ? dt : 0, game.state.egg?.growth || 0)
    } else if (studying && beast) {
      const offset = (Number(keys.has('ArrowRight')) - Number(keys.has('ArrowLeft'))) * dt * 2
      beast.group.rotation.y += offset
    } else if (!paused) move(dt, raw)
    if (rift) {
      rift.update(instant, settings.motion)
      renderWorld()
      return
    }
    if (inDream()) {
      dream.update(t, dt, settings.motion)
      renderWorld()
      return
    }
    if (atDesk()) {
      desk.update(t, dt, settings.motion, settings.cinema && settings.shadows && quality() >= 0.75)
      renderWorld()
      return
    }
    if (inMill()) {
      mill.update(t, dt, settings.motion, settings.cinema && settings.shadows)
      renderWorld()
      return
    }
    if (inTide()) {
      tide.update(t, dt, settings.motion)
      renderWorld()
      return
    }
    if (inMirror()) {
      mirror.update(t, dt, settings.motion)
      renderWorld()
      return
    }
    if (inCrucible()) {
      crucible.update(t, dt, settings.motion)
      renderWorld()
      return
    }
    if (inSalon()) {
      salon.update(t, dt, settings.motion)
      renderWorld()
      return
    }
    if (onBridges()) {
      gantry.update(paused ? 0 : raw, quality())
      renderWorld()
      return
    }
    if (inWing()) {
      myr.update(game.state.wing, t, dt, settings.motion)
      if (!myr.detail) wing.update(settings.motion ? t : 0, dt, settings.motion)
      renderWorld()
      return
    }
    if (inGallery()) {
      gallery.update(t, dt)
      renderWorld()
      return
    }
    if (inDepot()) {
      depot.update(settings.motion ? t : 0, dt, parcelStatus(), settings.motion, selectedParcel())
      renderWorld()
      return
    }
    if (inCrypt()) {
      const motion = settings.motion
      crypt.update(motion ? t : 0, dt, game.state.crypt, motion)
      projection?.update(motion ? t : 0, motion ? dt : 0)
      renderWorld()
      return
    }
    const light = game.state.clock.daylight
    daylight = paused || !settings.motion ? light : T.MathUtils.damp(daylight, light, 2.4, raw)
    if (inGarden()) {
      garden.update(instant, dt, daylight, game.state.plots)
      renderWorld()
      return
    }
    portal.update(instant, settings.motion ? dt : Infinity, game.theme)
    const beat = ritual.sample(ms)
    const magic = beat?.magic ?? 0
    const scale = beat?.scale ?? 1
    lamp.intensity = magic * 14
    manifestation.update(t, magic, game.entity, beat)
    offering.update(instant, Math.min(0.4, raw), settings.motion)
    hall.update(instant, dt, magic, daylight)
    if (beast) {
      beast.group.visible = scale > 0 && !relic && (!drawing || !!game.entity.habitat)
      beast.group.scale.setScalar(scale || 1)
      beast.update(settings.motion ? t : 0, settings.motion ? dt : 0, game.entity.behavior)
    }
    renderWorld()
  }
  function changeWorld() {
    clear()
    if (rift) {
      rift.dispose()
      rift = null
      traveller = null
    }
    daylight = game.state.clock.daylight
    if (inDream()) return enterDream()
    if (atDesk()) return enterBasket()
    if (inMill()) return enterMortar()
    if (inTide()) return enterTide()
    if (inMirror()) return enterMirror()
    if (inCrucible()) return enterCrucible()
    if (inSalon()) return enterWhisper()
    if (onBridges()) return enterGantry()
    if (inWing()) return enterWing()
    if (inGallery()) return enterGallery()
    if (inDepot()) return enterDepot(true)
    if (inCrypt()) return enterCrypt(true)
    clearProjection()
    if (inGarden()) return enterGarden(true)
    const trip = game.state.expedition
    ambience(trip?.theme)
    camera.far = trip ? 350 : 80
    camera.updateProjectionMatrix()
    if (trip) {
      game.theme = trip.theme
      mode = 'expedition'
      offering.drop()
      rift = createRift(trip.theme, !!trip.fork)
      traveller = navigateRift(T, rift, camera, (id) => {
        focus = id
        onFocus(id)
      })
    } else {
      game.pose = null
      showCreature()
      visit(game.entity?.habitat ? 'habitat' : 'ritual')
      offering.hold(game.held)
    }
    dirty = true
  }
  return {
    resetProfile,
    exportProfile,
    sprint(source, down) {
      if (!down || (running && !paused)) sprint.change(source, down, settings.toggleSprint)
    },
    sticks(x, z, yaw, pitch) {
      if (!running || paused) return
      pad.x = x
      pad.z = z
      pad.yaw = yaw
      pad.pitch = pitch
    },
    visit,
    lightingAvailable,
    photograph,
    prepare,
    prepareLight: () => optics.prepare(settings, quality()),
    enterGarden,
    visitBed,
    returnToHall,
    enterCrypt,
    inspectMyr(value) {
      if (!myr) return
      myr.inspect(value)
      dirty = true
    },
    enterDream,
    dreamGesture(kind, x, y) {
      if (!inDream()) return
      dream.gesture(kind, x, y)
      dirty = true
    },
    enterBasket,
    deskFrame(top, bottom) {
      if (!atDesk() || !desk) return []
      dirty = true
      return desk.resize(camera.aspect, top, bottom)
    },
    enterMortar,
    millPreview(value) {
      if (inMill()) {
        mill?.preview(value)
        dirty = true
      }
    },
    enterTide,
    tideGesture(kind, x, y) {
      if (!inTide()) return
      tide?.gesture(kind, x, y)
      dirty = true
    },
    enterMirror,
    mirrorGesture(method, value) {
      if (!inMirror()) return
      mirror?.[method](value)
      dirty = true
    },
    enterCrucible,
    crucibleGesture(value) {
      if (!inCrucible()) return
      crucible.gesture(value)
      dirty = true
    },
    enterWhisper,
    cancelGift,
    frameFace(value) {
      salon.frameFace(value)
      dirty = true
    },
    respond(charm, result) {
      salon.respond(charm, result)
      dirty = true
    },
    enterGantry,
    get gantry() {
      return gantry
    },
    enterWing,
    syncWing,
    enterGallery,
    frameCell,
    callWard(tap) {
      if (!inGallery()) return
      gallery.call(tap)
      dirty = true
    },
    enterDepot,
    faceChest,
    leaveChest,
    faceAltar,
    changeWorld,
    previewPortal(value) {
      portalPreview = value
      dirty = true
      if (value && !settings.motion) portal.update(0, Infinity, game.theme)
    },
    trail() {
      dirty = true
      traveller?.toggle()
    },
    refreshRift(index) {
      if (settings.motion && Number.isInteger(index)) rift.collect(index)
      traveller.refresh()
      dirty = true
    },
    react() {
      responding = performance.now() + 2400
      dirty = true
    },
    resize,
    showCreature,
    offering,
    magnify,
    displayRelic,
    instrument(create) {
      dial?.dispose()
      dial = null
      dirty = true
      optics.resetHistory()
      if (create)
        dial = create(scene, () => {
          dirty = true
        })
      return dial
    },
    compare(entities) {
      clear()
      dirty = true
      if (entities) {
        studio ??= createStudio()
        studio.resize(camera.aspect)
        studio.set(entities)
      } else {
        studio?.dispose()
        studio = null
      }
    },
    pivot(radians) {
      dirty = true
      studio?.rotate(radians)
    },
    inspect(value) {
      if (!beast) return false
      studying = value
      zoom = 1
      showCreature()
      visit(game.entity.habitat ? 'habitat' : 'ritual')
      magnify(0)
      if (studying) offering.drop()
      else offering.hold(game.held)
      return true
    },
    trace(value) {
      drawing = value
      resize()
      if (!value) visit('ritual')
    },
    start() {
      resetProfile()
      resize()
      changeWorld()
      if (!running) {
        running = true
        last = performance.now()
        nextFrame = requestAnimationFrame(frame)
      }
    },
    stop() {
      dial?.dispose()
      dial = null
      resetProfile()
      running = false
      clearProjection()
      rings.length = 0
      myr?.dispose()
      myr = null
      endScan()
      heartbeat([])
      dream?.dispose()
      dream = null
      desk?.dispose()
      desk = null
      mill?.dispose()
      mill = null
      tide?.dispose()
      tide = null
      mirror?.dispose()
      mirror = null
      crucible?.dispose()
      crucible = null
      salon?.dispose()
      salon = null
      gantry?.dispose()
      gantry = null
      wing?.dispose()
      wing = null
      gallery?.dispose()
      gallery = null
      depot?.dispose()
      depot = depotScene = null
      crypt?.dispose()
      crypt = cryptScene = null
      optics.release()
      weatherSound()
      lastRain = ''
      ambience()
      cancelAnimationFrame(nextFrame)
      clear()
    },
    pause(value, shift = false) {
      portalPreview = false
      responding = 0
      dirty = true
      paused = value
      last = performance.now()
      clear()
      if (side !== shift) {
        side = shift
        composition()
      }
    },
    manifest() {
      visit('ritual')
      showCreature()
      if (!document.hidden) ritual.start(performance.now(), ritualFamily(game.entity), settings)
    },
    get focus() {
      return focus
    },
    get mode() {
      return mode
    },
  }
}
