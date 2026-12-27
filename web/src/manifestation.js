import { speciesMark } from './heraldry.js'
import * as T from 'three'
import { inlaidSeal, scatter } from './seal-shards.js'

// The body plan sets the original hue. An independent family signature
// changes the motion and the accent colour without recolouring the creature.
const families = ['infernal', 'spectral', 'cosmic', 'organic', 'mechanical', 'kawaii', 'chibi', 'joke']
const watch = ['INF-3', 'INF-4', 'SPE-1']
const hues = {
  biped: 0xff5322,
  quadruped: 0xffaa35,
  articulated_object: 0xffce68,
  flying: 0x7dbaff,
  floating: 0x42ffde,
  arachnid: 0xce54ff,
  serpentine: 0x2ef38c,
  amorphous: 0x97ff64,
}

// Sixteen original ligatures. Derive their strokes once from the same
// four bits, so the alphabet reads as one family even at small sizes.
function alphabet() {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const c = canvas.getContext('2d')
  c.lineWidth = 4
  c.lineCap = c.lineJoin = 'round'
  c.strokeStyle = 'white'
  for (let i = 0; i < 16; i++) {
    c.save()
    c.translate(32 + (i % 4) * 64, 32 + Math.floor(i / 4) * 64)
    c.beginPath()
    c.moveTo(0, -24)
    c.lineTo(0, 24)
    for (let j = 0; j < 4; j++) {
      const x = j % 2 ? 14 : -14,
        y = j < 2 ? -7 : 7
      c.moveTo(0, y)
      c.lineTo(x, (i >> j) & 1 ? 2 * y : 0)
      if ((i >> (j + 1) % 4) & 1) c.lineTo(x * 0.58, 2.4 * y)
    }
    c.stroke()
    c.restore()
  }
  return new T.CanvasTexture(canvas)
}

// Strips and billboards share an indexed grid of parameters. The vertex
// shaders reconstruct world positions from the three static buffers.
function strips(count, segments) {
  const points = [],
    indices = []
  for (let i = 0; i < count; i++) {
    for (let j = 0; j <= segments; j++) {
      const n = points.length / 3
      for (const side of [-1, 1]) points.push(side, j / segments, i)
      if (j < segments) indices.push(n, n + 1, n + 2, n + 1, n + 3, n + 2)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setIndex(indices)
  return geo
}

export function createManifestation(scene) {
  const group = new T.Group()
  group.visible = false
  scene.add(group)
  // cue runs from 0 to 4, allocating one unit per phase independently
  // of duration. Negative cue retains the shorter, unphased apparition.
  const uniforms = {
    age: { value: 0 },
    cue: { value: -1 },
    family: { value: 0 },
    species: { value: 0 },
    stature: { value: 1 },
    strength: { value: 1 },
    time: { value: 0 },
    hue: { value: new T.Color() },
    atlas: { value: alphabet() },
    crest: { value: new T.Vector4() },
    ink: { value: new T.Color() },
  }
  const shared = `
    uniform float age, time, cue, strength;
    uniform int family, species;
    uniform float stature;
    uniform vec4 crest;
    uniform vec3 ink;
    const int IMP=1, HOUND=2, GHOST=3;
    const int FIRE=0, VEIL=1, STAR=2, BLOOM=3, GEAR=4, GLINT=5, BOUNCE=6, CONFETTI=7;
    uniform vec3 hue;
    const float tau=6.28318530718;
    vec3 accent() {
      if(species==HOUND) return vec3(1.,.28,.19);
      if(species==GHOST) return vec3(.19,.85,1.);
      if(family==VEIL) return vec3(.44,.94,1.);
      if(family==STAR) return vec3(.49,.29,1.);
      if(family==BLOOM) return vec3(.54,1.,.32);
      if(family==GEAR) return vec3(1.,.72,.24);
      if(family==GLINT) return vec3(1.,.39,.83);
      if(family==BOUNCE) return vec3(.38,1.,.87);
      if(family==CONFETTI) return vec3(1.,.94,.04);
      return vec3(1.,.53,.125);
    }
    float envelope() {
      if(cue>=0.) return smoothstep(0.,.42,cue)*(1.-smoothstep(2.85,4.,cue));
      return smoothstep(0.,.078,age)*(1.-smoothstep(.59,.99,age));
    }
  `
  function pass(geometry, vertex, fragment) {
    const material = new T.ShaderMaterial({
      uniforms,
      side: T.DoubleSide,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: shared + vertex,
      fragmentShader:
        shared +
        fragment +
        `
        gl_FragColor.a *= strength;
        // Direct rendering blends after tone mapping. Reduce opacity here
        // to retain detail in the bright tendrils without the HDR buffer.
        #ifdef TONE_MAPPING
          gl_FragColor.a *= .62;
        #endif
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    })
    material.forceSinglePass = true
    const mesh = new T.Mesh(geometry, material)
    mesh.frustumCulled = false
    mesh.renderOrder = 6
    group.add(mesh)
  }

  // A pair of pressure fronts spreads from the eye of the seal. Filter by
  // projected width to keep the far side continuous at a grazing angle.
  const seal = inlaidSeal()
  pass(
    seal,
    scatter,
    `
    varying vec2 floorPos;
    varying vec4 chip;
    vec4 ground(){
      float r=length(floorPos);
      float a=atan(floorPos.y,floorPos.x);
      float w=max(.012,fwidth(r));
      float rays=pow(.5+.5*cos(a*84.),8.);
      vec3 light;
      if(cue<0.){
        float pulse=1.-pow(max(0.,1.-1.61*age),2.);
        float offset=r-3.03*pulse;
        float ripples=1.-smoothstep(.0,1.3*w,min(abs(offset),abs(offset+.098)));
        float ring=exp(-abs(offset)*15.)*(.46+.47*rays)+1.4*ripples;
        float core=exp(-r*r*2.7)*(1.-smoothstep(.12,.48,age));
        float glow=exp(-abs(r-1.355)*7.)*pow(.5+.5*cos(7.*(a+tau*.25)),12.);
        light=hue*(3.5*core+1.6*glow+ring*(1.-smoothstep(.33,.64,age)));
      }else{
        // First draw the outer arc into the seven sockets. On release the
        // wave travels out to the stone rim. Afterglow stays on the floor.
        float gather=smoothstep(.04,1.,cue);
        float release=smoothstep(1.,2.05,cue);
        float radius=mix(2.53,1.355,gather)+1.62*release;
        float contact=exp(-19.*abs(r-radius));
        float sockets=pow(.5+.5*cos(7.*(a+tau*.25)),14.);
        float finial=.5+.5*cos(42.*a+tau*age);
        float seal=exp(-abs(r-1.355)*8.)*(.23+1.65*sockets);
        float tide=exp(-abs(r-1.63)*9.)*finial;
        float front=contact*(.36+.5*rays+sockets);
        front+=.78*(1.-smoothstep(w,2.4*w,abs(r-radius-.062)));
        float base=exp(-r*r*1.6)*smoothstep(.62,1.14,cue)*(1.-smoothstep(1.34,2.,cue));
        light=hue*(2.8*base+seal+.62*tide);
        light+=mix(hue,accent(),.58)*front*1.7*(1.-smoothstep(1.5,2.13,cue));
        if(crest.x>0.){
          // A separate filigree inside the seven ritual sockets. The same
          // angular spacing and palette appear in the resident's field guide.
          float theta=crest.x*(a+crest.y+.26*age);
          float lobes=.5+.5*cos(theta);
          float tip=.78+.21*crest.z*lobes;
          float width=abs(r-tip);
          float inset=exp(-58.*width)+.54*exp(-49.*abs(width-.075));
          float beads=pow(lobes,17.)*exp(-25.*abs(r-1.11));
          light+=ink*(inset+beads*2.)*smoothstep(.1,.8,cue)*(1.-smoothstep(2.4,3.8,cue));
        }
        if(family==BLOOM) light+=accent()*sockets*exp(-abs(r-.95-.21*finial)*8.);
        if(family==GEAR) light*=.66+.78*smoothstep(.28,.64,finial);
      }
      return vec4(light,.87*envelope());
    }
    void main(){
      if(chip.w>.5){
        float edge=smoothstep(.86,.99,chip.x);
        vec3 enamel=mix(hue,accent(),chip.y)*(.24+.87*chip.y);
        gl_FragColor=vec4(enamel+edge*accent()*1.23,chip.z*envelope());
      }else gl_FragColor=ground();
    `,
  )

  // Each spiral originates at one of the seven small glyphs, then peels
  // away as the creature reaches full size. Dim strands in front of its face.
  pass(
    // Append two stabilising hoops in the same submission as the seven
    // ribbons. They are clipped for the short, unphased legacy effect.
    strips(9, 80),
    `
    varying vec3 ribbon;
    varying float power, hoop;
    vec3 helix(float v,float seed) {
      if(cue>=0.){
        float rise=smoothstep(.6,1.85,cue);
        float drift=smoothstep(1.8,3.2,cue);
        float twist=rise*2.46+drift*2.;
        float radius=1.354-.45*sin(3.14*v)+.14*sin(v*7.+seed)*v;
        float height=.078+v*(.48+rise*2.49+.24*cos(seed));
        float a=seed+twist*v;
        if(family==FIRE){
          a+=v*.29*sin(seed+v*12.-age*17.);
          radius+=.28*v*sin(v*10.+seed-age*12.);
        }else if(family==VEIL){
          a+=v*.76*sin(seed+v*6.-age*9.);
          radius+=sin(seed+v*6.+age*13.)*.31*v;
        }else if(family==STAR){
          a+=v*3.4;
          height+=.52*v*cos(a*2.+age*tau);
          radius+=.44*v;
        }else if(family==BLOOM){
          radius+=.47*sin(v*5.2)*rise;
          a=seed+v*(twist*.31+.17*sin(v*12.-age*8.));
        }else if(family==GEAR){
          // Stepped guides lock onto the seven teeth of the seal.
          float rack=v*5.;
          a=seed+.26*(floor(rack)+smoothstep(.66,.97,fract(rack)));
          radius=1.354-.11*sin(v*tau*5.);
        }else if(family==GLINT){
          radius+=.28*sin(v*tau*1.5);
          a+=v*.67*sin(seed+age*tau);
        }else if(family==BOUNCE){
          height*=.63+.23*abs(sin(seed+age*tau*2.));
          radius+=.34*sin(v*9.);
        }else{
          a=seed-v*twist*.42;
          height*=1.-.52*smoothstep(1.69,2.24,cue);
          radius+=.45*v*sin(v*23.);
        }
        vec3 line=vec3(sin(a)*radius,height,-cos(a)*radius);
        float thread=smoothstep(.04,.64,v)*rise;
        if(species==IMP){
          // Two fans follow the sweep of the wings and open to the sides.
          float side=sin(seed)<0. ? -1. : 1.;
          float fan=.84+.55*v+.28*sin(seed+v*5.-age*7.);
          line.xz=mix(line.xz,vec2(side*fan*stature,-.68+.46*cos(seed)),thread);
        } else if(species==HOUND){
          // One helix for each muzzle, the central one slightly taller.
          float neck=mod(floor(7.*seed/tau+.5),3.)-1.;
          float spiral=a+v*2.;
          vec3 curl=vec3(.86*neck+.36*sin(spiral),.08+v*(2.78-.38*abs(neck)),.42*cos(spiral));
          line=mix(line,curl*stature,thread);
        } else if(species==GHOST){
          line.y*=mix(1.,stature,rise);
          line.xz*=1.+.21*thread*cos(seed-6.*age);
        }
        return line;
      }
      float a=seed+v*(3.35+age*2.6)+.28*sin(v*9.-age*7.+seed)*v;
      float radius=1.354-.57*sin(3.14*v)+.28*sin(8.*v+seed-age*6.)*v;
      return vec3(sin(a)*radius,.078+v*(3.33+.36*cos(seed)),-cos(a)*radius);
    }
    void main(){
      float v=position.y, seed=position.z*tau/7.;
      hoop=position.z-6.;
      if(hoop>.5){
        if(cue<1.46 || cue>=3.37){
          gl_Position=vec4(0.,0.,2.,1.);
          return;
        }
        float side=hoop<1.5 ? 1. : -1.;
        float a=tau*v+side*age*2.;
        float lock=smoothstep(1.46,2.52,cue);
        float r=1.354+.25*side*(1.-lock)+.12*sin(hoop*1.75);
        float swing=.18+.31*(1.-lock);
        if(family==STAR) swing+=.67;
        vec3 p=vec3(r*sin(a),.08+lock*(.24+.38*hoop+side*swing*sin(a+age*tau)),-r*cos(a));
        if(species==GHOST){
          // Align two counter-rotating dials behind the hood's own compass.
          float ringRadius=(.75+.16*hoop)*stature;
          vec3 dial=vec3(ringRadius*sin(a),(1.96+.07*sin(age*tau))*stature+ringRadius*cos(a),-.57*stature);
          p=mix(p,dial,smoothstep(1.46,2.15,cue));
        }
        float front=dot(cameraPosition.xz,p.xz)/max(.01,length(cameraPosition.xz));
        power=smoothstep(1.46,1.93,cue)*(1.-smoothstep(2.62,3.37,cue));
        power*=1.-.84*smoothstep(.3,1.27,front);
        ribbon=vec3(position.x,v,side);
        if(species==GHOST) p.xy+=position.x*.069*vec2(sin(a),cos(a));
        else p.y+=position.x*.072;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
        return;
      }
      vec3 p=helix(v,seed);
      vec3 tangent=helix(v+.004,seed)-p;
      vec3 lateral=normalize(cross(cameraPosition-p,tangent));
      float nearSide=smoothstep(.22,.85,dot((cameraPosition.xz/max(.01,length(cameraPosition.xz))),p.xz));
      power=1.-.84*nearSide*smoothstep(.14,.41,age)*smoothstep(.33,1.,p.y);
      p+=lateral*position.x*(.192+.097*sin(v*7.+seed-age*5.));
      ribbon=vec3(position.x,v,seed);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    `
    varying vec3 ribbon;
    varying float power, hoop;
    void main(){
      float v=ribbon.y;
      if(hoop>.5){
        float tooth=abs(fract(56.*v)-.5);
        float rim=exp(-abs(ribbon.x)*6.);
        float cut=1.-smoothstep(.02,.07,tooth);
        float ticks=(1.-smoothstep(.21,.91,abs(ribbon.x)))*cut;
        vec3 light=mix(hue,accent(),.59)*(1.36*rim+1.2*ticks);
        gl_FragColor=vec4(light,power*envelope());
      }else{
        float wave=v*17.+ribbon.z-13.*age;
        float x=ribbon.x-.26*sin(wave)-.13*sin(2.4*wave);
        float d=min(abs(x),abs(x-.33*cos(wave*1.72))+.055);
        float line=exp(-d*20.);
        float mist=exp(-3.9*abs(x))*(.52+.22*sin(wave*2.1));
        float fill;
        vec3 light;
        if(cue<0.){
          float head=2.63*age-.13;
          float tail=(age-.33)*1.71;
          fill=smoothstep(-.32,.08,head-v)*(1.-smoothstep(-.25,.04,tail-v));
          fill*=1.-smoothstep(.69,1.,v);
          light=hue*(.64*mist+2.7*line)+vec3(1.,.86,.52)*line*.52;
        }else{
          float reach=smoothstep(.38,1.83,cue);
          float fade=smoothstep(1.62,2.98,cue);
          fill=smoothstep(-.19,.13,reach-v)*(1.-smoothstep(-.24,.04,fade-v));
          fill*=1.-smoothstep(.74,1.,v);
          light=mix(hue,accent(),.34)*(.58*mist+2.42*line)+accent()*line*.46;
          if(family==GEAR) light*=smoothstep(.08,.27,abs(fract(v*16.)-.5));
          if(family==VEIL) light=mix(hue,accent(),.6)*(.92*mist+.78*line);
        }
        gl_FragColor=vec4(light,fill*power*envelope());
      }
    `,
  )

  // Glyphs travel in a loose procession. The embers break out of it and
  // continue upwards for the last half-second after the ribbons disappear.
  pass(
    strips(308, 1),
    `
    varying vec2 st;
    varying vec3 light;
    varying float power, symbol;
    float hash(float x){return fract(sin(x*173.382)*1832.924);}
    void main(){
      float i=position.z;
      symbol=i<21. ? mod(i,16.) : -1.;
      float seed=hash(i+1.), shift=hash(i+44.);
      vec2 size=vec2(.242);
      float life, a, y, radius;
      if(cue<0.){
        life=clamp((age-.19*shift)*1.27,0.,1.);
        a=tau*i/21.+age*2.27;
        y=.081+life*(1.12+1.69*seed);
        radius=1.74-.34*sin(3.14*life);
        vec3 amber=vec3(1.,.53,.125);
        light=mix(hue,amber,.36)*2.5;
        if(symbol<0.){
          a=i*2.4+age*(1.4+seed*3.);
          y=.078+life*(1.19+shift*2.68);
          radius=.31+seed*1.79+.18*sin(12.*life+i);
          size=vec2(.018,.056)*(.71+shift);
          light=mix(hue,amber,seed)*3.2;
        }
      }else{
        // Each socket carries three signs. During the residue only
        // the smaller family-specific flecks remain above the ring.
        float release=smoothstep(.94,2.07,cue), tail=smoothstep(2.78,4.,cue);
        float slot=floor(i/3.)*tau/7.;
        float turn=mod(i,3.)-1.;
        vec3 amber=accent();
        life=clamp((cue-.4*shift)/(4.-.4*shift),0.,1.);
        a=slot+turn*.172+age*2.85;
        radius=1.354+.14*turn+.18*tail;
        y=.13+release*(.64+.41*turn+.21*cos(slot+age*tau))+.64*tail;
        size*=.68+.21*release;
        light=mix(hue,amber,.55)*2.34;
        if(symbol<0.){
          a=i*2.4+age*(1.4+seed*3.);
          float lift=smoothstep(.58+.61*shift,3.36+.61*shift,cue);
          radius=1.354+(.22+shift-.61)*.63+.55*lift*seed;
          y=.088+lift*(1.05+2.62*seed);
          size=vec2(.016,.054)*(.7+shift);
          if(family==FIRE){
            a+=.21*sin(age*12.+seed*tau)*lift;
            radius-=.58*lift*(1.-seed);
            y+=.38*lift-.76*tail*tail;
            if(species==IMP){
              radius+=.32*lift;
              size.y*=1.+1.47*lift;
            }
            if(species==HOUND){
              float neck=mod(i,3.)-1.;
              a=mix(a,neck*2.08+.31*sin(seed*tau),release);
              y*=.76+.18*(1.-abs(neck));
            }
          }else if(family==VEIL){
            radius+=.26*sin(seed*tau+age*6.);
            size*=vec2(1.5,2.6);
            y+=lift*.37*sin(a+age*tau);
            if(species==GHOST){
              a-=4.2*age;
              y+=.42*lift;
              size.y*=1.68;
            }
          }else if(family==STAR){
            a+=age*3.6;
            y=1.54+1.38*sin(a+seed*2.);
            y=mix(.09,y,release);
            radius+=.61*sin(a*2.+tau*age);
            size=vec2(.034+.028*seed);
          }else if(family==BLOOM){
            a=floor(i/41.)*tau/7.+.33*cos(seed*tau)+.19*lift;
            radius+=.24*sin(lift*tau);
            size*=vec2(2.4,1.52);
            y*=.73;
          }else if(family==GEAR){
            a=floor(i/11.)*tau/26.+.09*seed;
            size=vec2(.028,.062);
            radius=1.354+mod(i,3.)*.085;
          }else if(family==GLINT){
            float glint=.5+.5*sin(age*tau*2.1+seed*tau);
            a+=.26*lift*sin(seed*tau+age*tau);
            size=vec2(.08,.127)*(.37+.72*glint);
            amber=mix(amber,vec3(1.,.92,.98),glint*.76);
          }else if(family==BOUNCE){
            // Stagger the balls. Each parabola touches the floor with
            // less energy and briefly squashes the sprite on impact.
            float hop=fract(lift*3.);
            float arc=4.*hop*(1.-hop);
            y=.134+arc*(.49+1.57*seed)*(1.-lift);
            radius+=.32*lift;
            size=vec2(.084-.028*arc,.048+.02*arc)*(.61+seed*.57);
          }else{
            // The fan goes the opposite way to the collapsing spirals.
            y=.14+(1.54+seed*1.7)*4.*lift*(1.-lift);
            radius+=.54*lift;
            size=vec2(.031,.079)*(.6+seed*.67);
            amber=mod(i,2.)<.5 ? vec3(.06,.68,1.) : vec3(1.,.07,.58);
          }
          light=mix(hue,amber,seed)*3.2;
          if(family==CONFETTI) light=mix(hue,amber,.89)*1.68;
        }
      }
      vec3 p=vec3(sin(a)*radius,y,-cos(a)*radius);
      float front=dot(p.xz,(cameraPosition.xz/max(.01,length(cameraPosition.xz))));
      if(cue<0.){
        power=smoothstep(0.,.11,life)*(1.-smoothstep(.63,1.,life));
      }else{
        power=smoothstep(0.,.17,life)*(1.-smoothstep(.7+.24*seed,1.,life));
        if(symbol>=0.) power*=1.-smoothstep(2.59,3.48,cue);
      }
      power*=1.-.92*smoothstep(.42,1.24,front)*smoothstep(.48,1.,p.y);
      power*=.83+.17*sin(i+time*8.);
      vec4 view=modelViewMatrix*vec4(p,1.);
      st=vec2(position.x*.5+.5,position.y);
      vec2 offset=(st-.5)*size;
      if(family==CONFETTI && symbol<0.){
        float spin=seed*tau+age*12.;
        offset=mat2(cos(spin),sin(spin),-sin(spin),cos(spin))*offset;
      }
      view.xy+=offset;
      gl_Position=projectionMatrix*view;
    }`,
    `
    varying vec2 st;
    varying vec3 light;
    varying float power, symbol;
    uniform sampler2D atlas;
    void main(){
      float d=length(st-.5)*2.;
      float opacity=1.-smoothstep(.0,.97,d);
      if(cue>=0. && symbol<0.){
        vec2 q=abs(st-.5)*2.;
        if(family==STAR) opacity+=exp(-31.*min(q.x,q.y))*max(0.,1.-d);
        if(family==BLOOM) opacity=1.-smoothstep(.58,.86,d+q.y*.37);
        if(family==GEAR) opacity=1.-smoothstep(.4,.83,max(q.x,q.y));
        if(family==VEIL) opacity*=.41;
        if(family==GLINT) opacity=1.-smoothstep(.7,1.,q.x+q.y+5.*q.x*q.y);
        if(family==BOUNCE) opacity=.62*(1.-smoothstep(.38,.82,d));
        if(family==CONFETTI) opacity=1.-smoothstep(.65,.97,max(q.x,q.y));
      }
      if(symbol>=0.){
        float rune=mod(symbol+crest.w,16.);
        vec2 tile=vec2(mod(rune,4.),3.-floor(rune/4.));
        opacity=.115*opacity+texture2D(atlas,(tile+st)/4.).a;
      }
      gl_FragColor=vec4(light,power*opacity);
    `,
  )

  let previousMark
  function update(t, magic, entity, frame = null) {
    group.visible = frame ? frame.motion && frame.age > 0 && frame.age < 1 : magic > 0
    if (!group.visible) return
    // The animation is a pure function of the timeline, including after
    // pause and resume. No timers, per-frame allocations or queued emitters.
    uniforms.age.value = frame ? frame.age : 1 - magic
    uniforms.cue.value = frame ? frame.phase + frame.progress : -1
    uniforms.family.value = frame ? Math.max(0, families.indexOf(frame.family)) : 0
    // Restored echoes retain the spectral family treatment. Skip the
    // extra triangles entirely outside the three watch manifestations.
    const species = frame && !entity?.echo_of ? watch.indexOf(entity?.genome?.family) + 1 : 0
    const code = frame && !entity?.echo_of ? entity?.genome?.family : null
    if (code !== previousMark) {
      previousMark = code
      const mark = speciesMark(code)
      if (mark) {
        uniforms.crest.value.set(mark.count, mark.phase, mark.length, mark.motif)
        uniforms.ink.value.setHex(mark.color)
      } else uniforms.crest.value.set(0, 0, 0, 0)
    }
    uniforms.species.value = species
    uniforms.stature.value = T.MathUtils.clamp((entity?.anatomy?.scale_percent ?? 100) / 100, 0.75, 1.5)
    seal.setDrawRange(0, species ? seal.index.count : 6)
    uniforms.strength.value = frame?.softened ? 0.26 : 1
    uniforms.time.value = frame ? 3.6 * frame.age : t
    uniforms.hue.value.setHex(hues[entity?.genome?.rig] ?? hues.biped)
  }
  return { update }
}
