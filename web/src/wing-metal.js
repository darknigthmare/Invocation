import { mineralSurface, weathering } from './mineral.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const gold = 0xf6bd68,
  brass = 0xb87133,
  iron = 0x374460,
  slate = 0x404963,
  ink = 0x111222
export const flame = 0xff993a,
  ice = 0x73ebff,
  violet = 0xc793ff,
  white = 0xffffff
export const pi = Math.PI,
  tau = 2 * pi,
  sides = [-1, 1]

// Stone, brass, engraved signals, hot glass, amethyst and velvet share
// one program. Lighting stays fixed as the pieces cross the board.
export function forge(uniforms) {
  const material = new T.ShaderMaterial({
    uniforms: { ...uniforms, finishMap: weathering(uniforms.stone.value) },
    vertexShader: `
      varying vec3 p,n,local;
      varying vec4 coat;
      attribute vec4 finish;
      void main(){
        p=(modelMatrix*vec4(position,1.)).xyz;
        n=mat3(modelMatrix)*normal;
        local=position;
        coat=finish;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader: `
      ${mineralSurface}
      varying vec3 p,n,local;
      varying vec4 coat;
      uniform sampler2D stone;
      uniform vec3 trim[9];
      uniform float time,vein,filled[9];
      const vec3 moon=vec3(.195,.44,1.),fire=vec3(1.,.317,.059),water=vec3(.044,.636,.924),amethyst=vec3(.62,.094,1.);
      vec3 lamp(vec3 tint,vec3 delta,vec3 N,vec3 R,float polish){
        vec3 L=normalize(delta);
        float diffuse=.09+max(0.,dot(N,L));
        float highlight=pow(max(0.,dot(R,L)),43.)*polish;
        return tint*(diffuse+highlight)/(.63+dot(delta,delta));
      }
      void main(){
        int kind=int(coat.a+.5);
        vec2 cell=clamp(floor(p.xz*.25+.5),-1.,1.);
        int ix=int(4.+cell.x+cell.y*3.);
        vec3 signal=trim[ix];
        vec2 q=p.xz-4.*cell;
        vec3 V=normalize(cameraPosition-p);
        vec2 st=abs(n.y)>.68?local.xz:(abs(n.x)>.7?local.zy:local.xy);
        vec3 a=texture2D(stone,st*.28).rgb;
        vec3 b=texture2D(stone,st*1.72).rgb;
        float cloud=a.b+.55*b.b-.31;
        bool metal=kind==1;
        vec4 orm=texture2D(finishMap,st*.28);
        vec3 N=stoneNormal(p,n,st,a.rg-.5+.39*(b.rg-.5),metal?.091:.27);
        vec3 R=reflect(-V,N);
        float fresnel=pow(1.-clamp(dot(N,V),0.,1.),3.);
        vec3 base=coat.rgb*(.18+.86*cloud);
        float polish=metal?11.:.53;
        float flicker=.978+.019*sin(time*6.)+.015*sin(time*9.1);
        vec3 lit=vec3(.154,.174,.26)*(.76+.43*N.y);
        vec3 brazier=vec3(sign(p.x)*8.67,1.3,sign(p.z)*3.16)-p;
        lit+=lamp(fire*flicker,brazier,N,R,polish)*7.5;
        lit+=lamp(moon,vec3(-2.,8.,-6.)-p,N,R,polish)*79.;
        lit+=lamp(water,vec3(0.,-4.9,.2)-p,N,R,polish)*65.;
        lit+=lamp(fire,vec3(sign(p.x)*6.7,2.,5.3)-p,N,R,polish)*2.1;
        vec3 color=base*lit*orm.r;
        color+=finishLobe(N,V,normalize(vec3(-2.6,4.7,2.4)-p),base,orm,metal)*vec3(.43,.58,.73);
        if(metal)color*=.46+.54*orm.b;
        if(metal){
          vec3 sky=moon*(.66+.48*cos(R.x*21.))*smoothstep(-.4,.74,R.y);
          vec3 env=sky+fire*(.04+1.79*exp(-abs(R.y-.33)*9.))+.065;
          float stripe=exp(-abs(R.x+.51)*39.);
          color=color*.56+(base+.019)*(.73*env+stripe*1.19+.71*fresnel);
          color=mix(color,vec3(.04,.22,.21)*lit,smoothstep(.86,1.17,cloud)*.8);
        }
        if(kind==2){
          float shimmer=.94+.09*cos(time*2.7+q.x+q.y);
          color=signal*coat.rgb*(1.15+cloud+fresnel)*shimmer;
        }
        if(kind==3)color=coat.rgb*(2.14+cloud*flicker+.73*fresnel);
        if(kind==4){
          float facet=.27+.82*abs(N.x+.12*N.z);
          float seam=smoothstep(.93,.99,abs(sin(st.x*14.+st.y*2.+4.*cloud)));
          color=coat.rgb*facet*(.48+1.42*seam+cloud*.62)+amethyst*(.56*fresnel+.24*cloud);
          color+=vec3(.48,.53,1.)*pow(abs(dot(R,vec3(.62,-.42,.61))),13.)*2.;
        }
        if(kind==5){
          float veinGlimmer=exp(-abs(cloud-.525)*54.);
          float edge=max(abs(q.x),abs(q.y));
          color+=vec3(.019,.03,.067)*veinGlimmer;
          color+=signal*(.21*exp(-abs(edge-1.6)*6.)+.023*cloud);
          color+=moon*.103*exp(-abs(length(q)-1.21)*7.)*cloud;
          if(ix==int(vein)) color+=amethyst*(.19+.44*veinGlimmer)*(.59+cloud);
          float contact=length(q*vec2(.91,1.));
          color*=1.-filled[ix]*(1.-smoothstep(.72,1.55,contact))*.89;
          color*=.31+.69*smoothstep(.04,.25,1.81-edge);
        }
        if(kind==6){
          color=base*(vec3(.69,.33,.31)+vec3(.53,.69,.78)*max(0.,N.y));
          color+=vec3(.78,.32,.08)*fresnel;
        }
        float mist=1.-exp(-.009*max(0.,dot(p.xz,p.xz)-87.)-.11*max(0.,-p.y-1.));
        color=mix(color,vec3(.006,.017,.041),mist*.88);
        gl_FragColor=vec4(color,1.);
        #ifndef TONE_MAPPING
          if(metal)gl_FragColor.a=1.-.81*(1.-smoothstep(.24,.74,orm.g));
        #endif
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  let pieces = []
  function put(g, x, y, z, c, kind = 1) {
    const count = g.attributes.position.count
    if (!g.index) g.setIndex(Array.from({ length: count }, (_, i) => i))
    const rgb = new T.Color(c)
    const coat = new T.BufferAttribute(new Float32Array(count * 4), 4)
    for (let i = 0; i < count; i++) coat.setXYZW(i, rgb.r, rgb.g, rgb.b, kind)
    g.deleteAttribute('uv')
    g.setAttribute('finish', coat)
    pieces.push(g.translate(x, y, z))
  }
  function finish() {
    const mesh = new T.Mesh(mergeGeometries(pieces), material)
    pieces = []
    return mesh
  }
  function box(x, y, z, w, h, d, c, rotation = 0, k) {
    put(new T.BoxGeometry(w, h, d).rotateY(rotation), x, y, z, c, k)
  }
  function shaft(x, y, z, r, h, c, top = r, k, sides = 10) {
    put(new T.CylinderGeometry(top, r, h, sides), x, y, z, c, k)
  }
  function gem(x, y, z, r, h, c, k) {
    put(new T.OctahedronGeometry(1).scale(r, h, r), x, y, z, c, k)
  }
  function band(x, y, z, r, w, c, k, n = 40) {
    put(new T.TorusGeometry(r, w, 5, n).rotateX(Math.PI / 2), x, y, z, c, k)
  }
  function curve(path, width, c, k, n = 16) {
    put(
      new T.TubeGeometry(new T.CatmullRomCurve3(path.map((v) => new T.Vector3(...v))), n, width, 5),
      0,
      0,
      0,
      c,
      k,
    )
  }
  function tile(y, r, h, cut, c, k, lip = 0.013) {
    const edge = r - cut
    const points = [
      [-edge, r],
      [edge, r],
      [r, edge],
      [r, -edge],
      [edge, -r],
      [-edge, -r],
      [-r, -edge],
      [-r, edge],
    ]
    const shape = new T.Shape(points.map(([x, z]) => new T.Vector2(x, z)))
    const g = new T.ExtrudeGeometry(shape, {
      depth: h - 2 * lip,
      bevelSegments: 1,
      bevelThickness: lip,
      bevelSize: lip,
    })
    put(g.rotateX(-pi / 2), 0, y - h + lip, 0, c, k)
  }
  return { put, finish, box, shaft, gem, band, curve, tile }
}
