import * as T from 'three'

// One still frame at the centre, then an eight-sample, zero-mean pattern
// in pixel units. Move only the projection. Cropping, game-space picking
// and the anatomical overlays use the original lens after the frame.
const offsets = [
  [1, -3],
  [-1, 3],
  [5, 1],
  [-3, -5],
  [-5, 5],
  [-7, -1],
  [3, 7],
  [7, -7],
]
export function temporalBudget(size, quality, options, animate) {
  return !!(
    animate &&
    options.motion &&
    options.temporal &&
    quality >= 1 &&
    size.x >= 2 &&
    size.y >= 2 &&
    size.x * size.y <= 3400000
  )
}

// Compare against the unjittered view. In particular switching sides of a
// grimoire can change a projection without moving the physical camera.
export function temporalCamera() {
  const projection = new T.Matrix4(),
    inverse = new T.Matrix4(),
    lastProjection = new T.Matrix4()
  const current = new T.Matrix4(),
    last = new T.Matrix4(),
    worldFromClip = new T.Matrix4()
  const uniforms = {
    previousClip: { value: new T.Matrix4() },
    previousEye: { value: new T.Matrix4() },
    viewFromClip: { value: new T.Matrix4() },
    weight: { value: 0 },
  }
  let frames = 0,
    w = 0,
    h = 0,
    scene,
    camera,
    quality,
    mode,
    active
  function reset() {
    frames = 0
    scene = camera = null
  }
  function begin(root, view, size, q, revision) {
    view.updateWorldMatrix(true, false)
    projection.copy(view.projectionMatrix)
    inverse.copy(view.projectionMatrixInverse)
    const a = last.elements,
      b = view.matrixWorld.elements
    const cut =
      Math.hypot(a[12] - b[12], a[13] - b[13], a[14] - b[14]) > 0.85 ||
      a[8] * b[8] + a[9] * b[9] + a[10] * b[10] < 0.974
    if (
      scene !== root ||
      camera !== view ||
      size.x !== w ||
      size.y !== h ||
      q !== quality ||
      revision !== mode ||
      !projection.equals(lastProjection) ||
      cut
    )
      frames = 0
    w = size.x
    h = size.y
    scene = root
    camera = view
    quality = q
    mode = revision
    active = true
    if (frames) {
      const [x, y] = offsets[(frames - 1) % offsets.length]
      const i = view.isOrthographicCamera ? 12 : 8
      const scale = view.isOrthographicCamera ? 1 : -1
      view.projectionMatrix.elements[i] += (scale * x) / (8 * w)
      view.projectionMatrix.elements[i + 1] += (scale * y) / (8 * h)
      view.projectionMatrixInverse.copy(view.projectionMatrix).invert()
    }
    current.multiplyMatrices(projection, view.matrixWorldInverse)
    uniforms.viewFromClip.value.copy(view.projectionMatrixInverse)
    // History stores the mean at pixel centres. Reproject those centres
    // through stable lenses to avoid repeatedly filtering a static image.
    worldFromClip.multiplyMatrices(view.matrixWorld, inverse)
    uniforms.previousEye.value.copy(last).invert().multiply(worldFromClip)
    // previousClip starts with the previous centred view-projection.
    uniforms.previousClip.value.multiply(worldFromClip)
    uniforms.weight.value = Math.min(0.87, frames / (frames + 1))
    return frames
  }
  function end(success) {
    if (!active) return
    active = false
    camera.projectionMatrix.copy(projection)
    camera.projectionMatrixInverse.copy(inverse)
    if (!success) return reset()
    last.copy(camera.matrixWorld)
    lastProjection.copy(projection)
    uniforms.previousClip.value.copy(current)
    frames++
  }
  return { uniforms, begin, end, reset }
}

const resolvePass = `
  varying vec2 st;
  uniform sampler2D present, history, depth;
  uniform mat4 viewFromClip, previousClip, previousEye;
  uniform float weight;

  // Clip in a compressed luminance/chroma space so a candle cannot turn
  // a moving edge into a bright coloured trail.
  vec3 packLight(vec3 rgb){
    rgb=sqrt(rgb);
    float Y=dot(rgb,vec3(.25,.5,.25));
    return vec3(Y,.5*(rgb.r-rgb.b),rgb.g-Y)/(1.+Y);
  }
  vec3 unpackLight(vec3 c){
    float b=c.x-c.z;
    vec3 rgb=max(vec3(0.),vec3(b+c.y,c.x+c.z,b-c.y)/max(.0001,1.-c.x));
    return rgb*rgb;
  }
  vec4 cubic(float t){
    float u=1.-t;
    return vec4(-.5*t*u*u,1.-t*t*(2.5-1.5*t),1.-u*u*(2.5-1.5*u),-.5*u*t*t);
  }
  void main(){
    ivec2 px=ivec2(gl_FragCoord.xy), size=textureSize(present,0);
    float z=texelFetch(depth,px,0).r;
    vec4 ndc=vec4(vec3(st,z)*2.-1.,1.);
    vec4 local=viewFromClip*ndc;
    float d=clamp(-local.z/local.w,0.,64000.);
    vec3 now=clamp(texelFetch(present,px,0).rgb,0.,64000.);
    gl_FragColor=vec4(now,d);
    vec4 old=previousClip*ndc;
    if(weight<=0. || old.w<=0.)return;
    vec3 prev=old.xyz/old.w*.5+.5;
    if(any(lessThanEqual(prev,vec3(0.)))||any(greaterThan(prev,vec3(1.))))return;
    vec4 eye=previousEye*ndc;
    float expected=-eye.z/eye.w;
    // A depth-tested cubic footprint rejects a revealed background
    // even if the nearest colour tap is on the other side of a silhouette.
    vec2 p=prev.xy*vec2(size)-.5,f=fract(p);
    ivec2 base=ivec2(floor(p));
    vec4 sum=vec4(0.);
    vec4 wx=cubic(f.x),wy=cubic(f.y);
    for(int y=0;y<4;y++)for(int x=0;x<4;x++){
      float k=wx[x]*wy[y];
      if(abs(k)<.00001)continue;
      ivec2 at=base+ivec2(x,y)-ivec2(1);
      vec4 v=texelFetch(history,clamp(at,ivec2(0),size-1),0);
      float a=1.-smoothstep(.002+.004*expected,.008+.021*expected,abs(v.a-expected));
      sum+=vec4(packLight(v.rgb),1.)*(k*a);
    }
    if(sum.a<.08)return;
    vec3 mean=vec3(0.), moment=vec3(0.), lo=vec3(2.), hi=vec3(-2.);
    for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
      ivec2 q=clamp(px+ivec2(i,j),ivec2(0),size-1);
      vec3 v=packLight(clamp(texelFetch(present,q,0).rgb,0.,64000.));
      mean+=v;
      moment+=v*v;
      lo=min(lo,v);
      hi=max(hi,v);
    }
    mean/=9.;
    vec3 dev=sqrt(max(vec3(0.),moment/9.-mean*mean));
    vec3 before=sum.rgb/sum.a;
    vec3 valid=clamp(before,max(lo,mean-1.42*dev),min(hi,mean+1.42*dev));
    vec3 c=packLight(now);
    float change=smoothstep(.031,.28,abs(c.x-before.x)-dev.x);
    float move=length((st-prev.xy)*vec2(size));
    float keep=weight*smoothstep(.08,.55,sum.a)*(1.-.81*change)*
       (1.-.58*smoothstep(1.4,19.,move));
    gl_FragColor.rgb=unpackLight(mix(c,valid,keep));
  }
`

export const grain = `
  float grain=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
  gl_FragColor.rgb+=grain/220.;
`
export function createTemporal(filter) {
  const lens = temporalCamera()
  const resolve = filter(
    {
      ...lens.uniforms,
      present: { value: null },
      history: { value: null },
      depth: { value: null },
    },
    resolvePass,
  )
  const show = filter(
    { image: { value: null } },
    `
    varying vec2 st;
    uniform sampler2D image;
    void main(){
      gl_FragColor=vec4(texture2D(image,st).rgb,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      ${grain}
    }
  `,
  )
  let targets = [],
    read = 1,
    write = 2
  function begin(scene, view, size, quality, revision) {
    if (!targets.length)
      targets = Array.from(
        { length: 3 },
        () =>
          new T.WebGLRenderTarget(size.x, size.y, {
            type: T.HalfFloatType,
            depthBuffer: false,
          }),
      )
    for (const t of targets) t.setSize(size.x, size.y)
    return lens.begin(scene, view, size, quality, revision)
  }
  function present(renderer, draw, camera, depth) {
    resolve.uniforms.present.value = targets[0].texture
    resolve.uniforms.history.value = targets[read].texture
    resolve.uniforms.depth.value = depth
    draw.material = resolve
    renderer.setRenderTarget(targets[write])
    renderer.render(draw, camera)
    show.uniforms.image.value = targets[write].texture
    draw.material = show
    renderer.setRenderTarget(null)
    renderer.render(draw, camera)
    const next = write
    write = read
    read = next
  }
  function release() {
    lens.reset()
    for (const t of targets) t.dispose()
    targets = []
    resolve.uniforms.present.value = resolve.uniforms.history.value = resolve.uniforms.depth.value = null
    show.uniforms.image.value = null
  }
  return {
    begin,
    end: lens.end,
    present,
    release,
    reset: lens.reset,
    get surface() {
      return targets[0]
    },
  }
}
