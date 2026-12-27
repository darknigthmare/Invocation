import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// Camera space is used only for the vial. The arc and the splashes live in
// the hall, with the spout and the centre of the altar as control points.
export function createOffering(scene, camera, invalidate = () => {}) {
  if (!camera.parent) scene.add(camera)
  const mount = new T.Group(),
    vial = new T.Group()
  camera.add(mount)
  mount.add(vial)
  const brass = new T.MeshStandardMaterial({
    color: 0xca8740,
    roughness: 0.37,
    metalness: 0.53,
    emissive: 0x321606,
  })
  const dark = new T.MeshStandardMaterial({ color: 0x40211c, roughness: 0.74 })
  const jewel = new T.MeshBasicMaterial({ color: 0xffffff, toneMapped: false })
  const tint = new T.Color()
  const glass = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { tint: { value: tint } },
    vertexShader: `
      varying vec3 n, v;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        v=-mv.xyz;
        n=normalMatrix*normal;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader: `
      uniform vec3 tint;
      varying vec3 n,v;
      void main(){
        vec3 N=normalize(n), V=normalize(v);
        float edge=pow(1.-clamp(dot(N,V),0.,1.),2.);
        vec3 R=reflect(-V,N);
        float spec=pow(max(0.,dot(R,normalize(vec3(-.6,.6,.7)))),26.);
        float ribbon=pow(max(0.,1.-abs(R.x+.74)),34.);
        gl_FragColor=vec4(mix(tint*.24,vec3(.69,.85,.96),edge)+spec+ribbon*.4,
            clamp(.17+edge*.69+spec+ribbon*.5,0.,1.));
        #include <colorspace_fragment>
      }`,
  })
  function add(parent, geometry, material) {
    const mesh = new T.Mesh(geometry, material)
    parent.add(mesh)
    return mesh
  }
  function lathe(profile) {
    return new T.LatheGeometry(
      profile.map(([r, y]) => new T.Vector2(r, y)),
      40,
    )
  }
  add(
    vial,
    lathe([
      [0, -0.116],
      [0.066, -0.116],
      [0.091, -0.08],
      [0.106, -0.025],
      [0.102, 0.021],
      [0.084, 0.06],
      [0.044, 0.096],
      [0.033, 0.118],
      [0.033, 0.178],
      [0.026, 0.178],
      [0.026, 0.157],
    ]),
    glass,
  )
  const stopper = add(vial, new T.CylinderGeometry(0.026, 0.023, 0.048, 16), dark)
  stopper.position.y = 0.187
  const metal = [],
    gems = []
  const band = (radius, y, width) =>
    metal.push(new T.TorusGeometry(radius, width, 6, 40).rotateX(Math.PI / 2).translate(0, y, 0))
  for (const [radius, height, wire] of [
    [0.067, -0.113, 0.007],
    [0.077, -0.1, 0.003],
    [0.094, -0.074, 0.004],
    [0.106, -0.024, 0.002],
    [0.105, 0.015, 0.002],
    [0.083, 0.062, 0.005],
    [0.076, 0.071, 0.003],
    [0.034, 0.116, 0.005],
    [0.034, 0.131, 0.002],
    [0.034, 0.162, 0.003],
    [0.035, 0.175, 0.006],
  ]) {
    band(radius, height, wire)
  }
  for (let i = 0; i < 10; i++) {
    const a = (2 * Math.PI * i) / 10
    for (const side of [-1, 1]) {
      const points = [
        [0.076, -0.1, 0],
        [0.093, -0.064, 0.014],
        [0.104, -0.015, 0.026],
        [0.099, 0.02, 0.018],
        [0.082, 0.064, 0],
      ].map(([r, y, x]) => new T.Vector3(x * side, y, r))
      metal.push(new T.TubeGeometry(new T.CatmullRomCurve3(points), 14, 0.0019, 5).rotateY(a))
    }
    metal.push(new T.OctahedronGeometry(0.012).scale(1, 1.8, 0.6).translate(0, -0.014, 0.107).rotateY(a))
    gems.push(new T.OctahedronGeometry(0.006).scale(1, 2, 0.75).translate(0, -0.014, 0.113).rotateY(a))
  }
  add(vial, mergeGeometries(metal.map((g) => (g.index ? g.toNonIndexed() : g))), brass)
  add(vial, mergeGeometries(gems), jewel)
  const fluid = new T.MeshStandardMaterial({ color: 0x151120, roughness: 0.21, metalness: 0.17 })
  const liquid = add(
    vial,
    lathe([
      [0, 0],
      [0.063, 0],
      [0.088, 0.032],
      [0.1, 0.086],
      [0.098, 0.124],
      [0.09, 0.149],
      [0, 0.149],
    ]),
    fluid,
  )
  liquid.position.y = -0.108
  const meniscus = add(liquid, new T.TorusGeometry(0.09, 0.002, 6, 36).rotateX(Math.PI / 2), jewel)
  meniscus.position.y = 0.149
  const count = 232
  const positions = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage)
  const particles = new T.BufferGeometry()
  particles.setAttribute('position', positions)
  const pixels = new Uint8Array(32 * 32 * 4)
  for (let i = 0; i < 32 * 32; i++) {
    const r = Math.hypot((i % 32) - 15.5, (i >> 5) - 15.5) / 16
    pixels.set([255, 255, 255, Math.round(255 * Math.exp(-6 * r * r))], i * 4)
  }
  const spark = new T.DataTexture(pixels, 32, 32)
  spark.magFilter = T.LinearFilter
  spark.needsUpdate = true
  const dust = new T.Points(
    particles,
    new T.PointsMaterial({
      size: 0.041,
      map: spark,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  dust.frustumCulled = false
  scene.add(dust)
  const lip = new T.Vector3()
  let pouring = false,
    elapsed = 0,
    angle = 0
  function drop() {
    if (mount.visible) invalidate()
    mount.visible = dust.visible = pouring = false
  }
  drop()
  function hold(id) {
    if (!id) return drop()
    let h = 0
    for (const c of String(id)) h = (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0
    tint.setHSL((h * 0.61803398875) % 1, 0.86, 0.54)
    jewel.color.copy(tint).lerp(new T.Color(0xffffff), 0.45)
    dust.material.color.copy(jewel.color)
    fluid.emissive.copy(tint).multiplyScalar(0.79)
    vial.rotation.y = angle = elapsed = 0
    pouring = dust.visible = false
    stopper.visible = mount.visible = true
    liquid.scale.y = 1
    update(0, 0)
    invalidate()
  }
  function update(t, dt, motion = true) {
    if (!mount.visible) return
    if (pouring && !motion) return drop()
    if (pouring) elapsed += dt
    if (elapsed >= 1.6) return drop()
    const tilt = T.MathUtils.smoothstep(elapsed, 0, 0.51)
    const drain = T.MathUtils.smoothstep(elapsed, 0.38, 1.18)
    const hide = T.MathUtils.smoothstep(elapsed, 1.21, 1.6)
    const lateral = T.MathUtils.clamp(0.318 * camera.aspect - 0.122, 0.036, 0.461)
    mount.position.set(
      lateral * (1 - tilt * 0.23),
      -0.201 + 0.199 * tilt - 0.45 * hide + 0.006 * Math.sin(t * 2.7),
      -0.63 - 0.18 * tilt,
    )
    mount.rotation.set(-0.085 - 0.47 * tilt, 0, 0.19 + 1.81 * tilt + 0.028 * Math.sin(t * 1.6))
    vial.rotation.y = motion ? T.MathUtils.damp(vial.rotation.y, angle, 9, dt) : angle
    liquid.scale.y = 1 - 0.99 * drain
    liquid.visible = drain < 1
    if (!pouring || elapsed < 0.39) return
    lip.set(0, 0.177, 0)
    mount.localToWorld(lip)
    dust.visible = true
    let visible = 0
    for (let i = 0; i < count; i++) {
      const u = (elapsed - 0.39 - 0.78 * (i / count)) / 0.421
      if (u < 0 || u > 1) continue
      const k = 1 - u,
        r = (0.005 + 0.073 * u) * (i % 5 === 0 ? 2.45 : 0.73),
        a = i * 2.399 + t * 5
      positions.setXYZ(
        visible++,
        lip.x * k - 0.35 * k * u + Math.cos(a) * r,
        lip.y * (1 - u * u) + 0.07 * u * u - 0.236 * u * k + Math.sin(a) * r,
        lip.z * k + Math.sin(i * 1.48) * r,
      )
    }
    particles.setDrawRange(0, visible)
    positions.needsUpdate = true
  }
  return {
    hold,
    drop,
    update,
    rotate() {
      if (mount.visible && !pouring) {
        angle += Math.PI * 0.52
        invalidate()
      }
    },
    pour() {
      if (mount.visible && !pouring) {
        pouring = true
        invalidate()
        stopper.visible = false
      }
    },
  }
}
