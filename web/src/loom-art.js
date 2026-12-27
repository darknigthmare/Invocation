import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { carved } from './engraving.js'
import { attachmentPosition } from './sockets.js'

const { PI, sin, cos } = Math
const dyes = [0xffac58, 0x68efe1]
const distances = [-1, 1]
const axis = new T.Vector3(0, 1, 0)

// Brass bobbins at the two ends of the loom. Merge fixed solids once.
// Colored threads wind around the neck. Each end can turn independently.
function spindle(root, side, metal) {
  const mount = new T.Group()
  mount.name = 'Navette ' + (side ? 'B' : 'A')
  root.add(mount)
  const silk = new T.MeshStandardMaterial({
    roughness: 0.362,
    metalness: 0.31,
    color: dyes[side],
    emissive: dyes[side],
    emissiveIntensity: 0.72,
  })
  const edge = [],
    core = []
  const neck = [
    [0.207, -0.646],
    [0.204, -0.612],
    [0.179, -0.593],
    [0.131, -0.558],
    [0.126, -0.497],
    [0.15, -0.449],
    [0.212, -0.428],
    [0.221, -0.409],
    [0.21, -0.387],
    [0.092, -0.356],
    [0.092, 0.335],
    [0.178, 0.366],
    [0.199, 0.391],
    [0.188, 0.412],
    [0.112, 0.447],
    [0.062, 0.493],
    [0.055, 0.622],
    [0.01, 0.651],
  ]
  edge.push(
    new T.LatheGeometry(
      neck.map(([r, y]) => new T.Vector2(r, y)),
      24,
    ),
  )
  for (const [h, r, s] of [
    [-0.619, 0.211, 0.012],
    [-0.507, 0.128, 0.018],
    [-0.371, 0.17, 0.014],
    [0.348, 0.147, 0.011],
    [0.394, 0.196, 0.016],
    [0.495, 0.069, 0.009],
  ]) {
    edge.push(new T.TorusGeometry(r, s, 6, 24).rotateX(PI / 2).translate(0, h, 0))
  }
  for (const i of [-1, 1]) {
    const knots = []
    for (let k = 0; k <= 16; k++) {
      const a = (k * PI) / 16
      knots.push(new T.Vector3(i * (0.188 + 0.139 * sin(a)), 0.407 * cos(a), 0.007))
    }
    edge.push(new T.TubeGeometry(new T.CatmullRomCurve3(knots), 16, 0.013, 6, false))
    core.push(new T.OctahedronGeometry(1).scale(0.039, 0.098, 0.039).translate(i * 0.326, 0, 0))
  }
  core.push(new T.CylinderGeometry(0.149, 0.154, 0.665, 18))
  const spiral = []
  for (let k = 0; k < 155; k++) {
    const u = k / 154,
      a = u * PI * 31
    spiral.push(new T.Vector3(0.148 * cos(a), 0.651 * u - 0.34, 0.148 * sin(a)))
  }
  core.push(new T.TubeGeometry(new T.CatmullRomCurve3(spiral), 145, 0.0153, 4, false))
  core.push(new T.OctahedronGeometry(1).scale(0.119, 0.203, 0.119).translate(0, 0.605, 0))
  edge.push(new T.TorusGeometry(0.164, 0.013, 6, 28).scale(1, 1.34, 1).translate(0, 0.605, 0))
  edge.push(new T.ConeGeometry(0.049, 0.163, 7).translate(0, 0.874, 0))
  for (const [i, parts] of [edge, core].entries()) {
    const raw = parts.map((g) => (g.index ? g.toNonIndexed() : g))
    const shape = mergeGeometries(raw)
    for (const g of new Set([...parts, ...raw])) g.dispose()
    mount.add(new T.Mesh(shape, i ? silk : metal))
  }
  return { mount, silk }
}

// A small moving ribbon follows a cubic spline in world coordinates. Its
// cross-section faces the eye even during orbit and at steep inclination.
function cord(root, side) {
  const geo = new T.PlaneGeometry(1, 1, 80, 1)
  const uniforms = {
    ink: { value: new T.Color(dyes[side]) },
    start: { value: new T.Vector3() },
    hook: { value: new T.Vector3() },
    end: { value: new T.Vector3() },
    swing: { value: new T.Vector3() },
    seconds: { value: 0 },
    width: { value: 0 },
    intensity: { value: 1 },
  }
  const thread = new T.Mesh(
    geo,
    new T.ShaderMaterial({
      uniforms,
      transparent: true,
      side: T.DoubleSide,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `
    varying vec2 threadUV;
    uniform vec3 start,hook,end,swing;
    uniform float seconds,width;
    vec3 cord(float t){
      float a=1.-t;
      vec3 b=start*(a*a*a)+hook*(3.*a*a*t)+swing*(3.*a*t*t)+end*(t*t*t);
      return b+width*sin(3.141593*t)*vec3(sin(17.*t+seconds)*.34,1.58*sin(15.*t-seconds*2.),cos(7.*t+seconds));
    }
    void main(){
      threadUV=uv;
      vec3 mid=cord(uv.x);
      vec3 tangent=cord(uv.x+.003)-cord(uv.x-.003);
      vec3 normal=cross(cameraPosition-mid,tangent);
      mid+=2.*width*(uv.y-.5)*normal/max(.00001,length(normal));
      gl_Position=projectionMatrix*viewMatrix*vec4(mid,1.);
    }`,
      fragmentShader: `
    varying vec2 threadUV;
    uniform vec3 ink;
    uniform float intensity,seconds;
    void main(){
      float t=threadUV.x;
      float v=abs(threadUV.y-.5)*2.;
      float silk=exp(-106.*v*v);
      float halo=exp(-6.*v*v);
      float knot=pow(max(0.,cos(t*27.-seconds*5.2)),17.);
      float pulse=pow(max(0.,cos(t*6.28-seconds*3.1)),23.);
      float b=(silk+.29*halo)*(1.+.5*knot)+.71*pulse*halo;
      gl_FragColor=vec4((ink+vec3(.39)*silk)*1.76,b*intensity);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  )
  thread.frustumCulled = false
  thread.renderOrder = 10
  root.add(thread)
  return uniforms
}
export function instruments(view) {
  const metal = carved('brass', 201)
  const device = new T.Group()
  view.scene.add(device)
  const pair = distances.map((sign, i) => ({ ...spindle(device, i, metal), sign, c: cord(device, i) }))
  const target = new T.Vector3()
  const orbit = new T.Quaternion()
  let selected = 'head',
    source = 0,
    held = null
  function update(pose) {
    const { camera, actor } = view
    const shafts = actor.sockets[selected]
    const range = Math.max(0.31, camera.position.z * 0.76)
    const unit = (range * Math.tan((camera.fov * PI) / 360)) / camera.zoom
    const scale = unit * Math.min(1, camera.aspect) * 0.427
    const local = (out, x, y, z = 0) =>
      out.set(x * unit * camera.aspect, y * unit, -range + z * unit).applyMatrix4(camera.matrixWorld)
    for (const [i, { mount, sign, silk, c }] of pair.entries()) {
      const atHand = held?.side === i
      const linked = atHand || source === i + 1 || source === 3
      mount.scale.setScalar(scale)
      local(mount.position, 0.787 * sign, -0.251)
      const spin = pose.time * (linked ? 0.9 : 0.21) * sign
      orbit.setFromAxisAngle(axis, spin)
      mount.quaternion.copy(camera.quaternion).multiply(orbit)
      mount.rotateZ(-0.071 * sign)
      mount.updateMatrixWorld(true)
      silk.emissiveIntensity = linked ? 0.79 + 0.22 * sin(pose.time * 4.2) : 0.28
      c.start.value.set(0, 0.619, 0).applyMatrix4(mount.matrixWorld)
      c.seconds.value = pose.time
      c.width.value = Math.max(0.013, 4 / pose.h) * unit
      c.intensity.value = linked ? 0.95 : 0.243
      local(c.hook.value, 0.652 * sign, 0.56)
      if (atHand) local(c.end.value, held.x, held.y)
      else if (shafts?.length) {
        const index = i === 0 ? 0 : shafts.length - 1
        attachmentPosition(shafts[index], c.end.value)
      } else {
        target.set(0, view.extent.y * 0.56, 0)
        c.end.value.copy(target)
      }
      local(target, 0.067 * sign, 0.214 + 0.25 * sin(pose.time * 0.79 + i))
      c.swing.value.copy(c.end.value).lerp(target, 0.521)
    }
  }
  return {
    select(key, index) {
      selected = key
      source = index
    },
    update,
    drag(side, x, y) {
      held = side == null ? null : { side, x, y }
    },
    show(visible) {
      device.visible = visible
    },
    dispose() {
      device.removeFromParent()
      const assets = new Set()
      device.traverse((o) => {
        if (o.isMesh) {
          assets.add(o.geometry)
          assets.add(o.material)
        }
      })
      for (const a of assets) a.dispose()
    },
  }
}
