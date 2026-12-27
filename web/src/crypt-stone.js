import { mineralSurface, weathering } from './mineral.js'
import { mirrorSurface, underwater, registerPlane } from './planar.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { marble } from './hall-art.js'

// Store irradiance on static stonework so dozens of lamps cost no extra
// draw calls. The water and polished central causeway share their lights.
export function stonework(root, rand, time, power) {
  const lamps = [],
    cells = new Map()
  function light(x, y, z, color, energy, reach) {
    lamps.push({ x, y, z, tint: new T.Color(color).multiplyScalar(energy), radius: reach * reach })
  }
  function put(g, x, y, z, color, finish = 0, strength = 1) {
    const tint = new T.Color(color).multiplyScalar(strength)
    g.translate(x, y, z)
    const p = g.attributes.position
    if (!g.index) g.setIndex(Array.from({ length: p.count }, (_, i) => i))
    const paint = new T.BufferAttribute(new Float32Array(p.count * 4), 4)
    for (let i = 0; i < p.count; i++) paint.setXYZW(i, tint.r, tint.g, tint.b, finish)
    g.setAttribute('paint', paint)
    const key = [Math.floor(x / 4), Math.floor(z / 5)].join(',')
    if (!cells.has(key)) cells.set(key, [])
    cells.get(key).push(g)
  }
  function bake(list) {
    const g = mergeGeometries(list)
    const { position, normal } = g.attributes
    const light = new T.BufferAttribute(new Float32Array(position.count * 3), 3)
    const p = new T.Vector3(),
      n = new T.Vector3()
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i)
      n.fromBufferAttribute(normal, i)
      const sky = 0.42 + 0.17 * n.y - 0.08 * n.z
      let r = 0.17 * sky,
        g = 0.48 * sky,
        b = 0.69 * sky
      for (const l of lamps) {
        const x = l.x - p.x,
          y = l.y - p.y,
          z = l.z - p.z
        const d = x * x + y * y + z * z
        if (d > l.radius) continue
        const cosine = Math.max(0, (x * n.x + y * n.y + z * n.z) / Math.sqrt(d + 0.001))
        const f = ((0.14 + cosine) * (1 - d / l.radius) ** 2) / (d + 0.26)
        r += l.tint.r * f
        g += l.tint.g * f
        b += l.tint.b * f
      }
      light.setXYZ(i, r, g, b)
    }
    g.setAttribute('light', light)
    return g
  }
  function finish() {
    const field = marble(rand)
    const material = new T.ShaderMaterial({
      uniforms: {
        ...registerPlane(root, -0.13),
        time,
        power,
        stone: { value: field },
        finishMap: weathering(field),
      },
      vertexShader: `
        attribute vec4 paint;
        attribute vec3 light;
        varying vec4 coating;
        varying vec3 p,n,lit;
        varying vec2 st;
        void main(){
          p=position; n=normal; lit=light;
          st=uv; coating=paint;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec4 coating;
        varying vec3 p,n,lit;
        varying vec2 st;
        uniform sampler2D stone;
        ${mirrorSurface}
        ${underwater}
        ${mineralSurface}
        uniform float time,power;
        float glint(vec3 lamp,vec3 ray,float focus) {
          vec3 d=lamp-p;
          return pow(max(0.,dot(normalize(d),ray)),focus)/(1.+.037*dot(d,d));
        }
        void main(){
          vec3 view=normalize(cameraPosition-p);
          vec3 normal=normalize(n);
          int kind=int(coating.w+.5);
          bool gilt=kind==1, brick=kind==2, water=kind==3;
          vec2 uv=abs(n.y)>.62?p.xz:(abs(n.x)>.67?p.zy:p.xy);
          vec2 drift=water ? time*vec2(.034,.009):vec2(0.);
          vec4 pattern=texture2D(stone,uv*.47+drift);
          vec4 fine=texture2D(stone,uv*1.72-drift+pattern.b*.022);
          float grain=pattern.b+.57*(fine.b-.58);
          vec2 border=.5-abs(st-.5);
          float seam=brick?min(border.x,border.y):1.;
          float chipped=smoothstep(.002,.026+.025*grain,seam);
          vec4 orm=texture2D(finishMap,uv*.47);
          vec2 pores=pattern.rg-.5+.37*(fine.rg-.5);
          vec3 rough=vec3(pores.x,0.,pores.y);
          vec3 swell=ripples(p.xz+vec2(.47,.37)*p.y,time);
          if(water)rough=vec3(swell.x*.13,0.,swell.y*.11)+rough*.05;
          normal=stoneNormal(p,normal,uv,pores,gilt?.103:brick?.31:.38);
          if(water)normal=normalize(n+rough*.54);
          vec3 ray=reflect(-view,normal);
          float edge=pow(1.-clamp(dot(view,normal),0.,1.),4.);
          vec3 ice=vec3(.067,.88,.87);
          vec3 amber=vec3(1.,.345,.072);
          float beat=.95+.03*cos(7.*time+p.x)+.02*sin(11.*time+p.z);
          vec3 color=coating.rgb*(.25+.94*grain);
          vec3 irradiance=lit*vec3(.83*beat,.74,.84);
          irradiance+=ice*power*3./(2.+dot(p,p));
          vec3 finalColor=color*irradiance;
          float s=sign(p.x);
          float warm=glint(vec3(s*2.88,1.26,1.25),ray,20.)+glint(vec3(s*2.88,1.26,-2.64),ray,20.)
                    +glint(vec3(s*2.88,1.26,5.75),ray,20.);
          vec3 spec=amber*warm+ice*glint(vec3(0.,2.8,-4.65),ray,14.)*1.61;
          if(gilt){
            float ribs=.32+.68*smoothstep(.4,.96,cos(ray.x*16.));
            vec3 hall=vec3(.41,.84,1.)*ribs*smoothstep(.12,.43,ray.y)
                    +amber*(.23+1.8*exp(-abs(ray.y+.14)*16.));
            finalColor=finalColor*.55+(color+.054)*(hall+spec*2.2)+edge*.16;
          }else if(kind==4){
            finalColor=coating.rgb*(1.13+.56*power)*beat;
          }else{
            finalColor+=spec*(.16+edge)*grain;
          }
          if(water || (brick && p.y<.012 && n.y>.8)){
            // Three distorted bands of light reflected from the apse.
            vec2 hit=p.xy+(p.z+4.62)*ray.xy/max(.08,-ray.z)-vec2(0.,2.78);
            float r=length(hit);
            float rings=exp(-abs(r-2.27)*7.)+exp(-abs(r-1.76)*6.)+exp(-abs(r-1.24)*5.);
            finalColor+=ice*(.18+.26*power)*rings*(.39+edge)*grain;
            float votives=glint(vec3(s*1.78,.44,1.64),ray,32.)+glint(vec3(s*1.78,.42,-1.46),ray,32.);
            finalColor+=amber*votives*grain*.37;
            finalColor*=.55+.45*smoothstep(1.81,2.23,length(p.xz));
            if(water) {
              float ripple=abs(sin(grain*13.+p.z*1.1));
              finalColor+=ice*(.016+.074*edge+.065*(1.-ripple))+spec*grain*.75;
              finalColor+=ice*glint(vec3(4.2*s,2.52,1.95),ray,8.)*.35;
              float fresnel=.14+.85*pow(1.-clamp(dot(view,normal),.0,1.),3.);
              vec3 bottom=finalColor*.42+vec3(.004,.035,.042)+ice*swell.z*.138;
              finalColor=specularPlane(bottom,p,normal.xz*vec2(.084,.15),.62,.23+fresnel);
              float shore=abs(abs(p.x)-2.778);
              float pier=abs(length(vec2(abs(p.x)-4.47,mod(p.z+2.21,4.06)-2.03))-.58);
              float lace=exp(-17.*min(shore,pier));
              finalColor+=ice*lace*(.06+.33*grain+.27*swell.z);
              finalColor+=vec3(.18,.46,.58)*pow(max(.0,ray.y),4.)*.14;
            }
          }
          if(!water && kind<3){
            finalColor*=orm.r;
            finalColor+=finishLobe(normal,view,normalize(vec3(s*2.88,1.26,1.25)-p),color,orm,gilt)*amber*.58;
            finalColor+=finishLobe(normal,view,normalize(vec3(0.,3.2,-4.65)-p),color,orm,gilt)*ice*.61;
            if(gilt)finalColor=mix(vec3(.034,.12,.128),finalColor,.35+.65*orm.b);
          }
          if(!water && abs(p.x)>2.58 && p.y<1.6){
            float wet=exp(-2.3*max(0.,p.y+.13));
            finalColor*=1.-.32*wet;
            finalColor+=ice*wet*swell.z*.34;
          }
          if(kind==5){
            finalColor+=vec3(1.,.37,.11)*pow(st.y,4.)*beat;
            finalColor+=vec3(1.,.34,.08)*exp(-6.*(1.-st.y))*(.14+.7*edge);
            finalColor*=.21+.79*smoothstep(.0,.19,st.y);
          }
          finalColor*=.32+.68*chipped;
          float depth=length(cameraPosition-p);
          float fog=1.-exp(-.0038*depth*depth);
          gl_FragColor=vec4(mix(finalColor,vec3(.009,.051,.07),fog),1.);
        #ifndef TONE_MAPPING
          if(gilt)gl_FragColor.a=1.-.79*(1.-smoothstep(.24,.74,orm.g));
        #endif
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
    })
    for (const list of cells.values())
      root.add(Object.assign(new T.Mesh(bake(list), material), { castShadow: true }))
    cells.clear()
    return material.uniforms.stone.value
  }
  return { light, put, finish }
}
