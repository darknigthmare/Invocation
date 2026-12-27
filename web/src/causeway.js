import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { carved } from './engraving.js'
import { passable } from './oaths.js'
import { canWalk } from './bridges.js'

function pile(root, parts, material) {
  const merged = mergeGeometries(parts)
  parts.forEach((g) => g.dispose())
  const piece = new T.Mesh(merged, material)
  root.add(piece)
  return piece
}

function arch(side, stone, brass, tint) {
  const root = new T.Group()
  const yaw = (side === 1 ? 1 : -1) * Math.atan2(9, 6)
  root.position.set(-Math.sin(yaw) * 3.54, 0, -2 - Math.cos(yaw) * 3.54)
  root.rotation.y = yaw
  const slabs = [],
    seams = []
  for (const s of [-1, 1]) {
    for (const [h, r, y] of [
      [0.28, 0.25, 0.14],
      [0.16, 0.19, 0.345],
      [1.04, 0.164, 0.923],
      [0.91, 0.146, 1.92],
      [0.16, 0.186, 2.411],
    ]) {
      slabs.push(new T.CylinderGeometry(r * 0.88, r, h, 8).translate(s * 1.396, y, 0))
      seams.push(new T.CylinderGeometry(r * 1.05, r * 1.08, 0.054, 12).translate(s * 1.396, y + h / 2, 0))
    }
    const a = 1.391 * s
    for (const dx of [-0.09, 0.09])
      seams.push(new T.CylinderGeometry(0.02, 0.02, 1.92, 8).translate(a + dx, 1.421, 0.105))
    const path = new T.CatmullRomCurve3(
      [
        [1.397, 2.48],
        [1.367, 2.84],
        [1.164, 3.239],
        [0.686, 3.649],
        [0.242, 3.864],
        [0, 4.14],
      ].map(([x, y]) => new T.Vector3(x * s, y, 0)),
    )
    slabs.push(new T.TubeGeometry(path, 28, 0.15, 9))
    seams.push(new T.TubeGeometry(path, 28, 0.033, 6).translate(0, 0, 0.141))
    seams.push(new T.TubeGeometry(path, 28, 0.019, 6).translate(-0.14 * s, 0, 0.11))
    for (let i = 0; i < 6; i++) {
      const p = path.getPoint(i / 6)
      const spine = new T.CylinderGeometry(0.004, 0.086, i ? 0.49 : 0.88, 6)
        .rotateZ(-s * 0.34)
        .translate(p.x + s * 0.065, p.y + 0.21, 0.022)
      seams.push(spine)
    }
  }
  for (const r of [0.49, 0.577]) seams.push(new T.TorusGeometry(r, 0.024, 6, 40).translate(0, 3.31, 0.04))
  const points = Array.from(
    { length: 5 },
    (_, i) =>
      new T.Vector3(0.488 * Math.sin(i * Math.PI * 0.4), 3.31 + 0.488 * Math.cos(i * Math.PI * 0.4), 0.065),
  )
  for (let i = 0; i < 5; i++) {
    const p = points[i],
      q = points[(i + side) % 5]
    seams.push(new T.TubeGeometry(new T.LineCurve3(p, q), 1, 0.019, 6))
    seams.push(new T.TorusGeometry(0.117, 0.025, 6, 14).translate(p.x, p.y, 0.081))
  }
  pile(root, slabs, stone)
  pile(root, seams, brass)
  const lights = points.map((p) => {
    const mesh = new T.Mesh(new T.SphereGeometry(0.094, 12, 8), new T.MeshBasicMaterial())
    mesh.position.copy(p)
    mesh.position.z = 0.096
    root.add(mesh)
    return mesh
  })
  const slots = []
  for (let i = -6; i <= 6; i++) {
    const x = i * 0.202
    const length = 3.09 - Math.abs(x) * 0.39
    slots.push(new T.CylinderGeometry(0.036, 0.024, length, 8).translate(x, length / 2 + 0.189, 0))
    slots.push(new T.CylinderGeometry(0.075, 0, 0.245, 6).translate(x, 0.137, 0))
  }
  for (const y of [0.43, 0.71, 2.234, 2.446])
    slots.push(new T.BoxGeometry(2.61, 0.045, 0.089).translate(0, y, 0))
  const grille = pile(root, slots, brass)
  const mist = new T.Mesh(
    new T.PlaneGeometry(2.65, 2.764, 16, 8),
    new T.ShaderMaterial({
      uniforms: { tint: { value: tint }, clock: { value: 0 }, energy: { value: 1 } },
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      vertexShader: `
    varying vec2 p;
    void main(){p=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `
    uniform float energy,clock;
    uniform vec3 tint;
    varying vec2 p;
    void main(){
      vec2 uv=2.*(p-.5);
      float a=atan(uv.y,uv.x+.0001);
      float d=length(uv);
      float knot=cos(a*5.+sin(d*19.-clock));
      float u=d+.046*knot;
      float ring=.022/(.019+abs(u-.62));
      float smoke=.5+.5*cos(u*34.+sin(uv.y*13.+clock)*2.-clock*1.73);
      float light=.06+ring+.31*smoke*(1.-smoothstep(.0,.82,d));
      float fade=1.-smoothstep(.56,1.,abs(uv.y));
      gl_FragColor=vec4(tint*light*energy,fade*.884);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
  )
  mist.position.set(0, 1.55, 0.09)
  mist.material.forceSinglePass = true
  root.add(mist)
  function sync(selected, open, lit) {
    for (let i = 0; i < 5; i++) {
      const on = (lit & (1 << i)) !== 0
      lights[i].material.color.copy(tint).multiplyScalar(on && selected ? 3.5 : selected ? 0.047 : 0.381)
    }
    grille.visible = mist.visible = !open
    mist.material.uniforms.energy.value = selected ? 1.27 : 0.66
  }
  return {
    root,
    sync,
    update(t) {
      mist.material.uniforms.clock.value = t
    },
  }
}

export function causeways(scene) {
  const stone = carved('basalt', 4325),
    brass = carved('brass', 6638)
  const gates = [arch(1, stone, brass, new T.Color(0x55ffdb)), arch(2, stone, brass, new T.Color(0xf4a4ff))]
  const token = new T.Group()
  const halo = new T.MeshStandardMaterial({
    color: 0x1eaca5,
    emissive: 0x014942,
    flatShading: true,
    roughness: 0.125,
    metalness: 0.39,
  })
  const clasp = new T.MeshBasicMaterial({ color: new T.Color(0.7, 1.52, 1.48) })
  const beam = []
  for (let i = 0; i < 6; i++) {
    beam.push(
      new T.TubeGeometry(
        new T.CatmullRomCurve3([
          new T.Vector3(0, -0.496, 0),
          new T.Vector3(0.16, -0.223, 0.166),
          new T.Vector3(0.25, 0, 0.13),
          new T.Vector3(0.16, 0.196, 0.146),
          new T.Vector3(0, 0.496, 0),
        ]),
        16,
        0.013,
        6,
      ).rotateY((i * Math.PI) / 3),
    )
  }
  pile(token, beam, brass)
  token.add(new T.Mesh(new T.TorusGeometry(0.117, 0.012, 6, 33).translate(0, 0, 0.289), clasp))
  token.add(new T.Mesh(new T.OctahedronGeometry(0.043).scale(1, 1.78, 1).translate(0, 0, 0.31), clasp))
  token.position.set(0, 1.38, -2)
  const diadem = []
  for (let i = 0; i < 3; i++)
    diadem.push(new T.TorusGeometry(0.622 + i * 0.068, 0.017, 6, 48).rotateX(i * 0.63 - 0.63))
  for (let i = 0; i < 12; i++)
    diadem.push(new T.CylinderGeometry(0, 0.044, 0.193, 6).translate(0, 0.763, 0).rotateZ((i * Math.PI) / 6))
  pile(token, diadem, brass)
  token.add(new T.Mesh(new T.OctahedronGeometry(0.28, 1).scale(0.84, 1.66, 0.84), halo))
  scene.add(token, ...gates.map((g) => g.root))
  let fork,
    lifted = false
  return {
    sync(oath, state) {
      fork = oath
      lifted = state.open
      token.visible = !lifted
      gates.forEach((g, i) => g.sync(i + 1 === fork.side, lifted && i + 1 === fork.side, state.lit))
    },
    update(t) {
      token.rotation.y = 0.54 * Math.sin(t * 0.69)
      token.position.y = 1.416 + 0.084 * Math.sin(t * 1.52)
      gates.forEach((g) => g.update(t))
    },
    walk(x, z) {
      return canWalk(x, z) && passable(x, z, fork, lifted)
    },
  }
}
