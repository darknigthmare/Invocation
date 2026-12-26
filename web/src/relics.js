import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const pi = Math.PI
const gold = 0xe09838,
  brass = 0xaa5e2c,
  ivory = 0xfdd282
const enamel = 0x221627,
  onyx = 0x111424,
  sand = 0xffb131
const stones = { hourglass: 0x43deda, ring: 0xe50c43, mirror: 0x18e8ff }

// A shared reflection model for worked metal, glass and faceted stones.
// The three bright sources correspond to the cold vault and two warm lamps.
const vertex = `
  attribute vec4 finish;
  varying vec4 paint;
  varying vec3 localPos, n, eye;
  varying vec2 st;
  void main(){
    paint=finish; localPos=position; st=uv;
    vec4 p=modelViewMatrix*vec4(position,1.);
    n=normalMatrix*normal;
    eye=-p.xyz;
    gl_Position=projectionMatrix*p;
  }
`
const fragment = `
  uniform float t;
  varying vec4 paint;
  varying vec3 localPos, n, eye;
  varying vec2 st;
  float hash(vec2 p) {
    vec3 q=fract(p.xyx*vec3(.1031,.1030,.0973));
    q+=dot(q,q.yzx+33.33);
    return fract((q.x+q.y)*q.z);
  }
  vec3 reflection(vec3 r) {
    float vault=smoothstep(.22,.58,r.y)*(.24+.76*smoothstep(.33,.9,cos(r.x*13.)));
    float left=pow(max(0.,dot(r,vec3(-.84,.48,.25))),9.);
    float right=pow(max(0.,dot(r,vec3(.75,.16,.64))),24.);
    float candles=exp(-abs(r.y+.29)*9.)*(.54+.46*cos(14.*r.x));
    return vec3(.51,.81,1.)*(vault*1.38+left*4.)
          +vec3(1.,.51,.19)*(right*6.+1.63*candles+.24*max(0.,-r.y));
  }
  // Silvered glass, with starlight drifting behind the reflective surface.
  vec3 lookingGlass(vec2 uv,vec3 ray) {
    vec2 p=uv*2.-1.;
    float d=length(p);
    float a=atan(p.y,p.x);
    float veil=.5+.5*cos(19.*d-2.*a+.9*sin(a*3.+t*.57)+t*.72);
    float cloud=.5+.5*sin(p.x*7.+t*.38+3.*cos(p.y*4.+t*.18));
    float speck=hash(floor((p+ray.xy*.065)*66.));
    float stars=step(.987,speck)*(.25+.75*pow(abs(sin(speck*812.+t)),2.));
    float streak=abs(ray.x*.57+ray.y-.24);
    float rim=exp(-abs(d-.90)*48.);
    float tip=.84-.095*pow(.5+.5*cos(a*24.),8.);
    float frost=smoothstep(tip,.997,d)*(.18+.61*pow(.5+.5*cos(84.*a+7.*d),6.));
    vec3 deep=mix(vec3(.016,.029,.081),vec3(.12,.059,.33),cloud);
    vec3 aurora=vec3(.09,.87,1.)*(.35*veil*cloud+.67*rim+.25*pow(d,4.));
    return deep+aurora+frost*vec3(.62,.85,1.)+stars*vec3(.86,1.,1.)+reflection(ray)*.21
           +vec3(.52,.97,1.)*.37*exp(-streak*9.);
  }
  void main(){
    vec3 normal=normalize(n), view=normalize(eye);
    vec3 ray=reflect(-view,normal);
    vec3 sky=reflection(ray);
    float edge=pow(1.-clamp(dot(view,normal),0.,1.),3.);
    float key=max(0.,dot(normal,vec3(-.59,.48,.64)));
    float grain=hash(floor((localPos.xy+localPos.z*.25)*440.));
    int kind=int(paint.w+.5);
    float alpha=1.;
    vec3 color=paint.rgb*(.091+.56*key+sky)*(.78+.22*grain);
    if(kind==1) {
      // The alternating facets and the small moving glint give each jewel depth.
      float flash=pow(max(0.,dot(normal,normalize(vec3(.58*cos(t),.67*sin(t),1.)))),28.);
      vec2 p=st*2.-1.;
      float a=atan(p.y,p.x);
      float vein=.5+.5*cos(a*12.+length(p)*6.+7.*ray.x);
      float sparkle=pow(vein,4.)*max(0.,1.-length(p));
      float body=.048+.27*key+.66*edge+.17*(1.+cos(16.*ray.x+13.*ray.y));
      color=paint.rgb*(body+1.87*sparkle+.48*sky);
      color+=sky*.052+vec3(1.,.8,.72)*flash*.47;
    } else if(kind==2) {
      color=paint.rgb*(.22+.56*key+.38*grain);
      color+=vec3(2.,1.43,.55)*smoothstep(.971,1.,grain)*(.5+.5*sin(grain*1085.+t*4.));
    } else if(kind==3) {
      color=lookingGlass(st,ray);
    } else if(kind==4) {
      color=vec3(.08,.27,.39)+sky*.42+vec3(.37,.91,1.)*edge;
      alpha=.13+.63*edge+.21*max(sky.r,sky.b);
    } else {
      color+=vec3(.96,.75,.49)*edge*.26+sky*.088;
    }
    gl_FragColor=vec4(max(color,vec3(.0)),min(alpha,1.));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

// A jeweller's bench. All solid details on an artefact share a draw call.
function bench() {
  const opaque = [],
    transparent = []
  function part(geometry, color, x = 0, y = 0, z = 0, kind = 0) {
    const g = geometry.index ? geometry.toNonIndexed() : geometry
    g.translate(x, y, z)
    const tint = new T.Color(color)
    const paint = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4)
    for (let i = 0; i < paint.count; i++) paint.setXYZW(i, tint.r, tint.g, tint.b, kind)
    g.setAttribute('finish', paint)
    if (kind === 4) transparent.push(g)
    else opaque.push(g)
  }
  function turned(profile, color, x = 0, y = 0, z = 0, kind = 0) {
    part(
      new T.LatheGeometry(
        profile.map(([r, h]) => new T.Vector2(r, h)),
        48,
      ),
      color,
      x,
      y,
      z,
      kind,
    )
  }
  function hoop(r, tube, color, y, z, aspect = 1) {
    part(new T.TorusGeometry(r, tube, 8, 64).scale(1, aspect, 1), color, 0, y, z)
  }
  function band(y, r, thickness, color) {
    part(new T.TorusGeometry(r, thickness, 6, 48).rotateX(pi / 2), color, 0, y)
  }
  function thread(path, r, color = gold) {
    const line = new T.CatmullRomCurve3(path.map((p) => new T.Vector3(...p)))
    part(new T.TubeGeometry(line, path.length * 4, r, 5), color)
  }
  function jewel(x, y, z, w, h, color, depth = w * 0.74) {
    part(new T.DodecahedronGeometry(1).rotateY(0.33).scale(w, h, depth), color, x, y, z, 1)
  }
  // Cut a staggered crown and pavilion. Adjacent triangular facets have
  // separate normals and carry a continuous radial pattern through the stone.
  function brilliant(x, y, z, w, h, depth, color) {
    const points = [],
      uv = []
    const layers = [
      [0, -0.8],
      [0.82, -0.26],
      [1, 0.05],
      [0.77, 0.57],
      [0.36, 0.9],
      [0, 1],
    ]
    const facets = 12
    function vertex(layer, index) {
      const [r, d] = layers[layer]
      const a = ((index + (layer % 2) * 0.5) * 2 * pi) / facets
      const u = Math.cos(a) * r,
        v = Math.sin(a) * r
      points.push(w * u, h * v, depth * d)
      uv.push(0.5 + 0.5 * u, 0.5 + 0.5 * v)
    }
    for (let i = 0; i < layers.length - 1; i++)
      for (let j = 0; j < facets; j++) {
        const k = j + (i % 2)
        if (i > 0) {
          vertex(i, j)
          vertex(i, j + 1)
          vertex(i + 1, k)
        }
        if (i < layers.length - 2) {
          vertex(i, j)
          vertex(i + 1, k)
          vertex(i + 1, k - 1)
        }
      }
    const cut = new T.BufferGeometry()
    cut.setAttribute('position', new T.Float32BufferAttribute(points, 3))
    cut.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    cut.computeVertexNormals()
    part(cut, color, x, y, z, 1)
  }
  // A small engraved alphabet formed from cuts in the circular bezel.
  function engraving(y, z, r, aspect, count, start, end) {
    const pen = (a, dr) => [Math.cos(a) * (r + dr), y + Math.sin(a) * (r + dr) * aspect, z]
    for (let i = 0; i < count; i++) {
      const a = start + ((i + 0.5) * (end - start)) / count
      const length = 0.029
      const stroke = (p, q) => {
        const from = new T.Vector3(...p),
          to = new T.Vector3(...q)
        const d = to.clone().sub(from)
        const cut = new T.CylinderGeometry(0.005, 0.005, d.length(), 4)
        cut.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), d.normalize()))
        part(cut, ivory, ...from.lerp(to, 0.5).toArray())
      }
      stroke(pen(a, -length), pen(a, length))
      for (const side of [-1, 1]) {
        const slant = ((i + (side > 0 ? 1 : 0)) % 3) - 1
        stroke(pen(a, slant * 0.01), pen(a + side * 0.031, slant * 0.01 + (i % 2 ? 0.014 : -0.014)))
      }
    }
  }
  return { part, turned, hoop, band, thread, jewel, brilliant, engraving, opaque, transparent }
}

function hourglass({ part, turned, band, thread, jewel }) {
  const gem = stones.hourglass
  // The bulbs use one continuous, open-necked glass profile.
  const bowl = [
    [0.028, 0],
    [0.035, 0.053],
    [0.073, 0.108],
    [0.23, 0.243],
    [0.328, 0.347],
    [0.367, 0.442],
    [0.365, 0.529],
    [0.33, 0.607],
    [0.238, 0.684],
    [0.144, 0.722],
  ]
  const flipped = (profile) => profile.map(([r, y]) => [r, -y]).reverse()
  turned([...flipped(bowl).slice(0, -1), ...bowl], 0xffffff, 0, 0, 0, 4)
  // Two piles and a narrow falling stream. A current of grains returns
  // along the outside of the frame to keep the enchanted vessel flowing.
  turned(
    [
      [0, 0.014],
      [0.017, 0.014],
      [0.025, 0.057],
      [0.061, 0.112],
      [0.219, 0.248],
      [0.314, 0.35],
      [0.348, 0.437],
      [0.32, 0.454],
      [0.103, 0.452],
      [0, 0.417],
    ],
    sand,
    0,
    0,
    0,
    2,
  )
  turned(
    [
      [0, -0.721],
      [0.118, -0.71],
      [0.219, -0.672],
      [0.31, -0.597],
      [0.341, -0.533],
      [0.237, -0.497],
      [0.092, -0.414],
      [0, -0.375],
    ],
    sand,
    0,
    0,
    0,
    2,
  )
  part(new T.CylinderGeometry(0.013, 0.006, 0.42, 8), sand, 0, -0.184, 0, 2)
  band(0, 0.044, 0.017, gold)
  for (const s of [-1, 1]) {
    band(s * 0.702, 0.15, 0.018, gold)
    band(s * 0.675, 0.247, 0.012, brass)
  }
  for (const s of [-1, 1]) {
    const cap = [
      [0, 0.689],
      [0.33, 0.689],
      [0.39, 0.718],
      [0.495, 0.725],
      [0.508, 0.752],
      [0.482, 0.795],
      [0.399, 0.804],
      [0.323, 0.844],
      [0, 0.845],
    ]
    turned(s === 1 ? cap : flipped(cap), enamel)
    for (const [y, r, w, color] of [
      [0.704, 0.38, 0.018, brass],
      [0.74, 0.5, 0.021, gold],
      [0.791, 0.48, 0.013, ivory],
      [0.812, 0.388, 0.018, brass],
      [0.838, 0.334, 0.012, gold],
    ])
      band(s * y, r, w, color)
    for (let i = 0; i < 24; i++) {
      const a = (i * pi) / 12
      jewel(0.496 * Math.sin(a), s * 0.767, 0.496 * Math.cos(a), 0.019, 0.025, i % 3 ? gold : gem, 0.017)
    }
  }
  for (let i = 0; i < 4; i++) {
    const a = pi * 0.25 + i * pi * 0.5
    const x = 0.461 * Math.sin(a),
      z = 0.461 * Math.cos(a)
    part(new T.CylinderGeometry(0.022, 0.022, 1.49, 10), gold, x, 0, z)
    for (const s of [-1, 1]) {
      const pillar = [
        [0.023, 0.18],
        [0.038, 0.232],
        [0.029, 0.256],
        [0.031, 0.558],
        [0.06, 0.62],
        [0.057, 0.687],
        [0.075, 0.716],
        [0.052, 0.788],
        [0.021, 0.858],
        [0, 0.907],
      ]
      turned(s === 1 ? pillar : flipped(pillar), brass, x, 0, z)
      for (const h of [0.223, 0.572, 0.635, 0.688, 0.814])
        part(
          new T.CylinderGeometry(h > 0.62 ? 0.065 : 0.046, h > 0.62 ? 0.065 : 0.046, 0.019, 10),
          gold,
          x,
          s * h,
          z,
        )
      thread(
        [
          [x, s * 0.095, z],
          [x * 0.74, s * 0.15, z],
          [x * 0.74, s * 0.24, z],
          [x * 0.94, s * 0.219, z],
        ],
        0.013,
      )
    }
    jewel(x, 0, z, 0.053, 0.106, gem)
  }
}

function ring({ part, hoop, thread, jewel, brilliant, engraving }) {
  const gem = stones.ring
  const y = -0.119
  // A thick, chamfered shank with a recessed belt of inlaid runes.
  const profile = [
    [0.465, -0.094],
    [0.48, -0.134],
    [0.599, -0.134],
    [0.626, -0.102],
    [0.626, 0.102],
    [0.599, 0.134],
    [0.48, 0.134],
    [0.465, 0.094],
    [0.465, -0.094],
  ]
  part(
    new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      72,
    ).rotateX(pi / 2),
    brass,
    0,
    y,
  )
  for (const side of [-1, 1]) {
    hoop(0.481, 0.021, gold, y, side * 0.123)
    hoop(0.601, 0.022, gold, y, side * 0.123)
  }
  part(new T.RingGeometry(0.5, 0.584, 72), onyx, 0, y, 0.136)
  engraving(y, 0.139, 0.54, 1, 29, pi * 0.82, pi * 2.18)
  part(new T.RingGeometry(0.5, 0.584, 72).rotateY(pi), onyx, 0, y, -0.136)
  engraving(y, -0.139, 0.54, 1, 38, 0, 2 * pi)
  for (const s of [-1, 1]) {
    const curl = (path, w, color) =>
      thread(
        path.map(([x, h, d]) => [s * x, h, d]),
        w,
        color,
      )
    curl(
      [
        [0.595, -0.17, 0],
        [0.622, 0.067, 0.041],
        [0.495, 0.334, 0.11],
        [0.255, 0.487, 0.135],
        [0.137, 0.403, 0.181],
      ],
      0.052,
      gold,
    )
    curl(
      [
        [0.602, -0.088, 0.102],
        [0.655, 0.105, 0.134],
        [0.527, 0.355, 0.183],
        [0.393, 0.416, 0.192],
        [0.365, 0.335, 0.206],
        [0.437, 0.29, 0.208],
        [0.486, 0.356, 0.198],
      ],
      0.021,
      ivory,
    )
    curl(
      [
        [0.51, 0.083, 0.125],
        [0.425, 0.205, 0.165],
        [0.234, 0.245, 0.201],
        [0.165, 0.425, 0.241],
      ],
      0.024,
      brass,
    )
    curl(
      [
        [0.56, 0.124, 0.144],
        [0.46, 0.267, 0.194],
        [0.319, 0.514, 0.142],
        [0.106, 0.618, 0.154],
      ],
      0.016,
      gold,
    )
    for (const [x, h, r] of [
      [0.439, 0.35, 0.049],
      [0.549, 0.158, 0.039],
      [0.602, 0.015, 0.029],
    ]) {
      jewel(s * x, h, 0.22, r, r * 1.37, gem)
    }
  }
  for (const [r, w, z, c] of [
    [0.252, 0.056, 0.16, brass],
    [0.241, 0.026, 0.228, ivory],
    [0.27, 0.011, 0.217, gold],
  ])
    hoop(r, w, c, 0.466, z, 1.085)
  brilliant(0, 0.466, 0.228, 0.25, 0.272, 0.18, gem)
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4
    thread(
      [
        [0.28 * Math.cos(a), 0.466 + 0.286 * Math.sin(a), 0.103],
        [0.254 * Math.cos(a), 0.466 + 0.26 * Math.sin(a), 0.251],
        [0.188 * Math.cos(a), 0.466 + 0.207 * Math.sin(a), 0.321],
      ],
      0.014,
      gold,
    )
    jewel(0.194 * Math.cos(a), 0.466 + 0.207 * Math.sin(a), 0.318, 0.023, 0.023, ivory)
  }
}

function mirror({ part, turned, hoop, thread, jewel, brilliant, engraving }) {
  const gem = stones.mirror,
    y = 0.253,
    ratio = 1.255
  const profile = [
    [0, -0.935],
    [0.089, -0.852],
    [0.058, -0.79],
    [0.043, -0.66],
    [0.047, -0.5],
    [0.077, -0.427],
    [0.079, -0.384],
    [0.144, -0.327],
    [0.101, -0.247],
    [0, -0.221],
  ]
  turned(profile, onyx)
  for (let i = 0; i < 4; i++) {
    const path = []
    for (let j = 0; j <= 16; j++) {
      const a = (i * pi) / 2 + j * 0.25
      path.push([0.05 * Math.cos(a), -0.8 + j * 0.022, 0.05 * Math.sin(a)])
    }
    thread(path, 0.008, brass)
  }
  for (const [h, r] of [
    [-0.85, 0.085],
    [-0.784, 0.059],
    [-0.485, 0.062],
    [-0.432, 0.079],
    [-0.398, 0.082],
  ]) {
    part(new T.TorusGeometry(r, 0.016, 7, 24).rotateX(pi / 2), gold, 0, h)
  }
  jewel(0, -0.859, 0.068, 0.052, 0.086, gem)
  hoop(0.307, 0.013, gold, y, -0.103, ratio)
  hoop(0.406, 0.017, brass, y, -0.064, ratio)
  engraving(y, -0.083, 0.362, ratio, 28, 0, 2 * pi)
  for (let i = 0; i < 7; i++) {
    const a = pi * 0.5 + (i * 2 * pi) / 7,
      b = a + (6 * pi) / 7
    thread(
      [
        [0.306 * Math.cos(a), y + 0.381 * Math.sin(a), -0.104],
        [0.306 * Math.cos(b), y + 0.381 * Math.sin(b), -0.104],
      ],
      0.009,
      brass,
    )
  }
  brilliant(0, y, -0.12, 0.071, 0.089, -0.038, gem)
  part(new T.SphereGeometry(1, 42, 18).scale(0.452, 0.552, 0.081), onyx, 0, y, -0.021)
  part(new T.CircleGeometry(0.349, 64).scale(1, ratio, 1), onyx, 0, y, 0.069, 3)
  for (const [r, w, z, c] of [
    [0.344, 0.017, 0.068, ivory],
    [0.374, 0.016, 0.047, brass],
    [0.443, 0.019, 0.011, gold],
    [0.461, 0.012, 0.008, brass],
  ])
    hoop(r, w, c, y, z, ratio)
  part(new T.RingGeometry(0.359, 0.441, 64).scale(1, ratio, 1), enamel, 0, y, 0.053)
  engraving(y, 0.057, 0.401, ratio, 32, 0, 2 * pi)
  for (let i = 0; i < 16; i++) {
    const a = (i * pi) / 8
    jewel(0.45 * Math.cos(a), y + 0.566 * Math.sin(a), 0.037, 0.018, 0.022, i % 2 ? ivory : gem)
  }
  for (const s of [-1, 1]) {
    const vine = (path, r, c = gold) =>
      thread(
        path.map(([x, h]) => [x * s, h, 0.009]),
        r,
        c,
      )
    vine(
      [
        [0.049, -0.475],
        [0.181, -0.364],
        [0.304, -0.215],
        [0.484, 0.045],
        [0.547, 0.084],
        [0.569, -0.021],
        [0.484, -0.088],
        [0.461, -0.011],
      ],
      0.018,
    )
    vine(
      [
        [0.382, -0.154],
        [0.493, 0.126],
        [0.521, 0.424],
        [0.428, 0.667],
        [0.309, 0.793],
        [0.151, 0.742],
        [0.22, 0.667],
      ],
      0.022,
      brass,
    )
    vine(
      [
        [0.428, 0.151],
        [0.555, 0.282],
        [0.538, 0.513],
        [0.467, 0.735],
        [0.345, 0.772],
        [0.313, 0.703],
        [0.395, 0.658],
        [0.42, 0.73],
      ],
      0.011,
    )
    vine(
      [
        [0, 0.899],
        [0.127, 0.762],
        [0.271, 0.766],
        [0.399, 0.62],
      ],
      0.021,
    )
    vine(
      [
        [0.015, -0.341],
        [0.134, -0.331],
        [0.203, -0.233],
        [0.088, -0.187],
      ],
      0.026,
    )
    brilliant(s * 0.499, 0.343, 0.064, 0.053, 0.105, 0.052, gem)
  }
  brilliant(0, 0.815, 0.067, 0.079, 0.12, 0.064, gem)
  for (const s of [-1, 1]) {
    hoop(0.083, 0.012, gold, -0.331, 0.138 * s, 1.08)
    brilliant(0, -0.331, 0.149 * s, 0.061, 0.101, 0.039 * s, gem)
  }
}

const artisans = { hourglass, ring, mirror }
export function createRelic(id) {
  if (!Object.hasOwn(artisans, id)) throw new RangeError('Unknown relic ' + id)
  const group = new T.Group(),
    body = new T.Group()
  group.add(body)
  const time = { value: 0 }
  const work = bench()
  artisans[id](work)
  for (const list of [work.opaque, work.transparent]) {
    if (!list.length) continue
    const glass = list === work.transparent
    const material = new T.ShaderMaterial({
      vertexShader: vertex,
      fragmentShader: fragment,
      uniforms: { t: time },
      transparent: glass,
      depthWrite: !glass,
      side: glass ? T.FrontSide : T.DoubleSide,
    })
    material.forceSinglePass = true
    body.add(new T.Mesh(mergeGeometries(list), material))
    list.length = 0
  }
  const clock = id === 'hourglass'
  const dust = new T.BufferGeometry()
  // Generate particle phases on the GPU. Keep seed values separate from
  // physical bounds so orbit cameras can frame the actual object.
  const count = clock ? 148 : 59
  dust.setAttribute('position', new T.BufferAttribute(new Float32Array(count * 3), 3))
  dust.boundingSphere = new T.Sphere(new T.Vector3(), 1.24)
  const glow = new T.ShaderMaterial({
    uniforms: { t: time, tint: { value: new T.Color(clock ? sand : stones[id]) }, clock: { value: clock } },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
      uniform float t;
      uniform bool clock;
      varying float strength;
      void main(){
        float i=float(gl_VertexID);
        float q=fract(i*.618034), s=fract(i*.41421);
        float age=fract(q+t*(.24+.054*s));
        float a=s*6.283+t*.49;
        float r=.63+.17*q;
        vec3 p=vec3(sin(a)*r,-.82+1.64*age,cos(a)*r*.58);
        if(clock){
          if(i<90.){
            age=fract(s+t*(1.15+.68*q));
            float d=.012+.036*age*age*q;
            p=vec3(sin(a)*d,.04-.424*age*age,cos(a)*d);
          } else {
            r=.41+.042*sin(age*6.283);
            p=vec3(sin(a)*r,-.675+age*1.35,cos(a)*r);
          }
        }
        strength=sin(age*3.14159)*(.65+.35*sin(t*3.+q*31.));
        vec4 view=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*view;
        gl_PointSize=clamp((8.+s*9.)/-view.z,1.,8.);
      }`,
    fragmentShader: `
      uniform vec3 tint;
      varying float strength;
      void main(){
        float d=length(gl_PointCoord-.5)*2.;
        gl_FragColor=vec4(tint*2.+.41,strength*(1.-smoothstep(.0,1.,d)));
      }`,
  })
  const specks = new T.Points(dust, glow)
  specks.renderOrder = 6
  body.add(specks)
  function update(t, dt) {
    time.value = t
    body.position.y = 0.054 * Math.sin(t * 1.36)
    body.rotation.y = clock ? 0.35 * Math.sin(t * 0.57) : -0.17 + 0.29 * Math.sin(t * 0.68)
    body.rotation.x = id === 'ring' ? -0.32 + 0.081 * Math.sin(t * 0.72) : 0
    body.rotation.z = id === 'mirror' ? -0.11 + 0.063 * Math.cos(t * 0.7) : 0
  }
  function dispose() {
    group.removeFromParent()
    for (const item of body.children) {
      item.geometry.dispose()
      item.material.dispose()
    }
    body.clear()
  }
  update(0, 0)
  return { group, update, dispose }
}
