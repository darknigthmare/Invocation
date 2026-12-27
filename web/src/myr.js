import * as T from 'three'
import { bench, tau, gold, bronze, ivory, lacquer, crystal, lamp } from './wing-models-bench.js'
import { lanternFly } from './spark.js'
import { centers } from './wing-board.js'

const teal = 0x4fffe5,
  blue = 0x08749d,
  enamel = 0x071637,
  violet = 0xa964e0

// Each fan moves about a hinge on the thorax. Its vanes and gilded edges
// share the same curved profile, even along the long swallowtails.
function fan(b, side) {
  function feather(length, angle, bend, width, color) {
    const point = (u, v, ridge = 0) => {
      const along = length * u
      const breadth = width * Math.sin(Math.PI * u) ** 0.73 * (0.48 + 0.85 * u)
      const cross = bend * u * u + v * breadth
      return [
        side * (0.21 + Math.cos(angle) * along - Math.sin(angle) * cross),
        Math.sin(angle) * along + Math.cos(angle) * cross,
        -0.05 - 0.23 * u + 0.55 * breadth * (1 - v * v) + ridge,
      ]
    }
    const edge = (v, radius, tint, kind = 0) => {
      const path = Array.from({ length: 10 }, (_, i) => point(i / 9, v, 0.008))
      b.rib(path, radius, tint, kind, 18)
    }
    b.surface(21, 6, (u, v) => point(u, v * 2 - 1), color, lacquer)
    edge(1, 0.018, gold)
    edge(-1, 0.014, bronze)
    edge(0, 0.012, teal, lamp)
    const [x, y, z] = point(0.77, 0, 0.019)
    b.gem(x, y, z, 0.063, 0.078, gold, 0, 0.035)
    b.gem(x, y, z + 0.03, 0.037, 0.046, ivory, lamp, 0.026)
  }
  feather(2.18, 0.43, 0.48, 0.175, blue)
  feather(2.05, 0.32, 0.19, 0.186, 0x1957a6)
  feather(1.93, 0.19, -0.09, 0.183, 0x3c2b93)
  feather(1.72, 0.05, -0.27, 0.155, violet)
  feather(1.42, -0.07, -0.44, 0.149, blue)
  feather(1.29, -0.34, -0.56, 0.169, 0x1957a6)
  feather(1.67, -0.75, -0.56, 0.165, 0x362079)
  feather(1.17, -1.05, -0.19, 0.108, blue)
  b.rib(
    [
      [side * 0.18, 0.12, 0.08],
      [side * 0.79, 0.58, 0.02],
      [side * 1.35, 0.93, -0.09],
      [side * 2.15, 1.42, -0.28],
    ],
    0.035,
    gold,
    0,
  )
  for (let i = 0; i < 5; i++) {
    const a = 1.08 + i * 0.195
    b.gem(side * a, 0.75 + i * 0.123, -0.119 - i * 0.028, 0.045, 0.086, gold, 0)
  }
  return b.finish()
}

function familiar() {
  const b = bench('myr')
  const { group, ring, gem, add, rib } = b
  const wings = [fan(b, -1), fan(b, 1)]
  const globe = (r, z, color, kind) =>
    add(new T.SphereGeometry(r, 32, 18).scale(1, 1, 0.6).translate(0, 0, z), color, kind)
  globe(0.432, 0, enamel, lacquer)
  ring(0, 0, 0, 0.432, 0.055, gold, 0, 0, 56)
  ring(0, 0, 0.192, 0.346, 0.019, gold, 0, 0, 56)
  ring(0, 0, 0.23, 0.297, 0.022, teal, lamp, 0, 56)
  for (let i = 0; i < 16; i++) {
    const a = (tau * i) / 16
    gem(0.397 * Math.sin(a), 0.397 * Math.cos(a), 0.123, 0.042, 0.053, i % 2 ? ivory : gold, i % 2 ? lamp : 0)
  }
  globe(0.242, 0.237, teal, crystal)
  ring(0, 0, 0.297, 0.207, 0.02, gold, 0, 0, 40)
  globe(0.178, 0.32, teal, lamp)
  add(new T.SphereGeometry(0.14, 20, 16).scale(0.43, 1.07, 0.26).translate(0, 0, 0.415), 0x070b1c, lacquer)
  gem(0.066, 0.065, 0.445, 0.024, 0.04, ivory, lamp)
  for (const s of [-1, 1]) {
    rib(
      [
        [s * 0.19, 0.28, 0.13],
        [s * 0.282, 0.567, 0.086],
        [s * 0.735, 0.96, -0.065],
        [s * 0.95, 1.368, -0.182],
      ],
      0.022,
      gold,
      0,
    )
    gem(s * 0.95, 1.368, -0.172, 0.068, 0.12, teal, lamp)
    rib(
      [
        [s * 0.04, 0.4, 0],
        [s * 0.21, 0.65, 0.02],
        [s * 0.16, 0.79, 0],
        [s * 0.36, 1.034, -0.012],
      ],
      0.019,
      gold,
      0,
    )
    rib(
      [
        [s * 0.282, -0.26, 0.15],
        [s * 0.36, -0.65, 0.03],
        [s * 0.212, -1.13, -0.062],
        [s * 0.18, -1.45, -0.08],
      ],
      0.015,
      gold,
      0,
    )
    gem(s * 0.18, -1.49, -0.08, 0.056, 0.139, violet, crystal)
  }
  gem(0, 0.672, 0.032, 0.124, 0.298, gold, 0)
  gem(0, 0.668, 0.089, 0.092, 0.216, teal, lamp, 0.082)
  for (let i = 0; i < 5; i++) {
    const r = 0.238 - i * 0.024
    b.pillar(0, -0.483 - i * 0.119, 0, r - 0.036, 0.142, i % 2 ? enamel : gold, i % 2 ? lacquer : 0, r)
  }
  gem(0, -1.31, 0, 0.122, 0.32, teal, crystal)
  b.finish()
  return {
    group,
    dispose: b.dispose,
    pose(t, powered, active) {
      b.uniforms.time.value = t
      b.uniforms.power.value = powered ? 1 : 0.06
      const lift = active ? 0.32 + 0.3 * Math.cos(t * 7) : 0.55 + 0.05 * Math.sin(t * 2)
      wings.forEach((f, i) => {
        const s = i ? 1 : -1
        f.rotation.y = s * lift
        f.rotation.z = s * (active ? 0.04 * Math.sin(t * 7) : -0.116)
      })
    },
  }
}

// The same model appears in the diorama and under the inspection lens.
export function createMyr(board) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.1, 80)
  const spark = lanternFly()
  const model = familiar(),
    body = model.group
  const halo = bench('myr')
  const root = halo.group
  scene.add(root)
  for (const radius of [1.764, 1.82, 2.1, 2.18, 2.39, 3.54, 3.57])
    halo.ring(0, 0, -1.25, radius, 0.012, bronze, 0, 0, 132)
  for (let i = 0; i < 96; i++) {
    const angle = (i * tau) / 96
    const mark = i % 12 === 0
    const length = mark ? 0.24 : i % 4 === 0 ? 0.092 : 0.03
    halo.add(
      new T.OctahedronGeometry()
        .scale(mark ? 0.091 : 0.011, length, 0.021)
        .translate(0, 2.24, -1.22)
        .rotateZ(angle),
      mark ? gold : bronze,
      0,
    )
    if (mark) halo.gem(Math.sin(angle) * 1.958, Math.cos(angle) * 1.958, -1.235, 0.06, 0.076, teal, lamp)
  }
  halo.finish()
  const backdrop = new T.Mesh(
    new T.PlaneGeometry(90, 90),
    new T.ShaderMaterial({
      vertexShader: `varying vec2 p;
      void main(){p=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p;
      float star(vec2 q){
        vec2 i=floor(q);float h=fract(sin(dot(mod(i,141.),vec2(23.17,43.89)))*14893.82);
        return max(0.,1.-length(fract(q)-.5)*13.)*smoothstep(.72,1.,h);
      }
      void main(){
        float r=length(p);
        vec3 col=vec3(.002,.003,.011)+vec3(.016,.14,.21)*exp(-r*.64);
        col+=vec3(.079,.026,.188)*exp(-abs(r-2.85)*1.19);
        col+=vec3(.29,.54,.67)*(star(p*2.6)+.24*star(p*5.4));
        gl_FragColor=vec4(col,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    }),
  )
  backdrop.position.z = -3
  scene.add(backdrop)
  let detail = false,
    first = true
  const pos = new T.Vector3(),
    dest = new T.Vector3()
  function resize(full = false) {
    const w = innerWidth,
      h = innerHeight
    const bottom = w < 760 && h > w
    const width = full || bottom ? w : w - Math.min(480, w * 0.47) - 0.03 * w
    const height = full || !bottom ? h : h * 0.445
    camera.aspect = w / h
    camera.position.z =
      Math.max((2.83 * h) / width, (2.34 * h) / height) / Math.tan((camera.fov * Math.PI) / 360)
    camera.setViewOffset(w, h, (width - w) / 2, (h - height) / 2, w, h)
    camera.updateProjectionMatrix()
  }
  function inspect(value) {
    detail = value
    resize()
    ;(value ? scene : board).add(body, spark.body)
  }
  inspect(false)
  function update(wing, t, dt, motion) {
    const scout = wing.scout
    const active = scout.enabled && wing.power
    const tick = motion ? t : 0
    model.pose(tick, wing.power, active)
    spark.pose(wing, detail, tick, dt, motion)
    dest.copy(centers[wing.rooms[scout.at]])
    dest.x -= 1.29
    dest.y += active ? 1.38 : 0.79
    dest.z += 1.17
    if (first || !motion) pos.copy(dest)
    else pos.lerp(dest, 1 - Math.exp(-5 * dt))
    first = false
    if (detail) {
      body.scale.setScalar(1)
      body.position.set(0, 0.112 * Math.sin(1.86 * tick), 0)
      body.rotation.set(-0.04, 0.21 * Math.sin(tick * 0.8), 0.025 * Math.cos(tick))
      root.rotation.z = tick * 0.052
    } else {
      body.scale.setScalar(0.359)
      body.position.copy(pos)
      body.position.y += active ? 0.086 * Math.sin(3 * tick) : 0
      body.rotation.set(-0.86, 0.22 * Math.sin(tick), 0.036 * Math.sin(1.7 * tick))
    }
  }
  return {
    scene,
    camera,
    resize,
    update,
    inspect,
    get detail() {
      return detail
    },
    dispose() {
      halo.dispose()
      model.dispose()
      spark.dispose()
      backdrop.geometry.dispose()
      backdrop.material.dispose()
    },
  }
}
