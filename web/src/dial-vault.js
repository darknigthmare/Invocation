import * as T from 'three'
import { studioMap } from './portrait-light.js'
import { casting } from './metalwork.js'
import { die } from './casting.js'
import { furnishings, attach, cable } from './retort-cabinet.js'

const { PI, sin, cos } = Math
const marble = () => new T.CylinderGeometry(0.5, 0.5, 1, 80)
const globe = () => new T.SphereGeometry(0.5, 12, 8)

export function switchLights(scene) {
  scene.background = new T.Color(0x0c1421)
  scene.fog = new T.FogExp2(0x10213e, 0.041)
  scene.environment = studioMap()
  scene.environmentIntensity = 0.68
  const key = new T.DirectionalLight(0xffe6c6, 3.271)
  key.position.set(-4.3, 7.44, 4.25)
  key.target.position.set(0.03, 1.682, 0)
  key.castShadow = true
  key.shadow.mapSize.set(1536, 1536)
  key.shadow.bias = -0.00015
  key.shadow.normalBias = 0.007
  Object.assign(key.shadow.camera, {
    left: -4.6,
    right: 4.6,
    top: 4.65,
    bottom: -4.517,
    near: 0.081,
    far: 16,
  })
  key.shadow.camera.updateProjectionMatrix()
  const back = new T.DirectionalLight(0x47dfff, 2.214)
  back.position.set(1.22, 4.1, -3.15)
  const gas = new T.PointLight(0xff6d22, 5.831, 6.462)
  gas.position.set(-3.777, 2.961, 1.049)
  const arc = new T.PointLight(0x56f7ff, 5.65, 4.916)
  arc.position.set(1.817, 1.197, 0.842)
  const rim = new T.PointLight(0xffb35d, 5.833, 6.519)
  rim.position.set(3.127, 3.783, 0.513)
  scene.add(key, key.target, back, gas, arc, rim, new T.HemisphereLight(0xadc9ef, 0xfd9372, 0.851))
  const m = furnishings()
  const enamel = (color, metalness = 0.244, roughness = 0.25) =>
    new T.MeshPhysicalMaterial({
      color,
      metalness,
      roughness,
      clearcoat: 0.708,
      clearcoatRoughness: 0.172,
    })
  m.black = enamel(0x181020, 0.31, 0.272)
  m.rose = enamel(0x7d1d2d)
  m.signal = new T.MeshStandardMaterial({
    color: 0x84ffeb,
    emissive: 0x45efe2,
    emissiveIntensity: 1.55,
    roughness: 0.27,
    metalness: 0.146,
  })
  return { m, key, arc }
}

// A leaded skylight behind two banks of brass patch sockets. Rain follows
// the ribs, with small drops running faster down their own glass panes.
function clerestory(root, time) {
  const glass = new T.ShaderMaterial({
    uniforms: { time },
    vertexShader: `
      varying vec2 grid;
      void main(){
        grid=(uv-.5)*vec2(23.,12.);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      varying vec2 grid;
      uniform float time;
      float hash(vec2 p){return fract(sin(dot(p,vec2(17.62,55.81)))*13761.64);}
      float rain(vec2 p){
        float rate=.53+hash(vec2(floor(p.x),11.));
        p.y+=time*rate;
        vec2 s=fract(p);
        float d=distance((s-vec2(.5,.17))*vec2(.85,4.),vec2(0.));
        return (1.-smoothstep(.067,.18,d))*(.2+.65*hash(floor(p)));
      }
      void main(){
        vec2 p=grid;
        vec2 cell=vec2(p.x*1.14+p.y,p.x*1.14-p.y);
        float frosted=.5+.46*hash(floor(cell));
        vec2 bars=abs(fract(cell)-.5);
        float lead=1.-smoothstep(.452,.49,max(bars.x,bars.y));
        float drop=rain(p*vec2(19.,2.2))+rain((p+vec2(.34,.8))*vec2(24.,1.53));
        float street=exp(-abs(p.y+2.22)*.9);
        float moon=exp(-length(p-vec2(1.13,1.19))*.573);
        float mist=sin(p.x+time*.51+sin(p.y*1.8))*.5+.5;
        float flash=step(.959,hash(floor(p*vec2(69.,83.))))*.072;
        vec3 blue=vec3(.021,.071,.193)+vec3(.28,.764,1.48)*moon+mist*vec3(.012,.112,.129);
        vec3 pane=blue*frosted+street*vec3(.334,.13,.048)+vec3(.55,.89,1.)*drop+flash;
        gl_FragColor=vec4((.003+pane*lead)*vec3(.75,.91,1.),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    depthWrite: false,
  })
  attach(root, glass, new T.PlaneGeometry(23, 12), 0, 3.661, -5.474)
}
export function cabinets(root, m, time, seeded) {
  const { blue, black, oak, wire, signal, stone, copper, steel, gold, brass } = m
  clerestory(root, time)
  const { put, finish } = casting(root, { globe, marble, grille: () => new T.TorusGeometry(1, 0.129, 5, 12) })
  attach(root, stone, die(28, 0.464, 23, 0.065), 0, -0.243, 0.931)
  for (const s of [-1, 1]) {
    for (let i = 0; i < 5; i++) {
      const x = s * (2.482 + i * 1.037)
      put('baluster', i ? steel : brass, x, 2.028, -4.822, 0.331, 6.525, 0.342)
    }
    for (let i = 0; i < 4; i++) {
      const x = s * (0.516 + i * 0.77)
      put('rib', steel, x, 2.963, -4.9, 0.127, 8.116, 0.133)
    }
    for (let k = 0; k < 2; k++) {
      const shift = 2 * k
      const x = s * (3.348 + shift)
      put('box', oak, x, 1.721, -2.116, 2.106, 6.311, 0.972)
      put('box', black, x, 2.013, -1.653, 1.854, 5.233, 0.212)
      put('box', brass, x - 0.957, 2.025, -1.572, 0.083, 5.616, 0.163)
      put('box', brass, x + 0.957, 2.025, -1.572, 0.083, 5.616, 0.163)
      for (let j = 0; j < 12; j++) {
        const y = 0.261 + j * 0.355
        if (j % 3 === 0) put('box', copper, x, y - 0.179, -1.469, 1.931, 0.053, 0.092)
        for (let i = -2; i <= 2; i++) {
          const px = x + 0.341 * i
          put('grille', j % 3 === 0 ? copper : brass, px, y, -1.453, 0.108, 0.108, 0.207)
          if (seeded() > 0.529)
            put('globe', seeded() > 0.8 ? signal : wire, px, y, -1.476, 0.127, 0.127, 0.246)
        }
      }
      for (let j = 0; j < 3; j++) {
        const y = 1.326 + j * 1.065,
          px = x + s * (j % 2 ? 0.341 : -0.682)
        const lead = cable(
          [
            [px, y, -1.471],
            [px, y - 0.12, -1.141],
            [px - s * 0.177, y - 1.11, -0.911],
            [px + s * 0.591, y - 1.619, -0.83],
            [x + s * 0.611, y - 0.932, -1.147],
            [x + s * 0.341, y - 0.71, -1.449],
          ],
          0.042,
          27,
        )
        attach(root, j % 2 ? m.rose : blue, lead, 0, 0, 0)
        put('rib', brass, px, y, -1.283, 0.149, 0.38, 0.149, PI / 2)
      }
    }
    for (let j = 0; j < 4; j++) {
      const r = 2.997 + 0.14 * j
      put('circ', j === 0 || j === 3 ? brass : steel, s * 1.049, 2.918, -3.841, r, r, r)
    }
    for (let k = 0; k < 15; k++) {
      const u = (PI * k) / 14
      put(
        'pin',
        k % 3 ? brass : wire,
        s * 1.049 + 3.156 * cos(u),
        2.918 + 3.156 * sin(u),
        -3.816,
        0.141,
        0.233,
        0.173,
        0,
        0,
        u,
      )
    }
  }
  for (const [w, y, h, material] of [
    [2.56, 0.078, 0.147, black],
    [2.617, 0.176, 0.057, gold],
    [2.468, 0.262, 0.111, blue],
    [2.343, 0.333, 0.04, copper],
    [2.236, 0.419, 0.158, steel],
    [2.338, 0.527, 0.082, brass],
    [2.375, 0.591, 0.055, signal],
    [2.484, 0.678, 0.102, black],
    [2.333, 0.745, 0.059, stone],
  ]) {
    put('marble', material, 1.563, y, 0.008, w, h, w)
  }
  for (let i = 0; i < 64; i++) {
    const a = (PI * i) / 32
    put(
      'baluster',
      i % 3 ? gold : copper,
      1.563 + 1.201 * cos(a),
      0.391,
      0.008 + 1.201 * sin(a),
      0.074,
      0.391,
      0.074,
    )
    put(
      'pin',
      i % 4 ? brass : signal,
      1.563 + 1.064 * cos(a),
      0.778,
      0.008 + 1.064 * sin(a),
      0.053,
      0.068,
      0.179,
      0,
      PI / 2 - a,
      0,
    )
  }
  for (const [r, mat] of [
    [0.915, gold],
    [0.814, signal],
  ])
    put('circ', mat, 1.563, 0.774, 0.008, r, r, r, PI / 2)
  for (let i = 0; i < 13; i++) {
    const x = (i - 6) * 0.311
    put('box', steel, x, 2.38, -3.337, 0.064, 6.59, 0.131)
    put('pin', i % 3 ? gold : brass, x, 1.875, -3.143, 0.107, 0.416, 0.101)
  }
  for (let j = 0; j < 5; j++) {
    const radius = 1.343 + j * 0.067
    put('circ', [signal, brass, blue, steel, gold][j], 1.759, 2.269, -0.927, radius, radius, radius * 0.719)
  }
  for (let j = 0; j < 56; j++) {
    const a = (j * PI) / 28
    put(
      'pin',
      j % 4 ? brass : wire,
      1.759 + 1.517 * cos(a),
      2.269 + 1.517 * sin(a),
      -0.934,
      j % 4 ? 0.13 : 0.234,
      0.051,
      0.165,
      0,
      0,
      a,
    )
  }
  finish()
}
