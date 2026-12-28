import * as T from 'three'
import { createOptics } from './optics.js'
import { portraitStage } from './portrait-stage.js'
import { instruments } from './loom-art.js'

export function loomView(canvas, settings, shuttle, notify) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' })
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.outputColorSpace = T.SRGBColorSpace
  const quality = settings.quality === 'auto' ? (innerWidth < 740 ? 0.8 : 1) : Number(settings.quality)
  const optics = createOptics(
      renderer,
      () => ({ place: 'portrait', time: pose.time }),
      () => {
        dirty = true
      },
    ),
    view = portraitStage(settings.cinema && quality >= 0.8)
  const kit = instruments(view)
  const pose = {
    time: 1.75,
    dt: 0,
    yaw: 0.246,
    tilt: 0.017,
    w: 1,
    h: 1,
    quality,
    mood: 0,
    angle: 0,
    travel: 1.106,
    look: [0, 0],
    full: !settings.meshLOD || quality >= 0.85,
  }
  let source,
    actor,
    previous,
    frame,
    drag,
    dirty = true,
    lost = false,
    disposed = false,
    stamp = ''
  const motion = settings.motion
  const clamp = T.MathUtils.clamp
  function select(entity, group, side, label) {
    const next = JSON.stringify([entity.genome.family, entity.genome.seed, entity.anatomy])
    if (stamp !== next) {
      source = entity
      stamp = next
      optics.resetHistory()
    }
    kit.select(group, side)
    pose.angle = label === 0 ? 0 : label === 2 ? 2 : 1
    dirty = true
  }
  function draw(values) {
    if (source) {
      actor = view.set(source)
      source = null
    }
    if (!actor) return
    view.pose(values)
    kit.update(values)
    renderer.shadowMap.enabled = settings.cinema && settings.shadows && values.quality >= 0.75
    renderer.shadowMap.type = T.PCFSoftShadowMap
    const options = motion && values.dt > 0 ? settings : { ...settings, freeze: true }
    optics.render(view.scene, view.camera, 0.096, values.quality, options, view.field)
  }
  function loop(ms) {
    if (disposed || lost) return
    frame = requestAnimationFrame(loop)
    if (document.hidden || (!dirty && !motion)) return
    const dt = Math.min(0.09, (ms - (previous ?? ms)) / 1000)
    previous = ms
    if (motion) pose.time += dt
    pose.dt = motion ? dt : 0.84
    draw(pose)
    dirty = false
  }
  function resize() {
    const { width: w, height: h } = canvas.getBoundingClientRect()
    if (!w || !h) return
    const scale = Math.min(quality * Math.min(1.63, devicePixelRatio), Math.sqrt(2350000 / (w * h)))
    pose.w = Math.max(1, Math.floor(w * scale))
    pose.h = Math.max(1, Math.floor(h * scale))
    renderer.setSize(pose.w, pose.h, false)
    dirty = true
  }
  function photo() {
    const { width, height } = canvas.getBoundingClientRect()
    const scale = Math.min(Math.max(1, devicePixelRatio), Math.sqrt(4200000 / (width * height)))
    const w = Math.max(1, Math.round(width * scale))
    const h = Math.max(1, Math.round(height * scale))
    try {
      renderer.setSize(w, h, false)
      draw({ ...pose, w, h, quality: 1, full: true, dt: 0 })
      canvas.toBlob((file) => {
        if (!file) return notify('La photographie n’a pas pu être enregistrée.')
        const a = document.createElement('a')
        a.href = URL.createObjectURL(file)
        a.download = 'Abyssarium-Metier.png'
        a.click()
        setTimeout(() => URL.revokeObjectURL(a.href), 60000)
      })
    } finally {
      renderer.setSize(pose.w, pose.h, false)
      dirty = true
    }
  }
  function turn(dx, dy) {
    pose.yaw += dx
    pose.tilt = clamp(pose.tilt + dy, -0.239, 0.41)
    dirty = true
  }
  function point(e) {
    const r = canvas.getBoundingClientRect()
    return { x: ((e.clientX - r.left) * 2) / r.width - 1, y: 1 - ((e.clientY - r.top) * 2) / r.height }
  }
  canvas.onpointerdown = (e) => {
    if (drag || e.button !== 0) return
    const { x, y } = point(e)
    const thread = Math.abs(x) > 0.556 && y > -0.708 && y < 0.213
    drag = { id: e.pointerId, x, y, side: thread ? Number(x > 0) : null }
    canvas.setPointerCapture(e.pointerId)
    if (thread) kit.drag(drag.side, x, y)
    dirty = true
  }
  canvas.onpointermove = (e) => {
    if (!drag || drag.id !== e.pointerId) return
    const { x, y } = point(e)
    if (drag.side !== null) {
      kit.drag(drag.side, clamp(x, -1, 1), clamp(y, -1, 1))
      dirty = true
    } else turn((x - drag.x) * 2.65, (y - drag.y) * 0.65)
    Object.assign(drag, { x, y })
  }
  const release = (e) => {
    if (!drag || drag.id !== e.pointerId) return
    const { side } = drag
    const { x, y } = point(e)
    drag = null
    kit.drag(null)
    dirty = true
    if (e.type === 'pointerup' && side !== null && Math.abs(x) < 0.51 && Math.abs(y) < 0.83) shuttle(side)
  }
  canvas.onpointerup = canvas.onpointercancel = canvas.onlostpointercapture = release
  function contextLost(e) {
    e.preventDefault()
    lost = true
    notify('Rendu interrompu. Votre tissage est conservé. Rouvrez l’atelier.')
  }
  canvas.addEventListener('webglcontextlost', contextLost)
  const observer = new ResizeObserver(resize)
  observer.observe(canvas)
  resize()
  frame = requestAnimationFrame(loop)
  return {
    select,
    photo,
    turn,
    dispose() {
      disposed = true
      cancelAnimationFrame(frame)
      observer.disconnect()
      canvas.removeEventListener('webglcontextlost', contextLost)
      canvas.onpointerdown =
        canvas.onpointermove =
        canvas.onpointerup =
        canvas.onpointercancel =
        canvas.onlostpointercapture =
          null
      kit.dispose()
      view.dispose()
      optics.release()
      renderer.dispose()
      renderer.forceContextLoss()
    },
  }
}
