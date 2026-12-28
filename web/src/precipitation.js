import * as T from 'three'

// A particle has a fixed seed in the repeating volume, not in the camera.
// Subtract the eye only to select the closest tile, so a change of heading
// (or a mirrored camera) cannot rotate the rain.
const falling = `
  uniform vec4 squall, season, cloudState;
  uniform int shelter;
  attribute vec4 grain;
  varying vec2 uvDrop;
  varying vec3 coat;
  varying float weight, snow;
  vec3 eddies(vec3 p){
    // Curl of (sin y sin z, sin z sin x, sin x sin y)
    vec3 a=sin(p), b=cos(p);
    return a*(b.yzx-b.zxy);
  }
  void main(){
    float t=cloudState.x;
    float cover=season.z+season.w;
    snow=step(season.z/max(.001,cover),grain.w);
    float h=fract(grain.x*81.3+grain.w*973.);
    float v=fract(grain.y*573.6+grain.z*33.);
    float speed=mix(7.+5.*h,.68+v*.78,snow);
    float tile=shelter==1?33.:22.;
    vec3 delta=vec3(tile,15.,tile);
    vec3 drift=vec3(squall.w*(.14+.27*v),-1.,squall.w*(.1+.09*h));
    vec3 p=grain.xyz*delta+drift*t*speed;
    vec3 eye=cameraPosition+vec3(0.,2.8,0.);
    p=eye+delta*(fract((p-eye)/delta+.5)-.5);
    vec3 curl=eddies(p*.38+vec3(.21,-.19,.34)*t+grain.yzx*6.);
    p+=curl*mix(.019,.317,snow);
    drift+=curl*mix(.031,.431,snow);
    vec4 projected=viewMatrix*vec4(p,1.);
    float dist=length(projected.xyz);
    float soften=smoothstep(.316,1.67,dist)*(1.-smoothstep(.31*tile,.497*tile,dist));
    if(shelter==1){
      float frame=length(vec2(p.x/6.34,max(0.,p.y-4.71)/5.28));
      soften*=step(1.015,max(frame,abs(p.z)/10.88));
    }
    // Keep the fire and ingredients in the central crucible readable.
    if(shelter==2)soften*=smoothstep(3.83,5.62,length(p.xz));
    if(soften<=.001||p.y<-.42||projected.z>=0.){
      weight=0.;
      gl_Position=vec4(3.,3.,3.,1.);
      return;
    }
    vec2 axis=(mat3(viewMatrix)*drift).xy;
    axis/=max(.001,length(axis));
    vec2 side=vec2(axis.y,-axis.x);
    float w=mix(.0034+.001*v,.009+.019*v,snow);
    float r=max(w,dist*.00117);
    float extent=mix(.053+.087*h,w*1.14,snow);
    projected.xy+=axis*position.y*extent+side*position.x*r;
    weight=soften*min(1.,w/r)*mix(.19+.367*v,.31+.57*h,snow);
    uvDrop=position.xy;
    coat=mix(vec3(.267,.426,.46),vec3(.89,1.08,1.29),season.x);
    coat+=vec3(.23,.129,.054)*season.y*v;
    gl_Position=projectionMatrix*projected;
  }
`
const scatter = `
  varying vec2 uvDrop;
  varying vec3 coat;
  varying float weight, snow;
  void main(){
    float coverage=max(0.,1.-dot(uvDrop,uvDrop));
    float roundness=mix(.57+.43*uvDrop.y,1.,snow);
    gl_FragColor=vec4(coat,weight*coverage*roundness);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

export function stormBudget(place, air, q, atmosphere) {
  if (!atmosphere || !['confluence', 'gantry', 'garden', 'crucible'].includes(place)) return 0
  const limit = q < 0.75 ? 1152 : q < 1 ? 2816 : q < 1.25 ? 4928 : 8192
  return Math.round(limit * Math.min(1, air.rain + air.snow))
}
function spray(uniforms) {
  const geo = new T.InstancedBufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  geo.setIndex([0, 1, 2, 0, 2, 3])
  const seeds = new Float32Array(8192 * 4)
  let state = 290681
  for (let i = 0; i < seeds.length; ++i) {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0
    seeds[i] = state / 4294967296
  }
  geo.setAttribute('grain', new T.InstancedBufferAttribute(seeds, 4))
  const material = new T.ShaderMaterial({
    uniforms: { ...uniforms, shelter: { value: 0 } },
    transparent: true,
    depthWrite: false,
    vertexShader: falling,
    fragmentShader: scatter,
  })
  // Both phases already vary in linear space and share the display pass.
  material.userData.untouched = true
  const mesh = new T.Mesh(geo, material)
  mesh.name = 'Grain'
  mesh.frustumCulled = false
  mesh.renderOrder = 11
  return mesh
}

// A continuous strip runs up the two walls and along the roof ribs.
// Tracks and fresh drops slide on the outside of the panes in metres.
function glazing(uniforms) {
  const vertices = [],
    uv = [],
    indices = []
  const edge = (x, y, s) => {
    const i = vertices.length / 3
    if (i > 0) indices.push(i - 2, i - 1, i, i, i - 1, i + 1)
    vertices.push(x, y, -10.7, x, y, 10.7)
    uv.push(-10.7, s, 10.7, s)
  }
  edge(6.32, 0.42, 0.42)
  for (let i = 0; i <= 44; i++) {
    const a = (i * Math.PI) / 44
    edge(6.32 * Math.cos(a), 4.71 + 5.25 * Math.sin(a), 4.71 + a * 5.79)
  }
  edge(-6.32, 0.42, 9 + Math.PI * 5.79)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geometry.setIndex(indices)
  const material = new T.ShaderMaterial({
    uniforms: { ...uniforms },
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
    forceSinglePass: true,
    vertexShader: `
      varying vec2 flow;
      void main(){
        flow=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      varying vec2 flow;
      uniform vec4 squall, season, cloudState;
      vec2 slide(vec2 p,float t){
        float thickness=min(.185,(fwidth(p.x)+fwidth(p.y))*.27);
        float id=floor(p.x);
        float delay=fract(sin(id*63.63+23.)*737.819);
        float speed=.22+.78*fract(sin(id*1.713)*1781.);
        p.y=p.y*(.69+.67*delay)+t*speed+27.*delay;
        float trace=sin(p.y*.77+id)*.047+sin(p.y*2.7)*.016;
        float lane=abs(fract(p.x)-.4-.26*speed-trace);
        float life=fract(p.y*.47);
        float tail=smoothstep(.03,.24,life)*(1.-smoothstep(.41,.89,life));
        float run=1.-smoothstep(.01,.033+thickness,lane);
        float edge=length(vec2(lane,3.8*(life-.18)));
        float spot=1.-smoothstep(.014,.117+thickness,edge);
        return vec2((run*tail+spot)*(.18+.82*speed)*(1.-.77*delay),spot);
      }
      void main(){
        float t=cloudState.x;
        vec2 q=vec2(flow.x,abs(flow.y-13.805));
        vec2 a=slide(q*vec2(8.7,1.34),-t*.52);
        vec2 b=slide(q*vec2(21.,4.18),-t*.13);
        float film=(a.x+b.x*.52)*(.61+season.x*.39);
        vec3 col=mix(vec3(.067,.12,.15),vec3(.69,.85,.87),clamp(.17+film+a.y*.48,0.,1.));
        float alpha=.036+.23*film;
        gl_FragColor=vec4(col,min(.71,season.z*alpha));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  material.userData.untouched = true
  const mesh = new T.Mesh(geometry, material)
  mesh.name = 'Ruissellement'
  mesh.renderOrder = 12
  return mesh
}

export function precipitation(uniforms) {
  let rain, glass
  function restore() {
    rain?.removeFromParent()
    glass?.removeFromParent()
  }
  return {
    visit(scene, place, air, q, options) {
      const count = stormBudget(place, air, q, options.atmosphere)
      if (!count) return 0
      rain ??= spray(uniforms)
      rain.geometry.instanceCount = count
      rain.material.uniforms.shelter.value = place === 'garden' ? 1 : place === 'crucible' ? 2 : 0
      scene.add(rain)
      if (place === 'garden' && air.rain > 0 && q >= 0.75) {
        glass ??= glazing(uniforms)
        scene.add(glass)
      }
      return count
    },
    restore,
    dispose() {
      restore()
      for (const mesh of [rain, glass])
        if (mesh) {
          mesh.geometry.dispose()
          mesh.material.dispose()
        }
    },
  }
}
