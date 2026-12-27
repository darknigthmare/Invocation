import * as T from 'three'

// One diffuse bounce and one glossy intersection, both in camera space.
// The two effects have independent switches but share the depth fetches,
// normals and edge-aware upsampling. Alpha stores receiver depth in metres.
const bouncePass = `
  varying vec2 st;
  uniform sampler2D hdr, depth;
  uniform mat4 lens, inverseLens;
  uniform float focus, rotation;
  uniform bool bounce, glossy, orthogonal;
  uniform int samples, steps;

  vec3 reconstruct(vec2 uv) {
    float z=textureLod(depth,uv,0.).x;
    vec4 p=inverseLens*vec4(vec3(uv,z)*2.-1.,1.);
    return p.xyz/p.w;
  }
  vec2 project(vec3 v) {
    vec4 q=lens*vec4(v,1.);
    return .5+.5*q.xy/q.w;
  }
  float edge(vec2 uv) {
    vec2 gap=min(uv,1.-uv);
    return smoothstep(.001,.08,min(gap.x,gap.y));
  }
  vec3 normalAt(vec3 p,vec2 uv,vec2 pixel){
    vec2 x=vec2(pixel.x,0.),y=vec2(0.,pixel.y);
    vec3 left=p-reconstruct(uv-x),right=reconstruct(uv+x)-p;
    vec3 down=p-reconstruct(uv-y),up=reconstruct(uv+y)-p;
    vec3 u=abs(left.z)<abs(right.z)?left:right;
    vec3 v=abs(up.z)<abs(down.z)?up:down;
    vec3 c=cross(u,v);
    return c*inversesqrt(max(1.e-20,dot(c,c)));
  }
  vec3 diffuseLight(vec3 p,vec3 n,vec2 pixel,vec2 uv) {
    float radius=clamp(1.13*focus/(orthogonal?1.:-p.z),6.,.265/pixel.y);
    float phase=6.2831853*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))+rotation;
    vec2 dir=vec2(cos(phase),sin(phase));
    mat2 turn=mat2(-.73737,.67549,-.67549,-.73737);
    vec3 total=vec3(0.);
    for(int i=0;i<16;i++){
      if(i>=samples)break;
      float f=(float(i)+.5)/float(samples);
      vec2 at=uv+dir*pixel*(2.5+radius*f);
      dir=turn*dir;
      if(edge(at)<=0.)continue;
      vec3 q=reconstruct(at);
      vec3 delta=q-p;
      float l2=dot(delta,delta);
      float a=dot(delta,n);
      if(a<=.007||l2>2.56)continue;
      vec3 towards=delta*inversesqrt(max(.00001,l2));
      float cosine=max(0.,dot(n,towards)-.045);
      // Visibility of the midpoint rejects light across a foreground
      // mullion. Back-facing and nearly coplanar donors contribute little.
      vec3 mid=.5*(p+q);
      float gap=reconstruct(project(mid)).z-mid.z;
      float unblocked=1.-smoothstep(.056,.16,gap);
      vec3 sendN=normalAt(q,at,pixel);
      float send=clamp(-dot(sendN,towards),0.,1.);
      vec3 light=min(textureLod(hdr,at,0.).rgb,vec3(3.));
      total+=light*unblocked*cosine*(.08+.92*send)*(1.-smoothstep(.05,2.56,l2));
    }
    return total*(2.94/float(samples));
  }
  vec3 mirrorLight(vec3 p,vec3 n,vec3 v, float polish,vec2 pixel) {
    vec3 r=reflect(v,n);
    float falloff=pow(1.-clamp(-dot(v,n),0.,1.),4.);
    vec3 o=p+n*max(.007,-p.z*.0019);
    float start=.026;
    float previous=-1.;
    for(int i=0;i<28;i++){
      if(i>=steps)break;
      float step=(float(i)+1.)/float(steps);
      float end=.03+step*(.39+step*6.3);
      vec3 ray=o+r*end;
      if(ray.z>=-.05)break;
      vec2 uv=project(ray);
      float inside=edge(uv);
      if(inside<=0.)break;
      float gap=reconstruct(uv).z-ray.z;
      if(previous<0. && gap>=0. && gap<.06+1.6*(end-start)){
        float a=start,b=end;
        for(int j=0;j<5;j++){
          float t=.5*(a+b);
          vec3 p=o+t*r;
          if(reconstruct(project(p)).z<p.z)a=t;else b=t;
        }
        vec3 h=o+r*b;
        uv=project(h);
        vec3 donor=reconstruct(uv);
        float thick=.018-.004*h.z+.012*b;
        float hit=1.-smoothstep(.2*thick,thick,abs(donor.z-h.z));
        if(hit>.01 && b>.052){
          float facing=smoothstep(.04,.31,-dot(normalAt(donor,uv,pixel),r));
          float trust=hit*inside*facing*smoothstep(.052,.15,b)*(1.-smoothstep(3.,6.7,b));
          vec3 reflected=min(vec3(4.),textureLod(hdr,uv,0.).rgb);
          return reflected*(trust*polish*(.32+.45*falloff));
        }
      }
      previous=gap;
      start=end;
    }
    return vec3(0.);
  }
  void main(){
    vec2 pixel=1./vec2(textureSize(depth,0));
    vec2 uv=(floor(st/pixel)+.5)*pixel;
    vec3 p=reconstruct(uv);
    float distance=-p.z;
    gl_FragColor=vec4(0.,0.,0.,min(64000.,distance));
    if(distance<=.05||distance>21.||textureLod(depth,uv,0.).x>.999999)return;
    vec3 n=normalAt(p,uv,pixel);
    vec3 v=orthogonal?vec3(0.,0.,-1.):normalize(p);
    if(dot(n,n)<.9 || dot(v,n)>-.012)return;
    vec4 surface=textureLod(hdr,uv,0.);
    float finish=clamp(1.-surface.a,0.,1.);
    vec3 light=vec3(0.);
    if(bounce){
      // A soft albedo estimate avoids adding the donor's full intensity
      // to deep black materials. The response is bounded at highlights.
      vec3 receive=.088+.41*sqrt(clamp(surface.rgb,0.,.61));
      light+=diffuseLight(p,n,pixel,uv)*receive*(1.-.72*finish);
    }
    if(glossy && finish>.048)light+=mirrorLight(p,n,v,finish,pixel);
    gl_FragColor.rgb=light*(1.-smoothstep(12.,21.,distance));
  }
`

export const gatherBounce = `
  uniform sampler2D returnLight;
  uniform bool useReturn;
  uniform mat4 eyeFromClip;
  vec3 gather(vec2 uv){
    if(!useReturn)return vec3(0.);
    float z=texture2D(eyeDepth,uv).r;
    vec4 local=eyeFromClip*vec4(vec3(uv,z)*2.-1.,1.);
    float d=-local.z/local.w;
    ivec2 size=textureSize(returnLight,0);
    vec2 pixel=uv*vec2(size)-.5;
    ivec2 centre=ivec2(floor(pixel+.5));
    vec4 sum=vec4(0.);
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
      ivec2 at=centre+ivec2(i,j);
      vec4 v=texelFetch(returnLight,clamp(at,ivec2(0),size-1),0);
      vec2 area=max(vec2(0.),1.43-abs(pixel-vec2(at)));
      float k=abs(d-v.a)/(.019+.021*d);
      float w=area.x*area.y/(1.+k*k);
      sum+=vec4(v.rgb,1.)*w;
    }
    return sum.rgb/max(.4,sum.w);
  }
`
export function createBounce(filter) {
  const u = {
    hdr: { value: null },
    depth: { value: null },
    lens: { value: new T.Matrix4() },
    inverseLens: { value: new T.Matrix4() },
    focus: { value: 0 },
    rotation: { value: 0 },
    orthogonal: { value: false },
    bounce: { value: false },
    glossy: { value: false },
    samples: { value: 0 },
    steps: { value: 0 },
  }
  const material = filter(u, bouncePass)
  const uniforms = { useReturn: { value: false }, returnLight: { value: null }, eyeFromClip: u.inverseLens }
  let target
  function release() {
    target?.dispose()
    target = undefined
    uniforms.useReturn.value = false
    u.hdr.value = u.depth.value = uniforms.returnLight.value = null
  }
  function render(renderer, draw, camera, view, full, quality, options, frame, passes) {
    if (quality < 1 || !(options.indirect || options.glossy) || full.width * full.height > 4000000)
      return release()
    target ??= new T.WebGLRenderTarget(1, 1, { type: T.HalfFloatType, depthBuffer: false })
    target.setSize(Math.ceil(full.width / 2), Math.ceil(full.height / 2))
    u.hdr.value = full.texture
    u.depth.value = full.depthTexture
    u.lens.value.copy(view.projectionMatrix)
    u.inverseLens.value.copy(view.projectionMatrixInverse)
    u.focus.value = full.height * 0.5 * view.projectionMatrix.elements[5]
    u.rotation.value = ((frame % 8) * Math.PI) / 4
    u.orthogonal.value = !!view.isOrthographicCamera
    u.bounce.value = !!options.indirect
    u.glossy.value = !!options.glossy
    u.samples.value = quality >= 1.25 ? 16 : 10
    u.steps.value = quality >= 1.25 ? 28 : 20
    passes.diffuseSamples = u.bounce.value ? u.samples.value : 0
    passes.traceSteps = u.glossy.value ? u.steps.value : 0
    uniforms.useReturn.value = true
    uniforms.returnLight.value = target.texture
    draw.material = material
    renderer.setRenderTarget(target)
    renderer.render(draw, camera)
  }
  return { uniforms, render, release }
}
