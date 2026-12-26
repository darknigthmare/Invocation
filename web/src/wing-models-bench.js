import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

export const tau = Math.PI * 2
export const gold = 0xffc15d,
  bronze = 0xac5b2b,
  ivory = 0xffe6ae,
  iron = 0x45506b
export const stone = 1,
  lacquer = 2,
  lamp = 3,
  crystal = 4,
  leaf = 5,
  glass = 6,
  wood = 7,
  petal = 8,
  elixir = 9,
  tile = 10

// The miniatures use the same two soft boxes as the board, plus the
// reflection of the workshop windows in the cut glass and chased metal.
// Colour and surface type are per vertex, so the pieces of each rigid
// assembly can share one draw call.
function material(uniforms, transparent) {
  return new T.ShaderMaterial({
    uniforms,
    side: transparent ? T.FrontSide : T.DoubleSide,
    transparent,
    depthWrite: !transparent,
    vertexShader: `
      attribute vec4 finish;
      varying vec4 pigment;
      varying vec3 p,n,view;
      varying vec2 st;
      void main(){
        pigment=finish;
        p=position;
        st=uv;
        n=normalize(mat3(modelMatrix)*normal);
        vec4 world=modelMatrix*vec4(position,1.);
        view=cameraPosition-world.xyz;
        gl_Position=projectionMatrix*viewMatrix*world;
      }`,
    fragmentShader: `
      varying vec4 pigment;
      varying vec3 p,n,view;
      varying vec2 st;
      uniform float time, power;
      uniform int room;
      float grain(vec2 v){
        vec3 a=fract(v.xyx*vec3(.1031,.103,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      vec3 studio(vec3 r) {
        float key=pow(max(0.,dot(r,vec3(-.53,.662,.53))),19.);
        float rim=pow(max(0.,dot(r,vec3(.371,.557,-.742))),24.);
        float window=exp(-abs(r.x-.34*r.y-.29)*12.)*smoothstep(.02,.57,r.y);
        float candles=(.6+.4*cos(16.*r.x))*exp(-abs(r.y+.14)*8.);
        return vec3(1.,.7,.39)*(4.7*key+1.12*candles)
          +vec3(.39,.73,1.)*(1.9*rim+1.51*window+.17*max(0.,r.y));
      }
      // Broad contact shadows on the miniature shelves, stair landing
      // and soil. They move with their model when the player swaps rooms.
      float shade(){
        float ambient=.64+.36*smoothstep(.04,1.52,p.y);
        vec2 q=vec2(abs(p.x),p.z);
        if(room==0) {
          ambient*=1.-.44*exp(-abs(q.x-.97)*4.)*exp(-abs(q.y+.31)*3.)*(1.-smoothstep(.24,.89,p.y));
          ambient*=1.-.59*exp(-abs(p.z-.23)*7.)*(1.-smoothstep(.07,.32,p.y));
        }else if(room==1) {
          float wall=1.-smoothstep(-.82,-.38,p.z);
          float notch=fract((p.y+.02)/.427);
          ambient*=1.-wall*(.35+.56*smoothstep(.47,1.,notch));
          ambient*=1.-.5*exp(-5.*abs(length(q)-.42))*(1.-smoothstep(.36,.85,p.y));
          ambient*=1.-.69*exp(-7.*abs(q.y-.63))*smoothstep(.1,.4,p.y)*(1.-smoothstep(.5,.71,p.y));
        }else {
          ambient*=.68+.32*smoothstep(.26,1.19,length(p.xz));
        }
        return ambient;
      }
      void main(){
        int k=int(pigment.a+.5);
        vec3 N=normalize(n)*(gl_FrontFacing?1.:-1.);
        vec3 V=normalize(view), R=reflect(-V,N);
        float fresnel=pow(1.-clamp(dot(N,V),0.,1.),3.);
        vec3 sky=studio(R);
        vec3 warm=vec3(1.,.75,.54)*max(0.,dot(N,vec3(-.53,.662,.53)));
        vec3 cool=vec3(.31,.82,1.)*max(0.,dot(N,vec3(.371,.557,-.742)));
        vec3 light=vec3(.165,.17,.28)+warm+.55*cool+.091*N.y;
        vec3 paint=pigment.rgb;
        float dust=grain(floor((p.xz+p.y*vec2(.51,-.47))*328.));
        float cloud=.43*sin(p.x*11.+7.*p.z+sin(28.*p.y))+.33*cos(17.*p.y-p.x*19.)+.24*sin(49.*p.z-22.*p.x);
        float shimmer=.95+.05*sin(2.2*time+p.y*6.+4.*p.x);
        vec3 color=paint*light;
        float alpha=1.;
        float ambient=shade();
        if(k==0){
          color=paint*(.41*light+sky*1.06)*(.78+.18*dust+.27*cloud);
          color+=.065*sky+.235*fresnel;
          color=mix(color,vec3(.018,.089,.115),.68*smoothstep(.61,.91,cloud));
          color+=.31*vec3(1.,.51,.18)*exp(-abs(R.x+.62)*59.);
        }else if(k==1){
          float lode=sin(21.*p.x-18.*p.y+5.*p.z+1.72*cos(29.*p.z+p.y*3.));
          color*=.81+.26*dust+.24*smoothstep(.88,.96,lode);
          color+=.023*sky;
        }else if(k==2 || k==10){
          color*=.67+.12*cloud+.23*dust;
          color+=sky*.088+.088*fresnel;
          if(k==10){
            float courses=mod(st.x*16.,1.);
            color*=.63+.37*smoothstep(.0,.11,courses);
            color+=vec3(.08,.14,.21)*smoothstep(.94,1.,courses);
            color*=.58+.42*st.y;
          }
        }else if(k==3){
          color=paint*(.088+.07*light+power*shimmer*2.7)+sky*.062;
        }else if(k==4){
          float caustic=.5+.5*cos(R.y*11.+R.x*17.+time*.35);
          color=paint*(.17+light*.23+power*(.19+.57*caustic)+1.62*fresnel);
          color+=.134*sky+.054*fresnel;
        }else if(k==5 || k==8){
          float x=abs(st.x-.5)*2.;
          float v=st.y;
          float vein=exp(-x*31.)+.28*pow(.5+.5*cos(64.*(v-.21*x)),6.);
          color*=.56+.62*v+.65*vein;
          if(k==5){
            color+=sky*.043+paint*(.09+.36*fresnel);
          }else{
            float cut=abs(sin(st.x*14.+st.y*2.));
            color=paint*(.29+light*.42+power*(.19+.33*cut)+.82*vein);
            float fleck=smoothstep(.88,.96,sin(x*53.+v*15.))*smoothstep(.83,.96,cos(v*61.-x*25.));
            color+=vec3(.69,.13,.025)*fleck*power*(1.-v);
            color+=vec3(.82,.31,.52)*(pow(x,4.)+1.37*fresnel)+sky*.125;
            color*=.6+.75*smoothstep(.2,.81,v);
            color+=vec3(.3,.05,.6)*pow(1.-v,2.);
          }
        }else if(k==6){
          float streak=exp(-abs(R.x+.4*R.z-.31)*48.);
          color=paint*.31+sky*.31+vec3(.42,.85,1.)*(.52*fresnel+.84*streak);
          alpha=min(.68,.077+.56*fresnel+.33*streak+.029*sky.b);
        }else if(k==9){
          float fill=.575+.032*sin(4.*R.x+time*1.6)+.036*sin(5.*R.z+time);
          float meniscus=exp(-abs(st.y-fill)*93.);
          float flame=.55+.45*cos(32.*st.y+3.*R.x-3.*time);
          vec3 potion=paint*(.26+power*(.52+1.56*flame)+.73*fresnel);
          color=mix(potion,paint*.137,smoothstep(fill-.007,fill+.007,st.y));
          color+=sky*.211+fresnel*.14+vec3(1.,.41,.03)*meniscus*(.37+power*1.59);
          vec2 bubbles=vec2(33.*st.x,8.*st.y-time*.55);
          vec2 cell=floor(bubbles);
          float rad=length(fract(bubbles)-.5);
          float gas=exp(-abs(rad-.17)*29.)*smoothstep(.59,.89,grain(cell));
          color+=power*gas*vec3(1.,.72,.38)*(1.-smoothstep(fill-.052,fill,st.y));
        }else{
          float pore=sin(127.*p.y+5.*cos(p.z*11.+p.x*6.)+1.34*dust);
          color*=.84+.16*pore;
          color+=.048*sky;
        }
        if(k!=3 && k!=6)color*=ambient*(.87+.13*power);
        gl_FragColor=vec4(color,alpha);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}

export function bench(id) {
  const group = new T.Group()
  const uniforms = {
    room: { value: ['gate', 'store', 'dome'].indexOf(id) },
    time: { value: 0 },
    power: { value: 1 },
  }
  const opaque = material(uniforms, false)
  const clear = material(uniforms, true)
  let parts = []
  function add(g, color, kind = 0) {
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
    const rgb = new T.Color(color)
    const coat = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)
    for (let i = 0; i < coat.count; ++i) coat.setXYZW(i, rgb.r, rgb.g, rgb.b, kind)
    g.setAttribute('finish', coat)
    parts.push(g)
    return g
  }
  function finish(parent = group, transparent = false) {
    const mesh = new T.Mesh(mergeGeometries(parts), transparent ? clear : opaque)
    parts = []
    parent.add(mesh)
    return mesh
  }
  function box(x, y, z, w, h, d, color, kind, angle = 0) {
    return add(new T.BoxGeometry(w, h, d).rotateY(angle).translate(x, y, z), color, kind)
  }
  function lathe(x, y, z, profile, color, kind, sides = 16) {
    return add(
      new T.LatheGeometry(
        profile.map(([r, h]) => new T.Vector2(r, h)),
        sides,
      ).translate(x, y, z),
      color,
      kind,
    )
  }
  function pillar(x, y, z, r, h, color, kind, top = r, n = 12) {
    return add(new T.CylinderGeometry(top, r, h, n).rotateY(Math.PI / n).translate(x, y, z), color, kind)
  }
  function ring(x, y, z, r, width, color, kind, tilt = Math.PI / 2, n = 32) {
    return add(new T.TorusGeometry(r, width, 5, n).rotateX(tilt).translate(x, y, z), color, kind)
  }
  function gem(x, y, z, w, h, color, kind = crystal, d = w) {
    return add(new T.OctahedronGeometry().scale(w, h, d).translate(x, y, z), color, kind)
  }
  function rib(path, r, color, kind, divisions = 12) {
    const curve = new T.CatmullRomCurve3(path.map((q) => new T.Vector3(...q)))
    return add(new T.TubeGeometry(curve, divisions, r, 5), color, kind)
  }
  function surface(cols, rows, position, color, kind) {
    const g = new T.PlaneGeometry(1, 1, cols, rows)
    const { uv, position: pos } = g.attributes
    for (let i = 0; i < pos.count; i++) pos.setXYZ(i, ...position(uv.getX(i), uv.getY(i)))
    g.computeVertexNormals()
    return add(g, color, kind)
  }
  function dispose() {
    group.removeFromParent()
    group.traverse((object) => object.geometry?.dispose())
    opaque.dispose()
    clear.dispose()
    group.clear()
  }
  return { group, uniforms, add, finish, box, lathe, pillar, ring, gem, rib, surface, dispose }
}
