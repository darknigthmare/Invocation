import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createLightField, lightBudget, createSources } from './src/light-field.js'
import { createOptics } from './src/optics.js'
import { temporalCamera } from './src/temporal.js'

const on = { cinema: true, shadows: true, atmosphere: true }

function fixture(supported = true) {
  const size = new T.Vector2(1151, 743)
  const calls = []
  const renderer = {
    extensions: { has: (key) => supported && key === 'EXT_color_buffer_float' },
    getDrawingBufferSize: (target) => target.copy(size),
    setRenderTarget(target) {
      this.target = target
    },
    render(scene, camera) {
      calls.push({ target: this.target, material: scene.overrideMaterial || scene.material, camera })
    },
  }
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(54, 1.53, 0.051, 120)
  const sources = createSources()
  const optics = createOptics(renderer)
  function render(q = 1, options = on, sun = sources.garden) {
    calls.length = 0
    optics.render(scene, camera, 0.115, q, options, sun)
    return calls
  }
  return { scene, camera, renderer, sources, size, render, optics }
}

test('Cinema fallback never allocates a depth or halo pass', () => {
  const { render, size } = fixture()
  assert.equal(fixture(false).render().length, 1)
  assert.equal(render(0.55).length, 1)
  assert.equal(render(1, { ...on, cinema: false }).length, 1)
  size.set(3001, 1500)
  assert.equal(render().length, 1)
  size.set(3000, 1500)
  assert.equal(render().length, 8)
  assert.equal(render(1, on, null).length, 6)
})

test('Surface and air use one shared depth pass with bounded work and reusable allocations', () => {
  const { render, optics } = fixture()
  for (const [q, width, steps, divisor] of [
    [0.8, 512, 8, 3],
    [1, 1024, 12, 2],
    [1.25, 1536, 16, 2],
  ]) {
    const [image, shadow, air] = render(q)
    assert.equal(shadow.target.width, width)
    assert.equal(shadow.target.height, width)
    assert.ok(shadow.material.isMeshDepthMaterial)
    assert.equal(air.target.width, Math.ceil(1151 / divisor))
    assert.equal(air.target.height, Math.ceil(743 / divisor))
    const { uniforms } = air.material
    assert.equal(uniforms.stepCount.value, steps)
    assert.equal(uniforms.lampDepth.value, shadow.target.depthTexture)
    assert.equal(uniforms.eyeDepth.value, image.target.depthTexture)
    assert.equal(render(q)[1].target, shadow.target)
    assert.equal(render(q)[2].target, air.target)
  }
  const [image, shadow, air] = render()
  let released = 0
  for (const pass of [image, shadow, air]) pass.target.addEventListener('dispose', () => released++)
  const shadows = render(1, { ...on, atmosphere: false })
  assert.equal(shadows.length, 7)
  assert.equal(released, 1)
  assert.equal(shadows.at(-1).material.uniforms.volumeLight.value, null)
  assert.equal(render(1, { cinema: true, shadows: false, atmosphere: false }).length, 6)
  assert.equal(released, 2)
  render(0.55)
  optics.release()
  assert.equal(released, 3)
})

test('World position matches an off-centre view and the projector stays fixed as the camera moves', () => {
  const { camera, render, sources } = fixture()
  camera.position.set(1.43, 2.5, 6)
  camera.lookAt(0, 1.1, 0)
  camera.setViewOffset(1280, 720, -246, 0, 1280, 720)
  camera.updateMatrixWorld()
  const u = render(1, { ...on, shadows: false })[2].material.uniforms
  assert.equal(u.shade.value, false)
  assert.equal(u.scatter.value, true)
  const projector = u.lightFromWorld.value.clone()
  for (const p of [new T.Vector3(1, 1, -3), new T.Vector3(-3.2, 0, 0.14)]) {
    const hit = p.clone().project(camera).applyMatrix4(u.worldFromClip.value)
    assert.ok(hit.distanceTo(p) < 1e-10)
    const uv = hit.applyMatrix4(projector)
    const offset = p.clone().add(sources.garden.direction).applyMatrix4(projector)
    assert.ok(Math.hypot(uv.x - offset.x, uv.y - offset.y) < 1e-10)
    assert.ok(offset.z < uv.z)
  }
  camera.position.x -= 2
  camera.updateMatrixWorld()
  render()
  assert.deepEqual(u.lightFromWorld.value, projector)
})

test('Only opaque casters enter the map, even if a failed frame interrupts the glass pass', () => {
  const { renderer, scene, camera, sources } = fixture()
  const group = new T.Group()
  const actor = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial())
  const dust = new T.Mesh(new T.PlaneGeometry(), new T.MeshStandardMaterial({ transparent: true }))
  const sky = new T.Mesh(new T.SphereGeometry(), new T.ShaderMaterial({ side: T.BackSide }))
  const stone = new T.Mesh(new T.BoxGeometry(), new T.ShaderMaterial())
  stone.castShadow = true
  const hidden = actor.clone()
  hidden.visible = false
  group.add(actor, dust, sky, stone, hidden)
  scene.add(group)
  const background = new T.Color(0x102040)
  scene.background = background
  sources.hall.glass = new T.Texture()
  renderer.render = (world, sun) => {
    assert.ok(world.overrideMaterial.isMeshDepthMaterial)
    assert.ok(renderer.clippingPlanes.length)
    assert.deepEqual(
      group.children.filter((m) => sun.layers.test(m.layers)),
      [actor, stone],
    )
    throw new Error('test interruption')
  }
  const field = createLightField()
  assert.throws(
    () => field.prepare(renderer, scene, camera, {}, sources.hall, on, lightBudget(1)),
    /test interruption/,
  )
  assert.equal(scene.background, background)
  assert.equal(scene.overrideMaterial, null)
  assert.equal(renderer.clippingPlanes, undefined)
  assert.ok(group.children.every((m) => m.layers.mask === 1))
  field.release()
})

test('Static rose projection is reused across viewpoints, never across sun or actor changes', () => {
  const { camera, render, sources, scene } = fixture()
  sources.hall.glass = new T.Texture()
  const actor = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial())
  const wall = new T.Mesh(new T.BoxGeometry(), new T.ShaderMaterial())
  wall.castShadow = true
  const getMapUpdates = (q = 1) =>
    render(q, on, sources.hall).filter((call) => call.material?.isMeshDepthMaterial).length
  scene.add(wall)
  assert.equal(getMapUpdates(), 1)
  camera.position.x += 1
  camera.updateMatrixWorld()
  assert.equal(getMapUpdates(), 0)
  sources.hall.direction.x += 0.1
  sources.hall.direction.normalize()
  assert.equal(getMapUpdates(), 1)
  assert.equal(getMapUpdates(1.25), 1)
  assert.equal(getMapUpdates(1.25), 0)
  scene.add(actor)
  assert.equal(getMapUpdates(1.25), 1)
  assert.equal(getMapUpdates(1.25), 1)
  actor.visible = false
  assert.equal(getMapUpdates(1.25), 1)
  assert.equal(getMapUpdates(1.25), 0)
  render(0.55)
  assert.equal(getMapUpdates(1.25), 1)
})

test('Temporal resolve alternates surfaces and resets history on cuts, stills, resolution and film changes', () => {
  const { render, size, camera, renderer, optics } = fixture()
  const enabled = { cinema: true, temporal: true, motion: true, bloom: false }
  const run = (opts = enabled, q = 1) => render(q, opts, null)
  const check = (weight) => {
    const passes = run()
    assert.equal(passes.length, 4)
    const resolve = passes[2]
    assert.equal(resolve.material.uniforms.weight.value, weight)
    assert.notEqual(resolve.material.uniforms.history.value, resolve.target.texture)
    assert.equal(resolve.material.uniforms.present.value, passes[1].target.texture)
    assert.equal(passes[3].material.uniforms.image.value, resolve.target.texture)
    assert.equal(renderer.target, null)
    return resolve.target
  }
  const first = check(0),
    second = check(0.5)
  assert.notEqual(first, second)
  assert.equal(check(2 / 3), first)
  camera.position.z += 0.06
  check(0.75)
  camera.position.x -= 1.1
  check(0)
  camera.setViewOffset(1151, 743, 150, 0, 1151, 743)
  check(0)
  size.x++
  check(0)
  check(0.5)
  enabled.ao = true
  check(0)
  let freed = 0
  for (const image of [first, second]) image.addEventListener('dispose', () => freed++)
  assert.equal(run({ ...enabled, freeze: true }).length, 2)
  assert.equal(freed, 2)
  check(0)
  assert.equal(run({ ...enabled, motion: false }).length, 2)
  assert.equal(run(enabled, 0.8).length, 2)
  size.set(2000, 1701)
  assert.equal(run().length, 2)
  size.y--
  check(0)
  optics.release()
})

test('All eight temporal offsets preserve the lens and correctly reproject an off-axis point', () => {
  for (const camera of [
    new T.PerspectiveCamera(54, 1.53, 0.1, 90),
    new T.OrthographicCamera(-2, 2, 1, -1, 0.1, 90),
  ]) {
    camera.setViewOffset(1280, 720, 82, 0, 1280, 720)
    const point = new T.Vector3(-0.2, 0.3, -2.31)
    const projection = camera.projectionMatrix.clone()
    const inverse = camera.projectionMatrixInverse.clone()
    const lens = temporalCamera(),
      scene = new T.Scene(),
      size = new T.Vector2(1280, 720)
    const sum = new T.Vector3(),
      samples = new Set()
    let last
    for (let i = 0; i < 9; i++) {
      camera.position.x = 0.012 * i
      camera.updateMatrixWorld()
      const stable = point.clone().project(camera)
      assert.equal(lens.begin(scene, camera, size, 1, 'fixed'), i)
      const sample = point.clone().project(camera)
      if (i) {
        const prev = stable.clone().applyMatrix4(lens.uniforms.previousClip.value)
        assert.ok(prev.distanceTo(last) < 1e-10)
        const offset = sample.clone().sub(stable)
        assert.ok(Math.abs(offset.x) * 640 < 0.5 && Math.abs(offset.y) * 360 < 0.5)
        samples.add([offset.x.toFixed(7), offset.y.toFixed(7)].join('/'))
        sum.add(offset)
      }
      last = stable
      lens.end(true)
      assert.deepEqual(camera.projectionMatrix, projection)
      assert.deepEqual(camera.projectionMatrixInverse, inverse)
    }
    assert.equal(samples.size, 8)
    assert.ok(sum.length() < 1e-10)
    assert.equal(lens.begin(new T.Scene(), camera, size, 1, 'fixed'), 0)
    lens.end(true)
  }
})

test('A failed accumulation restores the main lens and does not commit the partial history', () => {
  const { render, renderer, camera } = fixture()
  const enabled = { cinema: true, bloom: false, temporal: true, motion: true }
  const projection = camera.projectionMatrix.clone()
  const inverse = camera.projectionMatrixInverse.clone()
  const run = () => render(1, enabled, null)
  run()
  const draw = renderer.render
  renderer.render = (scene) => {
    if (!scene.material?.uniforms?.history) return
    assert.notDeepEqual(camera.projectionMatrix, projection)
    throw Error('interrupted')
  }
  assert.throws(run, /interrupted/)
  assert.equal(renderer.target, null)
  assert.deepEqual(camera.projectionMatrix, projection)
  assert.deepEqual(camera.projectionMatrixInverse, inverse)
  renderer.render = draw
  assert.equal(run()[2].material.uniforms.weight.value, 0)
})

test('Half-resolution return light shares the g-buffer and respects independent budgets', () => {
  const { render, optics, size } = fixture()
  const enabled = { cinema: true, bloom: false, indirect: true, glossy: true }
  const calls = render(1, enabled, null)
  assert.equal(calls.length, 3)
  const [full, bounce, screen] = calls
  assert.equal(bounce.material.uniforms.depth.value, full.target.depthTexture)
  assert.equal(bounce.material.uniforms.hdr.value, full.target.texture)
  assert.equal(bounce.target.width, 576)
  assert.equal(bounce.target.height, 372)
  assert.equal(screen.material.uniforms.returnLight.value, bounce.target.texture)
  assert.deepEqual(optics.passes, { temporal: false, traceSteps: 20, diffuseSamples: 10 })
  render(1.25, { ...enabled, indirect: false }, null)
  assert.deepEqual(optics.passes, { temporal: false, traceSteps: 28, diffuseSamples: 0 })
  render(1.25, { ...enabled, glossy: false }, null)
  assert.deepEqual(optics.passes, { temporal: false, traceSteps: 0, diffuseSamples: 16 })
  let freed = 0
  bounce.target.addEventListener('dispose', () => freed++)
  assert.equal(render(0.8, enabled, null).length, 2)
  assert.equal(freed, 1)
  assert.equal(screen.material.uniforms.useReturn.value, false)
  assert.equal(screen.material.uniforms.returnLight.value, null)
  size.set(2200, 1880)
  assert.equal(render(1.25, enabled, null).length, 2)
  assert.deepEqual(optics.passes, { temporal: false, traceSteps: 0, diffuseSamples: 0 })
})
