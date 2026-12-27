import * as T from 'three'

// One horizontal reflecting plane per room. Multiple receivers (the two
// aisles in the crypt) share a single colour pass and projection.
const surfaces = new WeakMap()

export function registerPlane(root, height, layerMask = null) {
  const uniforms = {
    mirrorImage: { value: null },
    mirrorClip: { value: new T.Matrix4() },
    mirrorActive: { value: false },
  }
  surfaces.set(root, { height, uniforms, layerMask })
  return uniforms
}

function receiver(scene) {
  if (surfaces.has(scene)) return surfaces.get(scene)
  for (const root of scene.children) if (root.visible && surfaces.has(root)) return surfaces.get(root)
}

export function createPlanar() {
  const camera = new T.PerspectiveCamera()
  camera.matrixAutoUpdate = false
  const plane = new T.Plane(),
    edge = new T.Vector4(),
    far = new T.Vector4()
  let target, current

  function clear() {
    if (!current) return
    current.mirrorImage.value = null
    current.mirrorActive.value = false
    current = null
  }
  function release() {
    clear()
    target?.dispose()
    target = null
  }
  function render(renderer, scene, view, size, quality, enabled) {
    clear()
    const slot = enabled && quality >= 1 && view.isPerspectiveCamera && receiver(scene)
    if (!slot) return release()
    const { height, uniforms } = slot
    view.updateWorldMatrix(true, false)
    const source = view.matrixWorld.elements
    if (source[13] <= height + 0.02) return release()
    // Reflect the world-space basis in Y, then reverse camera X to recover
    // a right-handed camera. Preserve the lens offset of the side panel.
    const m = camera.matrix.copy(view.matrixWorld).elements
    m[1] *= -1
    m[5] *= -1
    m[9] *= -1
    m[13] = 2 * height - m[13]
    for (let i = 0; i < 3; i++) m[i] *= -1
    // Distant lakes can restrict the reflected landscape to a separate layer.
    camera.layers.mask = slot.layerMask ?? view.layers.mask
    camera.near = view.near
    camera.far = view.far
    camera.updateMatrixWorld(true)
    const projection = camera.projectionMatrix.copy(view.projectionMatrix)
    projection.elements[8] *= -1

    // Replace the near plane with the waterline in eye space. Unlike a
    // material clipping flag this works with all our custom shaders.
    plane.normal.set(0, 1, 0)
    plane.constant = -height - 0.004
    plane.applyMatrix4(camera.matrixWorldInverse)
    const n = plane.normal
    edge.set(n.x, n.y, n.z, plane.constant)
    far
      .set(n.x < 0 ? -1 : 1, n.y < 0 ? -1 : 1, 1, 1)
      .applyMatrix4(camera.projectionMatrixInverse.copy(projection).invert())
    const span = edge.dot(far)
    if (span < 0.0001) return
    edge.multiplyScalar(2 / span)
    const e = projection.elements
    e[2] = edge.x
    e[6] = edge.y
    e[10] = edge.z + 1
    e[14] = edge.w
    camera.projectionMatrixInverse.copy(projection).invert()
    const scale = Math.min(0.5, (quality >= 1.25 ? 960 : 640) / Math.max(size.x, size.y))
    target ??= new T.WebGLRenderTarget(1, 1, {
      type: T.HalfFloatType,
      generateMipmaps: true,
      minFilter: T.LinearMipmapLinearFilter,
    })
    target.setSize(Math.max(1, Math.floor(size.x * scale)), Math.max(1, Math.floor(size.y * scale)))
    // The texture is unbound until the draw completes, including when
    // switching rooms, resizing, or entering photo mode on successive frames.
    renderer.setRenderTarget(target)
    renderer.render(scene, camera)
    uniforms.mirrorClip.value.multiplyMatrices(projection, camera.matrixWorldInverse)
    uniforms.mirrorImage.value = target.texture
    uniforms.mirrorActive.value = true
    current = uniforms
  }
  return { render, clear, release }
}

export const mirrorSurface = `
  uniform sampler2D mirrorImage;
  uniform mat4 mirrorClip;
  uniform bool mirrorActive;
  vec3 specularPlane(vec3 base, vec3 point, vec2 distortion, float blur, float gain){
    if(!mirrorActive) return base;
    vec4 clip=mirrorClip*vec4(point,1.);
    vec2 uv=clip.xy/max(.01,clip.w)*.5+.5+distortion;
    vec2 inset=min(uv,1.-uv);
    float edge=smoothstep(.002,.047,min(inset.x,inset.y));
    vec3 reflection=textureLod(mirrorImage,uv,blur).rgb;
    // Keep a little transmission through water, even at grazing incidence.
    return mix(base,min(vec3(6.),reflection),min(.91,gain)*edge);
  }
`

// Two wave fronts refract the same light field. Fold their curvature into
// a pair of soft ridges, attenuated once a pixel spans a wave crest.
export const underwater = `
  vec3 ripples(vec2 q,float t) {
    q+=.062*sin(q.yx*vec2(4.3,5.1)+t*.39)+.034*cos(q*vec2(8.7,7.8)-t*.64);
    vec2 a=vec2(dot(q,vec2(4.2,6.6)), dot(q,vec2(-7.3,1.8)));
    vec2 b=vec2(dot(q,vec2(13.4,-5.7)),dot(q,vec2(5.4,15.2)));
    vec2 crest=cos(a+vec2(.82,-.93)*t+.65*sin(b*.29+t*.43));
    vec2 wave=sin(b+1.23*crest.yx+vec2(1.7,-1.4)*t);
    vec2 slope=.58*crest+.31*wave+.11*sin(b.yx*2.7+t*.71);
    float caustic=exp(-19.*abs(crest.x+.52*wave.y-.29))+
                   .74*exp(-16.*abs(crest.y+.52*wave.x-.34));
    float aa=1.-smoothstep(.16,.83,length(fwidth(q))*5.);
    return vec3(slope*aa,caustic*aa);
  }
`
