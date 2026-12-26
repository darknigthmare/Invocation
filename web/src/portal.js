import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { PI, sin, cos } = Math
const realms = {
  void: [0x4914bc, 0xbc7fff, 0xaaf2ff],
  frost: [0x073fbc, 0x37dbff, 0xb0fff3],
  inferno: [0xb60d07, 0xff670b, 0xffdf82],
}

// Repeatable value noise. Filtered texture lookups keep the cost of the
// several independently moving streams low on mobile GPUs.
function noiseMap() {
  const values = new Uint8Array(128 * 128)
  let seed = 7501
  for (let i = 0; i < values.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    values[i] = seed >>> 24
  }
  const map = new T.DataTexture(values, 128, 128, T.RedFormat)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = map.minFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

const vertexShader = `
  varying vec2 p;
  void main() {
    p = uv * 2. - 1.;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
  }`

const vortex = `
  varying vec2 p;
  uniform sampler2D field;
  uniform vec3 deep, light, hot;
  uniform float t;

  vec2 turn(vec2 p, float a) {
    float c = cos(a), s = sin(a);
    return mat2(c,s,-s,c)*p;
  }

  float cloud(vec2 q){
    float n = 0.;
    float gain = .55;
    for(int i=0; i<4; i++){
      n += gain * texture2D(field,q).r;
      q = mat2(1.7,-1.23,1.23,1.7)*q;
      gain *= .51;
    }
    return n;
  }

  void main() {
    float r = length(p);
    // Rotate in Cartesian coordinates to avoid a polar seam. Higher angular
    // velocity near the throat produces a lensing effect around the pupil.
    vec2 q = turn(p, 3.25*log(r+.03) + .36*t);
    float wisps = cloud(q*.07 + vec2(0.,-.034*t));
    vec2 warped = turn(q, .44*wisps + .13*sin(10.*r-.58*t));
    float swirls = cloud(warped*.053 + .01*t);
    float sparks = cloud(warped*.305 - .015*t);
    float eddies = (.43*swirls + .24*wisps + .33*sparks);
    float horizon = r + .057*(swirls-.5);
    float arc = sin(17.*warped.x + 12.*warped.y + 7.*swirls);
    float ribbons = pow(max(.0, eddies + .18*arc), 3.);
    vec3 col = deep * (.045 + 1.65*ribbons + swirls*.43);
    col += light * (.06+2.*ribbons) * smoothstep(.34,.75,eddies);
    col += hot * 2.6 * smoothstep(.46, .85, ribbons);
    col *= smoothstep(.172,.29,horizon);
    // Thin irregular caustics bound the dark event horizon.
    float ring = abs(horizon-.211);
    col += light*.013/(.021+ring) + hot*.003/(.002+ring);
    col += deep * exp(-16.*abs(r-.913)) * (1.3+2.*sparks);
    float corona = abs(r-.956+.019*(wisps-.5));
    col += mix(hot,light,swirls)*.009/(corona+.002);
    gl_FragColor = vec4(col*smoothstep(.03,.20,horizon),1.);
    #include <colorspace_fragment>
  }`

const aura = `
  varying vec2 p;
  uniform vec3 light;
  void main() {
    float r = length(p);
    float intensity = exp(-12.*abs(r-.62))*(1.-smoothstep(.72,1.,r));
    gl_FragColor = vec4(light,.22*intensity);
    #include <colorspace_fragment>
  }`

function sparkField(uniforms) {
  const seeds = []
  for (let i = 0; i < 390; i++) {
    seeds.push((i * 0.618034) % 1, (i * 0.328945) % 1, (i * 0.840215) % 1)
  }
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.Float32BufferAttribute(seeds, 3))
  geometry.boundingSphere = new T.Sphere(new T.Vector3(), 1.89)
  geometry.boundingBox = new T.Box3(new T.Vector3(-1.86, -1.86, 0.14), new T.Vector3(1.86, 1.86, 0.268))
  const material = new T.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `
      uniform float t;
      varying float strength;
      void main(){
        float life = fract(position.x+t*(.07+.15*position.y));
        float a = position.y*6.283185+life*3.4+1.6*life*life;
        float radius = mix(1.86,.241,life);
        vec3 spark = vec3(cos(a)*radius,sin(a)*radius,.14+.128*position.z);
        vec4 mv = modelViewMatrix*vec4(spark,1.);
        gl_Position = projectionMatrix*mv;
        strength = sin(3.141593*life)*(.4+.6*position.z);
        gl_PointSize = clamp((8.+position.z*19.)/max(1.,-mv.z),1.,15.);
      }`,
    fragmentShader: `
      uniform vec3 hot;
      varying float strength;
      void main(){
        vec2 q = gl_PointCoord-.5;
        float brightness = exp(-29.*dot(q,q));
        gl_FragColor = vec4(hot,brightness*strength);
        #include <colorspace_fragment>
      }`,
  })
  return new T.Points(geometry, material)
}

// Cast brass, dark insets and a luminous orrery are independent batches.
function tracery(group, gem) {
  const decoration = [],
    gems = []
  function add(geometry, hex, target = decoration) {
    const color = new T.Color(hex)
    const rgb = []
    for (let i = 0; i < geometry.attributes.position.count; i++) rgb.push(color.r, color.g, color.b)
    geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    target.push(geometry.index ? geometry.toNonIndexed() : geometry)
  }
  const gold = 0xe9b361,
    bronze = 0x925029,
    iron = 0x261d2a
  function rim(r, w, z, c) {
    add(new T.TorusGeometry(r, w, 8, 96).translate(0, 0, z), c)
  }
  rim(1.264, 0.122, -0.031, iron)
  rim(1.178, 0.026, 0.067, gold)
  rim(1.228, 0.012, 0.097, bronze)
  rim(1.347, 0.02, 0.082, gold)
  rim(1.409, 0.014, 0.026, bronze)
  for (let i = 0; i < 24; i++) {
    const a = (i * PI) / 12
    const major = i % 3 === 0
    const height = major ? 0.396 : 0.189
    for (const s of [-1, 1]) {
      const curve = new T.CubicBezierCurve3(
        new T.Vector3(s * 0.174, 1.312, 0.068),
        new T.Vector3(s * 0.069, 1.416, 0.075),
        new T.Vector3(s * 0.053, 1.311 + height * 0.69, 0.113),
        new T.Vector3(0, 1.314 + height, 0.07),
      )
      add(new T.TubeGeometry(curve, 10, 0.013, 5).rotateZ(a), major ? gold : bronze)
    }
    add(new T.OctahedronGeometry(1).scale(0.062, 0.126, 0.069).translate(0, 1.263, 0.113).rotateZ(a), gold)
    add(
      new T.OctahedronGeometry(1).scale(0.031, 0.076, 0.034).translate(0, 1.263, 0.179).rotateZ(a),
      0xffffff,
      gems,
    )
    if (major) {
      add(new T.OctahedronGeometry(1).scale(0.046, 0.145, 0.041).translate(0, 1.525, 0.078).rotateZ(a), gold)
    }
    for (let j = 1; j <= 3; j++) {
      add(
        new T.BoxGeometry(0.012, j === 2 ? 0.073 : 0.039, 0.017)
          .translate(0, 1.276, 0.098)
          .rotateZ(a + (j * PI) / 48),
        gold,
      )
    }
  }
  const frame = new T.Mesh(
    mergeGeometries(decoration),
    new T.MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.39,
      metalness: 0.49,
      emissive: 0x100909,
    }),
  )
  const orrery = new T.Group()
  orrery.add(frame, new T.Mesh(mergeGeometries(gems), gem))
  group.add(orrery)
  return orrery
}

export function createPortal(scene) {
  const group = new T.Group()
  group.name = 'Portail'
  group.position.set(0, 2.95, 4.95)
  // All geometry remains behind the player's starting point at z=4.6.
  group.rotation.y = PI
  scene.add(group)
  const [deep, light, hot] = realms.void.map((c) => new T.Color(c))
  const uniforms = {
    t: { value: 0 },
    field: { value: noiseMap() },
    deep: { value: deep },
    light: { value: light },
    hot: { value: hot },
  }
  const pool = new T.Mesh(
    new T.CircleGeometry(1.2, 96),
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader: vortex,
      side: T.DoubleSide,
    }),
  )
  const glow = new T.Mesh(
    new T.PlaneGeometry(3.86, 3.86),
    new T.ShaderMaterial({
      uniforms,
      vertexShader,
      fragmentShader: aura,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  glow.position.z = 0.207
  group.add(pool, glow, sparkField(uniforms))
  const gem = new T.MeshBasicMaterial({ toneMapped: false })
  const orrery = tracery(group, gem)
  let current = 'void',
    palette = [deep.clone(), light.clone(), hot.clone()]
  function update(t, dt, theme = 'void') {
    if (theme !== current) {
      palette = (realms[theme] ?? realms.void).map((c) => new T.Color(c))
      current = theme
    }
    const blend = 1 - Math.exp(-5 * dt)
    deep.lerp(palette[0], blend)
    light.lerp(palette[1], blend)
    hot.lerp(palette[2], blend)
    uniforms.t.value = t
    orrery.rotation.z = 0.063 * t
    gem.color.copy(light).lerp(hot, 0.48 + 0.32 * sin(1.89 * t))
  }
  update(0, 0)
  return { group, update }
}
