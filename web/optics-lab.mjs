import * as T from 'three'
import { createHall } from './src/hall.js'
import { lightCache } from './src/radiosity.js'
import { polish } from './src/polish.js'
import { createOptics } from './src/optics.js'

// An oblique test card close to the Nyquist limit, followed by a near
// occluder. Read back only in this test, never in the render loop.
export function measure() {
  const renderer = new T.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true })
  renderer.outputColorSpace = T.SRGBColorSpace
  renderer.toneMapping = T.ACESFilmicToneMapping
  const gl = renderer.getContext()
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1.5, 0.04, 90)
  camera.position.z = 3
  const width = 192,
    height = 128
  const card = new T.Mesh(
    new T.PlaneGeometry(5, 3),
    new T.ShaderMaterial({
      vertexShader: `varying vec2 v; void main(){v=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;void main(){
      float t=step(.49,fract(dot(v,vec2(67.17,31.43))));
      gl_FragColor=vec4(vec3(.067+.34*t),1.);
    }`,
    }),
  )
  const cover = new T.Mesh(new T.BoxGeometry(1.46, 1.19, 0.1), new T.MeshBasicMaterial({ color: 0xff3603 }))
  cover.position.z = 0.86
  cover.visible = false
  scene.add(card, cover)
  const optics = createOptics(renderer)
  let projectionRestored = true
  function frame(temporal = false, scale = 1, freeze = false) {
    const w = width * scale,
      h = height * scale
    if (gl.drawingBufferWidth !== w) renderer.setSize(w, h)
    const p = camera.projectionMatrix.clone(),
      q = camera.projectionMatrixInverse.clone()
    optics.render(scene, camera, 0, 1, { cinema: true, bloom: false, motion: true, temporal, freeze })
    projectionRestored &&= p.equals(camera.projectionMatrix) && q.equals(camera.projectionMatrixInverse)
    const pixels = new Uint8Array(w * h * 4)
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, pixels)
    return pixels
  }
  function rms(image, ref, n) {
    let acc = 0,
      count = 0
    for (let y = 4; y < height - 4; y++)
      for (let x = 4; x < width - 4; x++) {
        const centre = image[(y * width + x) * 4]
        let fine = 0
        for (let j = 0; j < n; j++)
          for (let i = 0; i < n; i++) fine += ref[((y * n + j) * width * n + x * n + i) * 4]
        acc += (centre - fine / (n * n)) ** 2
        count++
      }
    return Math.sqrt(acc / count)
  }
  function difference(a, b, region = () => true) {
    let max = 0
    for (let i = 0; i < a.length; i += 4)
      if (region((i / 4) % width, Math.floor(i / 4 / width)))
        for (let c = 0; c < 3; c++) max = Math.max(max, Math.abs(a[i + c] - b[i + c]))
    return max
  }
  const hi = frame(false, 4)
  const single = frame()
  for (let i = 0; i < 16; i++) frame(true)
  const resolved = frame(true)
  for (let i = 1; i <= 16; i++) {
    camera.position.x = 0.0067 * i
    frame(true)
  }
  camera.position.x = 0.0067 * 17
  const panning = frame(true)
  const movingRef = frame(false, 4)
  const movingSingle = frame()
  camera.position.x = 0
  for (let i = 0; i < 5; i++) frame(true)
  const photo = difference(single, frame(true, 1, true))
  const settings = { cinema: true, bloom: false, motion: true, motionBlur: true, temporal: false }
  // Start centred, then pan without a readback stall between the two frames.
  camera.position.x = -0.106
  optics.render(scene, camera, 0, 1, settings)
  camera.position.x = 0
  optics.render(scene, camera, 0, 1, settings)
  const exposed = new Uint8Array(width * height * 4)
  gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, exposed)
  const shutter = difference(single, exposed)
  optics.render(scene, camera, 0, 1, { ...settings, freeze: true })
  const frozenShutter = !!optics.passes.shutter
  card.material = new T.MeshBasicMaterial({ color: 0x197c93 })
  const backdrop = frame()
  cover.visible = true
  for (let i = 0; i < 5; i++) frame(true)
  cover.visible = false
  const revealed = difference(backdrop, frame(true), (x, y) => x > 68 && x < 122 && y > 40 && y < 88)
  cover.visible = true
  frame(true)
  camera.position.x = 1.28
  const after = frame(true)
  const cut = difference(after, frame())
  const lights = lightTest(renderer, optics, gl)
  optics.release()
  const webgl = gl.getError()
  renderer.dispose()
  return {
    grids: measureHall(),
    shutter,
    frozenShutter,
    lights,
    moving: rms(panning, movingRef, 4),
    movingSingle: rms(movingSingle, movingRef, 4),
    projectionRestored,
    webgl,
    singleError: rms(single, hi, 4),
    temporalError: rms(resolved, hi, 4),
    photo,
    revealed,
    cut,
  }
}

// A red panel stands on a cold slab. A patch of the floor (positions in
// metres, projected through the real lens) should receive red from the
// panel. A matte finish is a negative control for the specular pass.
function lightTest(renderer, optics, gl) {
  const w = 256,
    h = 192
  renderer.setSize(w, h)
  const camera = new T.PerspectiveCamera(42, w / h, 0.04, 90)
  camera.position.set(0, 1.67, 3.86)
  camera.lookAt(0, 0.61, -0.3)
  camera.updateMatrixWorld()
  const scene = new T.Scene()
  const slab = new T.MeshStandardMaterial({
    roughness: 0.16,
    metalness: 0.81,
    emissive: new T.Color(0.054, 0.065, 0.088),
  })
  slab.onBeforeCompile = polish
  const floor = new T.Mesh(new T.PlaneGeometry(10, 9), slab)
  floor.rotation.x = -Math.PI * 0.5
  const panel = new T.Mesh(
    new T.PlaneGeometry(1.47, 1.58),
    new T.MeshBasicMaterial({ color: new T.Color(1.7, 0.021, 0.014) }),
  )
  panel.position.set(0, 0.79, -0.56)
  scene.add(floor, panel)
  function sample(indirect, glossy, quality = 1) {
    const data = new Uint8Array(w * h * 4)
    optics.render(scene, camera, 0, quality, { cinema: true, bloom: false, indirect, glossy })
    gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, data)
    return data
  }
  const p = new T.Vector3()
  function gain(reference, lit) {
    let r = 0,
      b = 0,
      n = 0,
      peak = 0
    for (let i = -12; i <= 12; i++)
      for (let j = 0; j <= 46; j++) {
        p.set(i * 0.034, 0, -0.378 + 0.038 * j).project(camera)
        if (Math.abs(p.y) > 0.98) continue
        const k = (Math.floor(((p.y + 1) * h) / 2) * w + Math.floor(((p.x + 1) * w) / 2)) * 4
        const red = lit[k] - reference[k]
        r += red
        b += lit[k + 2] - reference[k + 2]
        n++
        peak = Math.max(peak, red)
      }
    return { r: r / n, b: b / n, n, peak }
  }
  const flat = sample(false, false)
  const bounced = gain(flat, sample(true, false))
  const reflected = gain(flat, sample(false, true))
  const both = gain(flat, sample(true, true, 1.25))
  const low = gain(sample(false, false, 0.8), sample(true, true, 0.8))
  slab.roughness = 1
  const matte = gain(sample(false, false), sample(false, true))
  panel.visible = false
  const empty = gain(sample(false, false), sample(true, true))
  return { bounced, reflected, both, low, matte, empty }
}

// Use the actual fixtures, partitions and pillars. A view change is free,
// a change in ritual strength updates the same resident texture.
function measureHall() {
  const scene = new T.Scene()
  const hall = createHall(scene)
  const lamps = scene.children.filter((n) => n.isLight)
  return [1, 1.25].map((q) => {
    const cache = lightCache()
    const pulse = (time, power) => {
      hall.update(time, 0, power, 0.5)
      const now = performance.now()
      const cells = cache.update(scene, lamps, { indirect: true }, q, true, time)
      const elapsed = performance.now() - now
      return { elapsed, cells }
    }
    const { cells, elapsed } = pulse(0, 0)
    const tex = cache.uniforms.roomEnergy.value
    const version = tex.version
    const { width: w, depth: d, data } = tex.image
    const red = () => data[4 * (Math.floor(w / 2) + w * tex.image.height * Math.floor(d / 2))]
    const rest = red()
    const idle = pulse(0, 0).elapsed
    const stable = version === tex.version
    const readings = []
    for (let i = 1; i <= 29; i++) {
      const ms = pulse(i / 5, i % 2).elapsed
      if (i > 4) readings.push(ms)
    }
    const warm = red()
    readings.sort((a, b) => a - b)
    cache.dispose()
    return {
      q,
      fixtures: scene.userData.diffusion.fixtures.length,
      cells,
      bytes: data.byteLength,
      elapsed,
      idle,
      stable,
      rest,
      warm,
      median: readings[12],
      p95: readings[23],
    }
  })
}
