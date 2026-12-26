import * as T from 'three'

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
  const uniforms = {
    age: { value: 0 },
    time: { value: 0 },
    hue: { value: new T.Color() },
    atlas: { value: alphabet() },
  }
  const shared = `
    uniform float age, time;
    uniform vec3 hue;
    const float tau=6.28318530718;
    float envelope() {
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
  pass(
    new T.PlaneGeometry(6.6, 6.6),
    `
    varying vec2 floorPos;
    void main(){
      floorPos=position.xy;
      vec3 p=vec3(position.x,.077,position.y);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`,
    `
    varying vec2 floorPos;
    void main(){
      float r=length(floorPos);
      float a=atan(floorPos.y,floorPos.x);
      float pulse=1.-pow(max(0.,1.-1.61*age),2.);
      float offset=r-3.03*pulse;
      float w=max(.012,fwidth(r));
      float ripples=1.-smoothstep(.0,1.3*w,min(abs(offset),abs(offset+.098)));
      float rays=pow(.5+.5*cos(a*84.),8.);
      float ring=exp(-abs(offset)*15.)*(.46+.47*rays)+1.4*ripples;
      float core=exp(-r*r*2.7)*(1.-smoothstep(.12,.48,age));
      float glow=exp(-abs(r-1.355)*7.)*pow(.5+.5*cos(7.*(a+tau*.25)),12.);
      vec3 light=hue*(3.5*core+1.6*glow+ring*(1.-smoothstep(.33,.64,age)));
      gl_FragColor=vec4(light,.87*envelope());
    `,
  )

  // Each spiral originates at one of the seven small glyphs, then peels
  // away as the creature reaches full size. Dim strands in front of its face.
  pass(
    strips(7, 80),
    `
    varying vec3 ribbon;
    varying float power;
    vec3 helix(float v,float seed) {
      float a=seed+v*(3.35+age*2.6)+.28*sin(v*9.-age*7.+seed)*v;
      float radius=1.354-.57*sin(3.14*v)+.28*sin(8.*v+seed-age*6.)*v;
      return vec3(sin(a)*radius,.078+v*(3.33+.36*cos(seed)),-cos(a)*radius);
    }
    void main(){
      float v=position.y, seed=position.z*tau/7.;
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
    varying float power;
    void main(){
      float v=ribbon.y;
      float wave=v*17.+ribbon.z-13.*age;
      float x=ribbon.x-.26*sin(wave)-.13*sin(2.4*wave);
      float d=min(abs(x),abs(x-.33*cos(wave*1.72))+.055);
      float line=exp(-d*20.);
      float mist=exp(-3.9*abs(x))*(.52+.22*sin(wave*2.1));
      float head=2.63*age-.13;
      float tail=(age-.33)*1.71;
      float fill=smoothstep(-.32,.08,head-v)*(1.-smoothstep(-.25,.04,tail-v));
      fill*=1.-smoothstep(.69,1.,v);
      vec3 light=hue*(.64*mist+2.7*line)+vec3(1.,.86,.52)*line*.52;
      gl_FragColor=vec4(light,fill*power*envelope());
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
      float life=clamp((age-.19*shift)*1.27,0.,1.);
      float a=tau*i/21.+age*2.27;
      float y=.081+life*(1.12+1.69*seed);
      float radius=1.74-.34*sin(3.14*life);
      vec2 size=vec2(.242);
      vec3 amber=vec3(1.,.53,.125);
      light=mix(hue,amber,.36)*2.5;
      if(symbol<0.){
        a=i*2.4+age*(1.4+seed*3.);
        y=.078+life*(1.19+shift*2.68);
        radius=.31+seed*1.79+.18*sin(12.*life+i);
        size=vec2(.018,.056)*(.71+shift);
        light=mix(hue,amber,seed)*3.2;
      }
      vec3 p=vec3(sin(a)*radius,y,-cos(a)*radius);
      float front=dot(p.xz,(cameraPosition.xz/max(.01,length(cameraPosition.xz))));
      power=smoothstep(0.,.11,life)*(1.-smoothstep(.63,1.,life));
      power*=1.-.92*smoothstep(.42,1.24,front)*smoothstep(.48,1.,p.y);
      power*=.83+.17*sin(i+time*8.);
      vec4 view=modelViewMatrix*vec4(p,1.);
      st=vec2(position.x*.5+.5,position.y);
      view.xy+=(st-.5)*size;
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
      if(symbol>=0.){
        vec2 tile=vec2(mod(symbol,4.),3.-floor(symbol/4.));
        opacity=.115*opacity+texture2D(atlas,(tile+st)/4.).a;
      }
      gl_FragColor=vec4(light,power*opacity);
    `,
  )

  function update(t, magic, entity) {
    group.visible = magic > 0
    if (!group.visible) return
    uniforms.age.value = 1 - magic
    uniforms.time.value = t
    uniforms.hue.value.setHex(hues[entity?.genome?.rig] ?? hues.biped)
  }
  return { update }
}
