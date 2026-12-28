import { shutter, developMotion } from './shutter.js'
import { direction, emulsion } from './direction.js'
import { createTemporal, grain, temporalBudget } from './temporal.js'
import { createBounce, gatherBounce } from './bounce.js'
import { createPlanar } from './planar.js'
import * as T from 'three'
import { createLightField, lightBudget } from './light-field.js'
import { scatterPass, incidentLight } from './scattering.js'

// Keep the scene in linear light until the final display transform. The
// four smaller images retain only luminous areas, not a second copy of the
// full image. Reuse buffers on every frame, including still photographs.
export function createOptics(renderer, context, changed) {
  const speed = shutter()
  const resetHistory = () => {
    speed.reset()
    temporal.reset()
  }
  const lens = direction(renderer, context, (state) => {
    resetHistory()
    changed?.(state)
  })
  const supported = renderer.extensions.has('EXT_color_buffer_float')
  const camera = new T.Camera()
  const plane = new T.PlaneGeometry(2, 2)
  const size = new T.Vector2()
  const draw = new T.Mesh(plane)
  draw.frustumCulled = false
  const filter = (uniforms, fragmentShader) =>
    new T.ShaderMaterial({
      uniforms,
      depthTest: false,
      depthWrite: false,
      vertexShader: `
    varying vec2 st;
    void main() {
      st=uv;
      gl_Position=vec4(position.xy,0.,1.);
    }`,
      fragmentShader,
    })
  const blur = filter(
    { source: { value: null }, stepSize: { value: new T.Vector2() }, threshold: { value: 0 } },
    `
    varying vec2 st;
    uniform sampler2D source;
    uniform vec2 stepSize;
    uniform float threshold;
    void main(){
      vec2 d=stepSize;
      vec3 a=texture2D(source,st).rgb*4.;
      a+=texture2D(source,st+d).rgb+texture2D(source,st-d).rgb;
      a+=texture2D(source,st+vec2(-d.x,d.y)).rgb+texture2D(source,st+vec2(d.x,-d.y)).rgb;
      a=min(a*.125,vec3(10.));
      float brightest=max(a.r,max(a.g,a.b));
      a*=mix(1.,smoothstep(.64,2.4,brightest),threshold);
      gl_FragColor=vec4(a,1.);
    }`,
  )
  const temporal = createTemporal(filter)
  const bounce = createBounce(filter)
  const passes = { temporal: false, traceSteps: 0, diffuseSamples: 0 }
  const mirror = createPlanar()
  const field = createLightField()
  const air = filter(field.uniforms, scatterPass)
  const display = filter(
    {
      ...field.uniforms,
      ...bounce.uniforms,
      ...speed.uniforms,
      printAbyss: { value: false },
      useAO: { value: false },
      toCanvas: { value: true },
      screenFocal: { value: 0 },
      colorImage: { value: null },
      nearGlow: { value: null },
      midGlow: { value: null },
      farGlow: { value: null },
      stepSize: { value: new T.Vector2() },
      strength: { value: 0 },
    },
    `
    ${emulsion}
    uniform bool printAbyss;
    ${incidentLight}
    ${gatherBounce}
    uniform sampler2D colorImage,nearGlow,midGlow,farGlow;
    uniform vec2 stepSize;
    uniform float strength;
    uniform bool toCanvas;
    ${developMotion}
    void main(){
      vec2 x=vec2(stepSize.x,0.), y=vec2(0.,stepSize.y);
      vec3 mid=texture2D(colorImage,st).rgb;
      vec3 local=(texture2D(colorImage,st+x).rgb+texture2D(colorImage,st-x).rgb+
                  texture2D(colorImage,st+y).rgb+texture2D(colorImage,st-y).rgb)*.25;
      // Preserve silhouettes where a hot light meets a dark foreground.
      vec3 c=mid+clamp(.24*(mid-local),-.09*mid,.09*mid);
      c=exposeFrame(c);
      vec3 halo=.26*texture2D(nearGlow,st).rgb+.39*texture2D(midGlow,st).rgb+.35*texture2D(farGlow,st).rgb;
      c=illuminate(c+gather(st))+strength*halo;
      float luma=dot(c,vec3(.2126,.7152,.0722));
      if(printAbyss)c=abyssPrint(c);
      else c*=mix(vec3(.94,1.,1.068),vec3(1.05,1.016,.972),smoothstep(.012,.55,luma));
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      if(toCanvas){ ${grain} }
    }`,
  )
  let targets = []
  function dropTargets() {
    speed.reset()
    temporal.release()
    bounce.release()
    mirror.release()
    field.release()
    for (const target of targets) target.dispose()
    targets = []
  }
  function available(quality, options) {
    renderer.getDrawingBufferSize(size)
    return options.cinema && quality > 0.55 && supported && size.x * size.y <= 4500000
  }
  function render(scene, view, strength, quality, options, sun) {
    const style = lens.frame(scene, view, options, quality, sun, available(quality, options))
    if (style) {
      passes.weather = style.air.id
      passes.artDirection = style.dark ? 'abyss' : 'legacy'
      passes.materials = style.materials
      passes.cloudSteps = style.cloudSteps
      passes.precipitation = style.drops
      passes.diffuseCells = style.cells
      if (style.cellsInView) passes.sectors = style.cellsInView
      else delete passes.sectors
    } else if (passes.artDirection) {
      delete passes.weather
      delete passes.artDirection
      delete passes.materials
      delete passes.cloudSteps
      delete passes.precipitation
      delete passes.diffuseCells
      delete passes.sectors
    }
    delete passes.shutter
    display.uniforms.printAbyss.value = !!style?.dark
    try {
      return paint(scene, view, strength, quality, options, style?.sun || sun)
    } finally {
      style?.restore()
    }
  }
  function paint(scene, view, strength, quality, options, sun) {
    passes.temporal = false
    passes.traceSteps = passes.diffuseSamples = 0
    if (!available(quality, options)) {
      if (targets.length) dropTargets()
      renderer.render(scene, view)
      return
    }
    if (!targets.length) {
      targets = Array.from(
        { length: 5 },
        (_, i) =>
          new T.WebGLRenderTarget(1, 1, {
            type: T.HalfFloatType,
            depthBuffer: i === 0,
            depthTexture: i === 0 ? new T.DepthTexture(1, 1) : null,
            samples: i === 0 ? 2 : 0,
          }),
      )
    }
    for (const [i, target] of targets.entries())
      target.setSize(Math.max(1, size.x >> i), Math.max(1, size.y >> i))
    if (speed.update(scene, view, size, quality, options)) passes.shutter = true
    const accumulate = temporalBudget(size, quality, options, !options.freeze)
    if (!accumulate && temporal.surface) temporal.release()
    let finished = false,
      frame = 0
    try {
      if (accumulate) {
        const revision =
          +!!options.ao +
          2 * !!options.atmosphere +
          4 * (options.bloom !== false) +
          8 * !!options.shadows +
          16 * (options.reflections !== false) +
          32 * !!options.indirect +
          64 * !!options.glossy +
          128 * Number(display.uniforms.printAbyss.value)
        frame = temporal.begin(scene, view, size, quality, revision)
      }
      compose(scene, view, strength, quality, options, sun, accumulate, frame)
      finished = true
    } finally {
      if (accumulate) temporal.end(finished)
      renderer.setRenderTarget(null)
    }
  }
  function compose(scene, view, strength, quality, options, sun, accumulate, frame) {
    const [full, , near, medium, far] = targets
    try {
      mirror.render(renderer, scene, view, size, quality, options.reflections !== false)
      renderer.setRenderTarget(full)
      renderer.render(scene, view)
      const volume = field.prepare(renderer, scene, view, full, sun, options, lightBudget(quality))
      if (volume) {
        renderer.setRenderTarget(volume)
        draw.material = air
        renderer.render(draw, camera)
      }
      bounce.render(renderer, draw, camera, view, full, quality, options, frame, passes)
      draw.material = blur
      for (let i = 1; options.bloom !== false && i < targets.length; i++) {
        const prev = targets[i - 1]
        blur.uniforms.source.value = prev.texture
        blur.uniforms.stepSize.value.set(1 / prev.width, 1 / prev.height)
        blur.uniforms.threshold.value = Number(i === 1)
        renderer.setRenderTarget(targets[i])
        renderer.render(draw, camera)
      }
    } finally {
      mirror.clear()
      renderer.setRenderTarget(null)
    }
    const u = display.uniforms
    u.useAO.value = !!options.ao
    if (u.useAO.value || u.useReturn.value || u.exposureTime.value > 0) {
      u.eyeDepth.value = full.depthTexture
      u.worldFromClip.value.multiplyMatrices(view.matrixWorld, view.projectionMatrixInverse)
      u.eyePosition.value.setFromMatrixPosition(view.matrixWorld)
      u.screenFocal.value = full.height * 0.5 * view.projectionMatrix.elements[5]
    }
    u.colorImage.value = full.texture
    u.nearGlow.value = options.bloom === false ? null : near.texture
    u.midGlow.value = options.bloom === false ? null : medium.texture
    u.farGlow.value = options.bloom === false ? null : far.texture
    u.strength.value = options.bloom === false ? 0 : strength
    u.stepSize.value.set(1 / full.width, 1 / full.height)
    u.toCanvas.value = !accumulate
    draw.material = display
    if (accumulate) renderer.setRenderTarget(temporal.surface)
    renderer.render(draw, camera)
    if (accumulate) temporal.present(renderer, draw, camera, full.depthTexture)
    passes.temporal = accumulate
  }
  function release() {
    lens.release()
    dropTargets()
  }
  return { render, prepare: lens.prepare, release, available, resetHistory, passes }
}
