import { mirrorSurface, registerPlane } from './planar.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { noiseMap } from './rift-sky.js'
import { glowMap } from './hall-art.js'
import { atmospherics } from './hall-surface.js'

// Daylight and the drifting vapour share the same 3D horizon. The ironwork
// is real geometry inside it. Faraway mountain ranges live in this pass.
function sky(scene, uniforms) {
  const mesh = new T.Mesh(
    new T.SphereGeometry(59, 32, 20),
    new T.ShaderMaterial({
      uniforms,
      side: T.BackSide,
      depthWrite: false,
      vertexShader: `
      varying vec3 ray;
      void main(){
        ray=position-cameraPosition;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
      fragmentShader: `
      varying vec3 ray;
      uniform float day,time;
      uniform sampler2D field;
      void main(){
        vec3 dir=normalize(ray);
        vec2 uv=dir.xz/(1.+abs(dir.y));
        vec3 sun=normalize(vec3(-.69,.29,-.88));
        float angle=max(dot(dir,sun),0.);
        float clouds=texture2D(field,uv*.65+vec2(.0006*time,0.)).r;
        float wisps=texture2D(field,uv*2.7).r;
        float horizon=exp(-abs(dir.y)*3.2);
        vec3 high=mix(vec3(.004,.016,.045),vec3(.09,.34,.57),day);
        vec3 low=mix(vec3(.058,.30,.39),vec3(1.,.64,.32),day);
        vec3 sky=mix(high,low,horizon);
        vec3 sunColor=mix(vec3(.45,.86,1.),vec3(1.,.71,.38),day);
        sky*=.27+clouds+.63*wisps;
        sky+=sunColor*(.16*pow(angle,8.)+.77*pow(angle,110.)+1.23*smoothstep(.997,.9975,angle));
        #ifdef ABYSS_WEATHER
          sky=airColumn(sky,dir,1.);
        #endif
        // Wrap the height profile around the horizon. Finer ridges fade
        // into a bank of illuminated cloud behind the glass.
        float a=atan(dir.x,dir.z)/6.2831853;
        for(int i=0;i<3;i++){
          float row=float(i);
          float ridge=textureLod(field,vec2(a*3.,.27*row),3.).r;
          ridge+=.17*textureLod(field,vec2(a*16.,.15*row),1.5).r;
          float y=.143+ridge*.32-.099*row;
          vec3 terrain=mix(low,high,.16)*(.5-.18*row)*(.55+.55*wisps+.6*clouds);
          terrain*=.18+.82*exp(-abs(y-dir.y)*7.);
          sky=mix(sky,terrain,1.-smoothstep(y-.015,y+.015,dir.y));
        }
        sky*=.78+.22*texture2D(field,uv*7.).r;
        gl_FragColor=vec4(sky,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  mesh.renderOrder = -2
  scene.add(mesh)
}

const walls =
  mirrorSurface +
  `
  varying vec3 N,P,C;
  varying float type;
  uniform sampler2D field;
  uniform float day,time;
  const vec3 moon=vec3(.16,.88,1.);
  const vec3 fire=vec3(1.,.31,.064);
  vec3 sheen(vec3 source,vec3 n,vec3 v, float exponent){
    vec3 l=source-P;
    float s=pow(max(0.,dot(n,normalize(normalize(l)+v))),exponent);
    return vec3(s/(1.+dot(l,l)*.24));
  }
  void main(){
    vec3 V=normalize(cameraPosition-P);
    vec3 an=abs(N);
    vec2 uv=an.y>max(an.x,an.z)?P.xz:(an.x>an.z?P.zy:P.xy);
    float kind=floor(type+.5);
    bool ground=kind==1.;
    bool leaves=kind==3.;
    bool bark=kind==4.;
    bool metal=kind==2.;
    vec2 scale=bark?vec2(1.64,.45):vec2(ground?.22:.54);
    vec3 grain=texture2D(field,uv*scale).rgb;
    float cloud=texture2D(field,.24*uv*scale).r;
    vec2 delta=(grain.gb-.5)*(metal?.18:(ground?.29:.38));
    vec3 n=normalize(N+vec3(delta.x,delta.y,delta.y));
    if(leaves && dot(n,V)<0.)n=-n;
    #ifdef ABYSS_SURFACE
      vec2 cut=uv*(metal?1.32:bark?.83:leaves?1.78:.49);
      Quarry scan=specimen(cut,ground?0.:metal?2.:bark?5.:leaves?4.:1.);
      n=normalize(n+toolMark(n,P,cut,scan.slope)*(leaves?.24:.59));
    #endif
    float rim=max(0.,1.-abs(dot(V,n)));
    vec3 point=vec3(0.,3.84,-7.95)-P;
    float dist=length(point);
    float skyD=.62+.31*n.y-.19*n.z;
    vec3 skylight=mix(vec3(.11,.29,.43),vec3(.68,.77,.71),day);
    #ifdef ABYSS_SURFACE
      skylight*=vec3(.59,.62,.56)*(.83+.51*season.x-.245*squall.y);
    #endif
    vec3 light=skylight*skyD;
    light+=moon*(.28+max(0.,dot(n,normalize(point))))*10./(.6+dist*dist);
    vec3 icon=vec3(sign(P.x)*4.65,2.52,round((P.z-1.3)/4.)*4.+1.3);
    vec3 lamp=icon-P;
    light+=fire*(.22+max(0.,dot(normalize(lamp),n)))*4.4/(.4+dot(lamp,lamp));
    vec3 stand=vec3(sign(P.x)*3.25,.84,1.3);
    vec3 p=stand-P;
    light+=fire*(.23+max(0.,dot(normalize(p),n)))*.44/(.22+dot(p,p));
    if(leaves){
      // Warm chlorophyll transmission when viewed against the roof.
      vec3 back=normalize(vec3(-.69,.29,-.88));
      float thickness=smoothstep(.22,.82,grain.r);
      float lumen=pow(max(0.,dot(-V,back)),3.)*(1.-max(0.,dot(n,back)));
      light+=skylight*.19+moon*pow(rim,2.)*.26;
      light+=vec3(.69,1.,.34)*lumen*(1.12-.94*thickness);
      light+=vec3(.05,.25,.13)*rim*(1.-thickness);
      light*=.45+.65*smoothstep(.06,1.72,P.y);
    }
    float vein=exp(-abs(cloud+.29*grain.r-.65)*106.);
    vec3 base=C*(.52+.42*cloud+.5*grain.r-.19*vein);
    #ifdef ABYSS_SURFACE
      if(metal)base=mix(tarnish(base,.37),scan.base,.42)*.68;
      if(bark)base=mix(base,scan.base*1.72,.54);
      if(ground)base=mix(base,tarnish(scan.base,.81),.47);
      if(leaves){
        float frost=smoothstep(.71,.95,n.y*scan.occlusion)*season.w;
        base*=vec3(.78,.87,.61)*(.59+.77*scan.height);
        base=mix(base,vec3(.46,.51,.5),frost*.61);
      }
      base*=clamp(scan.occlusion*1.36-.36,.16,1.);
    #endif
    vec3 color=base*light;
    if(metal){
      vec3 reflected=reflect(-V,n);
      float brass=exp(-abs(reflected.y+.12)*15.);
      float roof=smoothstep(.03,.46,reflected.y)*(.63+.48*sin(18.*reflected.x));
      color*=.31;
      color+=base*(fire*1.82*brass+skylight*roof+rim*rim*.83+.21);
    }
    if(bark) {
      color*=.49+.59*abs(sin(grain.r*16.3+uv.x*21.));
      color+=moon*vein*.085;
    }
    if(!leaves){
      vec3 highlights=moon*sheen(vec3(0.,3.84,-7.95),n,V,29.)*3.
           +fire*sheen(icon,n,V,23.)*3.+fire*sheen(stand,n,V,27.);
      color+=highlights*(metal?.88:.26)*(.36+.84*grain.r);
    }
    if(ground){
      // Project the glass roof, tree and lights into the broken surface.
      vec3 reflection=reflect(-V,n);
      float roof=P.z-6.*V.z/max(V.y,.04)+.81*cloud+.29*grain.r;
      float rib=abs(fract((roof-1.3)*.25)-.5);
      float glass=smoothstep(.19,.62,grain.r)*(.41+.59*smoothstep(.0,.16,rib));
      color+=skylight*glass*(.012+.18*pow(rim,3.));
      vec2 trace=P.xz+reflection.xz*3.84/max(reflection.y,.07);
      float shine=exp(-.91*abs(trace.x)-.09*abs(trace.y+7.95));
      color+=moon*shine*(.04+grain.r*.56);
      if(N.y>.91)color=specularPlane(color,P,n.xz*.068,2.52-glass*1.72,
                            (.165+.64*pow(rim,3.))*(.49+.51*glass));
      float nearBed=min(length(p.xz),length(P.xz-vec2(0.,-4.65)));
      float border=smoothstep(0.,2.,6.2-abs(P.x));
      color*=border*mix(.08,1.,smoothstep(.72,1.7,nearBed));
      color+=fire*exp(-abs(nearBed-.92)*3.)*.075;
    }
    if(kind==5. || kind>=8.)color=C;
    #ifdef ABYSS_SURFACE
      if(metal)color+=vaultReflection(reflect(-V,n))*base*.24;
      if(kind==5.)color*=.7+.3*scan.height;
    #endif
    if(kind==7.){
      // Restless surface of the fertile soil.
      float q=texture2D(field,uv*2.7).r;
      color=base*(.55+cloud+1.29*q)*(.64+.36*light)+moon*.27*smoothstep(.82,.94,q);
    }
    if(kind==6.){
      // The blue source in the heart of the tree.
      float wake=texture2D(field,uv*.48-.026*time).r;
      color=C*(.38+wake*wake+rim*rim*2.)+vec3(.057,.12,.17)*vein;
    }
    float d=distance(P,cameraPosition);
    float fog=1.-exp(-.00168*d*d);
    vec3 haze=mix(vec3(.009,.058,.078),vec3(.17,.21,.23),day);
    #ifdef ABYSS_SURFACE
      haze*=vec3(.36,.52,.47)*(.7+.4*squall.z);
      color*=.81+.28*season.x;
      vec4 bounced=bounceAt(P,n);
      color=color*bounced.a+bounced.rgb*(.058+base);
    #endif
    color=mix(color,haze,fog);
    gl_FragColor=vec4(color,1.);
        #ifndef TONE_MAPPING
          if(metal)gl_FragColor.a=.32+.23*grain.r;
        #endif
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

// Spatially batch architecture and foliage together. The dynamic crops and
// rotating orbits use this same surface shader in their local transforms.
export function lightGarden(scene, rand) {
  const time = { value: 0 },
    day = { value: 0 },
    field = { value: noiseMap(rand) }
  const uniforms = { ...registerPlane(scene, -0.001), time, day, field }
  sky(scene, uniforms)
  const glow = glowMap()
  const { billboard, finish } = atmospherics(scene, glow, rand, time, { value: 0 })
  const material = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: `
      attribute vec3 tint;
      attribute float style;
      varying vec3 N,P,C;
      varying float type;
      uniform float time;
      void main(){
        type=style;
        C=tint;
        vec3 p=position;
        if(style>=8.) {
          // Bloom opens during the last stages of growth. The plant's
          // uniform scale is shared by the trunk and all three flowers.
          float closed=1.-smoothstep(.41,1.,length(modelMatrix[0].xyz));
          float angle=(style-8.)*2.0943951;
          vec2 offset=p.xz-.39*step(8.5,style)*vec2(sin(angle),cos(angle));
          p.xz-=.72*closed*offset;
          p.y+=closed*length(offset)*.68;
          C*=1.-closed*.71;
        }
        P=(modelMatrix*vec4(p,1.)).xyz;
        if(style==3.) P.x+=.018*sin(P.y*.87+time*.89+P.z)*sin(P.y);
        N=normalize(mat3(modelMatrix)*normal);
        gl_Position=projectionMatrix*viewMatrix*vec4(P,1.);
      }
    `,
    fragmentShader: walls,
  })
  const bins = new Map()
  function batch(g, color, kind = 0, power = 1) {
    const n = g.getAttribute('position').count
    if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i))
    g.deleteAttribute('uv')
    if (!g.attributes.tint) {
      const c = new T.Color(color).multiplyScalar(power)
      const tint = new T.Float32BufferAttribute(new Float32Array(n * 3), 3)
      for (let i = 0; i < n; i++) tint.setXYZ(i, c.r, c.g, c.b)
      g.setAttribute('tint', tint)
    }
    g.setAttribute('style', new T.Float32BufferAttribute(new Float32Array(n).fill(kind), 1))
    g.computeBoundingSphere()
    const { x, z } = g.boundingSphere.center
    const key = Math.floor((x + 1.5) / 6) + ':' + Math.floor(z / 6)
    if (!bins.has(key)) bins.set(key, [])
    bins.get(key).push(g)
  }
  function flush(dest = scene) {
    const entries = [...bins.values()]
    for (const list of dest === scene ? entries : [entries.flat()]) {
      if (list.length)
        dest.add(Object.assign(new T.Mesh(mergeGeometries(list), material), { castShadow: true }))
    }
    bins.clear()
  }
  return { time, day, billboard, finish, batch, flush, glow }
}
