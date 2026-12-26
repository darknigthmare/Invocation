import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const pi = Math.PI,
  tau = pi * 2
const gold = 0xffc270,
  brass = 0xd88739,
  bronze = 0x844120,
  ebony = 0x171626,
  gilt = 0xffdc92,
  patina = 0x195359,
  teal = 0x26e9dc
const axle = 0.655,
  span = 0.88,
  rim = -0.89
const vec = (x, y, z) => new T.Vector3(x, y, z)

// The balance lives under the same blue vault and warm candles as the relics.
// A per-vertex finish lets chased brass, lacquer, gems and the central lamp
// share a shader without needing a cube-map texture or extra scene lights.
function finish() {
  return new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, level: { value: 0 } },
    vertexShader: `
      attribute vec4 alloy;
      varying vec4 paint;
      varying vec3 localPos, eye, n;
      void main(){
        paint=alloy;
        localPos=position;
        n=normalMatrix*normal;
        vec4 p=modelViewMatrix*vec4(position,1.);
        eye=-p.xyz;
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader: `
      uniform float time,level;
      varying vec4 paint;
      varying vec3 localPos,eye,n;
      float grain(vec2 p){
        vec3 q=fract(p.xyx*vec3(.1031,.103,.0973));
        q+=dot(q,q.yzx+33.33);
        return fract((q.x+q.y)*q.z);
      }
      vec3 hall(vec3 r) {
        float ribs=smoothstep(.04,.44,abs(cos(r.x*12.+.4*r.z)));
        float vault=(.18+.82*ribs)*smoothstep(.05,.81,r.y);
        float window=pow(max(dot(r,normalize(vec3(-.84,.51,.28))),0.),14.);
        float key=pow(max(dot(r,normalize(vec3(.58,.42,.71))),0.),32.);
        float fire=exp(-abs(r.y+.31)*12.)*(.25+.75*pow(abs(cos(r.x*10.)),3.));
        return vec3(.52,.81,1.)*(vault*1.6+window*5.)+
               vec3(1.,.61,.28)*(fire*2.7+key*5.7+.23*max(-r.y,0.));
      }
      void main(){
        vec3 N=normalize(n), V=normalize(eye);
        vec3 R=reflect(-V,N), light=hall(R);
        float edge=pow(1.-clamp(dot(N,V),0.,1.),3.);
        float key=max(0.,dot(N,normalize(vec3(-.43,.67,.67))));
        float dust=grain(floor((localPos.xy+localPos.z*.31)*600.));
        vec3 base=paint.rgb;
        float scratch=.86+.11*dust+.03*sin(localPos.y*1220.+localPos.x*17.);
        vec3 c=base*(.16+.63*key+light)*scratch+vec3(1.,.81,.53)*edge*.26+light*.063;
        if(paint.a>.5 && paint.a<1.5){
          c=base*(.34+key*.73)+light*.11+vec3(.19,.42,.61)*edge*.22;
        }else if(paint.a>1.5){
          float glint=pow(max(0.,dot(N,normalize(vec3(sin(time*.8)*.58,.65,1.)))),36.);
          if(paint.a>2.5)base=mix(vec3(1.,.091,.011),vec3(.008,1.,.67),level);
          float inner=.5+.5*cos(R.y*14.+R.x*18.);
          c=base*(.24+.32*key+edge*.87+.66*inner+light*.38)+light*.08+glint*vec3(1.,.91,.73);
          if(paint.a>2.5)c+=base*.56;
        }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
}

// Batch every rigid assembly once. The two cargo meshes use cumulative
// draw ranges so changing the dose costs no new geometry or GPU uploads.
function workshop(material) {
  const pieces = [],
    cuts = [0]
  let vertices = 0
  function part(geometry, tint, x = 0, y = 0, z = 0, kind = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    g.deleteAttribute('uv')
    g.translate(x, y, z)
    const color = new T.Color(tint)
    const count = g.attributes.position.count
    const paint = new T.BufferAttribute(new Float32Array(count * 4), 4)
    for (let i = 0; i < count; i++) paint.setXYZW(i, color.r, color.g, color.b, kind)
    g.setAttribute('alloy', paint)
    vertices += count
    pieces.push(g)
  }
  function lathe(profile, color, x = 0, y = 0, z = 0, segments = 40, kind = 0) {
    const g = new T.LatheGeometry(
      profile.map(([r, h]) => new T.Vector2(r, h)),
      segments,
    )
    part(g, color, x, y, z, kind)
  }
  function hoop(r, w, color, x, y, z, horizontal = false) {
    const g = new T.TorusGeometry(r, w, 7, 36)
    if (horizontal) g.rotateX(pi / 2)
    part(g, color, x, y, z)
  }
  function jewel(r, h, d, color, x, y, z, kind = 2) {
    part(new T.DodecahedronGeometry(1).rotateY(0.31).scale(r, h, d), color, x, y, z, kind)
  }
  function wire(points, r, color) {
    const line = new T.CatmullRomCurve3(points.map((p) => vec(...p)))
    part(new T.TubeGeometry(line, points.length * 3, r, 6, false), color)
  }
  function cut() {
    cuts.push(vertices)
  }
  function mesh(name) {
    const g = mergeGeometries(pieces)
    const m = new T.Mesh(g, material)
    m.name = name
    if (cuts.length > 1) m.userData.cuts = cuts
    return m
  }
  return { part, lathe, hoop, jewel, wire, cut, mesh }
}

function plinth(material) {
  const { part, lathe, hoop, jewel, wire, mesh } = workshop(material)
  // Twelve fluted panels sit over a polished basalt foot.
  lathe(
    [
      [0, -0.65],
      [0.38, -0.65],
      [0.414, -0.626],
      [0.414, -0.603],
      [0.36, -0.592],
      [0.34, -0.535],
      [0.27, -0.51],
      [0, -0.51],
    ],
    ebony,
    0,
    0,
    0,
    12,
    1,
  )
  lathe(
    [
      [0.25, -0.522],
      [0.31, -0.503],
      [0.265, -0.48],
      [0.19, -0.448],
      [0.135, -0.39],
      [0.119, -0.31],
      [0.074, -0.25],
      [0.072, 0.45],
      [0.105, 0.52],
      [0.095, 0.69],
      [0, 0.72],
    ],
    bronze,
  )
  for (const [y, r, w, c] of [
    [-0.629, 0.404, 0.011, brass],
    [-0.595, 0.38, 0.012, gold],
    [-0.52, 0.318, 0.012, brass],
    [-0.49, 0.288, 0.009, gold],
    [-0.43, 0.173, 0.013, gold],
    [-0.35, 0.124, 0.015, brass],
    [-0.303, 0.118, 0.008, gilt],
    [-0.264, 0.09, 0.009, gold],
    [0.38, 0.085, 0.014, brass],
    [0.42, 0.081, 0.008, gilt],
    [0.505, 0.1, 0.011, gold],
  ]) {
    hoop(r, w, c, 0, y, 0, true)
  }
  for (let i = 0; i < 12; i++) {
    const a = (tau * (i + 0.5)) / 12,
      s = Math.sin(a),
      c = Math.cos(a)
    const polar = (r, y) => [s * r, y, c * r]
    jewel(0.019, 0.028, 0.019, teal, ...polar(0.345, -0.567))
    wire([polar(0.278, -0.486), polar(0.155, -0.39), polar(0.114, -0.303)], 0.006, gilt)
    part(new T.CylinderGeometry(0.013, 0.017, 0.644, 7), i % 2 ? gold : brass, ...polar(0.073, 0.056))
  }
  // Opposed ogee arches and curled gold leaf supports. Open spaces between
  // the curves keep the column readable in silhouette as the stand turns.
  for (let i = 0; i < 4; i++) {
    const a = (i * pi) / 2
    const p = (r, y) => [r * Math.cos(a), y, r * Math.sin(a)]
    wire([p(0.295, -0.491), p(0.21, -0.37), p(0.175, -0.255), p(0.14, -0.178), p(0.074, -0.11)], 0.015, brass)
    wire([p(0.073, -0.23), p(0.123, -0.31), p(0.181, -0.369), p(0.207, -0.462)], 0.007, gold)
    wire(
      [p(0.07, -0.18), p(0.157, -0.052), p(0.22, 0.047), p(0.197, 0.181), p(0.104, 0.32), p(0.083, 0.454)],
      0.015,
      brass,
    )
    wire([p(0.07, 0.08), p(0.124, 0.016), p(0.183, 0.037), p(0.172, 0.105), p(0.141, 0.117)], 0.009, gold)
    wire([p(0.071, 0.23), p(0.146, 0.145), p(0.142, 0.073)], 0.006, gilt)
    jewel(0.027, 0.064, 0.027, teal, ...p(0.219, 0.062))
    jewel(0.032, 0.025, 0.032, gold, ...p(0.232, -0.409), 0)
  }
  // The axis is carried by a fork behind the rotating beam.
  part(new T.CylinderGeometry(0.092, 0.092, 0.31, 28).rotateX(pi / 2), brass, 0, 0.655, -0.026)
  lathe(
    [
      [0.054, 0.72],
      [0.064, 0.78],
      [0.04, 0.81],
      [0.032, 0.85],
      [0.043, 0.89],
      [0, 1],
    ],
    gold,
    0,
    0,
    -0.076,
    12,
  )
  jewel(0.046, 0.065, 0.046, teal, 0, 0.847, -0.076)
  // Enamel dial with engraved calibration marks and stationary top index.
  for (const sign of [-1, 1]) {
    const z = sign * 0.135
    part(new T.CylinderGeometry(0.154, 0.161, 0.032, 48).rotateX(pi / 2), ebony, 0, axle, z, 1)
    hoop(0.154, 0.009, gold, 0, axle, z + sign * 0.017)
    hoop(0.104, 0.005, brass, 0, axle, z + sign * 0.019)
    for (let k = 0; k < 48; k++) {
      const a = (k * tau) / 48
      part(
        new T.BoxGeometry(k % 6 ? 0.004 : 0.01, k % 6 ? 0.016 : 0.035, 0.008).rotateZ(-a),
        k % 6 ? gold : gilt,
        0.128 * Math.sin(a),
        axle + 0.128 * Math.cos(a),
        z + sign * 0.02,
      )
    }
    for (let k = -3; k <= 3; k++) {
      const a = k * 0.1
      jewel(
        0.008,
        k === 0 ? 0.025 : 0.014,
        0.006,
        k === 0 ? teal : gilt,
        0.183 * Math.sin(a),
        axle + 0.183 * Math.cos(a),
        z + sign * 0.017,
      )
    }
    wire(
      [
        [-0.068, 0.826, z],
        [0, 0.839, z],
        [0.068, 0.826, z],
      ],
      0.005,
      brass,
    )
  }
  return mesh('Socle et cadran')
}

function lever(material) {
  const { part, hoop, jewel, wire, mesh } = workshop(material)
  for (const sign of [-1, 1]) {
    const point = (x, y, z = 0) => [sign * x, y, z]
    // Two edges of a forged bowed beam enclose a pierced repeating leaf.
    wire(
      [point(0.036, 0.073), point(0.22, 0.065), point(0.54, 0.107), point(0.73, 0.092), point(span, 0.01)],
      0.023,
      brass,
    )
    wire(
      [
        point(0.036, -0.054),
        point(0.28, -0.078),
        point(0.56, -0.018),
        point(0.76, 0.002),
        point(span, 0.002),
      ],
      0.017,
      gold,
    )
    wire(
      [
        point(0.12, 0.066, 0.021),
        point(0.33, 0.081, 0.021),
        point(0.58, 0.123, 0.021),
        point(0.74, 0.098, 0.021),
        point(span, 0.024, 0.021),
      ],
      0.006,
      gilt,
    )
    wire(
      [point(0.084, 0.003), point(0.25, -0.012), point(0.48, 0.043), point(0.67, 0.063), point(0.835, 0.031)],
      0.012,
      patina,
    )
    for (let j = 0; j < 5; j++) {
      const x = 0.17 + 0.123 * j,
        y = -0.006 + (0.066 * j) / 4
      const depth = 0.059 - 0.006 * j
      for (const f of [-1, 1]) {
        wire([point(x, y), point(x + 0.056, y + f * depth), point(x + 0.123, y + 0.011)], 0.008, gold)
      }
      jewel(0.017, 0.028, 0.02, j % 2 ? teal : gilt, ...point(x + 0.062, y + 0.004), j % 2 ? 2 : 0)
    }
    wire(
      [point(0.68, 0.104), point(0.77, 0.135), point(0.86, 0.111), point(0.827, 0.066), point(0.799, 0.101)],
      0.009,
      gold,
    )
    wire([point(0.79, 0.07), point(0.924, 0.046), point(0.97, 0.048), point(0.995, 0.068)], 0.012, brass)
    jewel(0.023, 0.042, 0.023, teal, ...point(0.995, 0.068))
    hoop(0.048, 0.011, gilt, ...point(span, 0))
    jewel(0.029, 0.029, 0.03, brass, ...point(span, 0), 0)
    // The hand turns with the beam. The circular gradations stay fixed.
    const z = sign * 0.181
    const shape = new T.Shape()
    shape.moveTo(-0.025, 0.036)
    shape.lineTo(0, 0.172)
    shape.lineTo(0.025, 0.036)
    shape.closePath()
    part(new T.ExtrudeGeometry(shape, { depth: 0.006, bevelEnabled: false }), gilt, 0, 0, z)
    hoop(0.062, 0.009, gilt, 0, 0, z)
    jewel(0.057, 0.057, 0.032, teal, 0, 0, z, 3)
  }
  return mesh('Fléau')
}

function suspended(material) {
  const { part, lathe, hoop, jewel, wire, mesh } = workshop(material)
  // The dish has an actual rolled lip and a shallow concave inner surface.
  lathe(
    [
      [0, -0.101],
      [0.094, -0.098],
      [0.172, -0.08],
      [0.26, -0.048],
      [0.317, -0.014],
      [0.339, 0.004],
      [0.342, 0.015],
      [0.33, 0.024],
      [0.318, 0.013],
      [0.286, -0.015],
      [0.248, -0.025],
      [0.18, -0.034],
      [0, -0.034],
    ],
    brass,
    0,
    rim,
    0,
    52,
  )
  for (const [r, y, w, c] of [
    [0.337, 0.014, 0.008, gilt],
    [0.31, -0.017, 0.007, gold],
    [0.258, -0.05, 0.006, bronze],
    [0.182, -0.078, 0.005, gold],
    [0.081, -0.099, 0.006, gold],
    [0.294, -0.006, 0.004, gilt],
  ]) {
    hoop(r, w, c, 0, rim + y, 0, true)
  }
  jewel(0.053, 0.038, 0.053, teal, 0, rim - 0.108, 0)
  hoop(0.035, 0.008, brass, 0, -0.052, 0)
  for (let k = 0; k < 24; k++) {
    const a = (tau * k) / 24
    const polar = (r, y, angle = a) => [r * Math.cos(angle), rim + y, r * Math.sin(angle)]
    wire(
      [polar(0.311, -0.017, a - 0.127), polar(0.235, -0.063), polar(0.311, -0.017, a + 0.127)],
      0.004,
      gilt,
    )
    if (k % 2 === 0) jewel(0.012, 0.012, 0.012, patina, ...polar(0.319, -0.013), 1)
  }
  const up = vec(0, 1, 0)
  for (let k = 0; k < 3; k++) {
    const a = (tau * k) / 3 - pi / 2
    const from = vec(0, -0.063, 0)
    const to = vec(0.315 * Math.cos(a), rim + 0.028, 0.315 * Math.sin(a))
    const direction = to.clone().sub(from)
    const orientation = new T.Quaternion().setFromUnitVectors(up, direction.clone().normalize())
    const links = 23
    for (let j = 0; j < links; j++) {
      const p = from.clone().lerp(to, (j + 0.5) / links)
      const g = new T.TorusGeometry(0.012, 0.0037, 5, 12).scale(1, 1.94, 1)
      g.rotateY(a + 0.25 + (j * pi) / 2).applyQuaternion(orientation)
      part(g, j % 2 ? gold : gilt, p.x, p.y, p.z)
    }
    part(new T.TorusGeometry(0.02, 0.006, 6, 16).rotateY(-a), gold, to.x, to.y, to.z)
    jewel(0.018, 0.024, 0.018, brass, to.x, to.y - 0.018, to.z, 0)
  }
  return mesh('Coupe et chaînes')
}

// Each shard is cleaved obliquely to reveal two veins of luminous crystal.
function shard(part, x, y, z, h, a) {
  const tip = [0.022 * Math.cos(a), h, 0.022 * Math.sin(a)]
  const ring = (r, k, w) =>
    Array.from({ length: 6 }, (_, i) => {
      const b = a + (i * pi) / 3
      return [
        r * Math.sin(b) + tip[0] * k * 0.45,
        h * (k + w * Math.sin(2 * b + a)),
        r * Math.cos(b) + tip[2] * k * 0.45,
      ]
    })
  const layers = [
    ring(0.056, 0, 0),
    ring(0.048, 0.38, 0.091),
    ring(0.048, 0.42, 0.091),
    ring(0.039, 0.69, 0.115),
  ]
  for (let k = 0; k < layers.length; k++) {
    const lower = layers[k],
      upper = layers[k + 1],
      points = []
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6
      if (upper) points.push(...lower[i], ...lower[j], ...upper[j], ...lower[i], ...upper[j], ...upper[i])
      else points.push(...lower[i], ...lower[j], ...tip)
    }
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    g.computeVertexNormals()
    part(g, k % 2 ? teal : ebony, x, y, z, k % 2 ? 2 : 1)
  }
}

// Nine smaller pieces surround the central weight.
// Their centres remain inside the chains, even with all ten positions used.
function cargo(material, weights) {
  const { part, lathe, hoop, jewel, cut, mesh } = workshop(material)
  for (let i = 0; i < 10; i++) {
    const a = ((i - 1) * tau) / 9 + 0.18
    const r = i === 0 ? 0 : 0.19
    const x = r * Math.cos(a),
      y = rim - (i === 0 ? 0.034 : 0.029),
      z = r * Math.sin(a)
    if (weights) {
      const size = i === 0 ? 1.12 : 1
      lathe(
        [
          [0, 0],
          [0.05, 0],
          [0.056, 0.009],
          [0.055, 0.019],
          [0.049, 0.021],
          [0.045, 0.084],
          [0.05, 0.089],
          [0.05, 0.096],
          [0.023, 0.098],
          [0.02, 0.11],
          [0.029, 0.119],
          [0.025, 0.133],
          [0, 0.135],
        ].map(([r, h]) => [r * size, h * size]),
        brass,
        x,
        y,
        z,
        16,
      )
      hoop(0.047 * size, 0.004, gilt, x, y + 0.087 * size, z, true)
      hoop(0.049 * size, 0.003, gold, x, y + 0.033 * size, z, true)
      jewel(0.02, 0.01, 0.02, gold, x, y + 0.133 * size, z, 0)
    } else {
      const h = i === 0 ? 0.214 : 0.125 + 0.047 * Math.sin(1.43 * i) ** 2
      shard(part, x, y, z, h, a)
    }
    cut()
  }
  return mesh(weights ? 'Poids en laiton' : 'Éclats d’obsidienne')
}

export function createBalance() {
  const group = new T.Group()
  const material = finish()
  const base = plinth(material),
    arm = lever(material)
  arm.position.y = axle
  group.add(base, arm)
  const left = suspended(material)
  const pans = [-1, 1].map((sign, index) => {
    const pan = new T.Group()
    pan.position.x = sign * span
    pan.name = sign < 0 ? 'Plateau gauche' : 'Plateau droit'
    const load = cargo(material, sign < 0)
    pan.add(index ? left.clone() : left, load)
    arm.add(pan)
    return { sign, pan, load, swing: 0, speed: 0 }
  })
  const trays = pans.map((p) => p.pan)
  function pick(raycaster) {
    group.updateWorldMatrix(true, true)
    const hit = raycaster.intersectObjects(trays, true)[0]
    if (!hit) return null
    return hit.object.parent === trays[0] ? 'target' : 'count'
  }
  let angle = 0,
    speed = 0
  function update(t, dt, count = 0, target = 0) {
    const desired = 0.218 * Math.tanh((target - count) * 0.41)
    const duration = Math.min(0.12, Math.max(0, dt))
    if (!duration) {
      angle = desired
      speed = 0
      for (const pan of pans) pan.swing = pan.speed = 0
    } else {
      // Damped motion of the pointer, then the separate pendulums. The
      // suspended pans counter-rotate so gravity always pulls downwards.
      const steps = Math.ceil(duration * 120),
        h = duration / steps
      for (let i = 0; i < steps; i++) {
        const accel = 118 * (desired - angle) - 15 * speed
        speed += accel * h
        angle += speed * h
        const horizontal = -span * (Math.cos(angle) * speed * speed + Math.sin(angle) * accel)
        for (const p of pans) {
          p.speed += (-26 * p.swing - 6 * p.speed - p.sign * horizontal * 0.62) * h
          p.swing += p.speed * h
        }
      }
    }
    for (const p of pans) {
      p.pan.rotation.z = p.swing - angle
      const units = T.MathUtils.clamp(Math.round(p.sign < 0 ? target : count), 0, 10)
      p.load.geometry.setDrawRange(0, p.load.userData.cuts[units])
    }
    arm.rotation.z = angle
    material.uniforms.time.value = t
    material.uniforms.level.value = target === count ? 1 : 0
  }
  function dispose() {
    group.removeFromParent()
    const geometries = new Set()
    group.traverse((object) => {
      if (object.geometry) geometries.add(object.geometry)
    })
    for (const geometry of geometries) geometry.dispose()
    material.dispose()
    group.clear()
  }
  update(0, 0)
  return { group, update, pick, dispose }
}
