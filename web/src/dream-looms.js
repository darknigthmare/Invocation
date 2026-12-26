import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { lights, beam, receives } from './dream-rules.js'

const { sin, cos, PI } = Math
const TAU = 2 * PI
const at = (r, t, y) => new T.Vector3(r * cos(t), y, r * sin(t))
function add(parent, geo, mat, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, mat)
  o.position.set(x, y, z)
  parent.add(o)
  return o
}
function bundle(group) {
  const batches = new Map()
  for (const o of group.children) {
    o.updateMatrix()
    const geo = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    geo.applyMatrix4(o.matrix)
    if (!batches.has(o.material)) batches.set(o.material, [])
    batches.get(o.material).push(geo)
    o.geometry.dispose()
  }
  group.clear()
  for (const [mat, parts] of batches) {
    add(group, mergeGeometries(parts), mat)
    for (const g of parts) g.dispose()
  }
}
const vertex = `
 varying vec2 coord;
 varying vec3 normalView;
 varying vec3 toEye;
 void main(){
   coord=uv;
   vec4 p=modelViewMatrix*vec4(position,1.);
   normalView=normalMatrix*normal;
   toEye=-p.xyz;
   gl_Position=projectionMatrix*p;
 }`
const finish = `
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
}`
function veil(fragment, translucent = false) {
  return new T.ShaderMaterial({
    uniforms: { tint: { value: new T.Color() }, phase: { value: 0 }, clock: { value: 0 } },
    vertexShader: vertex,
    fragmentShader:
      `varying vec2 coord;
   varying vec3 normalView,toEye;
   uniform vec3 tint;
   uniform float phase,clock;
   void main(){` +
      fragment +
      finish,
    side: T.DoubleSide,
    transparent: translucent,
    blending: translucent ? T.AdditiveBlending : T.NormalBlending,
    depthWrite: !translucent,
  })
}
const silk = `
 float x=coord.x*6.2831853;
 float v=coord.y;
 vec3 n=normalize(normalView),e=normalize(toEye);
 float rim=pow(1.-abs(dot(n,e)),2.);
 float p=x*7.+sin(v*10.)*1.1;
 float veins=sin(p+2.7*sin(v*9.+cos(p)));
 float fine=pow(abs(sin(p*4.+sin(v*19.)*2.+v*38.)),14.);
 float cell=abs(sin(v*27.+.84*cos(p))*.74+.26*veins);
 float edge=1.-smoothstep(.0,.065,cell);
 float sparkle=pow(max(0.,dot(n,normalize(vec3(-.32,.68,.8)+e))),68.);
 vec3 bark=mix(vec3(.016,.01,.038),tint*.45,.45+.37*veins);
 float core=exp(-pow(abs(v-.53)*4.,2.))*(.36+.13*cos(clock*2.+p)+phase*.94);
 vec3 c=bark*(.3+.64*abs(n.y)) + tint*(core+.34*fine+.42*rim);
 c=mix(c,vec3(1.,.55,.14)*(.44+rim+phase),edge*.74);
 c+=vec3(.69,.9,1.)*(rim*.84+sparkle*1.7);
 gl_FragColor=vec4(c,1.);
`
const beamShader = `
 float x=coord.x*6.283185;
 float v=coord.y;
 float stripe=pow(abs(cos(x*4.+.55*sin(v*6.+clock*.43))),8.);
 float a=sin(v*3.14159)*(.09+stripe*.10)+.04;
 gl_FragColor=vec4(tint*(1.+phase),a*(.52+phase));
`
function thread(group, points, r, mat) {
  const path = new T.CatmullRomCurve3(points)
  add(group, new T.TubeGeometry(path, Math.max(14, points.length * 2), r, 5), mat)
}
function chrysalis(mat, gold) {
  const bulb = new T.Group()
  const profile = []
  const radius = (u) =>
    (0.342 + 0.085 * sin(u * 5) + 0.014 * sin(31 * u)) * Math.pow(Math.max(0.0001, sin(u * PI)), 0.64)
  const y = (u) => 1.36 * (u - 0.5)
  for (let i = 0; i <= 56; i++) profile.push(new T.Vector2(radius(i / 56), y(i / 56)))
  add(bulb, new T.LatheGeometry(profile, 52), mat)
  for (let j = 0; j < 10; j++) {
    const a = (j * TAU) / 10
    const path = []
    for (let k = 0; k <= 36; k++) {
      const u = k / 36
      path.push(at(radius(u) + 0.006, a + u * 1.8 + 0.24 * sin(u * 8 + j * PI), y(u)))
    }
    thread(bulb, path, j % 2 ? 0.006 : 0.009, gold)
    const p = path[17]
    add(bulb, new T.OctahedronGeometry(0.025), gold, ...p.toArray()).scale.y = 1.6
  }
  for (const s of [-1, 1]) {
    add(bulb, new T.OctahedronGeometry(0.089), gold, 0, 0.68 * s).scale.y = 1.78
  }
  bundle(bulb)
  return bulb
}
function cradle(gold, jade, stone) {
  const base = new T.Group()
  for (const [y, rt, rb, h, m] of [
    [0.28, 0.4, 0.58, 0.58, stone],
    [0.56, 0.54, 0.42, 0.14, jade],
    [0.66, 0.61, 0.52, 0.09, gold],
    [0.72, 0.59, 0.63, 0.1, stone],
    [0.79, 0.65, 0.59, 0.05, gold],
    [0.83, 0.56, 0.58, 0.04, jade],
  ]) {
    add(base, new T.CylinderGeometry(rt, rb, h, 48), m, 0, y)
  }
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU
    const spire = add(base, new T.OctahedronGeometry(1), i % 2 ? jade : gold, ...at(0.51, a, 0.86).toArray())
    spire.scale.set(0.075, i % 2 ? 0.26 : 0.18, 0.125)
    spire.rotation.set(0, -a, -0.62, 'YXZ')
    const filigree = [at(0.46, a - 0.21, 0.04), at(0.49, a, 0.25), at(0.45, a + 0.15, 0.52)]
    thread(base, filigree, 0.015, gold)
  }
  for (const [radius, tube, y] of [
    [0.44, 0.023, 0.47],
    [0.63, 0.016, 0.716],
    [0.62, 0.016, 0.84],
    [0.365, 0.014, 0.88],
  ]) {
    add(base, new T.TorusGeometry(radius, tube, 6, 56), gold, 0, y).rotation.x = PI / 2
  }
  for (const s of [-1, 1]) {
    const arch = []
    for (let i = 0; i <= 24; i++) {
      const f = i / 24
      arch.push(
        new T.Vector3(
          s * (0.29 + 0.48 * sin(f * PI)) * (1 - f ** 7),
          0.82 + f * 1.78,
          -0.13 - 0.08 * sin(PI * f),
        ),
      )
    }
    thread(base, arch, 0.026, gold)
    thread(
      base,
      arch.map((p) => new T.Vector3(p.x * 0.92, p.y, -0.21)),
      0.012,
      gold,
    )
    for (const k of [3, 6, 9, 12, 15, 18, 21]) {
      const gem = add(base, new T.OctahedronGeometry(0.062), jade, ...arch[k].toArray())
      gem.scale.set(0.75, 1.8, 1)
      gem.rotation.z = s * (k - 10) * 0.058
    }
    for (const k of [0, 1, 2]) {
      thread(
        base,
        [
          new T.Vector3(0.13 * s, 2.52, -0.12),
          new T.Vector3(0.31 * s, 2.62, -0.13),
          new T.Vector3(s * (0.25 + 0.09 * k), 2.82 - k * 0.08, -0.13),
        ],
        0.013,
        gold,
      )
    }
  }
  add(base, new T.OctahedronGeometry(0.116), gold, 0, 2.6, -0.12).scale.y = 1.68
  bundle(base)
  return base
}
function shaft(origin, target) {
  const delta = origin.clone().sub(target)
  const mat = veil(beamShader, true)
  const tube = new T.Mesh(new T.CylinderGeometry(0.047, 0.29, delta.length(), 24, 1, true), mat)
  tube.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), delta.normalize())
  tube.position.copy(origin).lerp(target, 0.5)
  return tube
}
export function looms() {
  const root = new T.Group()
  const gold = new T.MeshStandardMaterial({ color: 0xe9a353, metalness: 0.63, roughness: 0.32 })
  const jade = new T.MeshStandardMaterial({ color: 0x165552, metalness: 0.5, roughness: 0.2 })
  const stone = new T.MeshStandardMaterial({ color: 0x1e1a34, metalness: 0.29, roughness: 0.52 })
  const star = new T.Group()
  star.position.set(0, 3.04, 0.28)
  root.add(star)
  for (const i of [0, 1, 2]) {
    const mat = new T.MeshBasicMaterial({ color: lights[i].hue })
    const tip = add(
      star,
      new T.OctahedronGeometry(0.081),
      mat,
      0.29 * sin((i * TAU) / 3),
      -0.29 * cos((i * TAU) / 3),
    )
    tip.scale.y = 1.48
    tip.rotation.z = (i * TAU) / 3
  }
  add(star, new T.TorusGeometry(0.29, 0.018, 7, 48), gold)
  add(star, new T.TorusGeometry(0.208, 0.014, 7, 48), gold)
  const prism = add(
    star,
    new T.OctahedronGeometry(0.169),
    new T.MeshStandardMaterial({ color: 0xfff0ce, emissive: 0x776aca, roughness: 0.06, flatShading: true }),
  )
  const socket = cradle(gold, jade, stone)
  const slots = lights.map((_, i) => {
    const x = (i - 1) * 1.72
    const base = socket.clone()
    base.position.x = x
    const shell = veil(silk)
    const silkPod = chrysalis(shell, gold)
    const light = new T.MeshBasicMaterial()
    const arc = add(root, new T.TorusGeometry(0.553, 0.028, 8, 66), light, x, 0.83)
    arc.rotation.x = PI / 2
    const halo = add(root, new T.TorusGeometry(0.34, 0.012, 6, 48), light, x, 1.7)
    const shaftMesh = shaft(star.position, new T.Vector3(x, 1.49, 0))
    const pearls = []
    for (const j of [-1, 0, 1])
      pearls.push(add(root, new T.OctahedronGeometry(0.055), gold, x + j * 0.159, 0.72, 0.624))
    const outline = add(
      root,
      new T.TorusGeometry(0.678, 0.011, 5, 72),
      new T.MeshBasicMaterial({ color: 0xffe6ae }),
      x,
      0.81,
    )
    outline.rotation.x = PI / 2
    root.add(base, silkPod, shaftMesh)
    return { silkPod, shell, light, halo, arc, shaftMesh, pearls, outline, x }
  })
  let dial = 0
  return {
    root,
    update(world, routes, draft, t, dt, motion, partial) {
      const target = (world.prism * TAU) / 3
      const diff = Math.atan2(sin(target - dial), cos(target - dial))
      dial = motion ? dial + diff * (1 - Math.exp(-dt * 9)) : target
      star.rotation.z = dial + partial
      prism.rotation.set(t * 0.2, t * 0.83, 0.52)
      slots.forEach(({ silkPod, shell, light, halo, arc, shaftMesh, pearls, outline, x }, i) => {
        const pod = world.nests[i]
        const ready = pod?.step === 3
        const lit = receives(pod, i, world.prism, routes)
        const glow = lights[beam(i, world.prism)]
        light.color.set(glow.hue).multiplyScalar(lit || ready ? 2.4 : 1.04)
        outline.visible = draft.index === i
        halo.visible = !pod
        halo.rotation.set(0.36 * sin(t + i), t * 0.54 + i * 0.6, 0)
        halo.scale.y = 1.35
        arc.scale.setScalar(1 + 0.016 * sin(t * 1.6 + i))
        const u = shaftMesh.material.uniforms
        u.tint.value.set(glow.hue)
        u.clock.value = t
        u.phase.value = lit ? 0.75 : ready ? 0.34 : 0.07
        for (const [j, g] of pearls.entries()) g.material = pod && j < pod.step ? light : gold
        silkPod.visible = !!pod
        if (!pod) return
        shell.uniforms.tint.value.set(lights.find((l) => l.kind === pod.kind).hue)
        shell.uniforms.phase.value = 0.12 + pod.step * 0.23
        shell.uniforms.clock.value = t
        silkPod.scale.setScalar(0.68 + pod.step * 0.095 + (ready ? 0.017 : 0.007) * sin(t * 3))
        silkPod.position.set(x, 1.72 + 0.05 * sin(1.65 * t + i), 0.13)
        silkPod.rotation.set(0.07 * sin(t + i), 0.28 * t + 0.4 * i, 0.066 * cos(t + i))
      })
    },
  }
}
