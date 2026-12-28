import { diffuseLayout, lightCache } from './src/radiosity.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'
import { forecast, outdoors, weather, distantStorm } from './src/climate.js'
import { binder } from './src/abyss-engine.js'
import { cloudBudget } from './src/cumulus.js'
import { direction } from './src/direction.js'
import { stock } from './src/patina.js'
import { pack } from './src/abyss-atlas.js'
import { precipitation, stormBudget } from './src/precipitation.js'
import { shutter } from './src/shutter.js'

const settings = { artDirection: 'abyss', motion: true, motionBlur: true, cinema: true, atmosphere: true }
const sky = (h, params = settings) => weather({ hour: h % 24, day: 1 + Math.floor(h / 24) }, params)
const storm = sky(17)

test('Les anciennes parties gardent la lumière originale et la météo reste locale', () => {
  assert.equal(outdoors({}), false)
  assert.equal(outdoors({ weather: 'constructor' }), false)
  assert.equal(outdoors(settings), true)
  assert.equal(outdoors({ ...settings, weather: 'off' }), false)
  assert.equal(forecast({}, {}), '')
  assert.equal(sky(12).light, 1)
  assert.equal(sky(0).light, 0)
  assert.equal(storm.id, 'storm')
  assert.match(forecast({ hour: 22, day: 1 }, settings), /03 h/)
  assert.match(forecast({}, { weather: 'snow' }), /Neige/)
  assert.doesNotMatch(forecast({}, { weather: 'snow' }), /Vers/)
})

test('Sept jours de fronts continus, reproductibles après une sauvegarde à minuit', () => {
  const seen = new Set()
  for (let i = 0; i < 7 * 24 * 12; i++) {
    const t = i / 12
    const a = sky(t)
    const b = sky(t + 0.0001)
    seen.add(a.id)
    assert.deepEqual(a, sky(t, { artDirection: 'legacy', weather: 'live' }))
    for (const key of ['cloud', 'light', 'rain', 'mist', 'wind', 'wet', 'snow', 'low']) {
      assert.ok(a[key] >= 0 && a[key] <= 1)
      assert.ok(Math.abs(a[key] - b[key]) < 0.0002)
    }
    assert.ok(a.rain + a.snow <= 1)
  }
  assert.deepEqual([...seen].sort(), ['clear', 'mist', 'rain', 'snow', 'storm'])
})

test('Sous le toit, dans la serre et en extérieur, le même grain respecte les abris et les budgets', () => {
  const counts = [0.55, 0.8, 1, 1.25].map((q) => cloudBudget(q, storm, settings))
  assert.deepEqual(counts, [0, 7, 13, 22])
  assert.equal(cloudBudget(1.25, storm, { ...settings, cinema: false }), 0)
  assert.equal(cloudBudget(1.25, sky(4, {}), settings), 0)
  assert.equal(stormBudget('hall', storm, 1.25, true), 0)
  assert.equal(stormBudget('gantry', storm, 1.25, false), 0)
  assert.equal(stormBudget('crucible', sky(7), 1.25, true), 0)
  const field = precipitation({})
  const scene = new T.Scene()
  assert.equal(field.visit(scene, 'garden', storm, 1.25, settings), 8192)
  const [shower, pane] = scene.children
  assert.ok(pane)
  assert.equal(shower.geometry.isInstancedBufferGeometry, true)
  const seed = shower.geometry.getAttribute('grain')
  assert.equal(seed.count, 8192)
  assert.equal(shower.material.uniforms.shelter.value, 1)
  field.restore()
  assert.equal(scene.children.length, 0)
  const snow = sky(36)
  assert.equal(field.visit(scene, 'confluence', snow, 0.55, settings), 991)
  assert.equal(scene.children.length, 1)
  assert.equal(shower.material.uniforms.shelter.value, 0)
  assert.equal(shower.geometry.instanceCount, 991)
  assert.equal(shower.geometry.getAttribute('grain'), seed)
  field.restore()
  assert.equal(field.visit(scene, 'crucible', storm, 1, settings), 4928)
  assert.equal(shower.material.uniforms.shelter.value, 2)
  let clean = 0
  for (const entry of [shower.geometry, shower.material, pane.geometry, pane.material])
    entry.addEventListener('dispose', () => clean++)
  field.dispose()
  assert.equal(clean, 4)
  assert.equal(scene.children.length, 0)
})

test('Deux tableaux de textures gardent indépendants pigment, hauteur, normales, rugosité et AO', () => {
  const albedo = new Uint8Array(8),
    micro = new Uint8Array(8)
  pack([23, 91, 143, 255], [127, 142, 255, 255], [182, 166, 19, 255], albedo, micro, 4)
  assert.deepEqual([...albedo], [0, 0, 0, 0, 23, 91, 143, 19])
  assert.deepEqual([...micro], [0, 0, 0, 0, 127, 142, 166, 182])
  const file = (name) => readFileSync(new URL('./public/abime/' + name, import.meta.url))
  for (let i = 0; i < 6; i++)
    for (const type of ['albedo', 'normal', 'relief']) {
      const b = file(i + '-' + type + '.webp')
      assert.equal(b.toString('ascii', 8, 12), 'WEBP')
      assert.ok(b.length < 400000)
    }
  for (const name of ['vault', 'sky', 'moon']) {
    const b = file(name + '.hdr')
    const { width, height, data } = new HDRLoader()
      .setDataType(T.FloatType)
      .parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))
    assert.deepEqual([width, height], [512, 256])
    assert.ok(data.some((v) => v > 1))
    assert.ok(data.every((v) => Number.isFinite(v) && v >= 0))
  }
})

test('Le dernier choix gagne même si les panoramas finissent de charger dans le désordre', async () => {
  const results = [],
    events = []
  const lens = direction(
    {},
    undefined,
    (state) => events.push(state),
    async () => ({
      environment: (_, dark, q, signal) =>
        new Promise((resolve) => {
          results.push({
            dark,
            q,
            signal,
            finish: () =>
              resolve({
                visit: () => q,
                dispose: () => events.push('dispose ' + q),
              }),
          })
        }),
    }),
  )
  const first = lens.prepare(settings, 0.55)
  await Promise.resolve()
  const second = lens.prepare(settings, 1)
  await Promise.resolve()
  assert.equal(results[0].signal.aborted, true)
  results[1].finish()
  await second
  results[0].finish()
  await first
  assert.equal(lens.frame(null, null, settings, 1), 1)
  assert.equal(lens.prepare(settings, 1.25), second)
  assert.equal(lens.prepare({}, 1), undefined)
  assert.deepEqual(events, ['loading', 'loading', 'ready', 'dispose 0.55', 'dispose 1', 'original'])
  const auto = { ...settings, quality: 'auto' }
  const ready = lens.prepare(auto, 0.87)
  await Promise.resolve()
  assert.equal(lens.prepare(auto, 1), ready)
  results[2].finish()
  await ready
  lens.release()
  assert.equal(events.at(-1), 'dispose 0.87')
})

test('Un matériau créé après l’entrée retrouve ses couleurs, son shader et sa clé de programme', () => {
  const m = new T.MeshPhysicalMaterial({ metalness: 0.8 })
  assert.equal(stock(m)[0], 2)
  m.userData.rock = 'skin'
  assert.equal(stock(m)[0], 4)
  m.onBeforeCompile = function (s) {
    assert.equal(this, m)
    s.uniforms.expression = { value: 7 }
  }
  m.customProgramCacheKey = () => 'gardienne'
  const original = m.onBeforeCompile,
    key = m.customProgramCacheKey
  const uniforms = { pigmentBank: { value: 12 } }
  const registry = binder(uniforms, true)
  registry.attach(m)
  registry.attach(m)
  registry.attach(new T.LineBasicMaterial())
  const ignored = new T.MeshStandardMaterial()
  ignored.userData.untouched = true
  registry.attach(ignored)
  assert.equal(registry.count, 1)
  assert.match(m.customProgramCacheKey(), /^gardienne\|skin\|abime/)
  const shader = { ...T.ShaderLib.physical, uniforms: {} }
  m.onBeforeCompile(shader)
  assert.equal(shader.uniforms.expression.value, 7)
  assert.equal(shader.uniforms.pigmentBank.value, 12)
  assert.equal(shader.uniforms.oldStock.value[0], 4)
  assert.match(shader.fragmentShader, /ABYSS_SURFACE/)
  assert.match(shader.vertexShader, /oldMapPosition/)
  const sheet = new T.ShaderMaterial({
    uniforms: { abyss: { value: 0 } },
    fragmentShader: '#ifdef ABYSS_WEATHER\n#endif',
  })
  registry.attach(sheet)
  assert.equal(sheet.uniforms.abyss.value, 1)
  sheet.onBeforeCompile(sheet)
  assert.match(sheet.fragmentShader, /float skyDensity/)
  sheet.dispose()
  assert.equal(sheet.uniforms.abyss.value, 0)
  assert.equal(sheet.uniforms.pigmentBank, undefined)
  assert.equal(registry.count, 1)
  registry.release()
  assert.equal(m.onBeforeCompile, original)
  assert.equal(m.customProgramCacheKey, key)
  assert.equal(registry.count, 0)
})

test('La pose reprojectée suit la caméra, y compris le décentrement de l’objectif', () => {
  const sensor = shutter(),
    world = {}
  const size = new T.Vector2(1000, 620)
  const camera = new T.PerspectiveCamera(54, 1.5, 0.034, 98)
  camera.setViewOffset(1380, 887, 220, 68, 1000, 620)
  camera.position.set(1, 0.52, 3)
  camera.lookAt(0.4, 0.1, 0)
  const update = (ms, params = settings, q = 1) => sensor.update(world, camera, size, q, params, ms)
  const sample = new T.Vector3(-0.571, 0.99, 0.96)
  assert.equal(update(0), false)
  const old = sample.clone().project(camera)
  assert.equal(update(16), false)
  camera.position.x += 0.13
  camera.rotation.y += 0.038
  assert.equal(update(32), true)
  const moved = sample.clone().project(camera)
  assert.ok(moved.distanceTo(old) > 0.01)
  assert.ok(moved.applyMatrix4(sensor.uniforms.previousShutter.value).distanceTo(old) < 1e-10)
  assert.equal(sensor.uniforms.exposureTime.value, 10.5 / 16)
  camera.position.x += 2
  assert.equal(update(48), false)
  camera.position.x += 0.08
  assert.equal(update(256), false)
  camera.position.z += 0.13
  assert.equal(update(274, { ...settings, freeze: true }), false)
  assert.equal(update(290), false)
  camera.position.y -= 0.03
  assert.equal(update(300), true)
  assert.equal(sensor.uniforms.exposureTime.value, 0.84)
  assert.equal(update(316, { ...settings, motion: false }), false)
  assert.equal(update(332, settings, 0.55), false)
  assert.equal(sensor.uniforms.exposureTime.value, 0)
})

test('Un seul grondement après la lueur lointaine, aucune variation en photo ou avec les flashs réduits', () => {
  const seconds = 6.64
  assert.equal(distantStorm(storm, seconds, { ...settings, motion: false }), null)
  assert.equal(distantStorm(storm, seconds, { ...settings, freeze: true }), null)
  assert.equal(distantStorm(sky(7), seconds, settings), null)
  assert.equal(distantStorm(storm, seconds, settings).illumination, 0.29)
  assert.equal(distantStorm(storm, seconds, settings).roll, -1)
  assert.equal(distantStorm(storm, seconds, { ...settings, softFlashes: true }).illumination, 0)
  const rolls = new Set()
  for (let i = 0; i < 60 * 256; i++) {
    const { illumination, roll } = distantStorm(storm, i / 60, settings)
    if (roll !== -1) {
      assert.ok(illumination < 0.001)
      rolls.add(roll)
    }
  }
  assert.equal(rolls.size, 10)
})

test('Le rebond atteint le sol même hors cadre mais ne traverse pas une séparation fermée', () => {
  const plan = { lower: [-4, 0, -3], upper: [4, 4, 3], open: true, blocks: [[-0.02, 0, -3, 0.02, 4, 3]] }
  const source = { x: -1.37, y: 1.9, z: 0, reach2: 81, tint: new T.Color(14, 3, 0) }
  function measure(layout) {
    const grid = diffuseLayout(layout, true)
    const { nx, ny, nz, data, index } = grid
    grid.solve([source])
    let left = 0,
      right = 0
    for (let i = 0; i < nz; ++i)
      for (let y = 0; y < ny; ++y)
        for (let x = 0; x < nx; ++x) {
          const n = index(x, y, i) * 4
          assert.equal(data[n + 2], 0)
          assert.ok(data[n] >= data[n + 1])
          // Undo the square-root encoding before integrating light across cells.
          if (x < nx / 2) left += data[n] ** 2
          else right += data[n] ** 2
        }
    const before = data.slice()
    grid.solve([])
    assert.ok(data.every((n, i) => i % 4 === 3 || n === 0))
    assert.deepEqual(grid.solve([source]), before)
    return { left, right }
  }
  const closed = measure(plan)
  assert.ok(closed.left > 0)
  assert.equal(closed.right, 0)
  const open = measure({
    ...plan,
    blocks: [
      [-0.02, 0, -3, 0.02, 4, -0.92],
      [-0.02, 0, 0.92, 0.02, 4, 3],
    ],
  })
  assert.ok(open.right > 0 && open.left > open.right)
  const empty = measure({ ...plan, blocks: [] })
  assert.ok(empty.right > open.right)
})

test('Un changement de lampe renouvelle le volume, la caméra et le reflet le partagent', () => {
  const cache = lightCache()
  const scene = new T.Scene()
  const lamp = new T.PointLight(0xff9331, 8, 7.2)
  lamp.position.set(1, 1, 1)
  scene.add(lamp)
  const count = (t, q = 1) => cache.update(scene, [lamp], { indirect: true }, q, true, t)
  const get = () => cache.uniforms.roomEnergy.value
  assert.equal(count(0, 0.8), 0)
  assert.equal(get(), null)
  const n = count(0)
  const tex = get()
  assert.ok(n > 0 && n <= 36 ** 3)
  assert.ok(tex.image.data.some((v, i) => i % 4 === 0 && v > 0))
  const version = tex.version
  assert.equal(count(0.3), n)
  assert.equal(tex.version, version)
  lamp.intensity = 4
  count(0.36)
  assert.equal(tex.version, version)
  count(0.5)
  assert.equal(tex.version, version + 1)
  assert.equal(get(), tex)
  let disposed = 0
  tex.addEventListener('dispose', () => disposed++)
  assert.ok(count(0.6, 1.25) > n)
  assert.equal(disposed, 1)
  assert.notEqual(get(), tex)
  assert.equal(cache.update(scene, [lamp], { indirect: false }, 1, true, 0.77), 0)
  assert.equal(get(), null)
  assert.equal(cache.uniforms.roomStep.value, 0)
  cache.dispose()
})

test('Le raccourci de la flamme fixe suit le calcul complet à un niveau de quantification près', () => {
  const plan = { lower: [-6, 0, -6], upper: [6, 5, 6], blocks: [[-0.12, 0, -6, 0.12, 4, 0]] }
  const cache = diffuseLayout(plan)
  const full = diffuseLayout(plan)
  const fixture = { x: -1.09, y: 2.08, z: 1, reach2: 32, tint: new T.Color(0.7, 3, 7.2) }
  const pulse = { x: 0.046, y: 0.58, z: 1.123, reach2: 24, tint: new T.Color() }
  for (let i = 0; i < 42; i++) {
    pulse.tint.setRGB(0.42 * i, 0.17 * (i % 9), 2 * Math.sin(i * 0.22) ** 2)
    if (i === 14) pulse.x = 2.19
    if (i === 28) fixture.y = 0.7
    const a = cache.relight([fixture], Math.floor(i / 28), pulse)
    const b = full.solve([fixture, pulse])
    assert.ok(a.every((v, k) => Math.abs(v - b[k]) <= 1))
  }
})
