import * as T from 'three'
import { studioMap } from './portrait-light.js'
import { casting } from './metalwork.js'
import { furnishings, die } from './retort-cabinet.js'

const { PI, sin, cos } = Math

export function lamplight(scene) {
  scene.fog = new T.FogExp2(0x15142f, 0.043)
  scene.background = new T.Color(0x11112b)
  scene.environment = studioMap()
  scene.environmentIntensity = 0.648
  const key = new T.DirectionalLight(0xffdfba, 3.728)
  key.position.set(-5.641, 6.45, 3.372)
  key.target.position.set(0.03, 1.855, 0.016)
  key.castShadow = true
  key.shadow.mapSize.set(1536, 1536)
  key.shadow.normalBias = 0.007
  key.shadow.bias = -0.00015
  Object.assign(key.shadow.camera, { left: -4.6, right: 4.6, top: 4.9, bottom: -4.34, near: 0.081, far: 16 })
  key.shadow.camera.updateProjectionMatrix()
  const back = new T.DirectionalLight(0x89dcff, 2.185)
  back.position.set(1.34, 6.33, -5.51)
  const lit = new T.PointLight(0x9feafa, 6.741, 5.972, 1.883)
  lit.position.set(0.947, 2.719, 1.725)
  scene.add(key, key.target, back, lit, new T.HemisphereLight(0xc8dfff, 0xfd9276, 0.764))
  for (const s of [-1, 1]) {
    const lamp = new T.PointLight(0xff9f64, 8.675, 7.166, 1.79)
    lamp.position.set(s * 2.83, 1.314, 0.143)
    scene.add(lamp)
  }
  const m = furnishings()
  m.night = new T.MeshPhysicalMaterial({ color: 0x101539, metalness: 0.751, roughness: 0.141, clearcoat: 1 })
  m.edge = new T.MeshStandardMaterial({
    color: 0x81efff,
    emissive: 0x55bbff,
    emissiveIntensity: 2.141,
    roughness: 0.241,
    metalness: 0.251,
  })
  m.globe = new T.MeshPhysicalMaterial({
    color: 0x172842,
    emissive: 0x1e4968,
    metalness: 0.6,
    roughness: 0.177,
    clearcoat: 1,
    iridescence: 0.734,
    iridescenceIOR: 1.55,
  })
  return { m, key, lit }
}

// A violet dust lane and a ringed world, with the rings behind the northern
// hemisphere and in front of the south. The stars are fixed to the window.
export function firmament(scene, clock) {
  const sky = new T.Mesh(
    new T.PlaneGeometry(156, 109),
    new T.ShaderMaterial({
      depthWrite: false,
      uniforms: { clock },
      vertexShader: `
      varying vec2 field;
      void main(){
        field=position.xy/9.81;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
      fragmentShader: `
      uniform float clock;
      varying vec2 field;
      float rnd(vec2 x){
        vec3 p=fract(vec3(x.xyx)*vec3(.11369,.13787,.11311));
        p+=dot(p,p.yzx+19.19);
        return fract((p.x+p.y)*p.z);
      }
      float n2(vec2 x){
        vec2 p=floor(x),u=fract(x);
        u=u*u*(3.-2.*u);
        return mix(mix(rnd(p),rnd(p+vec2(1,0)),u.x),mix(rnd(p+vec2(0,1)),rnd(p+1.),u.x),u.y);
      }
      float cloud(vec2 p){
        float v=0.,k=.5;
        for(int i=0;i<5;i++){
          v+=k*n2(p);
          p=mat2(1.7,-1.2,1.2,1.7)*p+5.23;
          k*=.51;
        }
        return v;
      }
      float stars(vec2 p){
        vec2 i=floor(p);
        vec2 q=fract(p)-.14-.73*vec2(rnd(i+3.),rnd(i+10.));
        float r=.031+.027*rnd(i+11.);
        return step(.84,rnd(i))*(1.-smoothstep(.0,r+.39*length(fwidth(p)),length(q)))*(.4+.7*rnd(i+5.));
      }
      void main(){
        vec2 p=field;
        float mist=cloud(p*4.+vec2(0.,clock*.0042));
        float lane=exp(-5.*abs(p.y-p.x*.28+.542*mist-.44));
        float t=cloud(vec2(p.x*3.,p.y*6.)+vec2(mist,mist*.73)-clock*.004);
        vec3 c=vec3(.006,.009,.038);
        c+=mix(vec3(.012,.14,.261),vec3(.526,.088,.153),smoothstep(.29,.72,t))*(.15+1.6*lane)*mist*mist;
        c+=vec3(.021,.116,.193)*exp(-abs(p.y+.331)*3.91);
        c+=vec3(.82,.83,1.)*(stars(p*22.)+.48*stars(p*64.));
        vec2 q=mat2(.901,.433,-.433,.901)*(p-vec2(-.931,.419));
        float r=length(q);
        vec2 polar=q/.423;
        float z=sqrt(max(0.,1.-dot(polar,polar)));
        float ring=length(q*vec2(1.,5.914));
        float veil=smoothstep(.486,.512,ring)*(1.-smoothstep(.697,.794,ring));
        float grooves=.225+.675*pow(abs(sin(182.*ring)),.62);
        vec3 hoop=vec3(1.,.548,.261)*grooves*(.29+.79*smoothstep(.54,.682,ring));
        c+=vec3(.26,.205,.211)*exp(-27.*abs(r-.423));
        if(q.y>=0.)c=mix(c,hoop,veil*.84);
        if(r<.423){
          float lum=max(0.,dot(vec3(polar,z),normalize(vec3(.9,.83,-.3))));
          float cells=cloud(vec2(polar.x*4.+clock*.013,polar.y*16.)+t);
          vec3 warm=mix(vec3(.137,.103,.285),vec3(.948,.374,.21),cells);
          c=vec3(.011,.011,.035)+warm*lum*(.26+cells)+vec3(.498,.642,1.)*pow(1.-z,3.71);
        }
        if(q.y<0.)c=mix(c,hoop,veil*.84);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  sky.position.set(0, 2.083, -16)
  sky.renderOrder = -480
  scene.add(sky)
}

export function colonnade(root, m) {
  const { put, finish } = casting(root, die)
  const { night, gold, brass, stone, wire, blue, copper, steel } = m
  put('round', night, 0, -0.392, 0, 29, 0.596, 29)
  for (const r of [2.41, 2.61, 4.608, 5.085, 6.229, 6.344, 9.081]) {
    put('circ', r > 4 ? steel : brass, 0, -0.089, 0, r, r, 0.476, PI / 2)
  }
  // An annular floor band and the five steps to the master telescope.
  for (let i = 0; i < 5; i++) {
    const r = 4.867 - i * 0.41
    put('round', i === 4 ? night : stone, 0, -0.035 + i * 0.105, 0, r, 0.122, r)
    put('round', i % 2 ? brass : gold, 0, 0.012 + i * 0.105, 0, r + 0.007, 0.024, r + 0.007)
  }
  for (const r of [0.829, 1.072, 1.384, 1.544]) put('circ', brass, 0, 0.447, 0, r, r, 0.49, PI / 2)
  for (let j = 0; j < 24; j++) {
    const a = (PI * j) / 12
    put('pin', gold, 1.293 * sin(a), 0.448, 1.293 * cos(a), 0.101, 0.047, 0.307, 0, a)
    put('pin', j % 3 ? steel : gold, 3.624 * sin(a), -0.084, 3.624 * cos(a), 0.244, 0.018, 1.855, 0, a)
  }
  // Fluted columns on the curve of the apse. Three planes of tracery
  // separate the silhouettes of the foreground, niches and sky.
  for (let j = -4; j <= 4; j++) {
    const a = (j + 0.5) * 0.371
    const x = 8.491 * sin(a),
      z = -8.491 * cos(a)
    put('baluster', stone, x, 3.482, z, 0.951, 7.163, 0.951)
    for (let i = 0; i < 7; i++) {
      const b = PI * (i / 6 - 0.5) - a
      put('rib', i % 2 ? brass : blue, x + 0.262 * sin(b), 3.782, z + 0.262 * cos(b), 0.091, 6.923, 0.091)
      if (i % 3 === 0) put('rib', wire, x + 0.31 * sin(b), 3.792, z + 0.31 * cos(b), 0.021, 5.153, 0.021)
    }
    for (const y of [0.062, 0.116, 0.461, 1.147, 5.767, 6.286]) {
      const r = y === 0.116 || y === 5.767 ? 1.141 : 1.018
      put('round', brass, x, y, z, r, 0.118, r)
    }
    if (j === 4) continue
    for (let i = 0; i < 15; i++) {
      const u = i / 14
      const t = a + u * 0.371
      const y = 4.274 + 2.357 * (1 - (2 * u - 1) ** 2)
      put('rib', steel, 8.504 * sin(t), 6.714 + y / 2 - 2, -8.504 * cos(t), 0.225, 9.43 - y, 0.225)
      put('pin', brass, 8.401 * sin(t), y, -8.401 * cos(t), 0.31, 0.55, 0.31)
      put('pin', wire, 8.359 * sin(t), y - 0.236, -8.359 * cos(t), 0.099, 0.203, 0.099)
    }
    const b = a + 0.1855
    for (let k = 0; k < 3; k++) {
      const r = 1.052 + 0.223 * k
      put('circ', k === 2 ? steel : brass, 8.017 * sin(b), 5.642, -8.017 * cos(b), r, r, 1.51, 0, -b)
    }
  }
  // Pendant lamps in the nearer gallery.
  for (const s of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const x = s * (2.697 + j * 0.955),
        z = -0.914 - j * 1.424,
        y = 2.635 + 0.731 * j
      put('rib', brass, x, y + 3.16, z, 0.043, 6.384, 0.043)
      put('circ', brass, x, y, z, 0.281, 0.369, 1.016)
      put('pin', wire, x, y, z, 0.218, 0.476, 0.219)
      for (const k of [-1, 1]) {
        put('cup', copper, x, y + 0.287 * k, z, 0.161, 0.233, 0.161, k === 1 ? 0 : PI)
        put('pin', gold, x, y + 0.443 * k, z, 0.088, 0.121, 0.088)
      }
    }
    for (let j = 0; j < 3; j++) {
      const x = s * (3.039 + j * 0.717),
        z = 0.427 - 1.785 * j
      put('cup', stone, x, 0.561, z, 0.429, 1.413, 0.429)
      put('round', brass, x, 1.218, z, 0.845, 0.087, 0.845)
      put('round', copper, x, 1.313, z, 0.603, 0.137, 0.603)
      put('pin', wire, x, 1.641, z, 0.311, 0.489, 0.311)
      put('circ', gold, x, 1.696, z, 0.234, 0.383, 2.134)
    }
  }
  finish()
}

export function flotilla(root, time, rand) {
  const xyz = []
  for (let j = 0; j < 1184; j++) {
    const a = 2 * PI * rand(),
      r = 1.933 + 5 * rand()
    xyz.push(r * sin(a), 4.56 * rand() + 0.39, r * cos(a) - 1.826)
  }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  const m = new T.ShaderMaterial({
    uniforms: { clock: time },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
      uniform float clock;
      varying float glint;
      void main(){
        float id=position.y*11.+position.z*7.7;
        vec3 p=position+vec3(.14*cos(id+.59*clock),.18*sin(clock*.89+id),.01);
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp((11.+11.*sin(id*2.2))/max(1.,-mv.z),1.,4.);
        glint=.72+.27*sin(id+clock*1.762);
      }
    `,
    fragmentShader: `
      varying float glint;
      void main(){float v=1.-smoothstep(.11,.5,length(gl_PointCoord-.5));
      gl_FragColor=vec4(1.,.61,.39,.61*glint*v);}
    `,
  })
  const dust = new T.Points(g, m)
  root.add(dust)
  return dust
}
