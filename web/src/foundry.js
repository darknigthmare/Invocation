import * as T from 'three'
import { casting } from './metalwork.js'
import { die, cable, attach } from './retort-cabinet.js'
import { die as mould } from './casting.js'
import { centre, points, rack, contact } from './turbine-rules.js'

const { PI, sin, cos } = Math
const halves = [-1, 1]
const shaped = { ...die, block: () => mould(1, 1, 1, 0.079, 2) }
function furnace(root, m, timer) {
  const coals = new T.ShaderMaterial({
    uniforms: { timer },
    vertexShader: `
      varying vec2 uv0;
      void main(){
        uv0=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      varying vec2 uv0;
      uniform float timer;
      float rnd(vec2 p){
        vec3 a=fract(vec3(p.xyx)*.1031);
        a+=dot(a,a.yzx+33.33);
        return fract((a.x+a.y)*a.z);
      }
      float disturbance(vec2 p){
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(rnd(i),rnd(i+vec2(1.,0.)),f.x),mix(rnd(i+vec2(0.,1.)),rnd(i+1.),f.x),f.y);
      }
      void main(){
        vec2 p=(uv0-.5)*vec2(23.,13.);
        float r=length(p);
        vec2 current=vec2(0.,timer*.218);
        float w=disturbance(p*.69-current);
        float u=disturbance(p*2.7+w-current*1.7);
        float clouds=.66*w+.34*u;
        float heat=exp(-.541*abs(r-2.67+clouds*.82))+.116*exp(-.48*abs(p.y+2.));
        vec3 steel=mix(vec3(.006,.011,.029),vec3(.113,.071,.061),clouds);
        vec3 gold=vec3(2.03,.451,.114)*heat*(.202+.937*clouds*clouds);
        vec3 color=steel+gold+vec3(1.,.345,.044)*pow(max(0.,heat),6.)*.729;
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    depthWrite: false,
  })
  attach(root, coals, new T.PlaneGeometry(44, 23), 0, 3, -7.12)
  const { put, finish } = casting(root, shaped)
  for (const z of [-2.633, -3.589]) {
    const x = z < -3 ? 4.629 : 3.941
    for (const s of halves) {
      put('rib', m.steel, s * x, 3.686, z, 0.291, 12, 0.291)
      for (let j = 0; j < 15; j++) {
        const y = 0.5 * j
        put('rib', j % 3 === 0 ? m.brass : m.blue, x * s, y, z, 0.351, 0.119, 0.351)
      }
      put('box', m.steel, s * (x - 1.42), 5.226, z, 5.104, 0.233, 0.221, 0, 0, s * 0.931)
    }
  }
  for (const s of halves) {
    const x = 3.761 * s
    put('rib', m.blue, x, 3.252, -0.593, 0.377, 9, 0.377)
    put('rib', m.wire, x + 0.24 * s, 3.837, -0.584, 0.056, 9, 0.056)
    for (let i = 0; i < 12; i++) {
      const y = 0.64 * i
      put('rib', m.brass, x, y, -0.61, 0.456, 0.072, 0.456)
      put('rib', m.copper, x, y - 0.109, -0.61, 0.429, 0.113, 0.429)
    }
    for (let j = 0; j < 4; j++) {
      const y = 0.28 + j * 0.163
      const x = (3.221 + j * 0.24) * s
      const duct = cable(
        [
          [x, 7.88, -1.49],
          [x, 4.876, -1.465],
          [x * 0.86, 4.213 - 1.01 * y, -1.066],
          [x * 0.71, 3.965 - 1.21 * y, -1.013],
          [0, 3.33 - 1.4 * y, -0.934],
          [-x * 0.721, 1.43 + y, -1.178],
        ],
        0.103 - j * 0.009,
        56,
      )
      attach(root, j % 2 ? m.brass : m.copper, duct, 0, 0, 0)
    }
  }
  for (const r of [2.414, 2.526, 3.17, 3.32, 3.382]) {
    put('circ', m.blue, 0, centre, -3.11, r, r, 4.84)
    put('circ', m.copper, 0, centre, -2.974, r, r, 1.141)
  }
  for (let i = 0; i < 72; i++) {
    const a = (PI * i) / 36
    put(
      'box',
      m.blue,
      2.811 * sin(a),
      centre + 2.811 * cos(a),
      -3.136,
      0.122,
      i % 3 ? 0.581 : 1.074,
      0.167,
      0,
      0,
      -a,
    )
    put('rib', m.copper, 2.823 * sin(a), centre + 2.823 * cos(a), -3.016, 0.087, 0.134, 0.087, PI / 2)
  }
  put('rib', m.steel, 0, centre, -3.092, 4.684, 0.489, 4.684, PI / 2)
  put('rib', m.blue, 0, centre, -2.913, 4.439, 0.259, 4.439, PI / 2)
  for (let i = 0; i < 23; i++) {
    const y = i * 0.171 - 1.881
    const width = Math.sqrt(4.432 - y * y) * 2
    put('box', m.steel, 0, centre + y, -2.734, width, 0.049, 0.079)
  }
  put('box', m.stone, 0, -0.243, 0, 24, 0.482, 18)
  for (let i = 0; i < 3; i++) {
    const r = 1.485 - 0.193 * i
    put('round', m.steel, 0, 0.099 + 0.119 * i, 0, r * 2, 0.174, r * 2)
    put('circ', m.brass, 0, 0.173 + 0.121 * i, 0, r * 0.962, r * 0.962, 1.414, PI / 2)
  }
  put('circ', m.wire, 0, 0.424, 0, 0.923, 0.923, 0.842, PI / 2)
  finish()
}

function chassis(root, m) {
  const { put, finish } = casting(root, shaped)
  const pad = (x, y, r, d, max) => {
    put('round', m.steel, x, y, -0.164, r * 2, 0.166, r * 2, PI / 2)
    put('round', m.night, x, y, -0.078, (r - 0.049) * 2, 0.078, (r - 0.049) * 2, PI / 2)
    put('circ', m.brass, x, y, -0.032, r, r, 1.853)
    put('circ', m.gold, x, y, -0.013, r - 0.063, r - 0.063, 1.637)
    put('circ', m.copper, x, y, -0.022, r - 0.102, r - 0.102, 2.721)
    put('circ', m.steel, x, y, -0.031, r * 0.48, r * 0.48, 1.341)
    put('circ', m.copper, x, y, -0.018, r * 0.422, r * 0.422, 0.871)
    put('round', m.blue, x, y, -0.012, d, 0.056, d, PI / 2)
    for (let j = 0; j < max; j++) {
      const a = (j * PI * 2) / max
      if (j % (max / 4) === 0) continue
      put(
        'box',
        j % 2 ? m.steel : m.gold,
        x + sin(a) * (r - 0.017),
        y + cos(a) * (r - 0.017),
        -0.003,
        0.031,
        0.047,
        0.021,
        0,
        0,
        -a,
      )
      if (j % 6 === 0) {
        put('rib', m.brass, x + sin(a) * 0.5, y + cos(a) * 0.5, -0.016, 0.076, 0.061, 0.076, PI / 2)
      }
    }
  }
  put('block', m.brass, 0, 0, -0.321, 3.423, 3.437, 0.211)
  put('block', m.steel, 0, 0, -0.224, 3.346, 3.342, 0.091)
  put('block', m.blue, 0, 0, -0.168, 3.108, 3.109, 0.121)
  put('rib', m.brass, 0, 0, -0.054, 0.497, 0.176, 0.497, PI / 2)
  put('rib', m.blue, 0, 0, 0.028, 0.409, 0.096, 0.409, PI / 2)
  put('pin', m.edge, 0, 0, 0.105, 0.177, 0.281, 0.195)
  for (const s of halves) {
    put('block', m.steel, 2.458 * s, 0, -0.376, 1.471, 3.368, 0.379)
    put('block', m.brass, 2.454 * s, 0, -0.233, 1.416, 3.244, 0.162)
    put('block', m.blue, 2.458 * s, 0, -0.201, 1.381, 3.159, 0.186)
    put('box', m.copper, 3.241 * s, 0, -0.291, 0.113, 2.864, 0.123)
    for (const d of halves) {
      put('block', m.brass, 2.459 * s, d * 1.642, -0.23, 1.574, 0.128, 0.401)
      put('box', m.steel, 2.459 * s, d * 1.645, 0.015, 1.314, 0.042, 0.043)
      put('block', m.blue, 1.43 * s, d * 1.445, -0.097, 0.436, 0.436, 0.201)
      put('round', m.brass, 1.43 * s, d * 1.445, 0.007, 0.264, 0.063, 0.264, PI / 2)
      put('rib', m.steel, 1.43 * s, d * 1.445, 0.062, 0.157, 0.088, 0.157, PI / 2)
      put('box', m.gold, 1.43 * s, d * 1.445, 0.109, 0.114, 0.019, 0.004, 0, 0, d * 0.391 * s)
      for (let j = -1; j <= 1; j++) {
        const x = 1.625 * s
        put('rib', m.copper, x, d * (1.337 + 0.131 * j), -0.011, 0.037, 0.111, 0.037, PI / 2)
      }
    }
    for (let i = -4; i <= 4; i++)
      put('box', m.steel, 2.455 * s + 0.103 * i, 0, -0.018, 0.067, 0.107, 0.041, 0, 0, -0.271)
  }
  for (const [x, y] of points) pad(x, y, 0.668, 0.391, 48)
  for (const [x, y] of rack) pad(x, y, 0.638, 0.236, 24)
  finish()
}
// The five bars are the actual signal path. Each lamp lights only when
// the incoming socket, the part family and the preceding bars all agree.
export function works(scene, m, clock) {
  const environment = new T.Group()
  scene.add(environment)
  furnace(environment, m, clock)
  const panel = new T.Group()
  environment.add(panel)
  panel.position.y = centre
  chassis(panel, m)
  // The entire path rotates as a single piece with the winding selector.
  // Batch its brass and insulating casings across all five sockets. Only
  // the emissive inserts need a separate material per contact.
  const path = new T.Group()
  panel.add(path)
  const lights = []
  const { put, finish } = casting(path, shaped)
  for (const [j, entry] of [3, 3, 0, 1, 3].entries()) {
    const signal = m.edge.clone()
    lights.push(signal)
    const centre = contact(points[Math.min(j, 3)], entry, 0.777)
    function add(shape, material, across, along, z, w, h, d, angled = false) {
      const offset = contact(centre, entry, along)
      const [x, y] = contact(offset, entry + 1, across)
      // A circular end cap is symmetric around the local z axis.
      put(shape, material, x, y, z, w, h, d, angled ? PI / 2 : 0, 0, angled ? 0 : (-entry * PI) / 2)
    }
    for (const s of halves) add('box', m.brass, s * 0.082, 0, 0.052, 0.043, 0.481, 0.153)
    add('block', m.night, 0, 0, 0.078, 0.164, 0.479, 0.173)
    add('box', signal, 0, 0, 0.177, 0.083, 0.4, 0.016)
    if (j === 0 || j === 4) {
      add('round', m.gold, 0, 0.089, 0.139, 0.191, 0.122, 0.191, true)
      add('round', signal, 0, 0.091, 0.213, 0.134, 0.061, 0.134, true)
    }
  }
  finish()
  function connect(config, n) {
    path.rotation.z = (-config.path[0] * PI) / 2
    for (const [j, signal] of lights.entries()) {
      signal.color.setHex(n >= j ? 0xb5f5ff : 0x735951)
      signal.emissive.setHex(n >= j ? 0x5ce8ff : 0x9f4f28)
      signal.emissiveIntensity = n >= j ? 2.871 : 0.463
    }
  }
  return { environment, panel, connect }
}
