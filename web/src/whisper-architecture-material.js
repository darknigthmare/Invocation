import { mineralSurface, weathering } from './mineral.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const pi = Math.PI,
  tau = 2 * pi,
  sides = [-1, 1]
export const gold = 0xe6a558,
  bronze = 0x9e5e33,
  iron = 0x50516a,
  oak = 0x662e20,
  walnut = 0x311722
export const stone = 0x474559,
  ink = 0x211423,
  wax = 0xf2bc74,
  flame = 0xff9949,
  sky = 0x71d7ff

// Shared carving and marquetry. Direct illumination of the resident
// belongs to the portrait scene. Only the fixed cabinet is baked here.
export function carvings(root, uniforms) {
  const mat = new T.ShaderMaterial({
    uniforms: { ...uniforms, finishMap: weathering(uniforms.field.value) },
    vertexShader: `
      varying vec3 p,n;
      varying vec4 pigment;
      attribute vec4 finish;
      void main(){
        pigment=finish;
        n=normal; p=position;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      ${mineralSurface}
      varying vec4 pigment;
      varying vec3 p,n;
      uniform sampler2D field,glass;
      uniform float time;
      const vec3 fire=vec3(1.,.31,.054),sky=vec3(.17,.61,1.),violet=vec3(.43,.21,.94);
      vec3 lamp(vec3 tint,vec3 source,vec3 N,vec3 R,float polish){
        vec3 delta=source-p;
        vec3 L=normalize(delta);
        float diffuse=.09+max(0.,dot(N,L));
        float highlight=pow(max(0.,dot(R,L)),42.)*polish;
        return tint*(diffuse+highlight)/(.19+dot(delta,delta));
      }
      void main(){
        int k=int(pigment.a+.5);
        bool metal=k==1,wood=k==2;
        vec2 st=abs(n.y)>.68?p.xz:(abs(n.x)>.7?p.zy:p.xy);
        vec2 grains=wood?vec2(.21,1.71):vec2(.423);
        vec3 a=texture2D(field,st*grains).rgb;
        vec3 b=texture2D(field,st*grains*4.181).rgb;
        vec3 V=normalize(cameraPosition-p);
        vec4 orm=texture2D(finishMap,st*grains);
        vec3 N=stoneNormal(p,n,st,a.rg-.5+.39*(b.rg-.5),metal?.091:k==3?.097:.31);
        vec3 R=reflect(-V,N);
        float fresnel=pow(1.-clamp(dot(N,V),0.,1.),3.);
        float cloud=a.b+.49*b.b-.28;
        vec3 albedo=pigment.rgb*(.25+.75*cloud);
        if(wood) albedo*=.74+.26*sin(st.y*101.+a.b*24.+b.b*4.);
        float s=sign(p.x);
        float flicker=.973+.016*cos(time*7.7)+.018*sin(time*12.21);
        vec3 light=vec3(.14,.164,.291)*(.88+.43*N.y);
        float gloss=metal?9.:wood?1.:.56;
        light+=lamp(fire*flicker,vec3(s*1.72,.451,1.21),N,R,gloss)*1.32;
        light+=lamp(fire*flicker,vec3(s*2.412,1.37,.109),N,R,gloss)*1.74;
        light+=lamp(fire,vec3(s*2.18,2.38,-1.47),N,R,gloss)*1.95;
        light+=lamp(sky,vec3(s*1.14,1.83,-2.16),N,R,gloss)*3.81;
        light+=lamp(violet,vec3(.0,3.54,.18),N,R,gloss)*2.93;
        vec3 color=albedo*light*orm.r;
        color+=finishLobe(N,V,normalize(vec3(-2.6,4.7,2.4)-p),albedo,orm,metal)*vec3(.43,.58,.73);
        if(metal)color*=.46+.54*orm.b;
        if(metal){
          vec3 windowColor=sky*(.54+.43*cos(R.x*23.))*smoothstep(-.4,.74,R.y);
          vec3 env=windowColor+fire*(.065+1.6*exp(-abs(R.y+.17)*14.))+.062;
          float stripe=exp(-abs(R.x+.51)*45.);
          color=color*.43+(albedo+.018)*(.87*env+stripe*1.32+.77*fresnel);
          color=mix(color,vec3(.04,.22,.21)*light,smoothstep(.86,1.17,cloud)*.68);
        }
        if(k==3){
          // Radial rosewood veneers, contrasting holly and ebony and a
          // broken reflection of the stained glass in the varnish.
          float r=length(p.xz);
          float angle=atan(p.x,p.z);
          float radial=angle*28.;
          float birdseye=.76+.21*cos(radial)+.18*sin(r*78.+8.*a.b+5.*b.b);
          float seam=smoothstep(.988,1.,cos(radial*.5));
          color*=birdseye*(1.-seam*.82);
          vec2 landing=p.xy+R.xy*(p.z+2.615)/max(.21,-R.z);
          vec2 uv=(landing-vec2(0.,1.83))/vec2(5.23,3.62)+.5;
          vec3 reflection=texture2D(glass,clamp(uv,.001,.999)).rgb;
          float pane=1.-smoothstep(.42,.52,max(abs(uv.x-.5),abs(uv.y-.5)));
          color+=pane*reflection*(.073+.25*fresnel)*(.3+cloud);
          color+=lamp(fire,vec3(s*1.78,.41,1.21),N,R,4.)*fresnel*.14;
          color*=.26+.74*smoothstep(.24,1.09,r);
          float basin=length(vec2(abs(p.x)-1.75,p.z-1.17));
          float foot=max(abs(abs(p.x)-2.5)-.628,abs(p.z+.163)-.44);
          color*=.22+.78*smoothstep(.0,.3,min(foot,basin-.21));
        }
        if(k==4){
          color=pigment.rgb*(1.71+cloud+1.18*fresnel);
        }
        if(k==5){
          float slash=exp(-abs(R.x+.61)*32.);
          float stripe=exp(-abs(R.x-.77)*23.);
          color=albedo*(.46+.76*N.y)+sky*.284*fresnel+.84*slash+.12*stripe;
          color+=fire*(.075+.482*exp(-abs(R.y+.39)*17.));
        }
        if(k==6)color=albedo*light*.71+fire*.123;
        if(k==7){
          float thread=cos(st.x*154.)*cos(st.y*128.);
          color=albedo*(light+violet*.35)*(.85+.15*thread);
        }
        // Occlude the recessed shelving and the floor behind the curtains.
        if(abs(p.x)>2.49 && p.z<-.83){
          float interval=sin(3.14159*fract((p.y-.71)/.493));
          color*=.39+.61*interval;
        }
        if(p.y<.03&&k!=4)color*=.27+.73*smoothstep(-1.27,.13,p.z);
        color=mix(color,vec3(.009,.015,.037),1.-exp(-.0021*dot(cameraPosition-p,cameraPosition-p)));
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  let pieces = []
  function put(
    g,
    x,
    y,
    z,
    c,
    kind = c === bronze || c === gold || c === iron ? 1 : c === oak || c === walnut ? 2 : 0,
  ) {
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
    root.add(Object.assign(new T.Mesh(mergeGeometries(pieces), mat), { castShadow: true }))
    pieces = []
  }
  function box(x, y, z, w, h, d, c, a = 0, k) {
    put(new T.BoxGeometry(w, h, d).rotateY(a), x, y, z, c, k)
  }
  function column(x, y, z, r, h, c, top = r, k, sides = 12) {
    put(new T.CylinderGeometry(top, r, h, sides), x, y, z, c, k)
  }
  function gem(x, y, z, r, h, c, k) {
    put(new T.OctahedronGeometry(1).scale(r, h, r), x, y, z, c, k)
  }
  function ring(x, y, z, r, w, c, flat = false, k, n = 40) {
    put(new T.TorusGeometry(r, w, 5, n).rotateX(flat ? pi / 2 : 0), x, y, z, c, k)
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
  return { put, finish, box, column, gem, ring, curve }
}
