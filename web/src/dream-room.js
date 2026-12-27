import { mirrorSurface, underwater, registerPlane } from './planar.js'
import * as T from 'three'
import { stonework, pi, tau, sides, gold, brass, iron, slate, ink } from './crucible-art-stone.js'
import { noiseMap } from './rift-sky.js'
import { dreamGarden } from './dream-garden.js'

const { sin, cos } = Math
const pick = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n))
const warm = 0xffbd54
const blue = 0x65ceff

function windows({ curve, gem, put, ring, column, rod }, light, rand) {
  const z = -3.24
  for (const s of sides) {
    const arch = (t, r, d) => [
      s * (4.67 + r) * cos((t * pi) / 2),
      1.27 + (3.56 + r) * sin((t * pi) / 2),
      z + d,
    ]
    for (const [w, r, d, c] of [
      [0.174, 0, 0, ink],
      [0.036, -0.16, 0.04, brass],
      [0.017, -0.2, 0.04, gold],
      [0.015, 0.113, 0.14, gold],
      [0.031, -0.28, 0, brass],
      [0.048, 0.19, 0, iron],
      [0.018, 0.26, 0.04, gold],
    ])
      curve(
        pick(33, (t) => arch(t, r, d)),
        w,
        c,
        undefined,
        44,
      )
    for (let j = 0; j < 12; j++) {
      const cell = (t, r, d) => arch((j + t) / 12, r, d)
      for (const [r, w] of [
        [0.4, 0.015],
        [0.29, 0.009],
      ])
        curve(
          pick(12, (t) => cell(t, -0.229 - r * sin(pi * t) ** 0.66, 0.044)),
          w,
          gold,
          1,
          13,
        )
      gem(...cell(0.5, -0.51, 0.065), 0.047, 0.082, j % 2 ? warm : blue, 3)
      gem(...cell(0, -0.055, 0.16), 0.054, 0.107, brass)
      const [a, b] = cell(0.5, 0.3, 0.04)

      curve(
        pick(16, (t) => [a + s * 1.52 * t, b + 1.6 * t + 0.17 * sin(5 * t), z + 0.23 * t]),
        0.028,
        brass,
        1,
        14,
      )
      if (j % 2)
        curve(
          [
            [a, b, z],
            [a + s * 0.61, b + 1.53, z + 0.02],
            [s * 1.6, 8, z + 1.44],
            [0, 9, 0],
          ],
          0.064,
          iron,
          1,
          20,
        )
    }
    for (let i = 0; i < 5; i++) {
      const y = 5.1 + i * 0.7
      curve(
        pick(21, (t) => [s * t * 7, y - 0.98 * t * t, z + 0.1 * i]),
        i % 2 ? 0.014 : 0.052,
        i % 2 ? gold : ink,
        undefined,
        22,
      )
    }
    const x = s * 4.44,
      depth = -2.72
    // Cloisonné peacock eyes. The glass sits slightly behind the metal fillets.
    for (const [r, w, c] of [
      [1.14, 0.095, ink],
      [1.04, 0.031, gold],
      [0.974, 0.021, brass],
      [0.39, 0.029, brass],
      [0.343, 0.012, gold],
      [0.222, 0.014, gold],
    ])
      ring(x, 2.52, depth, r, w, c, false, undefined, 48)
    const arc = (a, r) => [x + r * sin(a), 2.52 + r * cos(a), depth]
    for (let j = 0; j < 12; j++) {
      const a = (j * tau) / 12
      const points = pick(16, (t) => arc(a + 0.209 * sin(t * tau), 0.655 - 0.395 * cos(t * tau)))
      curve(points, 0.018, brass, 1, 20)
      const g = new T.SphereGeometry(1, 10, 8).scale(0.179, 0.38, 0.04).rotateZ(-a)
      const [px, py] = arc(a, 0.677)
      put(g, px, py, depth - 0.037, [0x4583e2, 0x21c199, 0x5067b6, 0xc582dc][j % 4], 2)
      gem(...arc(a, 0.861), 0.037, 0.048, warm, 3)
      gem(...arc(a + 0.262, 0.451), 0.038, 0.058, gold)
    }
    put(new T.IcosahedronGeometry(0.2, 1).scale(0.83, 1, 0.75), x, 2.52, depth, 0x5cd2d4, 3)
    light(x, 2.52, depth + 0.2, 1.58, blue)
    for (let j = 0; j < 5; j++) {
      const px = x + s * (j - 2) * 0.24
      const h = 1.5 + 0.054 * (j - 2) ** 2
      column(px, h / 2, depth, 0.054, h, iron)
      column(px, h / 2, depth + 0.046, 0.013, h, gold)
    }
    const xx = s * 3.48
    column(xx, 1.47, depth, 0.292, 0.29, slate, 0.39)
    ring(xx, 1.61, depth, 0.38, 0.025, gold, true)
    ring(xx, 1.39, depth, 0.328, 0.016, brass, true)
    for (const [radius, color] of [
      [0.102, ink],
      [0.036, brass],
    ]) {
      const d = depth + (color === ink ? -0.16 : -0.06)
      curve(
        [
          [xx + s * 0.99, 1, d],
          [xx + s * 0.48, 0.86, d],
          [xx + s * 0.15, 1.17, d],
          [xx, 1.48, d],
        ],
        radius,
        color,
        undefined,
        16,
      )
    }
    for (let j = 0; j < 13; j++) {
      const a = (tau * j) / 13
      const edge = (r, h) => [xx + sin(a) * r, h, depth + r * cos(a)]
      curve([edge(0.32, 1.36), edge(0.38, 1.44), edge(0.402, 1.573)], 0.012, gold, 1, 5)
      gem(...edge(0.38, 1.49), 0.028, 0.051, blue, 3)
    }
    column(xx, 0.665, depth + 0.301, 0.26, 1.484, blue, 0.146, 5, 20)
    for (let i = 0; i < 13; i++) {
      const a = rand() * tau
      gem(xx + 0.29 * sin(a), rand() * 0.16, depth + 0.29 * cos(a) + 0.33, 0.025, 0.048, blue, 3)
    }
    light(xx, 0.18, depth + 0.66, 1.23, blue)
    for (let i = 0; i < 12; i++) {
      const t = i * 0.083
      const px = s * (2.99 + t * 2.15),
        y = 4.36 - 0.89 * t - 0.59 * rand()
      rod([px, 5, depth], [px, y, depth], 0.008, 0.005, brass, 1, 5)
      gem(px, y, depth, 0.043, 0.11, i % 2 ? warm : blue, 3)
    }
    // Stepped silhouettes beyond the reflecting pool.
    for (let i = 0; i < 37; i++) {
      const d = -6 - rand() * 6
      const px = s * (0.3 + 8.86 * rand())
      const h = 0.61 + rand() ** 3 * 1.71
      const r = 0.125 + rand() * 0.35
      column(px, h / 2, d, r, h, slate, r * 0.91, 6, 6)
      column(px, h * 1.28, d, r * 1.08, h * 0.56, ink, 0.01, 6, 6)
      if (i % 2)
        for (let j = 0; j < 4; j++)
          gem(px + 0.09 * (j % 2), h - 0.18 - 0.27 * Math.floor(j / 2), d + r, 0.012, 0.042, 0x9b865f, 2)
      if (h > 1.3) {
        column(px, h * 0.879, d, r * 1.12, 0.071, iron, undefined, 6, 6)
        column(px, h * 1.553, d, 0.035, 0.614, ink, 0.01, 6, 6)
      }
    }
  }
  // Gilded orbit framing the moon.
  for (const r of [0.633, 0.693, 0.918]) ring(0, 3.535, z, r, r === 0.693 ? 0.024 : 0.009, brass)
  for (let i = 0; i < 28; i++) {
    const a = (tau * i) / 28
    const pt = (r) => [sin(a) * r, 3.535 + cos(a) * r, z]
    rod(pt(0.705), pt(i % 2 ? 0.87 : 0.947), 0.016, 0.005, gold, 1, 5)
    gem(...pt(0.92), 0.027, 0.049, i % 2 ? gold : blue, i % 2 ? 1 : 3)
  }
}

const finish = `
 gl_FragColor=vec4(col,1.);
 #if defined(AVIARY_FINISH) && !defined(TONE_MAPPING)
   if(k==1)gl_FragColor.a=.32;
   else if(k==2)gl_FragColor.a=.59;
 #endif
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
const lightField = `
uniform sampler2D clouds;
uniform float time;
const vec3 moon=vec3(.39,.73,1.);
const vec3 sun=vec3(1.,.51,.13);
float noise(vec2 p){return texture2D(clouds,p).r;}
float band(float x,float w){return exp(-abs(x)/w);}
float ray(vec2 q){
 float a=q.x/(max(0.,6.-q.y)+1.4);
 return pow(noise(vec2(a*.8+.031*sin(time*.27),.251))*.53+.47*noise(vec2(a*3.6,.716)),3.);
}
`
const sky =
  lightField +
  `
varying vec3 p;
void main(){
 vec2 q=vec2(p.x,p.y-2.4)*.53524+vec2(0.,2.4);
 vec2 d=q-vec2(0.,3.535);
 float r=length(d);
 float n=noise(q*.137+vec2(.007*time,0.));
 float cloud=noise(q*.426)+.5*noise(q*1.76);
 float edge=smoothstep(.86,4.,abs(q.x));
 float low=smoothstep(.35,2.37,q.y-.56*n);
 vec3 col=mix(vec3(.015,.092,.17),vec3(.003,.012,.053),low);
 col+=vec3(.063,.036,.14)*smoothstep(2.4,6.,q.y)*(.24+n+.31*cloud);
 col+=moon*(edge*.078*cloud+.03*cloud)*(.46+.44*n);
 col+=moon*(.563*exp(-r*1.7)+.095*exp(-r*.64));
 col+=vec3(.27,.65,1.)*ray(q)*.43;
 col*=.26+.74*smoothstep(1.37,3.64,length((q-vec2(0.,1.47))*vec2(.68,1.33)));
 col+=moon*band(r-.514,.123)*.66;
 col+=mix(vec3(.127,.267,.441),vec3(1.3,1.71,2.3),noise(d*.81)*.97+cloud*.32)*(1.-smoothstep(.497,.503,r));
 col*=1.-.84*smoothstep(4.,11.1,q.y);
 col=mix(vec3(.006,.026,.072),col,smoothstep(1.11,1.93,q.y));

 ` +
  finish

const surface =
  mirrorSurface +
  underwater +
  lightField +
  `
#define AVIARY_FINISH
varying vec3 p,n,local;
varying vec4 coat;
vec3 pool(){
 vec2 st=p.xz*vec2(.7,1.74);
 vec2 rip=texture2D(clouds,st*.28+vec2(0.,-.073*time)).gb-.5;
 float wave=noise(st*.72+rip*.187+vec2(0.,.04*time));
 vec3 R=reflect(normalize(p-cameraPosition),normalize(vec3(.21*rip.x,1.,.13*rip.y)));
 float edge=abs(p.x);
 float k=abs(R.x+.078*(wave-.5));
 float pond=length(vec2(edge-3.48,p.z+2.39));
 float splash=.49+.51*sin(pond*28.-time*6.+wave*3.);
 vec3 col=vec3(.005,.032,.048)*(.45+wave);
 col+=moon*(.019+.119*band(k,.147))*(.12+wave*wave);
 col+=vec3(.027,.42,.46)*(splash+.38)*band(pond,.61);
 col+=sun*band(k-.339,.027)*wave*.28;
 col+=vec3(.054,.294,.37)*noise(st*.18+rip*.07)*smoothstep(1.92,3.37,edge);
 col+=moon*smoothstep(.83,1.,wave)*(.49*band(k,.238)+.064);
 float foot=length(vec2(min(edge,abs(edge-1.72)),p.z));
 col*=.24+.76*smoothstep(.33,.9,foot);
 col+=vec3(.037,.135,.17)*smoothstep(.65,.94,noise(st*2.3+rip*.08))*wave;
 col=mix(vec3(.006,.026,.072),col,smoothstep(-7.3,-1.62,p.z));
 vec3 tide=ripples(p.xz+vec2(.28*rip.y,.13*rip.x),time);
 vec3 N=normalize(vec3(tide.x*.043,1.,tide.y*.082));
 float facing=max(.0,dot(N,normalize(cameraPosition-p)));
 float F=.05+.85*pow(1.-facing,4.);
 col+=vec3(.026,.26,.33)*tide.z*.18;
 col=specularPlane(col,p,tide.xy*vec2(.004,.014)+rip*.003,.8,.29+F);
 return col*(1.-.88*smoothstep(2.7,6.5,p.z));
}
void main(){
 int k=int(coat.a+.5);
 vec3 col;
 if(k==4)col=pool();
 else if(k==5){
    vec2 uv=vec2(p.x,p.y+1.23*time);
    float r=noise(uv*vec2(3.21,.16))+.5*noise(uv*vec2(17.,.49));
    col=vec3(.026,.29,.53)*r*r+.49*moon*(1.-smoothstep(.04,.23+.08*r,p.y));
 }else{
    vec2 uv=abs(n.y)>.82?p.xz:p.xy;
    vec3 tex=texture2D(clouds,uv*.97).rgb;
    float a=tex.r+.36*noise(uv*3.81);
    vec3 N=normalize(n+(tex.gbr-.5)*(k==0?.49:.097));
    vec3 V=normalize(cameraPosition-p);
    float rim=pow(1.-abs(dot(N,V)),2.);
    vec3 R=reflect(-V,N);
    float gloss=band(R.y+.21,.097)+.8*band(R.x-.52,.11);
    float shine=.21+.63*max(0.,dot(N,normalize(vec3(-.6,.69,.38))));
    col=coat.rgb*(.43+.61*a)*shine;
    if(k==0) col=col*(vec3(.41,.72,.92)+.3*moon)+.057*moon*rim+vec3(.017,.036,.044)*a;
    if(k==1)col=coat.rgb*(.26+.46*shine+gloss*2.26+rim*.97)*(.76+a*.35)+moon*.139*rim;
    if(k==2)col=coat.rgb*(.26+.61*a+rim*.56)+moon*.133*gloss;
    if(k==3)col=coat.rgb*(1.56+a+gloss);
    if(k==6)col=mix(vec3(.002,.011,.029),vec3(.026,.061,.14),.21*a+.63*smoothstep(5.,14.,-p.z));
    if(k!=3)col*=.41+.59*smoothstep(.0,.79,p.y);
    if(p.z<-5.2){
       col=mix(vec3(.006,.026,.072),col,smoothstep(-.1,.94,p.y));
       col+=vec3(.04,.086,.117)*rim*.34*smoothstep(.22,2.1,p.y);
    }
 }
` +
  finish

function starlight(root, uniforms, rand) {
  const position = [],
    aura = [],
    tint = []
  function light(x, y, z, r, color, move = 0) {
    position.push(x, y, z)
    const { r: red, g, b } = new T.Color(color)
    tint.push(red, g, b)
    aura.push(r, move)
  }
  function mount() {
    for (let i = 0; i < 612; i++) {
      const x = rand() * 14 - 7,
        z = -12 + rand() * 12
      const r = 0.021 + rand() ** 3 * 0.111
      light(x, rand() * 8, z, r, i % 4 ? warm : blue, 0.117 + rand() * 0.16)
    }
    const geometry = new T.BufferGeometry()
    for (const [name, values] of Object.entries({ position, aura, tint }))
      geometry.setAttribute(name, new T.Float32BufferAttribute(values, name === 'aura' ? 2 : 3))
    const material = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      vertexShader: `
    uniform float time;
    uniform float height;
    attribute vec2 aura;
    attribute vec3 tint;
    varying vec3 c;
    varying float moving;
    void main(){
      vec3 p=position;
      moving=step(.01,aura.y);
      float a=position.z*7.37+position.x*11.+time*(aura.y*3.);
      p+=moving*vec3(.39*cos(a),.24*sin(a*1.76),.018*cos(a*.97));
      c=tint*(moving>.5?.41+.86*pow(.5+.5*cos(a*3.),3.):.21);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      gl_PointSize=clamp(height*projectionMatrix[1][1]*aura.x*.5/gl_Position.w,1.7,366.);
    }`,
      fragmentShader: `
    varying vec3 c;
    varying float moving;
    void main(){
      float r=length(gl_PointCoord-.5)*2.;
      float falloff=pow(max(0.,1.-r),3.);
      gl_FragColor=vec4(c,falloff+moving*(1.-smoothstep(.067,.24,r)));
    }`,
    })
    const motes = new T.Points(geometry, material)
    const viewport = new T.Vector4()
    motes.onBeforeRender = (renderer) => (uniforms.height.value = renderer.getCurrentViewport(viewport).w)
    root.add(motes)
  }
  return { light, mount }
}

export function dreamRoom() {
  const root = new T.Group()
  let seed = 47717
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const uniforms = {
    ...registerPlane(root, -0.015),
    time: { value: 0 },
    clouds: { value: noiseMap(rand) },
    height: { value: 720 },
  }
  // Project the sky onto the plane of the hoop from the principal camera.
  const wall = new T.Mesh(
    new T.PlaneGeometry(128, 128),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `varying vec3 p;void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
      fragmentShader: sky,
    }),
  )
  wall.position.z = -13
  wall.renderOrder = 10
  const parts = stonework(uniforms)
  const { light, mount } = starlight(root, uniforms, rand)
  windows(parts, light, rand)
  dreamGarden(root, uniforms, parts, rand, light)
  parts.put(new T.PlaneGeometry(46, 27).rotateX(-pi / 2), 0, -0.015, 0, ink, 4)
  parts.finish(root)
  const material = root.children.at(-1).material
  material.fragmentShader = surface
  material.side = T.DoubleSide
  root.add(wall)
  mount()
  root.userData.update = (time, reduced) => {
    uniforms.time.value = reduced ? 0 : time
  }
  root.userData.dispose = () => {
    root.removeFromParent()
    root.traverse((o) => {
      o.geometry?.dispose()
      o.material?.dispose()
    })
    uniforms.clouds.value.dispose()
  }
  return root
}
