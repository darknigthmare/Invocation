import * as T from 'three'
import { casting } from './metalwork.js'
import { attach, die } from './retort-cabinet.js'
import { centre, lens, spot, wavelengths } from './parallax-rules.js'

const { PI, cos, sin } = Math
const halves = [-1, 1]
const hub = () => new T.CylinderGeometry(0.5, 0.5, 1, 112)
function dial(p, material, r, thick, z, clockwise = 0) {
  return attach(p, material, new T.TorusGeometry(r, thick, 8, 96), 0, 0, z, 0, 0, clockwise)
}
function child(parent, x = 0, y = 0, z = 0) {
  const node = new T.Group()
  node.position.set(x, y, z)
  parent.add(node)
  return node
}
function reticle(clock) {
  const uniform = {
    clock,
    beacon: { value: new T.Vector2() },
    tint: { value: new T.Color() },
    axis: { value: new T.Vector3() },
    strength: { value: 0 },
    spin: { value: 0 },
    gain: { value: 0 },
    exposed: { value: 0 },
  }
  const screen = new T.Mesh(
    new T.CircleGeometry(lens, 120),
    new T.ShaderMaterial({
      uniforms: uniform,
      vertexShader: `
      varying vec2 xy;
      void main(){
        xy=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
      fragmentShader: `
      varying vec2 xy;
      uniform float clock,strength,spin,gain,exposed;
      uniform vec2 beacon;
      uniform vec3 tint,axis;
      float rnd(vec2 p){
        vec3 a=fract(vec3(p.xyx)*vec3(.317,.429,.173));
        a+=dot(a,a.yzx+26.82);
        return fract((a.x+a.y)*a.z);
      }
      float line(float d,float w,float aa){return 1.-smoothstep(w,w+aa,abs(d));}
      void main(){
        float r=length(xy),a=atan(xy.x,xy.y);
        float px=max(.0006,length(fwidth(xy)));
        vec2 p=xy*1.827+vec2(.397,.281)*clock*.014;
        vec3 c=vec3(.004,.009,.025)+vec3(.006,.026,.067)*(1.-r*.49);
        for(int i=0;i<3;i++){
          vec2 b=fract(p),k=floor(p);
          float prob=rnd(k+.318);
          vec2 loc=.183+.636*vec2(rnd(k),rnd(k+.665));
          float d=distance(b,loc);
          c+=vec3(.67,.9,1.)*prob*prob*(1.-smoothstep(.007,.018+px*2.,d));
          c+=tint*.008/(.9+d*10.);
          p=p*2.83+4.72;
        }
        vec3 gold=vec3(1.,.51,.19),ice=vec3(.123,.802,.923);
        // Fixed reticle, brightening each meridian independently.
        float grid=line(fract(r*5.49+.5)-.5,.004,px*3.)*.169;
        grid+=.152*line(sin(a*6.)*r,.0005,px*.51);
        c+=mix(vec3(.224,.556,1.),gold,.324)*grid*smoothstep(.15,.55,r);
        c+=mix(gold*.63,ice,axis.x)*line(xy.x,.001,px)*smoothstep(.122,.221,r);
        c+=mix(gold*.63,ice,axis.y)*line(xy.y,.001,px)*smoothstep(.122,.221,r);
        float band=abs(fract(a*1.27324+.5)-.5);
        float tick=line(fract(a*15.2789+.5)-.5,.092,px*13.);
        c+=gold*(line(r-1.383,.003,px)+tick*line(r-1.309,.011+.042*step(band,.052),px))*.72;
        float polar=length(xy-1.155*vec2(sin(spin),cos(spin)));
        c+=mix(gold,ice,axis.z)*(line(polar-.082,.009,px)+.44*exp(-21.*polar));
        c+=mix(gold,ice,axis.z)*line(r-1.155,.003,px)*.47;
        c+=gold*(line(r-.213,.004,px)+line(r-.129,.002,px));
        vec2 q=xy-beacon;
        float d=length(q);
        float ray=exp(-19.*d)*(.8+.24*sin(clock*3.94));
        float twinkle=pow(max(0.,1.-min(abs(q.x),abs(q.y))*72.),2.)*exp(-6.*d);
        float rings=line(d-.094,.005,px)+.73*line(d-.07,.002,px);
        float ping=fract(.659*clock)*.354;
        rings+=.436*line(d-ping,.001,px)*(.35-ping);
        c+=tint*(ray*2.6+twinkle*2.7+rings)*mix(1.,.21,exposed);
        c+=tint*(.027+.071*strength)*pow(r/1.53,7.);
        c+=tint*(.12*gain+.09*exposed)*exp(-r);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  return { screen, uniform }
}

function rotor(base, m) {
  const g = child(base)
  const { put, finish } = casting(g, { ...die, hub })
  for (const s of halves) {
    dial(g, s === 1 ? m.gold : m.copper, s === 1 ? 1.71 : 1.602, 0.018, 0.134)
    dial(g, m.night, 1.655, 0.076, 0.087)
  }
  for (let i = 0; i < 96; i++) {
    const a = (PI * i) / 48,
      major = i % 12 === 0
    const r = major ? 1.639 : 1.673
    put(
      'box',
      major ? m.gold : m.brass,
      r * sin(a),
      r * cos(a),
      0.177,
      major ? 0.045 : 0.018,
      major ? 0.134 : 0.058,
      0.023,
      0,
      0,
      -a,
    )
    if (major) {
      put('pin', m.brass, 1.723 * sin(a), 1.723 * cos(a), 0.215, 0.127, 0.225, 0.113, 0, 0, -a)
      put(
        'pin',
        i === 0 ? m.edge : m.ivory,
        1.723 * sin(a),
        1.723 * cos(a),
        0.263,
        0.063,
        0.125,
        0.061,
        0,
        0,
        -a,
      )
    }
  }
  finish()
  return g
}

export function sextant(root, m, clock) {
  const g = child(root, 0, centre, 0.02)
  const { screen, uniform } = reticle(clock)
  screen.position.z = -0.109
  g.add(screen)
  const { put, finish } = casting(g, { ...die, hub })
  const { gold, brass, copper, steel, night, wire, blue, edge, stone } = m
  // The brass axle, frame and counterweight stay in the room when
  // the user steps round the glass to examine a recovered print.
  put('hub', blue, 0, 0, -0.246, 3.682, 0.245, 3.682, PI / 2)
  put('hub', brass, 0, 0, -0.15, 3.541, 0.062, 3.541, PI / 2)
  for (const [r, thick, z, c] of [
    [1.476, 0.023, -0.082, gold],
    [1.538, 0.049, -0.015, brass],
    [1.755, 0.036, 0.053, gold],
    [1.814, 0.083, -0.044, copper],
    [1.928, 0.078, -0.103, steel],
    [2.014, 0.016, -0.052, gold],
    [2.043, 0.017, -0.064, brass],
    [2.126, 0.013, -0.118, gold],
  ])
    dial(g, c, r, thick, z)
  for (let i = 0; i < 144; i++) {
    const a = (i * PI) / 72,
      major = i % 12 === 0,
      middle = i % 3 === 0
    const r = 1.909
    put(
      'rib',
      middle ? gold : brass,
      r * sin(a),
      r * cos(a),
      0.012,
      middle ? 0.042 : 0.017,
      middle ? 0.164 : 0.081,
      middle ? 0.042 : 0.017,
      0,
      0,
      -a,
    )
    if (major) {
      put('pin', blue, 2.025 * sin(a), 2.025 * cos(a), 0.084, 0.294, 0.31, 0.16, 0, 0, -a)
      put('circ', gold, 2.025 * sin(a), 2.025 * cos(a), 0.121, 0.122, 0.122, 1.28)
      put('pin', edge, 2.025 * sin(a), 2.025 * cos(a), 0.17, 0.055, 0.104, 0.072, 0, 0, -a)
    } else if (middle) put('rivet', gold, 2.063 * sin(a), 2.063 * cos(a), -0.061, 0.045, 0.045, 0.056)
  }
  for (const s of halves) {
    // Gimbals. A rear latitude ring pitches on the line through both handles.
    put('baluster', stone, s * 2.188, -1.082, 0, 0.375, 2.076, 0.373)
    put('rib', steel, s * 2.213, 0, 0, 0.096, 0.421, 0.096, 0, 0, PI / 2)
    put('hub', brass, s * 2.182, 0, 0, 0.408, 0.274, 0.408, PI / 2)
    put('hub', night, s * 2.182, 0, 0.137, 0.291, 0.066, 0.291, PI / 2)
    put('pin', gold, s * 2.182, 0, 0.206, 0.113, 0.179, 0.139)
    for (const y of [-0.235, -0.445, -1.811, -1.943]) put('hub', gold, s * 2.188, y, 0, 0.377, 0.041, 0.377)
    put('box', night, s * 2.188, -1.048, 0.043, 0.08, 1.258, 0.171)
    put('box', wire, s * 2.188, -1.048, 0.137, 0.021, 1.234, 0.024)
  }
  // An ivory fixed marker reads the luminous index on the phase ring.
  put('pin', gold, 0, 1.599, 0.26, 0.18, 0.362, 0.084)
  put('pin', edge, 0, 1.533, 0.31, 0.054, 0.21, 0.057)
  finish()
  const drum = rotor(g, m)
  const lat = child(g, 0, 0, -0.386)
  dial(lat, m.brass, 2.219, 0.037, 0)
  dial(lat, m.gold, 2.267, 0.012, 0)
  const meridian = child(g, 0, 0, -0.487)
  const arc = casting(meridian, die)
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6
    arc.put(
      'pin',
      i % 2 ? m.brass : m.copper,
      2.269 * sin(a),
      2.269 * cos(a),
      0,
      0.211,
      0.363,
      0.173,
      0,
      0,
      -a,
    )
    arc.put(
      'pin',
      i === 0 ? edge : m.gold,
      2.292 * sin(a),
      2.292 * cos(a),
      0.069,
      0.063,
      0.229,
      0.081,
      0,
      0,
      -a,
    )
  }
  arc.finish()
  function pose(data, k, beat, exposed) {
    const { wheels, needle, strength } = data
    const [x, y, z] = wheels
    const [a, b, c] = needle
    drum.rotation.z = (-z * PI) / 4
    meridian.rotation.z = (-x * PI) / 6
    lat.rotation.x = 0.37 + y * 0.154
    uniform.beacon.value.set(...spot(a, b))
    uniform.tint.value.setHex(wavelengths[k])
    uniform.axis.value.set(Number(a === 0), Number(b === 0), Number(c === 0))
    uniform.spin.value = (c * PI) / 4
    uniform.strength.value = strength * 0.01
    uniform.gain.value = beat
    uniform.exposed.value = Number(exposed)
  }
  return { group: g, pose }
}
