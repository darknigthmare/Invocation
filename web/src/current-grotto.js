import * as T from 'three'
import { casting } from './metalwork.js'
import { die as chamfer } from './casting.js'
import { die, attach } from './retort-cabinet.js'
import { registerPanel } from './creature-detail.js'
import { polish } from './polish.js'
const { cos, sin, PI } = Math
export const shapes = {
  ...die,
  tile: () => chamfer(1, 1, 1, 0.083, 1),
  disk: () => new T.CylinderGeometry(0.5, 0.5, 1, 36),
  bead: () => new T.SphereGeometry(0.5, 16, 10),
  ridge: () => new T.TorusGeometry(1, 0.018, 6, 36),
  segment: () => new T.CylinderGeometry(0.196, 0.5, 1, 7),
}
const sides = [-1, 1]

// A radial fan carved from one continuous surface. Raised ribs sweep
// into the heel at the bottom, with a second smaller frequency on each lip.
function scallop() {
  const pos = [],
    uv = [],
    indices = []
  const width = 316,
    height = 27
  for (let j = 0; j <= height; j++)
    for (let i = 0; i <= width; i++) {
      const u = i / width,
        v = j / height
      const a = 4.08 * (u - 0.5),
        arch = cos(a)
      const ribs = sin(PI * 21 * u) ** 2
      const r = (0.064 + 0.936 * v) * (0.64 + 0.36 * arch + 0.051 * ribs)
      const x = 6.47 * r * sin(a)
      const y = 6.16 * r * arch - 1.339
      const z = -2.24 + 0.718 * v * v - 0.483 * sin(PI * v) + (0.314 * ribs + 0.026 * cos(PI * 252 * u)) * v
      pos.push(x, y, z)
      uv.push(6.31 * u, v)
      const n = i + (width + 1) * j
      if (i < width && j < height) indices.push(n, n + 1, n + 1 + width, n + 1 + width, n + 1, n + width + 2)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  registerPanel(geo, width, height)
  return geo
}
function tideSkin(phase, hue, metallic, roughness, glow, ripples) {
  const m = new T.MeshStandardMaterial({ color: hue, metalness: metallic, roughness })
  m.userData.rock = 'shell'
  m.onBeforeCompile = (shader) => {
    shader.uniforms.flowTime = phase
    shader.uniforms.poolGlint = { value: new T.Color(glow) }
    shader.uniforms.fronts = ripples
    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
       varying vec3 inPool;`,
      )
      .replace(
        '#include <project_vertex>',
        `
       vec4 fp=vec4(transformed,1.);
       #ifdef USE_INSTANCING
         fp=instanceMatrix*fp;
       #endif
       inPool=(modelMatrix*fp).xyz;
       #include <project_vertex>`,
      )
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
       uniform float flowTime;
       uniform vec3 poolGlint;
       uniform vec3 fronts[2];
       varying vec3 inPool;
       float tideBand(vec2 p,float t){
         vec2 h=p+.37*sin(p.yx*1.371+t)+.28*sin(p.xy*1.864-t*.74);
         float k=abs(cos(h.x)+sin(h.y*.871)+.42*cos(h.x*2.7-h.y*1.13));
         return 1.-smoothstep(.028,.22+fwidth(k),k);
       }`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
      vec2 reef=inPool.xy+.7*inPool.z;
      float c1=tideBand(2.94*reef+.171*flowTime,flowTime*.413);
      float c2=tideBand(3.21*reef-.134*flowTime,flowTime*.386);
      float surgeGlow=0.;
      for(int j=0;j<2;j++){
        vec3 mark=fronts[j];
        float radial=length(reef-mark.xy);
        float crest=radial-mark.z*3.727;
        surgeGlow+=exp(-12.*abs(crest))*exp(-mark.z*2.03);
      }
      float iceTrace=.581*c1*c2+.164*(c1+c2)+1.4*surgeGlow;
      diffuseColor.rgb*=.866+.104*cos(reef.x*18.+reef.y*14.1)+.46*iceTrace;`,
      )
      .replace(
        '#include <opaque_fragment>',
        `
       float fresnel=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.);
       #ifdef ABYSS_SURFACE
       vec2 hinge=inPool.xy+vec2(0.,1.34);
       float ring=length(hinge*vec2(.92,.97));
       float lip=abs(sin(ring*23.4-1.42*sin(hinge.x*11.)+.43*sin(35.*hinge.y)));
       float streak=smoothstep(.84,.99,lip);
       vec3 opal=.5+.5*cos(vec3(.413,1.329,3.911)+ring*15.246+fresnel*6.28);
       float patina=specimen(inPool.xy*.611,5.).height;
       float worn=.24+.39*patina+.075*streak;
       outgoingLight=outgoingLight*worn+poolGlint*(.098*fresnel+.226*iceTrace)+opal*.021*streak;
       outgoingLight*=vec3(.787,1.,.945);
       outgoingLight+=poolGlint*.095*pow(fresnel,2.1)*(.5+opal);
       #else
       outgoingLight+=poolGlint*(.226*fresnel+.53*iceTrace);
       #endif
       #include <opaque_fragment>`,
      )
    polish(shader)
  }
  return m
}
function gulf(parent, phase) {
  const glow = new T.ShaderMaterial({
    uniforms: { phase },
    depthWrite: false,
    vertexShader: `
   varying vec2 reef;
   void main(){
      reef=position.xy;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
   }`,
    fragmentShader: `
   uniform float phase;
   varying vec2 reef;
   #ifdef ABYSS_SURFACE
     uniform highp sampler3D cloudMass;
     vec3 trench(vec2 q){
       vec2 opening=vec2(2.28,9.42);
       vec2 ray=q-opening;
       vec3 scatter=vec3(0.);
       float fill=0.;
       float time=phase*.042;
       for(int i=0;i<9;++i){
         float z=(float(i)+.5)/9.;
         vec3 p=vec3(q*.17+z*vec2(.13,.33),z*.49+time*.07);
         vec2 drift=vec2(.033*sin(6.11*z+time),-.913*z);
         float u=ray.x/(.53+abs(ray.y)*.236);
         float c=texture(cloudMass,vec3(u*.421+time,.267*z,.44*z)+vec3(drift,0.)).r;
         float mask=texture(cloudMass,p*2.7+time*.54).r;
         float lo=texture(cloudMass,p*.79).r;
         float line=smoothstep(.417,.718,c*.619+.271*mask+lo*.11);
         float medium=lo*.2+.18*mask;
         scatter+=exp(-fill)*medium*line*vec3(.039,.201,.154);
         fill+=medium;
       }
       float v=smoothstep(-3.,8.,q.y+.25*sin(q.x));
       float aperture=exp(-.027*dot(ray,ray));
       vec3 water=vec3(.002,.011,.014)+scatter*(.165+.76*v)+vec3(.07,.24,.192)*aperture;
       float prof=0.;
       for(int j=0;j<3;j++){
         float side=abs(q.x+.19*sin(1.7*q.y));
         float s=float(j);
         float fold=texture(cloudMass,vec3(q*.076,.31*s)).r+.34*texture(cloudMass,vec3(q*.571,.32*s)).r;
         float cliff=smoothstep(5.83+s*.871,6.27+s*.871,side+2.35*fold-.34*q.y);
         prof=max(prof,cliff*(.27+.29*s));
       }
       return mix(water,vec3(.002,.006,.007),prof);
     }
   #endif
   float haze(float x,float t){
     return .48*sin(x+.44*t)+.287*sin(2.03*x+t)+.146*cos(4.27*x-t*.38)+.087*sin(8.13*x+t*.61);
   }
   void main(){
     float rise=clamp(reef.y*.063+.48,0.,1.);
     float x=(reef.x+1.09)/(2.47-.078*reef.y);
     float fan=pow(.5+.5*haze(x*8.01,phase*.433),3.);
     float beam=(.5+.5*haze(x*27.3,phase*.423))*smoothstep(-6.,8.,reef.y);
     float mist=.54+.216*haze(reef.x*.397+reef.y*.769,phase*.23);
     float halo=exp(-length(reef-vec2(1.17,6.42))*.357);
     vec3 shade=mix(vec3(.009,.014,.043),vec3(.034,.49,.59),pow(rise,1.81)*mist);
     shade+=vec3(.321,.82,.914)*(beam*.189+fan*.53*rise+halo*.526);
     shade+=vec3(.244,.062,.141)*exp(-length(reef-vec2(-7.3,-1.44))*.381);
     #ifdef ABYSS_SURFACE
       shade=trench(reef);
     #endif
     gl_FragColor=vec4(shade,1.);
     #include <tonemapping_fragment>
     #include <colorspace_fragment>
   }`,
  })
  attach(parent, glow, new T.PlaneGeometry(61, 52), 0, 0, -6.5)
}

// One draw per tint for all branching coral, polyps and the gold mounts.
export function grotto(parent, m, phase, ripples) {
  const set = new T.Group()
  parent.add(set)
  gulf(set, phase)
  m.pearl = tideSkin(phase, 0x82a1a0, 0.27, 0.273, 0x92fbff, ripples)
  m.tile = tideSkin(phase, 0x174c60, 0.49, 0.278, 0x44bde8, ripples)
  m.abyss = tideSkin(phase, 0x11283f, 0.48, 0.32, 0x297bae, ripples)
  m.rose = tideSkin(phase, 0xb64d61, 0.11, 0.426, 0xfab697, ripples)
  m.reed = tideSkin(phase, 0x308285, 0.32, 0.294, 0x5dedb6, ripples)
  m.ruby = new T.MeshStandardMaterial({
    color: 0x831836,
    emissive: 0xff7c56,
    emissiveIntensity: 0.414,
    metalness: 0.26,
    roughness: 0.228,
  })
  attach(set, m.pearl, scallop(), 0, 0, 0)
  const { put, finish } = casting(set, shapes)
  for (let i = 0; i < 200; i++) {
    const a = (2 * PI * i) / 200,
      r = 3.968
    put(
      'box',
      i % 5 ? m.brass : m.gold,
      r * sin(a),
      r * cos(a),
      -0.733,
      0.048,
      i % 5 ? 0.21 : 0.434,
      0.145,
      0,
      0,
      -a,
    )
    if (i % 5 === 0) put('rivet', m.pearl, r * sin(a), r * cos(a), -0.601, 0.134, 0.134, 0.134)
  }
  for (const [j, r] of [3.427, 3.54, 3.72, 3.767, 3.904, 4.104, 4.214, 4.267].entries()) {
    put('circ', j % 3 === 0 ? m.brass : j % 3 === 1 ? m.steel : m.gold, 0, 0, -0.833 + 0.035 * j, r, r, 4.27)
  }
  // Branches are joined end-to-end. Use the same angle and length for
  // placement and for the next cap, so the tips never float off the stems.
  function branch(x, y, z, a, h, r, seed, depth) {
    const c = cos(a),
      s = sin(a)
    const u = x + h * s,
      v = y + h * c
    put('segment', seed % 3 ? m.rose : m.ruby, (x + u) / 2, (y + v) / 2, z, r, h * 1.055, r, 0, 0, -a)
    put('rivet', depth ? m.rose : m.pearl, u, v, z, r * 0.72, r * 0.76, r * 0.72)
    if (!depth) return
    branch(u, v, z, a + 0.31 * sin(seed), h * 0.782, r * 0.713, seed + 7, depth - 1)
    if (depth > 1 || seed % 3)
      branch(
        u,
        v,
        z + 0.013,
        a + (seed % 2 ? -1 : 1) * (0.57 + 0.226 * cos(seed)),
        h * 0.742,
        r * 0.731,
        seed + 4,
        depth - 1,
      )
  }
  for (const s of sides) {
    for (let i = 0; i < 6; i++) {
      const x = s * (2.791 + 0.444 * i),
        y = -4.5 + 0.24 * i
      branch(x, y, -0.55 - 0.216 * i, 0.37 * s, 0.92 + 0.42 * sin(i + 1 + s), 0.21, 17 * i + s, 5)
    }
    for (let k = 0; k < 8; k++) {
      const x = (3.75 + 0.156 * k) * s
      put('segment', k % 2 ? m.reed : m.abyss, x, 2.088, -2.445, 0.516, 7.23, 0.844, 0, 0, -0.26 * s * cos(k))
      put(
        'rivet',
        m.pearl,
        (3.86 + 0.25 * k) * s,
        1.77 + cos(k * 0.722),
        -0.338 - 0.22 * k,
        0.16,
        0.161,
        0.16,
      )
    }
  }
  for (let j = 0; j < 58; j++) {
    const x = (j % 2 ? -1 : 1) * (2.831 + 0.77 * sin(19 * j)),
      y = -3.4 + 0.091 * (j % 10)
    const z = -0.642 + 0.197 * sin(12 * j),
      r = 0.155 + 0.199 * (0.5 + 0.5 * cos(j * 211))
    put('rivet', j % 7 ? m.reed : m.pearl, x, y, z, r, 0.79 * r, r)
  }
  finish()
  return set
}
