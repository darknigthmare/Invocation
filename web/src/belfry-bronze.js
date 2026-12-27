import * as T from 'three'
import { casting } from './metalwork.js'
import { polish } from './polish.js'

const { PI, sin, cos } = Math
export const positions = [
  [-2.64, 3.59, -1.352],
  [0, 5.31, -2.037],
  [2.64, 3.59, -1.352],
]
export const mouths = positions.map(([x, y, z]) => [x, y - 1.42, z + 0.48])
const metal = (color, roughness, metalness) => new T.MeshStandardMaterial({ color, roughness, metalness })

function mould(index, old, edge, lit) {
  const shape = [
    [0.021, -1.34],
    [0.39, -1.41],
    [0.58, -1.46],
    [0.746, -1.56],
    [0.783, -1.54],
    [0.784, -1.486],
    [0.743, -1.45],
    [0.72, -1.45],
    [0.68, -1.406],
    [0.632, -1.335],
    [0.66, -1.324],
    [0.657, -1.291],
    [0.61, -1.254],
    [0.571, -1.18],
    [0.525, -1.059],
    [0.485, -0.919],
    [0.451, -0.76],
    [0.423, -0.604],
    [0.412, -0.543],
    [0.441, -0.519],
    [0.442, -0.487],
    [0.404, -0.472],
    [0.398, -0.403],
    [0.411, -0.398],
    [0.412, -0.372],
    [0.386, -0.352],
    [0.374, -0.294],
    [0.322, -0.241],
    [0.219, -0.217],
    [0.163, -0.184],
    [0.151, -0.165],
    [0.001, -0.164],
  ]
  const geom = new T.LatheGeometry(
    shape.map(([x, y]) => new T.Vector2(x, y)),
    80,
  )
  const mat = old.clone()
  mat.side = T.DoubleSide
  mat.color.set([0xdbf8ff, 0xffbc8d, 0xf5ebff][index])
  mat.metalness = 0.93
  mat.roughness = 0.92
  mat.onBeforeCompile = (shader) => {
    polish(shader)
    shader.uniforms.finish = { value: new T.Color([0x4c8794, 0x401c23, 0xa7a6bb][index]) }
    shader.uniforms.heat = lit
    shader.uniforms.rim = edge
    shader.vertexShader =
      'varying vec3 bronze;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n bronze=position;')
    shader.fragmentShader =
      'varying vec3 bronze; uniform vec3 finish; uniform float heat, rim;\n' + shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      `
      #include <map_fragment>
      float y=-bronze.y;
      float az=atan(bronze.x,bronze.z);
      float fluting=pow(abs(cos(az*12.)),6.);
      float knot=cos(az*18.);
      float veil=1.-smoothstep(.0,.015,abs(y-.58-.038*knot));
      float stitch=1.-smoothstep(.003,.012,abs(y-1.204-.032*knot));
      float point=abs(sin(az*6.));
      float gate=1.-smoothstep(.0,.014,abs(y-.679-.387*(1.-point)));
      float border=min(min(abs(y-1.471),abs(y-.394)),min(abs(y-.494),abs(y-1.31)));
      float shiny=1.-smoothstep(.007,.028,border);
      float jewel=1.-smoothstep(.0,.015,abs(abs(y-.768)+.163*point-.109));
      float scroll=max(veil,max(jewel,max(stitch,gate)));
      float inlay=step(.527,y)*(1.-step(1.284,y));
      vec3 enamel=finish*(.12+.6*fluting)*(.61+diffuseColor.g);
      diffuseColor.rgb=mix(diffuseColor.rgb,enamel,.91*inlay);
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.99,.53,.2),max(shiny,scroll*.88));
      diffuseColor.rgb*=.87+.13*cos(y*207.);
      totalEmissiveRadiance+=vec3(.99,.38,.12)*(.083+heat*.32)*scroll;
      totalEmissiveRadiance+=vec3(.99,.37,.09)*(.21+heat*1.6)*smoothstep(1.494,1.56,y);
      totalEmissiveRadiance+=vec3(.21,.76,.9)*rim*shiny;
    `,
    )
  }
  mat.customProgramCacheKey = () => 'Bell relief'
  return new T.Mesh(geom, mat)
}

export function bronze(index, root, materials, glow) {
  const { brass, gilt, dark } = materials
  const body = new T.Group(),
    hammer = new T.Group()
  body.name = 'Bell ' + index
  body.position.fromArray(positions[index])
  const heat = { value: 0.5 },
    rim = { value: 0 }
  const bowl = mould(index, brass, rim, heat)
  bowl.castShadow = bowl.receiveShadow = true
  const bearing = metal(0x171831, 0.27, 0.68)
  const gem = new T.MeshStandardMaterial({ color: 0xff9a34, metalness: 0.54, roughness: 0.36 })
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      transparent: true,
      opacity: 0.67,
      color: 0xff8024,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
  )
  halo.scale.setScalar(1.87)
  halo.position.set(0, -1.58, 0.351)
  const flame = new T.Mesh(new T.SphereGeometry(0.144, 24, 16), gem)
  flame.scale.set(1, 1.22, 1)
  flame.position.set(0, -1.682, 0)
  const rod = new T.Mesh(new T.CylinderGeometry(0.037, 0.048, 1.6, 12), gilt)
  rod.position.y = -0.814
  const weight = new T.Mesh(new T.TorusGeometry(0.164, 0.019, 8, 32), brass)
  weight.position.y = -1.674
  weight.rotation.x = PI / 2
  hammer.add(rod, flame, weight)
  body.add(hammer, halo, bowl)
  root.add(body)
  const { put, finish } = casting(body, {
    link: () => new T.TorusGeometry(1, 0.217, 8, 28),
    flange: () => new T.TorusGeometry(1, 0.117, 8, 38),
    hub: () => new T.CylinderGeometry(0.5, 0.53, 1, 46),
  })
  // The cradle rotates around the axle. Its clapper has its own inertia.
  put('hub', dark, 0, 0, 0, 0.209, 0.907, 0.209, 0, 0, PI / 2)
  put('box', brass, 0, 0.003, 0, 0.723, 0.192, 0.194)
  put('box', brass, 0, -0.143, 0, 0.231, 0.215, 0.146)
  for (const s of [-1, 1]) {
    put('link', gilt, 0.211 * s, -0.133, 0, 0.106, 0.133, 0.119, 0, 0.61 * s)
    put('hub', brass, s * 0.388, 0, 0, 0.271, 0.112, 0.271, 0, 0, PI / 2)
    put('hub', gilt, s * 0.312, 0, 0, 0.266, 0.031, 0.266, 0, 0, PI / 2)
  }
  // Facing cabochon and engraved Roman indices.
  put('hub', brass, 0, -0.878, 0.467, 0.537, 0.157, 0.537, PI / 2 + 0.24)
  put('hub', dark, 0, -0.878, 0.511, 0.44, 0.121, 0.44, PI / 2 + 0.24)
  put('flange', gilt, 0, -0.876, 0.575, 0.236, 0.236, 0.173, 0.24)
  for (let n = 0; n <= index; n++) {
    const x = (n - 0.5 * index) * 0.101
    put('box', gilt, x, -0.89, 0.59, 0.041, 0.235, 0.034, 0.24)
    for (const s of [-1, 1])
      put('box', gilt, x, -0.891 + 0.123 * s, 0.591 + 0.029 * s, 0.078, 0.018, 0.032, 0.24)
  }
  for (let n = 0; n < 12; n++) {
    const a = (PI * n) / 6,
      x = sin(a),
      z = cos(a)
    put('pin', gilt, 0.329 * x, -0.237, 0.329 * z, 0.081, 0.121, 0.075, 0.41, a)
  }
  const slots = []
  for (let i = 0; i < 6; i++) {
    const a = (i - 2.5) * 0.367
    put('pin', bearing, sin(a) * 0.709, -1.398, cos(a) * 0.709, 0.207, 0.184, 0.146, 0.47, a)
    slots.push([sin(a) * 0.746, -1.374, cos(a) * 0.746])
  }
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 0.142
    put('pin', bearing, x, -0.44, 0.423, 0.157, 0.14, 0.121)
    slots.push([x, -0.44, 0.461])
  }
  finish()
  const colors = new T.InstancedMesh(new T.OctahedronGeometry(0.5), new T.MeshBasicMaterial(), slots.length)
  const dummy = new T.Object3D()
  slots.forEach((v, i) => {
    dummy.position.fromArray(v)
    dummy.scale.set(...(i < 6 ? [0.142, 0.166, 0.132] : [0.122, 0.101, 0.12]))
    dummy.rotation.set(0, i < 6 ? (i - 2.5) * 0.367 : 0, 0)
    dummy.updateMatrix()
    colors.setMatrixAt(i, dummy.matrix)
  })
  body.add(colors)
  const core = new T.Color()
  function set(level, shield, selected, danger, accent) {
    heat.value = level / 6
    rim.value = selected ? 0.43 : shield * 0.035
    gem.emissive.copy(level >= 4 ? accent : core.set(0xf38534))
    gem.emissiveIntensity = 0.08 + 0.59 * level
    halo.material.opacity = Math.min(0.99, 0.077 + level * 0.118)
    halo.material.color.copy(level >= 4 ? accent : core.set(0xff7a19))
    bearing.color.setHex(danger ? 0x4f1421 : 0x171831)
    for (let i = 0; i < slots.length; i++) {
      const on = i < 6 ? i < level : i - 6 < shield
      core.setHex(!on ? 0x24242f : i < 6 ? 0xffab37 : 0x66edff)
      colors.setColorAt(i, core.multiplyScalar(on ? 3 : 1))
    }
    colors.instanceColor.needsUpdate = true
  }
  function swing(u, weight, phase) {
    const angle = Math.exp(-2.87 * u) * weight
    body.rotation.z = angle * sin(11 * u) * 0.27
    hammer.rotation.z = angle * sin(18.9 * u + phase * 0.14) * 0.427
    halo.position.x = sin(hammer.rotation.z) * 1.6
    halo.material.rotation = body.rotation.z
  }
  return { set, swing, body }
}
