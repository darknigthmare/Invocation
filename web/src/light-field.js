import { vapour } from './air-density.js'
import * as T from 'three'

// One local sun per room. Directions point towards the source. Keep light
// space fixed in the world while the player walks, orbits or takes a photo.
function source(direction, width, tint, density, power, centre = [0, 1.4, 0]) {
  return {
    direction: new T.Vector3(...direction).normalize(),
    centre: new T.Vector3(...centre),
    tint: new T.Color(tint),
    width,
    density,
    power,
  }
}

export function createSources() {
  return {
    hall: source([-0.37, 0.62, -1], 13, 0x9fe5ff, 0.014, 1.35),
    garden: source([-0.69, 0.29, -0.88], 22, 0xbbedff, 0.016, 0.52),
    dream: source([0, 0.56, -1], 12, 0xabdcff, 0.014, 0.55),
    tide: source([-0.25, 0.84, -0.59], 12, 0x66eeff, 0.024, 0.48),
    crucible: source([2, 3, -4], 13, 0xafcfff, 0.009, 0.36),
    rift: source([-0.72, 0.88, -0.43], 32, 0xffc7a6, 0.007, 0.47, [0, 0, -3]),
    // In enclosed rooms, favour the key light over the buried rim light.
    chamber: { ...source([-3, 4, 4], 11, 0xffd69f, 0.009, 0.35), reach: 4 },
    mirror: source([-2.2, 4.6, 4], 11, 0xffe1b5, 0.009, 0.35),
    confluence: source([-0.08, 0.37, -1], 22, 0xace2f4, 0.014, 0.85),
    gallery: source([-4, 5, 4], 17, 0xffceac, 0.01, 0.31),
    crypt: { ...source([-4, 6, 3], 12, 0x9ecfff, 0.012, 0.41), reach: 6 },
  }
}

export function lightBudget(quality) {
  if (quality <= 0.55) return null
  if (quality < 1) return { resolution: 512, steps: 8, divisor: 3 }
  if (quality < 1.25) return { resolution: 1024, steps: 12, divisor: 2 }
  return { resolution: 1536, steps: 16, divisor: 2 }
}

// The stonework, foliage and water use their own lighting rather than
// Three's standard light chunks. A common depth map also lets these
// surfaces shadow one another and the air between them.
export function castsShadow(object) {
  const m = object.material
  return (
    object.isMesh &&
    m?.depthWrite &&
    !m.transparent &&
    !m.alphaTest &&
    m.side !== T.BackSide &&
    (m.isMeshStandardMaterial || object.castShadow)
  )
}

export function createLightField() {
  const light = new T.OrthographicCamera()
  light.layers.set(1)
  const material = new T.MeshDepthMaterial({
    side: T.DoubleSide,
    colorWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: 2,
    polygonOffsetUnits: 2,
  })
  // The stained glass is mounted in front of a solid stone backing.
  const behindGlass = [new T.Plane(new T.Vector3(0, 0, 1), 5.94)]
  // Layer 1 is temporary. Preserve any pre-existing masks across both passes.
  const changed = []
  let dynamic, cachedGlass
  function select(node) {
    const caster = !!castsShadow(node)
    if (caster && node.material.isMeshStandardMaterial) dynamic = true
    if (caster !== node.layers.isEnabled(1)) {
      changed.push(node)
      node.layers.toggle(1)
    }
  }
  let shadow, volume
  const uniforms = {
    vapourField: { value: null },
    eyeDepth: { value: null },
    lampDepth: { value: null },
    volumeLight: { value: null },
    worldFromClip: { value: new T.Matrix4() },
    lightFromWorld: { value: new T.Matrix4() },
    eyePosition: { value: new T.Vector3() },
    toLight: { value: new T.Vector3() },
    lightTint: { value: new T.Color() },
    fieldWidth: { value: 1 },
    opacityPerMetre: { value: 0 },
    beamPower: { value: 0 },
    stepCount: { value: 0 },
    stainedGlass: { value: null },
    useRose: { value: false },
    shade: { value: false },
    scatter: { value: false },
  }
  function release() {
    uniforms.vapourField.value?.dispose()
    uniforms.vapourField.value = null
    shadow?.dispose()
    volume?.dispose()
    cachedGlass = null
    shadow = volume = null
    for (const key of ['eyeDepth', 'lampDepth', 'volumeLight', 'stainedGlass']) uniforms[key].value = null
    uniforms.shade.value = uniforms.scatter.value = false
  }
  function prepare(renderer, scene, view, full, sun, options, budget) {
    if (!sun || !budget || !(options.shadows || options.atmosphere)) {
      release()
      return
    }
    const { resolution, divisor, steps } = budget
    if (!shadow) {
      shadow = new T.WebGLRenderTarget(resolution, resolution, {
        format: T.RedFormat,
        depthTexture: new T.DepthTexture(resolution, resolution),
      })
    }
    if (shadow.width !== resolution) cachedGlass = null
    shadow.setSize(resolution, resolution)
    const span = sun.width
    light.left = light.bottom = -span / 2
    light.top = light.right = span / 2
    // The local key in the salon and crypt is below a solid roof.
    light.near = sun.reach ? span - sun.reach : 0.05
    light.far = span * 2
    light.position.copy(sun.centre).addScaledVector(sun.direction, span)
    light.lookAt(sun.centre)
    light.updateProjectionMatrix()
    light.updateMatrixWorld()
    const { overrideMaterial, background } = scene
    const clipping = renderer.clippingPlanes
    try {
      dynamic = false
      scene.traverseVisible(select)
      // Only the empty nave has strictly static masonry. Walking the camera
      // does not change its light map. Invalidate on an actor or a new sun.
      const reusable = sun.glass && !dynamic
      if (!reusable || cachedGlass !== sun.glass || !uniforms.toLight.value.equals(sun.direction)) {
        cachedGlass = null
        scene.overrideMaterial = material
        scene.background = null
        if (sun.glass) renderer.clippingPlanes = behindGlass
        renderer.setRenderTarget(shadow)
        renderer.render(scene, light)
        if (reusable) cachedGlass = sun.glass
      }
    } finally {
      for (const object of changed) object.layers.toggle(1)
      changed.length = 0
      scene.overrideMaterial = overrideMaterial
      scene.background = background
      renderer.clippingPlanes = clipping
    }
    const u = uniforms
    u.shade.value = options.shadows
    u.scatter.value = options.atmosphere
    u.eyeDepth.value = full.depthTexture
    u.lampDepth.value = shadow.depthTexture
    u.worldFromClip.value.multiplyMatrices(view.matrixWorld, view.projectionMatrixInverse)
    u.lightFromWorld.value.multiplyMatrices(light.projectionMatrix, light.matrixWorldInverse)
    u.eyePosition.value.setFromMatrixPosition(view.matrixWorld)
    u.toLight.value.copy(sun.direction)
    u.lightTint.value.copy(sun.tint)
    u.fieldWidth.value = span
    u.beamPower.value = sun.power
    u.opacityPerMetre.value = sun.density
    u.stepCount.value = steps
    u.stainedGlass.value = sun.glass ?? null
    u.useRose.value = !!sun.glass
    if (!options.atmosphere) {
      u.vapourField.value?.dispose()
      u.vapourField.value = null
      volume?.dispose()
      u.volumeLight.value = volume = null
      return
    }
    u.vapourField.value ??= vapour()
    volume ??= new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false })
    volume.setSize(Math.ceil(full.width / divisor), Math.ceil(full.height / divisor))
    u.volumeLight.value = volume.texture
    return volume
  }
  return { prepare, uniforms, release }
}
