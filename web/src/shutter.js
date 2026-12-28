import { Matrix4 } from 'three'

// Reproject the current depth through the last *centred* lens. A stationary
// camera must see zero velocity even while temporal AA shifts the samples.
export function shutter() {
  const lastView = new Matrix4(),
    projection = new Matrix4(),
    clip = new Matrix4(),
    fromScreen = new Matrix4()
  const uniforms = { previousShutter: { value: new Matrix4() }, exposureTime: { value: 0 } }
  let scene, camera, width, height, stamp
  function reset() {
    scene = camera = null
    uniforms.exposureTime.value = 0
  }
  function update(world, view, size, quality, options, now = performance.now()) {
    if (
      !options.motionBlur ||
      !options.motion ||
      options.freeze ||
      quality < 0.8 ||
      size.x * size.y > 4000000
    ) {
      reset()
      return false
    }
    view.updateWorldMatrix(true, false)
    const a = lastView.elements,
      b = view.matrixWorld.elements
    const dt = now - stamp
    const valid =
      scene === world &&
      camera === view &&
      width === size.x &&
      height === size.y &&
      projection.equals(view.projectionMatrix) &&
      dt > 0 &&
      dt <= 160 &&
      Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]) < 0.9 &&
      a[8] * b[8] + a[9] * b[9] + a[10] * b[10] > 0.95 &&
      !lastView.equals(view.matrixWorld)
    if (valid) {
      fromScreen.multiplyMatrices(view.matrixWorld, view.projectionMatrixInverse)
      uniforms.previousShutter.value.multiplyMatrices(clip, fromScreen)
    }
    uniforms.exposureTime.value = valid ? Math.min(0.84, 10.5 / dt) : 0
    scene = world
    camera = view
    stamp = now
    width = size.x
    height = size.y
    projection.copy(view.projectionMatrix)
    clip.multiplyMatrices(projection, view.matrixWorldInverse)
    lastView.copy(view.matrixWorld)
    return valid
  }
  return { uniforms, update, reset }
}

export const developMotion = `
  uniform mat4 previousShutter;
  uniform float exposureTime;
  vec3 exposeFrame(vec3 centre){
    if(exposureTime<=0.)return centre;
    float z=texture2D(eyeDepth,st).r;
    vec4 previous=previousShutter*vec4(vec3(st,z)*2.-1.,1.);
    if(previous.w<=.00001)return centre;
    vec2 shift=(previous.xy/previous.w*.5+.5-st)*exposureTime;
    float pixels=length(shift/stepSize);
    if(pixels<.63)return centre;
    shift*=min(1.,13./pixels);
    vec3 sum=centre;
    float weights=1.;
    for(int i=1;i<=6;i++){
      float t=float(i)*.142857;
      vec2 uv=st+shift*t;
      if(any(lessThan(uv,vec2(0.)))||any(greaterThan(uv,vec2(1.))))break;
      float delta=abs(texture2D(eyeDepth,uv).r-z)/max(.00009,1.-z);
      float w=(1.-smoothstep(.032,.137,delta))*(1.-t*.58);
      sum+=texture2D(colorImage,uv).rgb*w;
      weights+=w;
    }
    return sum/weights;
  }
`
