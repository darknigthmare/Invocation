import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

// A porcelain death mask on a small wandering tide. The crown and both
// eyelids are real curved metal pieces. Four opaque draws including the eyes.
function mask(group) {
  function batch(parts, material) {
    const geometry = mergeGeometries(parts)
    parts.forEach((g) => g.dispose())
    group.add(new T.Mesh(geometry, material))
    return material
  }
  const gold = [],
    stone = [],
    lights = []
  function thread(radius, points) {
    const path = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)))
    gold.push(new T.TubeGeometry(path, points.length * 4, radius, 6, false))
  }
  function cabochon(list, x, y, z, w, h, d, angle = 0) {
    list.push(new T.SphereGeometry(1, 16, 10).scale(w, h, d).rotateZ(angle).translate(x, y, z))
  }
  const porcelain = new T.SphereGeometry(1, 56, 40)
  const p = porcelain.attributes.position
  for (let i = 0; i < p.count; i++) {
    const v = p.getY(i),
      y = 0.29 * v,
      x = 0.21 * p.getX(i) * (1 + 0.29 * v),
      z = p.getZ(i)
    const nose = 0.058 * Math.exp(-780 * x * x - 80 * (y + 0.057) ** 2)
    const eyes = 0.034 * Math.exp(-230 * (Math.abs(x) - 0.083) ** 2 - 460 * (y - 0.01) ** 2)
    const chin = 0.04 * Math.exp(-46 * (y + 0.24) ** 2)
    p.setXYZ(i, x, y, 0.177 * z + Math.max(0, z) * (nose - eyes + chin))
  }
  porcelain.computeVertexNormals()
  batch(
    [porcelain],
    new T.MeshStandardMaterial({ color: 0xb8e6e2, emissive: 0x173036, metalness: 0.18, roughness: 0.31 }),
  )
  for (const s of [-1, 1]) {
    cabochon(stone, s * 0.089, 0.014, 0.15, 0.077, 0.037, 0.023, s * 0.31)
    cabochon(lights, s * 0.087, 0.016, 0.172, 0.042, 0.011, 0.008, s * 0.31)
    cabochon(lights, s * 0.087, 0.016, 0.177, 0.008, 0.021, 0.008)
    thread(0.007, [
      [s * 0.02, 0.015, 0.193],
      [s * 0.08, 0.05, 0.17],
      [s * 0.155, 0.064, 0.148],
      [s * 0.237, 0.12, 0.064],
    ])
    thread(0.005, [
      [s * 0.033, -0.006, 0.19],
      [s * 0.095, -0.024, 0.157],
      [s * 0.15, 0.018, 0.14],
      [s * 0.215, 0.05, 0.102],
    ])
    thread(0.005, [
      [s * 0.129, -0.013, 0.16],
      [s * 0.105, -0.095, 0.148],
      [s * 0.06, -0.177, 0.145],
      [0, -0.279, 0.055],
    ])
    thread(0.006, [
      [0, 0.03, 0.19],
      [s * 0.084, 0.144, 0.146],
      [s * 0.207, 0.19, 0.075],
      [s * 0.295, 0.322, 0],
    ])
    thread(0.011, [
      [0, -0.28, 0.02],
      [s * 0.17, -0.14, 0.056],
      [s * 0.24, 0.08, 0.019],
      [s * 0.119, 0.275, 0.035],
      [0, 0.35, 0.08],
    ])
    for (let k = 0; k < 4; k++) {
      const t = k * 0.04
      thread(0.007, [
        [s * 0.183, 0.066 - t, 0.09],
        [s * 0.265, 0.12 - t * 1.6, 0.055],
        [s * (0.314 + t), 0.29 - t * 2.7, 0.012],
      ])
      cabochon(lights, s * (0.314 + t), 0.29 - t * 2.7, 0.012, 0.008, 0.015, 0.009)
    }
    for (let i = 0; i < 6; i++)
      cabochon(gold, s * (0.152 - 0.016 * i), -0.067 - i * 0.028, 0.128, 0.009, 0.009, 0.009)
    thread(0.006, [
      [0, 0.045, 0.19],
      [s * 0.048, 0.185, 0.157],
      [0, 0.293, 0.123],
    ])
    thread(0.004, [
      [s * 0.19, -0.135, 0.018],
      [s * 0.178, -0.265, 0.032],
      [s * 0.19, -0.353, 0.04],
    ])
    cabochon(lights, s * 0.19, -0.371, 0.04, 0.013, 0.033, 0.013)
  }
  cabochon(stone, 0, -0.15, 0.168, 0.026, 0.008, 0.011)
  cabochon(lights, 0, 0.155, 0.183, 0.022, 0.053, 0.019)
  for (const r of [0.393, 0.413]) gold.push(new T.TorusGeometry(r, 0.004, 6, 80).translate(0, 0.015, -0.094))
  for (let i = 0; i < 24; i++) {
    const a = (2 * Math.PI * i) / 24
    cabochon(
      gold,
      Math.sin(a) * 0.404,
      0.015 + Math.cos(a) * 0.404,
      -0.094,
      0.008,
      i % 3 ? 0.014 : 0.032,
      0.007,
      -a,
    )
  }
  batch(
    gold,
    new T.MeshStandardMaterial({ color: 0xffcc79, emissive: 0x6a3714, metalness: 0.77, roughness: 0.24 }),
  )
  batch(stone, new T.MeshStandardMaterial({ color: 0x03101b, metalness: 0.77, roughness: 0.3 }))
  return batch(lights, new T.MeshBasicMaterial({ color: new T.Color(1, 3.8, 3) }))
}

// All strands share one instanced plane. Phase, extent, width and flow
// vary along the curve so the fabric is readable from the side as well.
function veil(time, sparks = false) {
  const shape = new T.PlaneGeometry(1, 1, sparks ? 1 : 4, sparks ? 1 : 34)
  const geometry = new T.InstancedBufferGeometry().copy(shape)
  shape.dispose()
  const n = sparks ? 94 : 20
  const seeds = []
  for (let i = 0; i < n; i++) seeds.push(i * 2.399963, (i * 0.754878) % 1, (i * 0.43387) % 1)
  geometry.setAttribute('seed', new T.InstancedBufferAttribute(new Float32Array(seeds), 3))
  geometry.instanceCount = n
  geometry.boundingSphere = new T.Sphere(new T.Vector3(0, -0.57, 0), 1.52)
  const material = new T.ShaderMaterial({
    uniforms: { time },
    defines: sparks ? { EMBER: 1 } : {},
    side: T.DoubleSide,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
    uniform float time;
    attribute vec3 seed;
    varying vec2 tex;
    varying float energy;
    void main() {
      tex=uv;
      #ifdef EMBER
        float t=fract(seed.y+time*(.14+.09*seed.z));
        float a=seed.x+time*.41;
        vec3 q=vec3(sin(a)*(.18+.43*seed.z),t*2.1-1.6,cos(a)*.31)+position*vec3(.014,.054,0.);
        energy=sin(3.14159*t);
      #else
        float t=1.-uv.y;
        float a=seed.x+t*2.+time*.42+sin(seed.x+time*1.26+t*6.)*.29;
        float radius=.14+.26*sin(t*3.)+seed.y*.12;
        float lateral=position.x*(.085+seed.y*.14)*sin(.16+3.*t);
        vec3 q=vec3(sin(a)*radius+lateral*cos(a),.105-t*(1.16+.62*seed.z),cos(a)*radius*.48-.143-lateral*sin(a));
        q.x+=t*.129*sin(6.*t-time*1.47);
        energy=sin(3.14*t)*(.32+seed.y*.27);
      #endif
      gl_Position=projectionMatrix*modelViewMatrix*vec4(q,1.);
    }`,
    fragmentShader: `
    varying vec2 tex;
    varying float energy;
    void main(){
      #ifdef EMBER
        float a=1.-smoothstep(.0,.5,length(tex-.5));
        gl_FragColor=vec4(1.,.79,.31,energy*a);
      #else
        float k=abs(tex.x-.5)*2.;
        float a=(.38+.52*pow(k,9.))*(1.-smoothstep(.88,1.,k));
        gl_FragColor=vec4(mix(vec3(.02,.2,.61),vec3(.063,1.3,1.),tex.y),energy*a);
      #endif
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
  material.forceSinglePass = true
  const mesh = new T.Mesh(geometry, material)
  mesh.renderOrder = sparks ? 7 : 6
  return mesh
}
export function createApparition() {
  const group = new T.Group()
  const eyes = mask(group)
  const time = { value: 0 }
  group.add(veil(time), veil(time, true))
  function update(t, x, step) {
    time.value = t
    group.position.set(x, 2.1 + 0.08 * Math.sin(t * 1.7), 2.16)
    group.rotation.set(0.04 * Math.sin(t * 1.7), 0.12 * Math.sin(t * 0.8), 0.05 + 0.078 * Math.sin(t * 0.61))
    if (step) eyes.color.setRGB(3.6, 1.9, 0.26)
    else eyes.color.setRGB(1, 3.8, 3)
  }
  function dispose() {
    group.removeFromParent()
    for (const mesh of group.children) {
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
  }
  return { group, update, dispose }
}
