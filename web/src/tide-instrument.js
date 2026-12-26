import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const tau = Math.PI * 2
const { cos, sin } = Math
function mesh(g, geometry, mat, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geometry, mat)
  o.position.set(x, y, z)
  g.add(o)
  return o
}
// The mixture is rendered in the local coordinates of a spherical lens.
// Polar stream lines shear around its centre, while the two pigments keep
// their own light at the rim. The trace stage clears the centre for ink.
function vortex() {
  return new T.ShaderMaterial({
    uniforms: {
      clock: { value: 0 },
      angle: { value: 0 },
      dose: { value: 0.5 },
      turns: { value: 0 },
      etch: { value: 0 },
    },
    vertexShader: `varying vec3 v;
    void main(){v=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader: `varying vec3 v;
    uniform float clock,angle,dose,turns,etch;
    float arc(float x){return 1.-smoothstep(.0,.04,abs(x));}
    void main(){
      vec2 p=v.xy;
      float r=length(p);
      float a=atan(p.y,p.x+.00001)+angle;
      float swirl=a+clock*.33+(1.-r)*(.75+turns*1.94);
      float curl=sin(7.*r+2.*a-clock*.54)+.5*sin(3.*swirl+clock*.71);
      float f=sin(swirl+.27*curl)+.19*sin(swirl*5.+3.*curl)+.07*sin(8.*swirl+19.*r-clock);
      float edge=(dose-.5)*3.;
      float phase=smoothstep(-.28,.28,f+edge);
      vec3 red=vec3(1.,.092,.05),blue=vec3(.008,.53,.74);
      vec3 hue=mix(blue,red,phase);
      vec3 blend=mix(mix(blue,vec3(.40,.109,.92),smoothstep(.3,.48,dose)),
                     red,smoothstep(.52,.7,dose));
      hue=mix(hue,blend,smoothstep(.0,4.,turns)*.76);
      float strands=pow(.5+.5*cos(f*21.+r*13.-clock*1.2),7.);
      float trail=pow(.5+.5*sin(f*42.+curl*6.),10.);
      float white=arc(f+edge)*.6+strands*.21+trail*.22;
      vec3 col=hue*(.14+.68*abs(f)+strands*.31);
      col+=white*mix(hue,vec3(.94,.83,.50),.45);
      col+=.39*hue*smoothstep(.75,1.,r);
      col*=.32+.68*smoothstep(.0,.4,r);
      col=mix(col,vec3(.002,.012,.043)+col*.045+vec3(.017,.13,.19)*pow(r,12.),etch);
      col+=vec3(.77,.949,1.)*pow(max(0.,dot(v,normalize(vec3(-.48,.63,.54)))),110.)*(1.-etch);
      col+=vec3(.25,.68,.85)*pow(1.-clamp(v.z,0.,1.),4.);
      gl_FragColor=vec4(col,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
}
export function tideInstrument() {
  const root = new T.Group()
  root.position.set(0, 1.67, 0.08)
  root.rotation.x = -0.1
  const gold = new T.MeshStandardMaterial({ color: 0xd08b41, metalness: 0.55, roughness: 0.29 })
  const brass = new T.MeshStandardMaterial({ color: 0x441e17, metalness: 0.33, roughness: 0.41 })
  const slate = new T.MeshStandardMaterial({ color: 0x0d2931, metalness: 0.35, roughness: 0.29 })
  const ivory = new T.MeshBasicMaterial({ color: new T.Color(0xffcb73).multiplyScalar(1.7) })
  const aqua = new T.MeshBasicMaterial({ color: new T.Color(0x5dfff7).multiplyScalar(1.85) })
  const gear = new T.Group()
  root.add(gear)
  const inlet = new T.Group()
  root.add(inlet)
  // Bake like materials together. Separate moving subassemblies keep their own transform.
  const sets = new Map()
  function part(parent, material, geo) {
    if (!sets.has(parent)) sets.set(parent, new Map())
    const materials = sets.get(parent)
    if (!materials.has(material)) materials.set(material, [])
    materials.get(material).push(geo)
  }
  function hoop(g, m, r, t, x = 0, y = 0, z = 0, horizontal = false) {
    const geo = new T.TorusGeometry(r, t, 8, r > 0.9 ? 128 : 52)
    if (horizontal) geo.rotateX(Math.PI / 2)
    part(g, m, geo.translate(x, y, z))
  }
  function pipe(g, m, pts, r) {
    const c = new T.CatmullRomCurve3(pts.map((p) => new T.Vector3(...p)))
    part(g, m, new T.TubeGeometry(c, 32, r, 8))
  }
  function cog(g, m, count, r, w, h, z, offset = 0) {
    for (let i = 0; i < count; i++) {
      const a = offset + (i * tau) / count
      const gem = new T.OctahedronGeometry(1)
        .scale(w, h, 0.049)
        .rotateZ(-a)
        .translate(r * sin(a), r * cos(a), z)
      part(g, m, gem)
    }
  }
  const lens = mesh(root, new T.SphereGeometry(1.025, 80, 48), vortex())
  lens.scale.z = 0.55
  for (const [r, w, z, mat] of [
    [1.065, 0.104, -0.055, slate],
    [1.028, 0.027, 0.059, gold],
    [1.118, 0.012, 0.052, ivory],
    [1.165, 0.048, -0.015, brass],
    [1.178, 0.02, 0.021, gold],
    [1.205, 0.008, 0.036, aqua],
  ]) {
    hoop(root, mat, r, w, 0, 0, z)
  }
  cog(root, gold, 96, 1.072, 0.013, 0.046, 0.048)
  cog(root, ivory, 24, 1.068, 0.011, 0.036, 0.083)
  hoop(gear, gold, 1.26, 0.018)
  cog(gear, gold, 48, 1.241, 0.039, 0.08, 0.008)
  cog(gear, slate, 12, 1.24, 0.088, 0.184, 0.023)
  cog(gear, gold, 12, 1.25, 0.069, 0.178, 0.057)
  cog(gear, aqua, 12, 1.238, 0.034, 0.099, 0.098)
  cog(gear, ivory, 4, 1.328, 0.027, 0.085, 0.118)
  for (let i = 0; i < 12; i++) {
    const a = (tau * (i + 0.5)) / 12
    const x = 1.204 * sin(a),
      y = 1.204 * cos(a)
    hoop(gear, gold, 0.067, 0.012, x, y, 0.044)
    part(gear, ivory, new T.SphereGeometry(0.024, 9, 7).translate(x, y, 0.056))
  }
  const tanks = []
  for (const s of [-1, 1]) {
    const x = s * 1.78
    const tone = s === -1 ? 0xff542b : 0x14e3e1
    const mat = new T.MeshStandardMaterial({
      color: tone,
      emissive: tone,
      emissiveIntensity: 0.67,
      roughness: 0.23,
    })
    const glass = new T.MeshPhongMaterial({
      color: 0x97eaea,
      specular: 0xffffff,
      shininess: 80,
      transparent: true,
      opacity: 0.18,
      depthWrite: false,
    })
    mesh(inlet, new T.CylinderGeometry(0.206, 0.206, 1.45, 48, 1, true), glass, x)
    const fluid = mesh(inlet, new T.CylinderGeometry(0.191, 0.191, 1, 48), mat, x)
    const buoy = mesh(inlet, new T.TorusGeometry(0.191, 0.017, 6, 40), ivory, x)
    buoy.rotation.x = Math.PI / 2
    tanks.push({ fluid, buoy })
    for (const sign of [-1, 1]) {
      const y = sign * 0.745
      pipe(
        inlet,
        gold,
        [
          [x, y, 0],
          [x - 0.03 * s, 1.09 * sign, 0],
          [1.455 * s, 0.965 * sign, 0],
          [1.24 * s, 0.69 * sign, 0],
          [0.85 * s, 0.79 * sign, 0],
        ],
        0.04,
      )
      pipe(
        inlet,
        brass,
        [
          [x, y, -0.09],
          [x + 0.34 * s, 0.6 * sign, -0.05],
          [x + 0.39 * s, 0.27 * sign, -0.04],
          [x, 0.2 * sign, 0],
        ],
        0.032,
      )
      part(inlet, slate, new T.CylinderGeometry(0.24, 0.24, 0.188, 40).translate(x, y, 0))
      for (const dy of [-0.092, -0.041, 0.041, 0.092]) hoop(inlet, gold, 0.242, 0.014, x, y + dy, 0, true)
      part(inlet, gold, new T.SphereGeometry(0.17, 24, 12).scale(1, 1.6, 1).translate(x, y + 0.094 * sign, 0))
      part(inlet, mat, new T.OctahedronGeometry(0.076).scale(1, 2.1, 1).translate(x, y + 0.244 * sign, 0.126))
      part(inlet, gold, new T.CylinderGeometry(0.014, 0.014, 1.36, 8).translate(x + 0.175 * sign, 0, 0.117))
    }
    for (let i = -6; i <= 6; i++) {
      part(
        inlet,
        ivory,
        new T.BoxGeometry(i % 3 ? 0.06 : 0.11, 0.009, 0.012).translate(x + 0.122 * s, i * 0.1, 0.181),
      )
    }
    const lamp = new T.PointLight(tone, 1.05, 2.4)
    lamp.position.set(x, -0.25, 0.58)
    inlet.add(lamp)
  }
  for (const [parent, mats] of sets) {
    for (const [mat, geos] of mats) {
      const list = geos.map((g) => (g.index ? g.toNonIndexed() : g))
      mesh(parent, mergeGeometries(list), mat)
      for (const g of new Set([...geos, ...list])) g.dispose()
    }
  }
  sets.clear()
  const u = lens.material.uniforms
  return {
    root,
    update(a, t, rotation) {
      const fraction = a.ichor / 100
      u.clock.value = t
      u.angle.value = rotation
      u.dose.value = fraction
      u.turns.value = a.turns
      u.etch.value = a.stage === 'trace' ? 1 : 0
      gear.rotation.z = -rotation
      tanks.forEach(({ fluid, buoy }, i) => {
        const h = (i === 0 ? fraction : 1 - fraction) * 1.44
        fluid.scale.y = h
        fluid.position.y = -0.67 + h * 0.5
        buoy.position.y = -0.67 + h + 0.008 * sin(t * 3 + i)
      })
    },
  }
}
