import { mineralSurface } from './mineral.js'
import { mirrorSurface } from './planar.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Blend spill between neighbouring cells. Only the metal trim and glass
// are sharply bounded. This keeps the haze continuous during a breach.
const reflectedLight = `
  vec3 spill(float x){
    float cell=x/4.5+1.;
    vec3 left=mix(light[0],light[1],smoothstep(.4,.6,cell));
    return mix(left,light[2],smoothstep(1.4,1.6,cell));
  }
`

// One continuous stone field between the courses of the vault. Each
// threshold receives light from its own seal, including its reflection.
export function foundry(root, uniforms) {
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute vec4 finish;
      varying vec4 pigment;
      varying vec3 p,n;
      void main(){
        p=position; n=normal; pigment=finish;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      ${mineralSurface}
      varying vec4 pigment;
      varying vec3 p,n;
      uniform sampler2D stone;
      uniform vec3 light[3];
      uniform float time;
      uniform vec3 occupied;
      ${mirrorSurface}
      ${reflectedLight}
      const vec3 fire=vec3(1.,.317,.059), sky=vec3(.135,.475,.88);
      vec3 lamp(vec3 tint,vec3 delta,vec3 N,vec3 R,float polish){
        vec3 L=normalize(delta);
        float diffuse=.09+max(0.,dot(N,L));
        float highlight=pow(max(0.,dot(R,L)),39.)*polish;
        return tint*(diffuse+highlight)/(.26+dot(delta,delta));
      }
      void main(){
        int kind=int(pigment.a+.5);
        float bay=clamp(floor(p.x/4.5+.5),-1.,1.);
        vec3 seal=kind==3?light[int(bay)+1]:spill(p.x);
        vec3 q=p-vec3(4.5*bay,0.,0.);
        float side=sign(q.x);
        vec3 V=normalize(cameraPosition-p);
        vec2 st=abs(n.y)>.68?p.xz:(abs(n.x)>.7?p.zy:p.xy);
        vec3 a=texture2D(stone,st*.35).rgb;
        vec3 b=texture2D(stone,st*1.93).rgb;
        float cloud=a.b+.55*b.b-.31;
        bool metal=kind==1;
        vec4 orm=texture2D(finishMap,st*.35);
        vec3 N=stoneNormal(p,n,st,a.rg-.5+.39*(b.rg-.5),metal?.091:kind==2?.16:.36);
        vec3 R=reflect(-V,N);
        float fresnel=pow(1.-clamp(dot(N,V),0.,1.),3.);
        vec3 base=pigment.rgb*(.25+.75*cloud);
        float polish=metal?7.2:.49;
        float flicker=.978+.019*sin(time*6.)+.015*sin(time*9.1);
        vec3 lit=vec3(.134,.174,.26)*(.76+.43*N.y);
        lit+=lamp(fire*flicker,vec3(side*2.25,2.18,1.31)-q,N,R,polish)*2.3;
        lit+=lamp(fire,vec3(side*1.17,.54,1.77)-q,N,R,polish)*.58;
        lit+=lamp(sky,vec3(0.,6.38,-2.62)-q,N,R,polish)*17.;
        lit+=lamp(seal,vec3(.0,3.54,.18)-q,N,R,polish)*2.93;
        lit+=lamp(seal,vec3(side*1.53,.39,.45)-q,N,R,polish)*1.17;
        vec3 color=base*lit*orm.r;
        color+=finishLobe(N,V,normalize(vec3(-2.6,4.7,2.4)-p),base,orm,metal)*vec3(.43,.58,.73);
        if(metal)color*=.46+.54*orm.b;
        if(metal){
          vec3 arch=sky*(.68+.46*cos(R.x*23.))*smoothstep(-.1,.36,R.y);
          vec3 env=arch+fire*(.058+1.6*exp(-abs(R.y+.17)*14.))+.062;
          float stripe=exp(-abs(R.x+.51)*45.);
          color=color*.36+(base+.015)*(.72*env+stripe*1.25+.68*fresnel);
          color=mix(color,vec3(.04,.22,.21)*lit,smoothstep(.86,1.17,cloud)*.8);
        }
        if(kind==2){
          // Project the two flanking braziers and the seal behind them
          // onto the damp pavement without rendering a second scene.
          vec2 slope=R.xy/max(.14,-R.z);
          vec2 hit=p.xy+(p.z-1.31)*slope;
          float col=clamp(floor(hit.x/4.5),-2.,1.)*4.5+2.25;
          float flame=exp(-length((hit-vec2(col,2.18))*vec2(4.8,2.1)));
          float fringe=exp(-abs(hit.x-col)*5.);
          vec2 wall=p.xy+(p.z+1.71)*slope;
          float id=clamp(floor(wall.x/4.5+.5),-1.,1.);
          float rim=length(wall-vec2(id*4.5,1.91));
          float wet=.26+.74*smoothstep(.28,.88,cloud);
          color+=wet*(fire*(flame*1.63+fringe*.105)+spill(wall.x)*(.039+.29*exp(-abs(rim-1.42)*6.)));
          if(n.y>.9) color=specularPlane(color,p,N.xz*.047,2.2-wet*1.6,wet*(.21+.53*fresnel));
          float pedestal=length(vec2(abs(q.x)-2.25,q.z-.54));
          float aisle=abs(q.x)-1.96;
          color*=.16+.84*smoothstep(.22,.72,pedestal);
          color*=.31+.69*smoothstep(-1.29,.19,p.z-.6*aisle);
          color*=.17+.83*smoothstep(1.95,2.45,length(q.xz));
          // Chased brass lozenges between the two rails of the aisle.
          vec2 inlay=abs(vec2(mod(p.x+.563,1.126)-.563,abs(p.z-3.86)-.843));
          float diamond=abs(inlay.x*.65+inlay.y-.102);
          float seam=abs(inlay.x+inlay.y-.047);
          float fillet=max(inlay.y,max(.156-inlay.x,inlay.x-.498));
          float line=min(diamond,min(seam,fillet));
          color+=fire*(.075+.27*cloud)*(1.-smoothstep(.002,.014,line));
        }
        if(kind==3)color=seal*pigment.rgb*(1.12+cloud+fresnel);
        if(kind==4)color=pigment.rgb*(2.91+cloud*flicker);
        if(kind==5){
          float r=length(q.xy-vec2(0.,1.91));
          color=base*lit+seal*(.011+.26*exp(-abs(r-1.37)*3.1))*(.39+.65*cloud);
          color*=.38+.62*smoothstep(.13,1.52,r);
        }
        if(kind==6){
          float r=length(q.xz);
          color+=seal*.19*exp(-abs(r-1.59)*4.)*cloud;
          float contact=length(q.xz*vec2(1.,1.4));
          color*=1.-occupied[int(bay)+1]*(1.-smoothstep(.19,1.18,contact))*.86;
          color*=.31+.69*smoothstep(.0,.44,2.067-r);
        }
        if(kind==0 || kind==2 || kind==6){
          float vein=exp(-abs(.57-cloud)*67.);
          color+=vein*vec3(.014,.019,.036);
          color*=.62+.38*smoothstep(.0,.32,abs(abs(q.x)-2.25));
        }
        if(kind!=3&&kind!=4){
          // Floor and shutter recesses receive less skylight.
          float horizon=.52+.48*smoothstep(.07,.65,p.y);
          float alcove=.36+.64*smoothstep(-2.78,-1.31,p.z);
          color*=mix(.45,1.,smoothstep(-2.3,.57,p.z));
          if(kind!=2&&kind!=6)color*=horizon;
          color*=alcove;
        }
        float d=distance(p,cameraPosition);
        color=mix(color,vec3(.008,.021,.041),1.-exp(-.0021*d*d));
        gl_FragColor=vec4(color,1.);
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
    root.add(Object.assign(new T.Mesh(mergeGeometries(pieces), material), { castShadow: true }))
    pieces = []
  }
  function box(x, y, z, w, h, d, c, rotation = 0, k) {
    put(new T.BoxGeometry(w, h, d).rotateZ(rotation), x, y, z, c, k)
  }
  function shaft(x, y, z, r, h, c, top = r, k, sides = 12) {
    put(new T.CylinderGeometry(top, r, h, sides), x, y, z, c, k)
  }
  function gem(x, y, z, r, h, c, k) {
    put(new T.OctahedronGeometry(1).scale(r, h, r), x, y, z, c, k)
  }
  function band(x, y, z, r, w, c, flat = false, k, n = 40) {
    put(new T.TorusGeometry(r, w, 5, n).rotateX(flat ? Math.PI / 2 : 0), x, y, z, c, k)
  }
  function curve(path, width, c, k, n = 16) {
    put(
      new T.TubeGeometry(new T.CatmullRomCurve3(path.map((v) => new T.Vector3(...v))), n, width, 6),
      0,
      0,
      0,
      c,
      k,
    )
  }
  return { put, finish, box, shaft, gem, band, curve }
}

// Blown glass. Keep the centre optically clear and move the specular
// reflections with the eye, staying well away from a resident's face.
export function panes(root, uniforms) {
  const film = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    side: T.DoubleSide,
    vertexShader: `
      varying vec3 p,n;
      varying vec2 st;
      void main(){
        p=(modelMatrix*vec4(position,1.)).xyz;
        n=normal; st=uv;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }
    `,
    fragmentShader: `
      varying vec3 p,n;
      varying vec2 st;
      uniform sampler2D stone;
      uniform vec3 light[3],activePane,impulse,ripple;
      void main(){
        int id=int(clamp(floor(p.x/4.5+1.5),0.,2.));
        if(activePane[id]<.5)discard;
        vec3 V=normalize(cameraPosition-p);
        float cloud=texture2D(stone,p.xy*vec2(.73,.19)).b;
        vec3 R=reflect(-V,normalize(n));
        float x=abs(st.x-.5)*2.;
        float edge=max(x,1.-st.y);
        float glint=abs(R.x+.18*R.y+.017*cloud);
        float gleam=exp(-abs(glint-.82)*43.)+.47*exp(-abs(glint-.75)*98.);
        float film=(.018*cloud+.11*gleam)*(.09+smoothstep(.18,.79,x));
        float halo=exp(-abs(x-.941)*75.)+.6*exp(-abs(x-.91)*113.);
        vec3 color=vec3(.64,.82,1.)*film+light[id]*(.143*pow(edge,12.)+.055*pow(x,3.)*cloud+.053*halo);
        color*=.46+.54*smoothstep(.012,.28,st.y);

        // A pair of engraved watchful eyes and suspended diamonds.
        // Etch in metres so the ornament stays circular on the arch.
        vec2 local=vec2((x-.831)*1.98,p.y-1.561);
        vec2 q=abs(local);
        float iris=abs(length(q)-.061);
        float lid=abs(length(vec2(q.x,q.y+.103))-.183);
        float diamond=abs(q.x+.397*q.y-.188);
        float cusp=abs(q.x+.56*abs(q.y-.472)-.043);
        float ridge=max(q.x,max(.556-q.y,q.y-.887));
        float facet=abs(q.x+.411*abs(q.y-.91)-.036);
        float line=min(min(iris,lid),min(min(diamond,cusp),min(ridge,facet)));
        float aa=max(.008,.66*fwidth(line));
        float ink=(1.-smoothstep(.002,.005+aa,line))*.008/aa;
        float pupil=1.-smoothstep(.018,.029,q.x+.5*q.y);
        vec3 alloy=mix(light[id],vec3(1.,.58,.26),.45);
        color+=alloy*(.32*ink+.69*pupil);
        // Elastic fronts on the curved pane. A knuckle on the outside
        // launches tighter amber ripples. Voices illuminate it from within.
        float t=ripple[id];
        if(t<1.6 && impulse[id]>.5){
          float tap=step(1.5,impulse[id]);
          float r=length(vec2(x*2.15,p.y-1.42-.23*tap));
          float d=r-t*(1.71+tap*.62);
          float k=exp(-19.*abs(d))+.49*exp(-23.*abs(d+.24))+.24*exp(-27.*abs(d+.43));
          float fade=(1.-smoothstep(.41,1.58,t))*smoothstep(0.,.12,t);
          color+=mix(vec3(.26,1.29,1.08),vec3(1.69,.776,.27),tap)*fade*k*(.19+.44*cloud);
        }
        gl_FragColor=vec4(color,activePane[id]);
      }
    `,
  })
  film.forceSinglePass = true
  const shape = new T.PlaneGeometry(3.96, 4.2, 48, 3)
  const pos = shape.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) / 1.98
    const v = shape.attributes.uv.getY(i)
    pos.setY(i, 0.2 + v * (1.93 + 2.155 * Math.sqrt(Math.max(0, 1 - u * u))))
    pos.setZ(i, 0.65 + 1.17 * (1 - u * u))
  }
  shape.computeVertexNormals()
  for (const x of [-4.5, 0, 4.5]) {
    const pane = new T.Mesh(shape, film)
    pane.position.x = x
    root.add(pane)
  }
}

// Narrow beams spill between the pipes of the organ. The foot of each
// beam and its low mist sit behind the subjects, preserving their faces.
export function addShafts(root, uniforms) {
  const sections = []
  function ribbon(x, y, z, w, h, skew, shade) {
    const g = new T.PlaneGeometry(w, h)
    const p = g.attributes.position
    for (let i = 0; i < 4; i++) {
      const top = p.getY(i) > 0
      p.setX(i, p.getX(i) * (top ? 0.58 : 1) + skew * (top ? 0.5 : -0.5))
      p.setZ(i, top ? -1.3 : 0)
    }
    const tone = new Float32Array(4).fill(shade)
    g.setAttribute('tone', new T.BufferAttribute(tone, 1))
    sections.push(g.translate(x, y, z))
  }
  for (const x of [-4.5, 0, 4.5]) {
    for (const s of [-1, 1]) {
      ribbon(x + s * 1.23, 3.588, -0.832, 0.79, 7.23, -s * 0.83, 0.143)
      ribbon(x + s * 1.531, 3.588, -0.832, 0.19, 7.23, -s * 0.83, 0.096)
      ribbon(x + s * 1.004, 3.588, -0.832, 0.119, 7.23, -s * 0.83, 0.17)
      ribbon(x + s * 1.471, 0.37, 0.09, 2.834, 0.922, 0, -0.331)
      ribbon(x + s * 1.216, 0.28, 1.53, 3.13, 0.37, 0, -0.087)
    }
  }
  const mesh = new T.Mesh(
    mergeGeometries(sections),
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
      varying vec3 p,st;
      attribute float tone;
      void main(){
        p=position;
        st=vec3(uv,tone);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
      fragmentShader: `
      varying vec3 p,st;
      uniform sampler2D stone;
      uniform float time;
      uniform vec3 light[3];
      ${reflectedLight}
      void main(){
        float haze=texture2D(stone,p.xy*vec2(.17,.33)+p.z*.13+vec2(time*.013,0.)).b;
        float density=sin(3.14159*st.x)*sin(3.14159*st.y)*abs(st.z)*haze;
        vec3 ice=vec3(.18,.54,1.);
        gl_FragColor=vec4(st.z<0.?mix(ice,spill(p.x),.68):ice,density);
      }
    `,
    }),
  )
  root.add(mesh)
}
