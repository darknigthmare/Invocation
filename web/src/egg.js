import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const pi = Math.PI,
  tau = pi * 2
const gold = 0xe7a352,
  bronze = 0x91532e,
  enamel = 0x23162a
const eggs = {
  'INF-3': { shell: 0x811c2d, light: 0xff4519, rows: 14, columns: 20, spires: 2, seed: 33 },
  'INF-4': { shell: 0x302339, light: 0xff991a, rows: 11, columns: 16, spires: 3, seed: 47 },
  'SPE-1': { shell: 0x266275, light: 0x43f7ff, rows: 13, columns: 24, spires: 1, seed: 61 },
}

// Scales share curved boundaries. Each row is offset by half a scale, so
// the edge of a shield meets the points of the two shields above it.
function shellGeometry({ rows, columns }) {
  const pos = [],
    uv = [],
    scale = [],
    triangles = []
  const nx = 8,
    ny = 6
  for (let row = 0; row < rows; row++)
    for (let col = 0; col < columns; col++) {
      const start = pos.length / 3
      for (let j = 0; j <= ny; j++)
        for (let i = 0; i <= nx; i++) {
          const u = i / nx,
            v = j / ny
          const a = (col + 0.5 * (row % 2) + u) / columns
          const scallop = 0.29 * Math.cos(tau * u)
          const bottom = row === 0 ? 0 : row + scallop
          const top = row === rows - 1 ? rows : row + 1 - scallop
          const b = (bottom * (1 - v) + top * v) / rows
          const y = -Math.cos(pi * b)
          const arc = Math.sin(pi * b)
          const relief = Math.pow(Math.sin(pi * u) * Math.sin(pi * v), 0.55)
          const ridge = Math.exp(-Math.abs(u - 0.5) * 15)
          const r = arc * (0.451 - 0.088 * y + relief * (0.032 - 0.019 * v + 0.009 * ridge))
          pos.push(r * Math.sin(tau * a), 0.642 * y, r * Math.cos(tau * a))
          uv.push(a, b)
          scale.push(u, v)
          if (i < nx && j < ny) {
            const k = start + j * (nx + 1) + i
            triangles.push(k, k + 1, k + nx + 1, k + 1, k + nx + 2, k + nx + 1)
          }
        }
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setAttribute('shield', new T.Float32BufferAttribute(scale, 2))
  geo.setIndex(triangles)
  geo.computeVertexNormals()
  return geo
}

// Store the distance to the nearest fracture and its time of arrival in
// one small map. Sampling it by incubation progress makes saves and still
// photographs deterministic, even when motion is turned off.
function fractures(seed) {
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const size = 512
  const pixels = new Uint8Array(size * size * 2)
  function segment(x, y, dx, dy, start, end, width) {
    const reach = 8.2 * width
    for (
      let j = Math.max(0, Math.floor(y + Math.min(0, dy) - reach));
      j < Math.min(size, y + Math.max(0, dy) + reach);
      j++
    ) {
      for (let i = Math.floor(x + Math.min(0, dx) - reach); i < x + Math.max(0, dx) + reach; i++) {
        const t = T.MathUtils.clamp(((i - x) * dx + (j - y) * dy) / (dx * dx + dy * dy), 0, 1)
        const d = Math.hypot(i - x - dx * t, j - y - dy * t)
        const value = Math.round(255 * (1 - d / reach))
        const k = (j * size + ((i + size) % size)) * 2
        if (value <= pixels[k]) continue
        pixels[k] = value
        pixels[k + 1] = Math.min(255, 255 * (start + (end - start) * t))
      }
    }
  }
  for (let i = 0; i < 6; i++) {
    let x = (i * size) / 6 + rand() * 12 - 6,
      y = size * (0.81 + 0.11 * rand())
    const delay = i === 0 ? 0.025 : 0.07 + rand() * 0.19
    for (let j = 0; j < 20; j++) {
      const dx = rand() * 23 - 11.5,
        dy = -8 - rand() * 12,
        age = delay + j * 0.036
      segment(x, y, dx, dy, age, age + 0.036, 1.02 - j * 0.015)
      x += dx
      y += dy
      if (j % 3 === 1) {
        const direction = rand() > 0.5 ? 1 : -1
        let px = x,
          py = y
        for (let k = 0; k < 6; k++) {
          const tx = (4 + rand() * 9) * direction,
            ty = rand() * 19 - 12
          segment(px, py, tx, ty, age + 0.036 + k * 0.029, age + 0.065 + k * 0.029, 0.74 - k * 0.073)
          px += tx
          py += ty
        }
      }
    }
  }
  const map = new T.DataTexture(pixels, size, size, T.RGFormat)
  map.wrapS = T.RepeatWrapping
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

const lightModel = `
  uniform float t, growth, pulse;
  uniform vec3 fire;
  varying vec3 eye, n;
  vec3 reflectedHall(vec3 r) {
    float vault=smoothstep(.22,.62,r.y)*(.24+.76*smoothstep(.35,.9,cos(r.x*13.)));
    float left=pow(max(0.,dot(r,vec3(-.84,.48,.25))),12.);
    float right=pow(max(0.,dot(r,vec3(.75,.16,.64))),24.);
    float candles=exp(-abs(r.y+.29)*9.)*(.54+.46*cos(14.*r.x));
    return vec3(.51,.81,1.)*(vault*1.35+left*4.)
          +vec3(1.,.51,.19)*(right*5.+1.57*candles+.24*max(0.,-r.y));
  }
`
const display = `
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`
function shell(spec, uniforms, map) {
  const material = new T.ShaderMaterial({
    uniforms: { ...uniforms, cracks: { value: map }, pigment: { value: new T.Color(spec.shell) } },
    transparent: true,
    vertexShader: `
      attribute vec2 shield;
      varying vec3 eye,n;
      varying vec4 st;
      void main(){
        st=vec4(uv,shield);
        vec4 p=modelViewMatrix*vec4(position,1.);
        eye=-p.xyz;
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:
      lightModel +
      `
      uniform vec3 pigment;
      uniform sampler2D cracks;
      varying vec4 st;
      void main(){
        vec3 view=normalize(eye),normal=normalize(n);
        vec3 ray=reflect(-view,normal);
        float edge=pow(1.-clamp(dot(view,normal),0.,1.),3.);
        vec2 fault=texture2D(cracks,st.xy).rg;
        float open=smoothstep(.0,.10,growth)*smoothstep(-.063,.008,growth-fault.g);
        float hot=open*pow(fault.r,4.);
        float flash=open*smoothstep(.73,.97,fault.r);
        float vein=abs(st.z-.5);
        float rim=min(.5-vein,min(st.w,1.-st.w));
        float ridge=exp(-vein*49.)*sin(st.w*3.14159);
        float key=max(0.,dot(normal,vec3(-.59,.48,.64)));
        float cloud=.5+.5*sin(st.x*37.699+cos(st.y*13.+t*.42)*2.+sin(st.y*31.-t*.62));
        float ember=pow(.5+.5*cos(st.y*6.283-3.14),2.)*(.35+.65*cloud);
        float glow=.19+.13*pulse+.27*growth;
        vec3 color=pigment*(.17+key+.46*cloud)*(.63+.37*smoothstep(.0,.08,rim));
        color+=reflectedHall(ray)*(.086+.12*edge);
        color+=fire*(glow*(.68*ember+.42*edge)+.21*ridge+.148*exp(-rim*46.));
        color+=fire*(hot*(2.15+pulse)+flash*1.9)+vec3(1.,.82,.54)*flash*.88;
        float alpha=min(1.,.76+.18*edge+.24*hot+.065*cloud);
        gl_FragColor=vec4(color,alpha);
    ` +
      display,
  })
  return new T.Mesh(shellGeometry(spec), material)
}

function astrolabe(spec, uniforms) {
  const details = []
  function part(geometry, color, x = 0, y = 0, z = 0, threshold = 2) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    g.translate(x, y, z)
    const c = new T.Color(color)
    const tint = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)
    for (let i = 0; i < tint.count; i++) tint.setXYZW(i, c.r, c.g, c.b, threshold)
    g.setAttribute('paint', tint)
    details.push(g)
  }
  const hoop = (r, w) => new T.TorusGeometry(r, w, 7, 72)
  const stone = (w, h = w) => new T.OctahedronGeometry(1).scale(w, h, w)
  // The inner membrane absorbs transmitted light, leaving the edge of
  // the shell clear. Its pulse is visible through the translucent scales.
  const heart = new T.SphereGeometry(1, 32, 20)
  const p = heart.attributes.position
  for (let i = 0; i < p.count; i++) {
    const r = 0.413 - 0.074 * p.getY(i)
    p.setXYZ(i, r * p.getX(i), 0.576 * p.getY(i), r * p.getZ(i))
  }
  heart.computeVertexNormals()
  part(heart, spec.light, 0, 0.024, 0, 3)
  // Turned enamel bowl with a gilt foot, set with twelve progress stones.
  const bowl = [
    [0, -0.897],
    [0.314, -0.897],
    [0.366, -0.865],
    [0.29, -0.825],
    [0.283, -0.795],
    [0.399, -0.766],
    [0.454, -0.69],
    [0.459, -0.636],
    [0.413, -0.612],
    [0.251, -0.66],
    [0, -0.67],
  ]
  part(
    new T.LatheGeometry(
      bowl.map((p) => new T.Vector2(...p)),
      48,
    ),
    enamel,
  )
  for (const [h, r, w, c] of [
    [-0.881, 0.35, 0.017, gold],
    [-0.834, 0.326, 0.011, bronze],
    [-0.792, 0.29, 0.012, gold],
    [-0.759, 0.399, 0.018, bronze],
    [-0.692, 0.453, 0.011, gold],
    [-0.632, 0.452, 0.023, gold],
  ]) {
    part(hoop(r, w).rotateX(pi / 2), c, 0, h)
  }
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24
    const x = Math.sin(a),
      z = Math.cos(a)
    part(
      stone(i % 2 ? 0.014 : 0.031, 0.033),
      i % 2 ? gold : spec.light,
      0.464 * x,
      -0.663,
      0.464 * z,
      i % 2 ? 2 : (((i / 2 + 3) % 6) + 1) / 6,
    )
    if (i % 3 === 0) {
      const curve = []
      for (let j = 0; j <= 6; j++) {
        const u = j / 6,
          r = 0.39 + 0.082 * Math.sin(u * pi)
        curve.push(new T.Vector3(x * r, -0.76 + 0.36 * u, z * r))
      }
      part(new T.TubeGeometry(new T.CatmullRomCurve3(curve), 12, 0.016, 6), gold)
      part(stone(0.035, 0.081), bronze, 0.39 * x, -0.419, 0.39 * z)
    }
  }

  // Twin armillary circles with a graduated dial on the outer meridian.
  for (const sign of [-1, 1]) {
    part(hoop(0.714, 0.019).rotateY(sign * 0.48), bronze)
    part(hoop(0.682, 0.008).rotateY(sign * 0.48), gold)
    part(stone(0.074, 0.103), gold, 0.68 * sign, 0)
    part(stone(0.047, 0.063), spec.light, 0.685 * sign, 0, 0.048, 0)
    const vine = [
      [0.546, 0.504],
      [0.471, 0.681],
      [0.318, 0.75],
      [0.274, 0.696],
      [0.313, 0.652],
      [0.378, 0.695],
    ].map(([x, y]) => new T.Vector3(x * sign, y, 0.009))
    part(new T.TubeGeometry(new T.CatmullRomCurve3(vine), 24, 0.011, 5), gold)
    part(stone(0.031, 0.041), spec.light, 0.378 * sign, 0.695, 0.009, 0)
    const strip = new T.RingGeometry(0.69, 0.742, 72)
    part(strip.rotateY(sign === 1 ? 0 : pi), enamel, 0, 0, 0.002 * sign)
  }
  part(hoop(0.742, 0.012), gold)
  part(hoop(0.691, 0.014), gold)
  for (let i = 0; i < 72; i++) {
    const a = (tau * i) / 72
    const x = Math.cos(a),
      y = Math.sin(a)
    const major = i % 6 === 0
    const notch = new T.BoxGeometry(major ? 0.092 : 0.027, major ? 0.013 : 0.008, 0.022).rotateZ(a)
    part(notch, major ? gold : bronze, 0.72 * x, 0.72 * y)
    if (major) part(stone(0.037), spec.light, 0.718 * x, 0.718 * y, 0.035, (i / 6 + 1) / 12)
  }
  // The diablotin carries two horns, Cerberus a three-pronged crown
  // and the spectre one long crystal on its meridian.
  for (let i = 0; i < spec.spires; i++) {
    const a = (i - (spec.spires - 1) / 2) * 0.38
    const x = Math.sin(a),
      y = Math.cos(a)
    part(hoop(0.074, 0.013), gold, 0.772 * x, 0.772 * y)
    part(stone(0.057, 0.104).rotateZ(-a), spec.light, 0.782 * x, 0.782 * y, 0.008, 0)
    for (const s of [-1, 1]) {
      const twig = new T.ConeGeometry(0.017, 0.168, 6).rotateZ(-a + 0.33 * s)
      part(twig, gold, 0.806 * x + 0.054 * s, 0.806 * y)
    }
  }
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      attribute vec4 paint;
      varying vec4 tint;
      varying vec3 eye,n;
      void main(){
        tint=paint;
        vec4 p=modelViewMatrix*vec4(position,1.);
        eye=-p.xyz; n=normalMatrix*normal;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:
      lightModel +
      `
      varying vec4 tint;
      void main(){
        vec3 normal=normalize(n), view=normalize(eye);
        float key=max(0.,dot(normal,vec3(-.59,.48,.64)));
        vec3 sky=reflectedHall(reflect(-view,normal));
        vec3 color=tint.rgb*(.18+.63*key+sky)+sky*.082;
        if(tint.a<1.5){
          float lit=step(tint.a-.0001,growth);
          color=tint.rgb*(.09+.18*key+lit*(1.08+.77*pulse))+sky*.19;
        } else if(tint.a>2.5) {
          float h=dot(view,normal);
          float strands=.5+.5*cos(normal.y*16.+3.*sin(normal.x*6.+t*.41)+t*.7);
          color=fire*max(0.,h)*(.18+.43*growth)*(.23+.68*strands+.6*pulse);
        }
        gl_FragColor=vec4(color,1.);
    ` +
      display,
  })
  return new T.Mesh(mergeGeometries(details), material)
}

function embers(uniforms) {
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(new Float32Array(126 * 3), 3))
  geo.boundingSphere = new T.Sphere(new T.Vector3(), 1.1)
  const mat = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float t, growth;
      varying float strength;
      void main(){
        float i=float(gl_VertexID);
        float q=fract(i*.618034),s=fract(i*.41421);
        float a=q*6.283+t*(.34+.16*s);
        float r=.51+.183*s;
        vec3 p=vec3(sin(a)*r,.47*sin(a+2.*s+t*.29)+.164*sin(i*7.),cos(a)*r);
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp((8.+q*14.)/-view.z,1.,9.);
        strength=(.55+.45*sin(i+t*2.7))*(.44+.56*growth);
      }`,
    fragmentShader: `
      uniform vec3 fire;
      varying float strength;
      void main(){
        float d=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(fire*2.+.47,strength*(1.-smoothstep(.0,1.,d)));
      }`,
  })
  const sparks = new T.Points(geo, mat)
  sparks.renderOrder = 6
  return sparks
}

export function createEgg(family) {
  const spec = eggs[family]
  if (!Object.hasOwn(eggs, family)) throw new RangeError('Unknown egg family ' + family)
  const group = new T.Group()
  const uniforms = {
    t: { value: 0 },
    growth: { value: 0 },
    pulse: { value: 0 },
    fire: { value: new T.Color(spec.light) },
  }
  const map = fractures(spec.seed)
  const orb = shell(spec, uniforms, map)
  const dial = astrolabe(spec, uniforms)
  group.add(dial, orb, embers(uniforms))
  function update(t, dt, growth = 0) {
    uniforms.t.value = t
    uniforms.growth.value = T.MathUtils.clamp(growth, 0, 1)
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.43)
    uniforms.pulse.value = pulse
    orb.position.y = 0.024 + 0.024 * Math.sin(t * 1.36)
    orb.rotation.y = 0.28 * Math.sin(t * 0.61)
    orb.scale.setScalar(1 + 0.011 * pulse)
    dial.rotation.y = 0.123 * Math.sin(t * 0.54)
  }
  function dispose() {
    group.removeFromParent()
    for (const child of group.children) {
      child.geometry.dispose()
      child.material.dispose()
    }
    map.dispose()
    group.clear()
  }
  update(0, 0)
  return { group, update, dispose }
}
