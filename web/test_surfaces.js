import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { createOptics } from './src/optics.js'
import { registerPlane } from './src/planar.js'
import { vapour } from './src/air-density.js'
import { marble } from './src/hall-art.js'
import { weathering } from './src/mineral.js'

function setup() {
  const calls = []
  const size = new T.Vector2(2048, 1152)
  const scene = new T.Scene()
  const pool = new T.Group()
  scene.add(pool)
  const uniforms = registerPlane(pool, -0.13)
  const camera = new T.PerspectiveCamera(61, 16 / 9, 0.06, 110)
  camera.position.set(1.3, 1.9, 5.7)
  camera.lookAt(-0.4, 0.51, -1.7)
  camera.setViewOffset(1280, 720, -129, 0, 1280, 720)
  const renderer = {
    extensions: { has: () => true },
    getDrawingBufferSize: (s) => s.copy(size),
    setRenderTarget(t) {
      this.target = t
    },
    render(root, c) {
      calls.push({
        target: this.target,
        camera: c,
        material: root.material,
        enabled: uniforms.mirrorActive.value,
        sampler: uniforms.mirrorImage.value,
      })
    },
  }
  const optics = createOptics(renderer)
  function render(q = 1, options = {}) {
    calls.length = 0
    optics.render(scene, camera, 0.1, q, { cinema: true, ao: true, reflections: true, ...options })
    return calls
  }
  return { renderer, optics, scene, camera, uniforms, render, size, pool }
}

test('Planar projection follows the asymmetric eye and clips objects below the water', () => {
  const { camera, render, uniforms } = setup()
  const [reflection, view] = render()
  assert.equal(reflection.enabled, false)
  assert.equal(reflection.sampler, null)
  assert.equal(view.sampler, reflection.target.texture)
  assert.equal(uniforms.mirrorImage.value, null)
  const virtual = reflection.camera
  const eye = new T.Vector3().setFromMatrixPosition(virtual.matrixWorld)
  assert.ok(Math.abs(eye.y + camera.position.y + 0.26) < 1e-6)
  for (const point of [new T.Vector3(-1, 0.9, 0.13), new T.Vector3(0.58, 0.46, -2.36)]) {
    const mirrored = point.clone()
    mirrored.y = -0.26 - point.y
    const screen = mirrored.project(camera)
    const projected = point.clone().project(virtual)
    assert.ok(Math.abs(screen.x + projected.x) < 1e-6)
    assert.ok(Math.abs(screen.y - projected.y) < 1e-6)
    assert.ok(projected.z >= -1 && projected.z <= 1)
    assert.ok(point.clone().setY(-0.21).project(virtual).z < -1)
  }
})

test('Only visible, high-detail receivers allocate one bounded shared pass', () => {
  const { pool, render, size, camera, uniforms } = setup()
  pool.visible = false
  assert.equal(render().length, 6)
  pool.visible = true
  assert.equal(render(0.8).length, 6)
  assert.equal(render(1, { reflections: false }).length, 6)
  assert.equal(render(0.55).length, 1)
  const first = render()[0].target
  assert.equal(first.width, 640)
  assert.equal(render()[0].target, first)
  assert.equal(render(1.25)[0].target.width, 960)
  size.set(600, 800)
  assert.equal(render()[0].target.height, 400)
  let disposed = 0
  first.addEventListener('dispose', () => disposed++)
  camera.position.y = -0.21
  assert.equal(render().length, 6)
  assert.equal(disposed, 1)
  assert.equal(uniforms.mirrorActive.value, false)
})

test('Failed reflection and colour draws always unbind the sampling texture and restore the screen', () => {
  for (const active of [false, true]) {
    const { renderer, render, uniforms } = setup()
    renderer.render = () => {
      if (uniforms.mirrorActive.value === active) throw Error('interrupted')
    }
    assert.throws(() => render(), /interrupted/)
    assert.equal(renderer.target, null)
    assert.equal(uniforms.mirrorImage.value, null)
    assert.equal(uniforms.mirrorActive.value, false)
  }
})

test('Ambient contact uses the depth of this frame and does not depend on a directional light or bloom', () => {
  const { render } = setup()
  const [view, screen] = render(1, { reflections: false, bloom: false })
  const u = screen.material.uniforms
  assert.equal(u.eyeDepth.value, view.target.depthTexture)
  assert.equal(u.useAO.value, true)
  assert.equal(u.nearGlow.value, null)
  assert.equal(u.strength.value, 0)
  const on = render(1, { ao: false })
  assert.equal(on.at(-1).material.uniforms.useAO.value, false)
  assert.ok(u.nearGlow.value)
})

test('The tiled air volume is reproducible and has spatially correlated density', () => {
  const a = vapour(),
    b = vapour()
  assert.deepEqual(a.image.data, b.image.data)
  assert.equal(a.image.data.length, 32 ** 3)
  assert.equal(a.wrapR, T.RepeatWrapping)
  let near = 0,
    far = 0
  const v = a.image.data
  for (let i = 0; i < v.length; i++) {
    near += Math.abs(v[i] - v[(i & ~31) + ((i + 1) & 31)])
    far += Math.abs(v[i] - v[(i & ~31) + ((i + 13) & 31)])
  }
  assert.ok(near > 0 && near < far * 0.65)
  a.dispose()
  b.dispose()
})

test('Seamless stone has bounded tangent normals, relief, occlusion, roughness and worn alloy coverage', () => {
  let seed = 12741
  const field = marble(() => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296)
  const orm = weathering(field).value
  const a = field.image.data,
    b = orm.image.data
  assert.equal(a.length, b.length)
  assert.equal(field.wrapT, T.RepeatWrapping)
  assert.equal(orm.wrapS, T.RepeatWrapping)
  const low = [255, 255, 255, 255],
    high = [0, 0, 0, 0]
  for (let i = 0; i < a.length; i += 4) {
    assert.ok((a[i] - 128) ** 2 + (a[i + 1] - 128) ** 2 <= 128 ** 2)
    assert.equal(a[i + 3], b[i + 3])
    for (let j = 0; j < 4; j++) {
      low[j] = Math.min(low[j], b[i + j])
      high[j] = Math.max(high[j], b[i + j])
    }
  }
  assert.ok(high.every((v, i) => v - low[i] > 70))
  field.dispose()
  orm.dispose()
})
