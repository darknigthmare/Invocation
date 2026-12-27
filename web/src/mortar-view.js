import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { crucibleRoom } from './crucible-room.js'
import { carved } from './engraving.js'
import { chips } from './mortar-physics.js'

const floor = 0.521
const tau = 2 * Math.PI
const lathe = (points, n = 80) =>
  new T.LatheGeometry(
    points.map(([x, y]) => new T.Vector2(x, y)),
    n,
  )
const band = (r, y, w = 0.015) => new T.TorusGeometry(r, w, 8, 72).rotateX(Math.PI / 2).translate(0, y, 0)
function draw(parent, shape, finish) {
  const mesh = new T.Mesh(shape, finish)
  mesh.castShadow = mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}
function combined(parts) {
  const g = mergeGeometries(parts)
  parts.forEach((p) => p.dispose())
  return g
}

// The vessel is open all the way to its bed. The swept section includes
// both walls, the rolled lip and the return to the axis.
function mortar(root, stone, brass, coals) {
  const bowl = lathe([
    [0, 0],
    [0.87, 0],
    [0.96, 0.07],
    [0.955, 0.118],
    [0.9, 0.15],
    [0.78, 0.208],
    [0.62, 0.31],
    [0.67, 0.348],
    [0.7, 0.381],
    [0.79, 0.396],
    [0.885, 0.49],
    [0.963, 0.78],
    [0.976, 0.88],
    [1.04, 0.98],
    [1.047, 1.036],
    [1.013, 1.096],
    [0.904, 1.095],
    [0.868, 1.056],
    [0.842, 0.86],
    [0.788, 0.682],
    [0.731, 0.575],
    [0.637, floor],
    [0, floor],
  ])
  draw(root, bowl, stone)
  const bands = [
    band(0.95, 0.113),
    band(0.916, 0.153, 0.008),
    band(0.67, 0.353, 0.029),
    band(0.795, 0.403),
    band(0.932, 0.679, 0.033),
    band(0.964, 0.82, 0.014),
    band(0.978, 0.881),
    band(1.047, 1.026, 0.041),
    band(0.932, 1.1, 0.022),
  ]
  const gems = []
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32
    const outer = i % 4 === 0
    const piece = new T.SphereGeometry(1, 10, 8)
      .scale(0.036, outer ? 0.2 : 0.078, 0.035)
      .translate(0, 0.805, 0.959)
      .rotateY(a)
    bands.push(piece)
    if (outer) {
      gems.push(
        new T.SphereGeometry(1, 12, 8).scale(0.062, 0.119, 0.047).translate(0, 0.801, 1.003).rotateY(a),
      )
      bands.push(
        new T.TorusGeometry(0.093, 0.016, 6, 16).scale(0.88, 1.53, 1).translate(0, 0.802, 1.009).rotateY(a),
      )
    }
    for (const s of [-1, 1]) {
      const curve = new T.CatmullRomCurve3([
        new T.Vector3(0, 0.42, 0.804),
        new T.Vector3(s * 0.078, 0.529, 0.918),
        new T.Vector3(0, 0.664, 0.955),
      ])
      bands.push(new T.TubeGeometry(curve, 9, 0.01, 5).rotateY(a))
    }
  }
  for (const s of [-1, 1]) {
    const path = new T.CatmullRomCurve3(
      [
        [0.89, 0.566],
        [1.16, 0.629],
        [1.381, 0.961],
        [1.257, 1.133],
        [1.129, 0.974],
      ].map(([r, y]) => new T.Vector3(r * s, y, 0)),
    )
    bands.push(new T.TubeGeometry(path, 30, 0.055, 10))
    gems.push(new T.SphereGeometry(0.078, 16, 10).translate(s * 1.217, 0.907, 0))
    bands.push(new T.TorusGeometry(0.122, 0.013, 6, 24).translate(s * 1.217, 0.907, 0))
  }
  draw(root, combined(bands), brass)
  draw(root, combined(gems), coals)
}
function tool(root, stone, brass, coals) {
  const handle = new T.Group()
  root.add(handle)
  draw(
    handle,
    lathe(
      [
        [0, 0],
        [0.18, 0.002],
        [0.217, 0.032],
        [0.23, 0.085],
        [0.218, 0.203],
        [0.158, 0.44],
        [0.12, 0.541],
        [0.091, 0.612],
        [0.1, 1.09],
        [0.137, 1.23],
        [0.138, 1.32],
        [0.169, 1.361],
        [0.14, 1.464],
        [0, 1.464],
      ],
      48,
    ),
    stone,
  )
  const wraps = [
    band(0.211, 0.23),
    band(0.199, 0.28),
    band(0.117, 0.558, 0.026),
    band(0.116, 1.14),
    band(0.161, 1.349, 0.023),
    band(0.118, 1.452),
  ]
  const way = new T.CatmullRomCurve3(
    Array.from({ length: 121 }, (_, i) => {
      const a = (i / 120) * tau * 7
      return new T.Vector3(0.096 * Math.sin(a), 0.58 + i * 0.00455, 0.096 * Math.cos(a))
    }),
  )
  wraps.push(new T.TubeGeometry(way, 144, 0.014, 6))
  draw(handle, combined(wraps), brass)
  draw(handle, new T.SphereGeometry(0.119, 16, 12).scale(1, 1.51, 1).translate(0, 1.491, 0), coals)
  return handle
}

function fang() {
  const shape = lathe(
    [
      [0, -0.43],
      [0.028, -0.306],
      [0.058, -0.194],
      [0.098, -0.04],
      [0.128, 0.19],
      [0.119, 0.21],
      [0.145, 0.25],
      [0.139, 0.331],
      [0, 0.349],
    ],
    18,
  )
  const positions = shape.attributes.position
  for (let i = 0; i < positions.count; i++) {
    const h = positions.getY(i)
    positions.setX(i, positions.getX(i) + 0.9 * (h - 0.237) ** 2)
  }
  shape.computeVertexNormals()
  return shape.rotateZ(1.71)
}
function sparks(root) {
  const base = new T.PlaneGeometry(1, 1)
  const geo = new T.InstancedBufferGeometry().copy(base)
  base.dispose()
  const data = []
  for (let i = 1; i <= 128; i++)
    data.push(i * 2.399963, (i * 0.5534) % 1, (i * 0.28124) % 1, (i * 0.63809) % 1)
  geo.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(data), 4))
  geo.instanceCount = data.length / 4
  geo.boundingSphere = new T.Sphere(new T.Vector3(0, 1, 0), 2)
  const age = { value: 0 }
  const fire = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms: { age },
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
    attribute vec4 seed;
    varying float alpha;
    varying vec2 p;
    uniform float age;
    void main() {
      float t=max(0.,age-seed.y*.085);
      vec2 dir=vec2(sin(seed.x),cos(seed.x));
      vec2 radial=dir*(.27+.24*seed.w+t*(.5+seed.y*1.69));
      float h=.69+t*((2.57+seed.z*2.56)-4.905*t);
      vec4 c=modelViewMatrix*vec4(radial.x,h,radial.y,1.);
      c.xy+=position.xy*vec2(.022,.038+seed.z*.055)*(seed.w+.3);
      alpha=(1.-smoothstep(.2,.82,t))*smoothstep(.6,.81,h);
      p=uv;
      gl_Position=projectionMatrix*c;
    }`,
      fragmentShader: `
    varying float alpha;
    varying vec2 p;
    void main(){
      gl_FragColor=vec4(3.1,.583,.074,alpha*(1.-smoothstep(.0,.5,length(p-.5))));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  )
  fire.renderOrder = 5
  root.add(fire)
  return (elapsed) => {
    fire.visible = elapsed < 0.82
    age.value = elapsed
  }
}
export function createMortar() {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(43, 1, 0.05, 94)
  const studio = crucibleRoom(false),
    root = new T.Group()
  scene.add(studio, root, camera)
  const stone = carved('basalt'),
    brass = carved('brass'),
    bone = carved('horn')
  const coals = new T.MeshStandardMaterial({
    color: 0xb52408,
    metalness: 0.22,
    roughness: 0.19,
    emissive: 0xff3704,
    emissiveIntensity: 1.55,
  })
  mortar(root, stone, brass, coals)
  const handle = tool(root, stone, brass, coals)
  const teeth = new T.InstancedMesh(fang(), bone, 3)
  const grains = 1024
  const powder = new T.InstancedMesh(
    new T.OctahedronGeometry(1),
    new T.MeshStandardMaterial({ roughness: 0.93, emissive: 0xff3603 }),
    grains,
  )
  const crust = new T.InstancedMesh(new T.DodecahedronGeometry(1), bone, 57)
  root.add(teeth, powder, crust)
  for (const mesh of [teeth, powder, crust]) {
    mesh.frustumCulled = false
    mesh.castShadow = mesh !== powder
    mesh.receiveShadow = true
  }
  const fire = sparks(root)
  const pieces = chips()
  const matrix = new T.Object3D()
  function pose(mesh, index, x, y, z, a, b, c, w, h, d) {
    matrix.position.set(x, y, z)
    matrix.rotation.set(a, b, c)
    matrix.scale.set(w, h, d)
    matrix.updateMatrix()
    mesh.setMatrixAt(index, matrix.matrix)
  }
  for (let i = 0; i < 3; i++)
    pose(
      teeth,
      i,
      0,
      floor + 0.17,
      (i % 2 ? -1 : 1) * 0.281 * Math.ceil(i / 2),
      0.12,
      (i - 1) * 0.18,
      0,
      0.98,
      1,
      0.97,
    )
  for (let i = 0; i < grains; i++) {
    const r = 0.71 * Math.sqrt((((i * 89) % grains) + 0.5) / grains),
      a = i * 2.399963
    const w = 0.012 + 0.026 * ((i * 0.729) % 1)
    powder.setColorAt(i, new T.Color(i % 19 === 0 ? 0xffba57 : i % 3 === 0 ? 0x38333e : 0x912710))
    pose(
      powder,
      i,
      r * Math.sin(a),
      floor + 0.007 + 0.17 * (0.74 - r) ** 1.5,
      r * Math.cos(a),
      a,
      a * 0.74,
      a * 0.33,
      w,
      w * 0.59,
      w,
    )
  }
  scene.add(new T.HemisphereLight(0xffe6d5, 0xa2c8e5, 1.05))
  const key = new T.DirectionalLight(0xffdeb4, 3.98)
  key.position.set(1.53, 4.14, 2.1)
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, { near: 0.45, far: 8.7, left: -2.2, right: 2.2, top: 2.2, bottom: -2.2 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = 0.012
  key.shadow.bias = -0.0002
  key.castShadow = true
  const rim = new T.PointLight(0x71dfff, 17, 6)
  rim.position.set(-1.6, 2.37, -1.47)
  const ember = new T.PointLight(0xff540a, 0, 1.95)
  ember.position.set(0.13, 1.15, 0.06)
  scene.add(key, rim, ember)
  let travel = 0,
    loaded = false,
    preview = 0,
    category = 0,
    kick = 2
  function sync(state, gesture, motion) {
    const { tray = 0, travel: next = 0 } = state ?? {}
    const stage = Math.floor(next / 100)
    const strike = gesture && stage > category && motion
    kick = strike ? 0 : 2
    loaded = !!tray
    travel = next
    preview = 0
    category = stage
    teeth.count = stage ? 0 : tray
    powder.count = stage ? Math.floor((grains * stage) / 4) : 0
    pieces.strike(stage, stage ? tray : 0, strike)
    crust.count = pieces.bodies.length
    crust.visible = stage > 0
    place()
  }
  function place() {
    const down = Math.min(1, ((travel % 100) + preview) / 100)
    const lift = kick < 0.37 ? Math.sin((0.5 * Math.PI * kick) / 0.37) : 1
    handle.position.set(0, floor + 0.184 + (1 - down) * 0.745 * lift, 0)
    handle.rotation.set(-0.07, 0, loaded ? -0.215 + 0.161 * down : -0.38)
    pieces.bodies.forEach((v, i) =>
      pose(crust, i, v.x, floor + v.y, v.z, v.angle, i * 0.72, i * 1.131, v.r, 0.86 * v.r, v.r),
    )
    crust.instanceMatrix.needsUpdate = true
  }
  function update(t, dt, motion, shadows) {
    if (!motion) kick = 2
    else kick += dt
    key.castShadow = shadows
    studio.userData.update(t, !motion)
    fire(kick)
    ember.intensity = 1.87 * Math.max(0, 1 - 2.5 * kick) + category * 0.096
    coals.emissiveIntensity = 1.48 + ember.intensity * 0.57
    powder.material.emissiveIntensity = 0.041 + category * 0.014 + ember.intensity * 0.072
    if (motion && (pieces.update(dt, Math.max(0.043, handle.position.y - floor)) || kick < 0.46)) place()
  }
  function resize(aspect) {
    camera.aspect = aspect
    const z = Math.max(5.1, 3.04 / aspect)
    camera.position.set(0, 1.34 + 0.515 * z, z)
    camera.lookAt(0, 1.21, 0)
    camera.updateProjectionMatrix()
  }
  function dispose() {
    studio.userData.dispose()
    const assets = new Set()
    root.traverse((m) => {
      if (m.material) {
        assets.add(m.geometry)
        assets.add(m.material)
        if (m.isInstancedMesh) m.dispose()
      }
    })
    for (const a of assets) a.dispose()
    key.shadow.dispose()
  }
  return {
    scene,
    camera,
    resize,
    sync,
    update,
    dispose,
    preview(value) {
      preview = value
      place()
    },
  }
}
