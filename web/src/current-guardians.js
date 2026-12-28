import * as T from 'three'
import { sculpture, ocular, pulsePose } from './current-sculpt.js'

// One motion field for the translucent membranes and their golden piping.
const vertex = `
  uniform float seconds;
  attribute vec4 currents;
  varying vec2 uv0;
  varying vec3 localPosition;
  varying vec3 viewPosition;
  varying vec3 viewNormal;
  varying float kind;
  void main(){
    float t=seconds, f=currents.z;
    vec3 p=position+currents.y*vec3(
      .644*sin(2.15*t+f), .5*cos(2.63*t+f), sin(1.63*t+f)
    );
    uv0=uv;
    localPosition=position;
    kind=currents.x;
    vec4 v=modelViewMatrix*vec4(p,1.);
    viewPosition=-v.xyz;
    viewNormal=normalMatrix*normal;
    gl_Position=projectionMatrix*v;
  }
`
const nacre = `
  varying vec2 uv0;
  varying vec3 localPosition;
  varying vec3 viewPosition;
  varying vec3 viewNormal;
  varying float kind;
  uniform vec3 tint;
  uniform float seconds,answer,abyss;
  float hash(vec2 v){
    vec3 p=fract(vec3(v.xyx)*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z);
  }
  float flecks(vec2 st){
    vec2 g=floor(st);
    vec2 p=fract(st)-vec2(.17+.66*hash(g+1.21),.17+.66*hash(g+5.73));
    float d=length(p);
    float aa=max(fwidth(d),.008);
    return (1.-smoothstep(.049,.084+aa,d))*step(.79,hash(g))*(1.-smoothstep(.06,.43,aa));
  }
  float rail(float y){
    float aa=max(fwidth(y),.021);
    float d=abs(fract(y)-.5);
    return (1.-smoothstep(.018,.021+aa,d))*(1.-smoothstep(.01,.47,aa));
  }
  void main(){
    vec3 p=localPosition, v=normalize(viewPosition);
    vec3 geo=normalize(cross(dFdx(viewPosition),dFdy(viewPosition)));
    vec3 smoothN=normalize(viewNormal);
    if(dot(smoothN,v)<0.)smoothN=-smoothN;
    if(dot(geo,v)<0.)geo=-geo;
    vec3 n=normalize(mix(smoothN,geo,.157));
    float s=uv0.x,a=uv0.y,t=seconds;
    bool metal=kind>4.5;
    bool membrane=abs(kind-1.)<.1||abs(kind-2.)<.1||abs(kind-4.)<.1;
    #ifdef ABYSS_SURFACE
    vec2 wetUV=p.xy*1.72+p.z*vec2(.34,.538);
    Quarry pores=specimen(wetUV,metal?2.:4.);
    vec3 warp=toolMark(n,-viewPosition,wetUV,pores.slope);
    n=normalize(n+warp*(metal?.33:membrane?.069:.186));
    #endif
    float ndv=clamp(dot(n,v),0.,1.);
    float edge=pow(1.-ndv,2.4);
    vec3 lamp=normalize(vec3(-.571,.856,.467));
    vec3 water=normalize(vec3(.755,.631,-.408));
    float lambert=max(0.,dot(n,lamp)*.724+.276);
    float scatter=pow(max(0.,dot(water,-v)*.68+.32),2.)*(.22+.78*edge);
    float ribbon=sin(21.*a+1.1*sin(6.2832*s)+1.2*sin(52.*a+s*3.1));
    float border=abs(kind-1.)<.1?pow(2.*abs(.5-a),4.):abs(kind-2.)<.1?pow(s,6.):0.;
    float longline=rail(a*16.+.31*ribbon+sin(7.*s));
    float speck=flecks(uv0*vec2(23.,47.)+sin(a*25.132)*.31);
    float folds=sin(15.*s+6.283*7.*a+2.*ndv);
    vec3 sheen=.54+.46*cos(9.*ndv+vec3(3.1,1.9,.9)+p.x*.77+.5*ribbon);
    vec3 enamel=mix(tint,vec3(.881,.817,.853),.25+.15*folds+.3*edge);
    vec3 gold=vec3(1.,.51,.121);
    vec3 base=metal?gold:enamel;
    vec3 color=base*(.129+.931*lambert);
    if(!metal){
      color+=sheen*(.072+.452*edge+.059*folds);
      color+=vec3(.261,.433,.731)*edge+tint*(.179+.723*scatter);
      color+=tint*longline*(membrane?.423:.024);
      color+=vec3(1.,.89,.613)*(speck*(.29+1.34*answer)+border*.221);
      float vein=sin(14.*p.x+sin(9.*p.z+t)+4.*p.y+t)+sin(10.*p.y+11.*p.z-t*1.3);
      color+=vec3(.378,.74,.812)*smoothstep(1.68,1.991,vein)*.179;
    }
    if(abyss>.5){
      float aorta=rail(7.*a+sin(11.*s)*.34+.084*sin(67.*s+7.*a));
      float rib=rail(27.*a+.17*sin(47.*s)+.23*sin(13.*a+27.*s));
      float spots=flecks(vec2(a,s)*vec2(109.,52.));
      vec3 dermis=mix(tint*vec3(.33,.31,.23),vec3(.237,.219,.17),.47+.235*folds);
      dermis=mix(dermis,vec3(.09,.009,.007),min(.77,.55*aorta+.231*rib));
      dermis*=.9+.2*sin(39.*p.y+sin(44.*p.x+19.*p.z))-.61*spots;
      color=metal?mix(vec3(.19,.109,.042),vec3(.013,.052,.044),speck+.214*folds):dermis;
      color*=.093+1.42*lambert*lambert;
      float blood=pow(max(0.,1.-ndv),2.);
      color+=blood*dermis*vec3(.57,.357,.17)*(.21+.79*scatter);
      #ifdef ABYSS_SURFACE
      vec3 warmth=mix(vec3(.111,.029,.035),vec3(.33,.178,.161),pores.height);
      if(!metal)color=mix(color,warmth,.22*(1.-pores.occlusion));
      color*=clamp(pores.occlusion*1.17,.23,1.)*(.9+.35*pores.height);
      color+=membrane?vec3(.054,.114,.081)*scatter:vec3(0.);
      #endif
      color+=vec3(.043,.144,.165)*edge;
      if(!metal)color+=tint*(.32*scatter+.11*border+.31*answer*speck);
    }
    vec3 h=normalize(lamp+v);
    float f=max(0.,dot(n,h));
    float g=max(0.,dot(n,normalize(vec3(.761,.194,.628))));
    color+=mix(vec3(1.,.922,.752),gold,metal?.52:0.)*pow(f,metal?131.:64.+113.*abyss)*(metal?3.5:1.52);
    color+=vec3(.461,.773,1.)*pow(g,39.+52.*abyss)*.93;
    if(kind>5.5)color+=gold*(1.43+answer+sin(t*3.7+p.y*5.4)*.33)*(1.-.82*abyss);
    float opacity=membrane?clamp(.65+.226*edge+.254*border+.078*longline,.62,.986):1.;
    gl_FragColor=vec4(color,opacity);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
const cornea = `
  varying vec3 normalView;
  varying vec3 surface;
  varying vec3 look;
  uniform vec3 iris;
  uniform float answer,abyss;
  void main(){
    vec3 n=normalize(normalView),v=normalize(look);
    vec3 p=normalize(surface);
    float f=clamp(dot(v,n),0.,1.);
    float r=length(p.xy*vec2(1.+.39*abyss,1.));
    float streak=sin(42.*atan(p.y,p.x)+7.*r);
    vec3 c=vec3(.003,.008,.016);
    float ring=smoothstep(.601,.679,r)*(1.-smoothstep(.811,.919,r))*max(0.,p.z);
    c+=iris*ring*(.69+.38*streak+.314*answer);
    #ifdef ABYSS_SURFACE
      float a=atan(p.y,p.x);
      float streaks=.71+.27*sin(a*37.+5.81*r)+.094*sin(a*111.-12.*r);
      float pupil=1.-smoothstep(.341,.412,length(p.xy*vec2(2.23,.618)));
      vec3 ink=mix(vec3(.073,.123,.082),vec3(.571,.29,.097),iris.r);
      c=(ink+.119*iris)*streaks*smoothstep(-.17,.327,p.z)*(.79+.31*sin(r*7.9));
      c=mix(c,vec3(.002,.003,.006),pupil);
      c+=iris*ring*(.179+.471*answer);
    #endif
    c+=vec3(.148,.406,.605)*pow(1.-f,3.8);
    c+=vec3(2.04,2.138,2.57)*pow(max(0.,dot(n,normalize(v+vec3(-.64,.844,.42)))),134.);
    c+=vec3(.743,1.29,1.82)*pow(max(0.,dot(n,normalize(v+vec3(.82,.43,-.11)))),94.);
    gl_FragColor=vec4(c,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
function assemble(data, m) {
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(data.pos, 3))
  g.setAttribute('uv', new T.BufferAttribute(data.uv, 2))
  g.setAttribute('currents', new T.BufferAttribute(data.signals, 4))
  g.setIndex(new T.BufferAttribute(data.index, 1))
  g.computeVertexNormals()
  const normals = g.getAttribute('normal')
  const left = new T.Vector3(),
    right = new T.Vector3()
  for (let k = 0; k < data.seams.length; k += 2) {
    const i = data.seams[k],
      j = data.seams[k + 1]
    left.fromBufferAttribute(normals, i)
    right.fromBufferAttribute(normals, j)
    left.add(right).normalize()
    normals.setXYZ(i, left.x, left.y, left.z)
    normals.setXYZ(j, left.x, left.y, left.z)
  }
  g.computeBoundingSphere()
  g.boundingSphere.radius += 0.42
  return new T.Mesh(g, m)
}

export function guardian(warm) {
  const root = new T.Group(),
    body = new T.Group()
  root.add(body)
  body.name = warm ? 'Ambre' : 'Écume'
  let response = 0
  const uniforms = {
    tint: { value: new T.Color(warm ? 0xff783d : 0x358eb3) },
    iris: { value: new T.Color(warm ? 0xffac41 : 0x58dfdf) },
    seconds: { value: 0 },
    answer: { value: 0 },
    abyss: { value: 0 },
  }
  const opal = new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: nacre,
    uniforms,
    side: T.DoubleSide,
  })
  const veil = new T.ShaderMaterial({
    vertexShader: vertex,
    fragmentShader: nacre,
    uniforms,
    side: T.DoubleSide,
    transparent: true,
    depthWrite: false,
  })
  const glass = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec3 normalView;
      varying vec3 surface;
      varying vec3 look;
      void main(){
        normalView=normalMatrix*normal;
        surface=normal;
        vec4 mv=modelViewMatrix*vec4(position,1.);
        look=-mv.xyz;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: cornea,
  })
  const orb = new T.SphereGeometry(1, 32, 20)
  const eyes = [-1, 1].map((side) => {
    const { x, y, z, angle, r } = ocular(side, warm)
    const eye = new T.Mesh(orb, glass)
    eye.position.set(x, y, z)
    eye.scale.set(r, r * 1.08, r)
    eye.rotation.y = angle
    body.add(eye)
    return eye
  })
  const details = []
  function level(reduced) {
    const i = Number(reduced)
    if (!details[i]) {
      const group = new T.Group()
      const [shell, frills, trim] = sculpture(warm, reduced)
      group.add(assemble(shell, opal), assemble(trim, opal), assemble(frills, veil))
      body.add(group)
      details[i] = group
    }
    details.forEach((g, j) => (g.visible = i === j))
  }
  function update(t, quality, dt) {
    const time = dt ? t : 2.317
    response = dt ? Math.max(0, response - dt) : 0
    const pose = pulsePose(warm, time, response)
    const { phase: a, call: attention, blink } = pose
    body.rotation.z = pose.rz
    body.rotation.x = pose.rx
    body.position.y = pose.y
    body.scale.set(pose.sx, pose.sy, 1)
    uniforms.seconds.value = a
    uniforms.answer.value = attention
    eyes.forEach((eye, i) => {
      eye.scale.y = eye.scale.x * (1.08 - 0.911 * blink)
      eye.rotation.y = (i ? 1 : -1) * 0.421 + (warm ? 0.2 : -0.2) + 0.066 * Math.cos(a * 1.86)
    })
    level(quality < 0.88)
  }
  return {
    group: root,
    update,
    call() {
      response = 1
    },
    dispose() {
      for (const g of details) g?.traverse((m) => m.geometry?.dispose())
      for (const m of [opal, veil, glass, orb]) m.dispose()
      root.removeFromParent()
    },
  }
}
