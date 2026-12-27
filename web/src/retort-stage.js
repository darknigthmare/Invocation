import * as T from 'three'
import { studioMap } from './portrait-light.js'
import { glowMap } from './hall-art.js'
import { lightRig } from './belfry-detail.js'
import { furnishings, cabinet, conduit, outlet } from './retort-cabinet.js'
import { oriel, desktop } from './retort-oriel.js'
import { vessel } from './retort-glass.js'
import { instruments, pivot } from './retort-fixtures.js'
import { filled, preview } from './retort-rules.js'

const { PI, sin, cos } = Math
const { lerp, clamp, smoothstep } = T.MathUtils
const colors = {
  'MIN-001': 0xc881ff,
  'MIN-002': 0x5ddcff,
  'ORG-002': 0xf6af4b,
  'ANA-001': 0xff9f64,
  'POU-004': 0xff6935,
  'LIQ-001': 0xfd374c,
  'LIQ-002': 0x53e6ff,
  'LIQ-003': 0x48ffd1,
}
function dye(code) {
  if (colors[code]) return new T.Color(colors[code])
  let n = 0
  for (const s of code) n = (n * 31 + s.charCodeAt(0)) % 499
  return new T.Color().setHSL(n / 499, 0.92, 0.35, T.SRGBColorSpace)
}
function lens(camera, r, w, h) {
  const z = 9.846
  const scale = Math.min(r.width / 7.683, r.height / 5.787)
  camera.position.set(0, 3.407, z)
  camera.lookAt(0, 2.214, 0.18)
  camera.fov = (Math.atan(h / (2 * (z - 0.126) * Math.max(scale, 0.01))) * 360) / PI
  camera.setViewOffset(w, h, (w - r.width) / 2 - r.x, (h - r.height) / 2 - r.y, w, h)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
function rays(scene) {
  scene.environment = studioMap()
  scene.environmentIntensity = 0.78
  scene.background = new T.Color(0x0b1628)
  scene.fog = new T.FogExp2(0x11223a, 0.034)
  const key = new T.DirectionalLight(0xffdfaa, 3.347)
  key.position.set(-4.782, 7.127, 3.858)
  key.target.position.set(0.03, 1.835, -0.087)
  key.castShadow = true
  key.shadow.mapSize.set(1536, 1536)
  key.shadow.normalBias = 0.007
  key.shadow.bias = -0.00014
  Object.assign(key.shadow.camera, {
    left: -5.318,
    right: 5.318,
    bottom: -4.382,
    top: 4.382,
    near: 0.11,
    far: 16,
  })
  key.shadow.camera.updateProjectionMatrix()
  const back = new T.DirectionalLight(0x86d8ff, 3.572)
  back.position.set(1.882, 3.581, -5.482)
  const fire = new T.PointLight(0xff9239, 11.31, 5.17)
  fire.position.set(-3.283, 2.635, 1.536)
  const blue = new T.PointLight(0x73caff, 12.67, 4.14)
  blue.position.set(2.932, 2.877, 1.528)
  const aura = new T.PointLight(0x7dffcc, 3.42, 3.4)
  aura.position.set(0, 1.426, 1.025)
  scene.add(key, key.target, back, new T.HemisphereLight(0xc0e2ff, 0xd78c68, 0.963), fire, blue, aura)
  return { key, aura }
}
function flux(root, rand, glow) {
  const count = 438
  const source = [...[-1, 1].map(conduit), outlet].map(
    (points) => new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p))),
  )
  const track = source.map((line) => line.getSpacedPoints(104))
  const parameters = Array.from({ length: count }, () => [rand(), rand() * 2 * PI, rand()])
  const data = new T.Float32BufferAttribute(new Float32Array(count * 3), 3)
  data.setUsage(T.DynamicDrawUsage)
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', data)
  const mat = new T.PointsMaterial({
    map: glow,
    transparent: true,
    size: 0.13,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  const dots = new T.Points(geo, mat)
  dots.frustumCulled = false
  dots.renderOrder = 6
  root.add(dots)
  return (charge, age, c, q) => {
    dots.visible = !!charge && age < 1
    if (!dots.visible) return
    mat.opacity = Math.min(age * 6, 1) * (1 - smoothstep(age, 0.64, 1))
    mat.color.copy(c).multiplyScalar(2.371)
    const pipe = charge.move === 'pour' ? track[charge.part] : charge.move === 'draw' ? track[2] : null
    const n = q < 0.85 ? 172 : count
    for (let i = 0; i < n; i++) {
      const [u, a, r] = parameters[i]
      if (pipe) {
        const t = clamp(age * 1.77 - u * 0.711, 0, 1)
        const b = pipe[Math.round(t * (pipe.length - 1))]
        const spread = 0.029 + 0.071 * r
        data.setXYZ(i, b.x + cos(a) * spread, b.y + sin(a) * spread, b.z + 0.077 + 0.032 * r)
      } else {
        const t = age * (0.771 + 0.514 * r)
        const f = 0.142 + r * 0.879
        const v = a + t * 4.77
        data.setXYZ(
          i,
          cos(v) * f,
          1.805 + 0.437 * u + t * (1.569 + 1.317 * u) - 1.558 * t * t,
          0.263 + sin(v) * f,
        )
      }
    }
    data.needsUpdate = true
    geo.setDrawRange(0, n)
  }
}

export function retortStage(_, wake, mask = glowMap) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(38, 1, 0.04, 110)
  const picture = camera.clone()
  let seed = 1273
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const time = { value: 0 },
    glow = mask()
  const { key, aura } = rays(scene)
  const m = furnishings()
  const room = new T.Group()
  scene.add(room)
  oriel(room, m, time, rand, glow)
  cabinet(room, m)
  const work = instruments(room, m)
  const detail = lightRig(room)
  const caustic = desktop(scene, time)
  const stream = flux(scene, rand, glow)
  const columns = [-1, 1].map((side) =>
    vessel(scene, { x: 2.211 * side, y: 2.556, radius: 0.52, height: 2.408 }),
  )
  const blend = vessel(scene, { x: 0, y: 1.559, z: 0.156, radius: 1.017, height: 1.386 })
  const collect = vessel(scene, { x: 0, y: 0.366, z: 1.429, radius: 0.281, height: 0.514, receiver: true })
  const hotA = new T.Color(),
    hotB = new T.Color(),
    ink = new T.Color()
  let current,
    previous,
    direct,
    dragged,
    command,
    age = 1,
    paints,
    result,
    full,
    size
  function place(next, move = null) {
    if (next.recipe !== current?.recipe) {
      result = dye(next.output)
      paints = next.inputs.map(dye)
      paints[1] ??= paints[0]
      previous = next
    } else previous = current
    direct = !!dragged
    dragged = null
    command = move
    full = !!move && move.move === 'draw' && next.phase === 'load'
    age = move ? 0 : 1
    current = next
    wake()
  }
  function pull(command) {
    dragged = command ? preview(current, command) : null
    age = 1
    wake()
  }
  function update(t, q, dt) {
    if (!current) return
    time.value = t
    age = dt ? Math.min(1, age + dt * 1.243) : 1
    const f = smoothstep(age, 0.01, 0.758)
    const charge = command
    const pulse = sin(age * PI)
    const spin = charge?.move === 'stir' ? Math.sign(charge.amount) * pulse : 0
    let to = dragged ?? current
    // Empty the reaction column into the receiver before showing a new cartridge.
    if (full) to = { ...previous, out: 100, phase: 'draw' }
    let v = to
    if (f < 1 && !dragged && !direct) {
      const total = (x, k) => x.map((a, i) => lerp(previous[k][i], a, f))
      v = { ...to, fill: total(to.fill, 'fill'), out: lerp(previous.out, to.out, f) }
      if (charge?.move === 'tune') v.gear = total(preview(previous, charge).gear, 'gear')
      if (charge?.move === 'stir') v.gear = total(to.gear, 'gear')
      if (charge?.move === 'pump') v.gear = [to.gear[0], lerp(previous.gear[1], to.gear[1], f)]
      if (charge?.move === 'join') v.gear = [previous.gear[0], previous.gear[1] + f * charge.amount]
    }
    work(v, t)
    for (let i = 0; i < 2; i++) {
      const fraction = i < v.fill.length ? 1 - v.fill[i] / 100 : 0
      columns[i](t, fraction, paints[i], paints[i], pulse, pulse * 0.108)
    }
    const a = paints[0],
      b = paints[1]
    const fraction = (filled(v) / 100) * (1 - v.out / 100)
    const proportion = v.fill.length === 1 ? 0 : v.fill[1] / Math.max(1, v.fill[0] + v.fill[1])
    const shift = v.phase === 'draw' ? (charge?.move !== 'draw' ? f : 1) : 0
    hotA
      .copy(a)
      .lerp(b, Math.max(0, proportion * 2 - 1))
      .lerp(result, shift)
    hotB
      .copy(b)
      .lerp(a, Math.max(0, 1 - proportion * 2))
      .lerp(result, shift)
    ink.copy(hotA).lerp(hotB, 0.5)
    blend(
      t,
      fraction,
      hotA,
      hotB,
      pulse,
      pulse * 0.047,
      spin,
      v.phase === 'work' || v.phase === 'draw' ? 0.84 : 0.041,
    )
    collect(t, v.out / 100, result, result, pulse, pulse * 0.017)
    aura.color.copy(ink)
    aura.intensity = (1.61 + 2.331 * fraction + 1.829 * pulse) * (1 + 0.03 * sin(5.117 * t))
    stream(charge, age, charge?.move === 'pour' ? paints[charge.part] : ink, q)
    caustic(ink, pulse)
  }
  function resize(r, w = innerWidth, h = innerHeight) {
    size = { w, h }
    lens(camera, r, w, h)
    lens(picture, { x: 0, y: 0, width: w, height: h }, w, h)
    wake()
  }
  function anchor(control) {
    const p = new T.Vector3(...pivot(control)).project(camera)
    const unit = (size.h * camera.projectionMatrix.elements[5]) / (2 * camera.position.z)
    return { x: ((1 + p.x) * size.w) / 2, y: ((1 - p.y) * size.h) / 2, unit }
  }
  return {
    scene,
    camera,
    picture,
    place,
    pull,
    update,
    resize,
    anchor,
    title: 'Laboratoire',
    dispose() {
      detail.dispose()
      key.shadow.dispose()
      const pool = new Set([...Object.values(m), scene.environment, glow])
      scene.traverse((n) => {
        if (n.isInstancedMesh) n.dispose()
        if (n.geometry && !n.isSprite) pool.add(n.geometry)
        if (n.material) pool.add(n.material)
      })
      for (const v of pool) v.dispose()
      scene.clear()
    },
  }
}
