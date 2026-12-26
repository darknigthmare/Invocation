import * as T from 'three'
import { crucibleRoom } from './crucible-room.js'
import { createCreature } from './creatures.js'

const tau = Math.PI * 2
const clamp = T.MathUtils.clamp
function add(parent, geo, material, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geo, material)
  mesh.position.set(x, y, z)
  parent.add(mesh)
  return mesh
}
function band(root, material, r, y, tube = 0.016) {
  const ring = add(root, new T.TorusGeometry(r, tube, 8, 64), material, 0, y)
  ring.rotation.x = Math.PI / 2
  return ring
}

function liquid() {
  return new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, ink: { value: new T.Color() }, sun: { value: new T.Color() } },
    vertexShader: `
    varying vec3 p;
    void main(){
      p=position;
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
    }`,
    fragmentShader: `
    uniform vec3 ink,sun;
    uniform float time;
    varying vec3 p;
    void main(){
      float r=length(p.xz);
      float a=atan(p.z,p.x+.0001);
      float flow=sin(21.*r-time*2.+4.*p.y+sin(3.*a+time*1.2));
      float veins=.5+.5*cos(flow*4.+p.y*45.+3.*a+2.*time);
      float core=.3+.65*(1.-smoothstep(.05,.81,r))+.26*sin(a*3.+time+flow);
      vec3 c=mix(ink,sun,clamp(core,0.,1.))*(.5+.64*veins);
      c+=sun*pow(veins,18.)*.74;
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
}

// The glass pivots around a spherical reservoir. The free surface stays
// horizontal. Invert spherical cap volume instead of using a linear height.
function decanter(root, fluid, gem) {
  const vial = new T.Group()
  root.add(vial)
  const glass = new T.MeshPhongMaterial({
    color: 0x9ccede,
    specular: 0xffffff,
    shininess: 84,
    opacity: 0.22,
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
  })
  const bronze = new T.MeshStandardMaterial({ color: 0xa95832, roughness: 0.36, metalness: 0.48 })
  const gold = new T.MeshStandardMaterial({ color: 0xffbf60, roughness: 0.21, metalness: 0.36 })
  const r = 0.446
  add(vial, new T.SphereGeometry(0.46, 32, 28), glass)
  const profile = [
    [0.26, 0.37],
    [0.19, 0.44],
    [0.125, 0.53],
    [0.112, 0.68],
    [0.14, 0.795],
    [0.091, 0.795],
    [0.074, 0.54],
  ]
  add(
    vial,
    new T.LatheGeometry(
      profile.map((p) => new T.Vector2(...p)),
      24,
    ),
    glass,
  )
  for (const [y, R, w] of [
    [-0.416, 0.2, 0.035],
    [-0.385, 0.261, 0.014],
    [0.4, 0.225, 0.026],
    [0.445, 0.181, 0.024],
    [0.495, 0.146, 0.01],
    [0.69, 0.122, 0.014],
    [0.758, 0.141, 0.032],
    [0.796, 0.143, 0.014],
  ])
    band(vial, gold, R, y, w)
  const jewel = new T.OctahedronGeometry(1, 0)
  add(vial, jewel, bronze, 0, -0.466).scale.set(0.24, 0.139, 0.24)
  add(vial, jewel, gem, 0, -0.57).scale.set(0.072, 0.144, 0.072)
  add(vial, new T.CylinderGeometry(0.098, 0.11, 0.08, 24), bronze, 0, 0.756)
  add(vial, new T.CircleGeometry(0.098, 28), gem, 0, 0.8).rotation.x = -Math.PI / 2
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8
    for (const dir of [-1, 1]) {
      const points = []
      for (let j = 0; j <= 32; j++) {
        const s = j / 32,
          b = (s - 0.5) * 2.21,
          u = a + dir * Math.sin(tau * s) * 0.196
        points.push(
          new T.Vector3(
            0.467 * Math.sin(u) * Math.cos(b),
            0.467 * Math.sin(b),
            0.467 * Math.cos(u) * Math.cos(b),
          ),
        )
      }
      add(vial, new T.TubeGeometry(new T.CatmullRomCurve3(points), 32, 0.009, 5), gold)
    }
    const group = new T.Group()
    vial.add(group)
    group.rotation.y = a
    add(group, jewel, bronze, 0, 0, 0.464).scale.set(0.08, 0.169, 0.04)
    add(group, jewel, gold, 0, 0, 0.49).scale.set(0.066, 0.145, 0.028)
    add(group, jewel, gem, 0, 0, 0.508).scale.set(0.042, 0.101, 0.024)
  }
  const pool = add(root, new T.BufferGeometry(), fluid)
  const surface = add(root, new T.CircleGeometry(1, 48), fluid)
  surface.rotation.x = -Math.PI / 2
  const rim = band(root, gem, 1, 0, 0.015)
  let last
  return (t, tilt, dose) => {
    const angle = 0.13 + 2.32 * tilt
    const bob = Math.cos(t * 1.6) * 0.036
    vial.position.set(-0.83 * Math.sin(angle), 1.81 + bob + 0.23 * tilt, 0)
    vial.rotation.set(0, 0.15 * Math.sin(t * 0.62), -angle, 'ZXY')
    pool.position.copy(vial.position)
    surface.position.copy(pool.position)
    if (dose !== last) {
      last = dose
      const fill = (0.91 * (100 - dose)) / 100
      let low = -1,
        high = 1
      for (let i = 0; i < 15; i++) {
        const h = (low + high) * 0.5
        if ((2 + 3 * h - h * h * h) * 0.25 < fill) low = h
        else high = h
      }
      const top = Math.acos(low)
      pool.geometry.dispose()
      pool.geometry = new T.SphereGeometry(r, 48, 28, 0, tau, top, Math.PI - top)
      surface.scale.setScalar(r * Math.sin(top))
      surface.userData.height = r * low
      rim.scale.copy(surface.scale)
      pool.visible = surface.visible = rim.visible = dose < 100
    }
    surface.position.y += surface.userData.height
    rim.position.copy(surface.position)
    return vial.position.y + 0.81 * Math.cos(angle)
  }
}

export function createCrucible() {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(36, 1, 0.05, 94)
  const room = crucibleRoom()
  scene.add(room, new T.HemisphereLight(0xcfe8ff, 0x77566a, 1.35))
  const key = new T.DirectionalLight(0xffdfae, 2.45)
  key.position.set(-3, 4, 4)
  const rim = new T.DirectionalLight(0x88caff, 3)
  rim.position.set(2, 3, -4)
  const aura = new T.PointLight(0xff7722, 3, 4.7)
  const effects = new T.Group(),
    flask = new T.Group()
  scene.add(key, rim, aura, effects)
  effects.add(flask)
  const glow = new T.MeshBasicMaterial({ color: 0xffbd76 })
  const fluid = liquid()
  const pour = decanter(flask, fluid, glow)
  const bath = add(effects, new T.CircleGeometry(0.797, 80), fluid)
  bath.rotation.x = -Math.PI / 2
  const thread = add(effects, new T.CylinderGeometry(0.03, 0.017, 16, 16), glow)
  const ripple = band(effects, glow, 1, 0, 0.018)
  const jet = new T.Group()
  effects.add(jet)
  const spark = new T.OctahedronGeometry(0.019)
  for (let i = 0; i < 38; i++) add(jet, spark, glow)
  const gate = new T.Group()
  effects.add(gate)
  gate.position.set(0, 1.69, -1.7)
  const rune = new T.MeshBasicMaterial({
    color: 0xffdd95,
    transparent: true,
    opacity: 0.67,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  for (const r of [1.32, 1.43, 1.49]) add(gate, new T.TorusGeometry(r, 0.006, 6, 128), rune)
  const star = new T.OctahedronGeometry(1)
  for (let i = 0; i < 48; i++) {
    const a = (i * tau) / 48
    const pin = add(gate, star, rune, Math.sin(a) * 1.409, Math.cos(a) * 1.409)
    pin.rotation.z = -a
    pin.scale.set(i % 4 === 0 ? 0.033 : 0.011, i % 4 === 0 ? 0.174 : 0.064, 0.01)
  }
  let a,
    actor,
    identity = '',
    tilt = 0,
    age = 0,
    yaw = -0.29
  function sync(form, entity) {
    a = form
    const fire = a.liquid === 'LIQ-001'
    fluid.uniforms.ink.value.set(fire ? 0xa60918 : 0x03319d)
    fluid.uniforms.sun.value.set(fire ? 0xff932d : 0x34ffe1).multiplyScalar(1.55)
    aura.color.set(fire ? 0xff6021 : 0x28ebff)
    glow.color.set(fire ? 0xffc257 : 0x86fff9).multiplyScalar(2.2)
    const id = entity ? JSON.stringify([a.uid, entity.anatomy]) : ''
    if (identity === id) return
    identity = id
    if (actor) {
      scene.remove(actor.group)
      actor.dispose()
      actor = null
    }
    if (entity) {
      const { genome, anatomy } = entity
      actor = createCreature(genome.rig, Number(BigInt(genome.seed) % 4294967296n), anatomy, genome.family)
      scene.add(actor.group)
      yaw = -0.29
      age = 0
    }
  }
  function update(time, delta, motion) {
    const t = motion ? time : 0
    const dt = motion ? delta : 0
    age += dt
    room.userData.update(t, !motion)
    fluid.uniforms.time.value = t
    const lift = actor ? (motion ? T.MathUtils.smoothstep(age, 0, 1.15) : 1) : 0
    const tracing = a.stage === 'trace'
    flask.visible = a.stage === 'pour'
    bath.visible = a.dose > 0 && !actor
    room.userData.bowl.position.y = -lift * 0.9
    gate.visible = !!actor
    gate.rotation.z = t * 0.06
    const zoom = actor ? clamp(camera.aspect * 0.95, 0.77, 1) : 1
    if (actor) {
      actor.group.rotation.y = yaw + Math.sin(0.44 * t) * 0.115
      actor.group.position.y = 0.2 + (1 - lift) * 0.7
      actor.group.scale.setScalar(0.91 * zoom * (0.07 + 0.93 * lift))
      actor.update(t, dt, 'idle')
    }
    const spout = flask.visible ? pour(t, tilt, a.dose) : 0
    const level = 0.546 + a.dose * 0.00222
    const running = flask.visible && tilt > 0.65 && a.dose < 100
    bath.position.y = level
    ripple.visible = thread.visible = running
    if (running) {
      thread.scale.y = (spout - level) / 16
      thread.position.set(-0.016, (spout + level) * 0.5, 0)
      ripple.scale.setScalar(0.1 + 0.65 * ((t * 2.6) % 1))
      ripple.position.y = level + 0.006
    }
    jet.visible = running || (!!actor && lift < 1)
    if (jet.visible)
      jet.children.forEach((v, i) => {
        const s = (t * 1.3 + 0.451 * i) % 1
        const r = actor ? 0.4 + lift * 1.2 : s * 0.68
        v.position.set(
          r * Math.cos(i * 13 + t),
          actor ? 0.39 + s * 2.63 : level + s * (1 - s) * 1.04,
          r * Math.sin(i * 13 + t),
        )
        v.scale.set(0.55, actor ? 4 : 1.55, 0.55)
      })
    aura.position.set(0, actor ? 1.12 : flask.visible ? 1.61 : 1, actor ? 1.6 : 0.39)
    aura.intensity = actor ? 1.65 + 9 * (1 - lift) : running ? 2.45 : 1.45
    camera.position.set(0, 2.4 - lift * 0.65, 6)
    camera.lookAt(0, 1.35 + lift * 0.18 + (tracing ? 0.17 : 0), 0)
  }
  return {
    scene,
    camera,
    sync,
    update,
    gesture(value) {
      if (actor) yaw += value
      else tilt = clamp(value, 0, 1)
    },
    resize(aspect) {
      camera.aspect = aspect
      camera.fov = T.MathUtils.radToDeg(2 * Math.atan(Math.tan(Math.PI / 10) / Math.min(1, aspect)))
      camera.updateProjectionMatrix()
    },
    dispose() {
      actor?.dispose()
      room.userData.dispose()
      const resources = new Set()
      effects.traverse((node) => {
        if (node.material) {
          resources.add(node.material)
          resources.add(node.geometry)
        }
      })
      for (const r of resources) r.dispose()
    },
  }
}
