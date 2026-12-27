import { mineralSurface, weathering } from './mineral.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { marble } from './hall-art.js'

export const bronze = 0x9e643c,
  gold = 0xe6a45e,
  oak = 0x73402b,
  ebony = 0x381e20,
  slate = 0x586171,
  ink = 0x231429
// Shared finish for the room and the moving sections of the coffer.
// Keep texture coordinates local to the hinge and the lighting in world space.
export function workshop(rand, time, open, status) {
  const field = marble(rand)
  const parcelTint = { value: new T.Color(0x43c5ee) },
    quantity = { value: 0 }
  const material = new T.ShaderMaterial({
    uniforms: {
      time,
      open,
      status,
      field: { value: field },
      finishMap: weathering(field),
      parcelTint,
      quantity,
    },
    vertexShader: `
      attribute vec4 paint;
      varying vec4 coat;
      varying vec3 p,n,local;
      varying vec2 uv0;
      void main(){
        coat=paint;
        local=position;
        uv0=uv;
        p=(modelMatrix*vec4(position,1.)).xyz;
        n=mat3(modelMatrix)*normal;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader: `
      ${mineralSurface}
      varying vec4 coat;
      varying vec3 p,n,local;
      varying vec2 uv0;
      uniform sampler2D field;
      uniform float time,open,status;
      uniform vec3 parcelTint;
      uniform float quantity;
      const vec3 fire=vec3(1.,.34,.066), azure=vec3(.1,.75,1.), amethyst=vec3(.62,.27,1.);
      vec3 light(vec3 tint,vec3 source,vec3 N,vec3 R,float gloss){
        vec3 delta=source-p;
        vec3 L=normalize(delta);
        float diffuse=.16+max(0.,dot(N,L));
        float highlight=pow(max(0.,dot(R,L)),30.)*gloss;
        return tint*(diffuse+highlight)/(.33+dot(delta,delta));
      }
      void main(){
        int kind=int(coat.w+.5);
        bool metal=kind==1, wood=kind==2, glass=kind==3||kind==10;
        vec3 V=normalize(cameraPosition-p);
        vec2 st=abs(n.y)>.68?local.xz:(abs(n.x)>.7?local.zy:local.xy);
        vec2 scale=wood?vec2(.23,1.28):vec2(.45);
        vec4 a=texture2D(field,st*scale);
        vec4 b=texture2D(field,st*scale*3.47);
        float cloud=a.b+.44*b.b-.22;
        vec4 orm=texture2D(finishMap,st*scale);
        vec3 N=stoneNormal(p,n,st,a.rg-.5+.39*(b.rg-.5),metal?.091:glass?.018:.29);
        vec3 R=reflect(-V,N);
        float fresnel=pow(1.-clamp(dot(N,V),0.,1.),3.);
        vec3 base=coat.rgb*(.26+.73*cloud);
        if(wood)base*=.78+.19*sin(st.y*164.+a.b*29.+b.b*5.);
        float gloss=metal?6.:glass?12.:.31;
        float flicker=.97+.025*sin(time*6.)+.012*sin(time*9.1);
        float s=sign(p.x);
        vec3 lit=vec3(.18,.23,.35)*(.76+.43*N.y);
        lit+=light(fire*flicker,vec3(s*1.63,1.55,.14),N,R,gloss)*1.32;
        lit+=light(fire,vec3(s*3.,3.12,-1.47),N,R,gloss)*3.;
        lit+=light(azure,vec3(s*3.55,2.38,4.87),N,R,gloss)*2.7;
        lit+=light(amethyst,vec3(0.,3.66,-3.84),N,R,gloss)*10.;
        lit+=light(azure,vec3(.22,1.78,1.62),N,R,gloss)*(.74+open);
        vec3 color=base*lit*orm.r;
        color+=finishLobe(N,V,normalize(vec3(-2.6,4.7,2.4)-p),base,orm,metal)*vec3(.43,.58,.73);
        if(metal)color*=.46+.54*orm.b;
        if(metal||glass){
          vec3 sky=vec3(.47,.67,1.)*(.44+.48*cos(R.x*23.))*smoothstep(.0,.48,R.y);
          vec3 room=sky+fire*(.074+1.39*exp(-abs(R.y+.17)*14.))+.092;
          float stripe=exp(-abs(R.x+.51)*45.);
          if(metal){
            color=color*.46+(base+.023)*(room+stripe*1.27+fresnel);
            color=mix(color,vec3(.04,.22,.21)*lit,smoothstep(.86,1.17,cloud)*.8);
          }else{
            // Meniscus, coloured liquid and two narrow studio reflections.
            float top=1.-smoothstep(.325,.337,uv0.y);
            float belly=1.-abs(uv0.y-.19)*3.3;
            float rim=exp(-abs(uv0.y-.33)*212.);
            vec3 liquid=kind==10?mix(coat.rgb,parcelTint,.63):coat.rgb;
            color=liquid*(.081+top*(.15+cloud)*belly+.65*rim);
            color+=room*.083+.29*fresnel+.84*stripe+.36*exp(-abs(R.x-.77)*31.);
            color*=.34+.66*smoothstep(.05,.181,uv0.y);
          }
        }
        if(kind==4)color=coat.rgb*(1.28+cloud+open*1.2);
        if(kind==5){
          vec3 tint=status<.5?amethyst:(status<1.5?fire:azure);
          color=tint*(.42+.37*fresnel+step(1.5,status)*(1.36+.44*cos(time*3.)));
        }
        if(kind==8){
          float hot=pow(uv0.y,3.);
          color=base*lit*.25+fire*hot*(.42+.37*flicker);
        }
        if(kind==9){
          float inner=abs(sin(st.x*14.+st.y*2.+4.*cloud));
          float seam=smoothstep(.92,.983,inner);
          float facet=.27+.82*abs(N.x+.12*N.z);
          color=parcelTint*coat.rgb*facet*(.48+1.47*seam+cloud*.62)+parcelTint*(.41*fresnel+.12*cloud);
          color+=vec3(.24,.56,.81)*pow(abs(dot(R,vec3(.62,-.42,.61))),13.)*2.;
        }
        if(kind>=11){
          float selected=step(float(kind-10),quantity);
          color=mix(vec3(.045,.037,.063)*lit,parcelTint*(1.71+fresnel),selected);
        }
        if(kind==6 || kind==7){
          float vein=exp(-abs(.57-cloud)*67.);
          color+=vein*vec3(.032,.036,.082);
          color+=light(fire,vec3(s*1.67,1.46,.12),N,R,6.)*fresnel*.16;
          vec2 hit=p.xy+(p.z+4.4)*R.xy/max(.14,-R.z)-vec2(0.,3.66);
          color+=amethyst*.38*exp(-abs(length(hit)-1.51)*1.8)*cloud;
          if(kind==6){
            vec2 q=vec2(abs(p.x),p.z);
            float shadow=max(q.x-.81,abs(q.y)-.48);
            shadow=min(shadow,length(q-vec2(1.63,.14))-.17);
            shadow=min(shadow,length(q-vec2(1.12,-.2))-.2);
            shadow=min(shadow,length(q-vec2(2.94,.34))-.22);
            color*=.11+.89*smoothstep(-.063,.21,shadow);
          }
        }
        // Occlude the back corners and the narrow gaps inside each shelf.
        if(abs(p.x)>4.295||p.z< -3.69||p.z>6.36){
          float shelf=sin(3.14159*fract((p.y-.641)/.615));
          color*=.48+.38*shelf;
        }
        float d=distance(p,cameraPosition);
        color=mix(color,vec3(.011,.022,.046),1.-exp(-.0038*d*d));
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  let parts = []
  function put(g, x, y, z, c, kind = c === gold || c === bronze ? 1 : c === oak || c === ebony ? 2 : 0) {
    g.translate(x, y, z)
    const n = g.attributes.position.count
    if (!g.index) g.setIndex(Array.from({ length: n }, (_, i) => i))
    const color = new T.Color(c)
    const paint = new T.BufferAttribute(new Float32Array(4 * n), 4)
    for (let i = 0; i < n; i++) paint.setXYZW(i, color.r, color.g, color.b, kind)
    g.setAttribute('paint', paint)
    parts.push(g)
  }
  function finish(dest) {
    const mesh = new T.Mesh(mergeGeometries(parts), material)
    parts = []
    dest.add(mesh)
    return mesh
  }
  function box(x, y, z, w, h, d, c, rotation = 0, kind) {
    put(new T.BoxGeometry(w, h, d).rotateZ(rotation), x, y, z, c, kind)
  }
  function column(x, y, z, r, h, c, top = r, kind, n = 12) {
    put(new T.CylinderGeometry(top, r, h, n), x, y, z, c, kind)
  }
  function ring(x, y, z, r, w, c, flat = false, n = 32, kind) {
    put(new T.TorusGeometry(r, w, 5, n).rotateX(flat ? Math.PI / 2 : 0), x, y, z, c, kind)
  }
  function gem(x, y, z, r, h, c, kind = 4) {
    put(new T.OctahedronGeometry(1).scale(r, h, r), x, y, z, c, kind)
  }
  function vial(x, y, z, h, c, kind = 3) {
    const points = [
      [0, 0],
      [0.188, 0.02],
      [0.237, 0.22],
      [0.226, 0.46],
      [0.104, 0.61],
      [0.076, 0.65],
      [0.076, 0.86],
      [0.1, 0.88],
      [0.1, 0.93],
      [0, 0.93],
    ]
    put(
      new T.LatheGeometry(
        points.map(([r, y]) => new T.Vector2(r * h, y * h)),
        10,
      ),
      x,
      y,
      z,
      c,
      kind,
    )
    column(x, y + h * 0.94, z, h * 0.076, h * 0.124, oak, h * 0.084)
    column(x, y + h * 0.83, z, h * 0.117, h * 0.089, gold)
    column(x, y + h * 0.34, z, h * 0.244, h * 0.076, bronze)
  }
  return { put, finish, box, column, gem, ring, vial, field, parcelTint, quantity }
}
