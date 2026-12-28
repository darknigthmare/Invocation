import { darkReef } from './dark-reef.js'
import { darkHall } from './dark-hall.js'
import { lightCache } from './radiosity.js'
import { precipitation } from './precipitation.js'
import { cumulus } from './cumulus.js'
import * as T from 'three'
import { weather, distantStorm } from './climate.js'
import { atmosphereMaps } from './abyss-atlas.js'
import { engrave } from './patina.js'

// A shared material is registered once, even when it is used by thousands
// of instances. Newly constructed rooms and residents take the same path.
export function binder(uniforms, dark) {
  const tracked = new Map()
  function attach(material) {
    if (!material || tracked.has(material) || material.userData.untouched || material.isRawShaderMaterial)
      return
    if (
      (!dark && !material.fragmentShader?.includes('ABYSS_WEATHER')) ||
      !(
        material.isMeshStandardMaterial ||
        material.isShaderMaterial ||
        (material.isMeshBasicMaterial && (material.toneMapped || material.userData.rock === 'cornea')) ||
        (material.isSpriteMaterial && material.userData.rock === 'halo')
      )
    )
      return
    const { onBeforeCompile: old, customProgramCacheKey: prior } = material
    const originalKey = prior.call(material) + '|' + (material.userData.rock ?? '')
    const control = material.uniforms?.abyss
    const initial = control?.value
    if (control && dark) control.value = 1
    material.onBeforeCompile = function (shader, renderer) {
      old.call(this, shader, renderer)
      engrave(shader, uniforms, this, dark)
    }
    material.customProgramCacheKey = () => originalKey + (dark ? '|abime:1' : '|weather:1')
    material.needsUpdate = true
    const detach = () => {
      if (control) control.value = initial
      if (material.uniforms)
        for (const [k, v] of Object.entries(uniforms))
          if (material.uniforms[k] === v) delete material.uniforms[k]
      material.onBeforeCompile = old
      material.customProgramCacheKey = prior
      material.needsUpdate = true
      material.removeEventListener('dispose', detach)
      tracked.delete(material)
    }
    material.addEventListener('dispose', detach)
    tracked.set(material, detach)
  }
  return {
    attach,
    get count() {
      return tracked.size
    },
    release() {
      for (const restore of tracked.values()) restore()
    },
  }
}

export async function environment(renderer, dark, quality, signal) {
  const maps = await atmosphereMaps(dark, quality, signal)
  const clouds = cumulus(maps)
  const bounced = lightCache()
  const uniforms = {
    ...clouds.uniforms,
    ...bounced.uniforms,
    pigmentBank: { value: maps.base },
    reliefBank: { value: maps.finish },
    oldVault: { value: maps.vault },
    squall: { value: new T.Vector4() },
    season: { value: new T.Vector4() },
  }
  const bank = binder(uniforms, dark)
  const rain = precipitation(uniforms)
  const fogColor = new T.Color(),
    mist = new T.Color(0.033, 0.06, 0.073)
  let room, decor
  const lamps = []
  const patches = []
  const cooler = new T.Color(0.54, 0.767, 0.89),
    candle = new T.Color(1, 0.486, 0.189)
  const glint = new T.Color(),
    lightSource = {}
  const outside = new Set(['garden', 'confluence', 'gantry', 'crucible', 'tide', 'dream', 'rift'])
  function lamp(node, air, exposed, flash) {
    const orig = (lamps[patches.length] ??= { color: new T.Color() })
    orig.color.copy(node.color)
    orig.intensity = node.intensity
    patches.push(node)
    if (node.isAmbientLight || node.isHemisphereLight) {
      node.intensity *= 0.46 + 0.33 * air.light * (1 - air.cloud * 0.51)
      node.color.lerp(cooler, 0.21)
    } else if (node.isDirectionalLight) {
      const warm = node.color.r > node.color.b * 1.12
      glint.copy(warm ? candle : cooler)
      node.color.lerp(glint, warm ? 0.28 : 0.36)
      node.intensity *= warm ? 0.98 : 0.56 + 0.37 * air.light + 0.14 * air.low
    } else if (node.isPointLight || node.isSpotLight) {
      const warm = node.color.r > node.color.b * 1.14
      node.color.lerp(warm ? candle : cooler, 0.22)
      node.intensity *= warm ? 1.12 : 0.84
    }
    if (exposed) node.intensity *= 0.7 + 0.3 * air.light + flash
  }
  function visit(scene, view, options, q, sun, cinema, context) {
    const { clock, place = 'portrait' } = context
    const air = context.air || weather(clock, options)
    const flash = distantStorm(air, context.time || 0, options)?.illumination || 0
    const exposed = outside.has(place)
    clouds.update(cinema ? q : 0, options, air, context.time || 0)
    uniforms.skyFlash.value = flash
    uniforms.squall.value.set(air.wet, air.cloud, air.mist, air.wind)
    uniforms.season.value.set(air.light, air.low, air.rain, air.snow)
    const oldEnv = scene.environment,
      intensity = scene.environmentIntensity
    const fog = dark ? scene.fog : null
    if (fog) {
      fogColor.copy(fog.color)
      fog.color.lerp(mist, exposed ? 0.81 : 0.51)
      fog.color.multiplyScalar(0.41 + air.light * 0.86)
    }
    if (dark && room !== scene) {
      decor?.dispose()
      room = scene
      const plan = scene.userData.patina
      decor = plan?.key === 'hall' ? darkHall(plan.candles) : plan?.key === 'grotto' ? darkReef() : null
    }
    const cellsInView = decor?.visit(scene.userData.patina?.mount?.() || scene, view, options, q)
    let sky = false
    scene.traverseVisible((node) => {
      if (dark && node.isLight) lamp(node, air, exposed, flash)
      const m = node.material
      if (m?.fragmentShader?.includes('ABYSS_WEATHER')) sky = true
      if (m) Array.isArray(m) ? m.forEach(bank.attach) : bank.attach(m)
    })
    if (dark) {
      // Enable filtered image-based lighting without changing ownership
      // of the area's own environment map.
      if (renderer.extensions.has('EXT_color_buffer_float')) {
        scene.environment = exposed ? (air.light > 0.33 ? maps.sky : maps.moon) : maps.vault
        scene.environmentIntensity = exposed ? 0.19 + 0.18 * air.light : 0.28
      }
    }
    const cells = dark ? bounced.update(scene, patches, options, q, cinema, context.time || 0) : 0
    const drops = rain.visit(scene, place, air, q, options)
    if (sun) {
      for (const key in lightSource) if (!(key in sun)) delete lightSource[key]
      Object.assign(lightSource, sun)
      lightSource.tint = glint.copy(sun.tint)
      lightSource.tint.lerp(cooler, dark ? 0.61 : 0.18)
      lightSource.density = sun.density * (1 + air.mist * (exposed ? 1.34 : 0.48))
      lightSource.power = sun.power * (dark ? 0.61 : 0.97) * (1 - air.cloud * 0.24 + flash)
    }
    return {
      dark,
      air,
      sun: sun ? lightSource : null,
      materials: bank.count,
      cellsInView,
      drops,
      cells,
      cloudSteps: sky && cinema ? clouds.uniforms.cloudSteps.value : 0,
      restore() {
        decor?.restore()
        rain.restore()
        if (fog) fog.color.copy(fogColor)
        scene.environment = oldEnv
        scene.environmentIntensity = intensity
        for (let i = 0; i < patches.length; i++) {
          patches[i].color.copy(lamps[i].color)
          patches[i].intensity = lamps[i].intensity
        }
        patches.length = 0
      },
    }
  }
  return {
    visit,
    dispose() {
      decor?.dispose()
      bank.release()
      rain.dispose()
      bounced.dispose()
      clouds.dispose()
      maps.dispose()
    },
  }
}
