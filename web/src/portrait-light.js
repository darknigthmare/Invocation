import * as T from 'three'
import { carved } from './engraving.js'
import { casting } from './metalwork.js'

// The same dial is used for every family. The arc lights and their reflected
// ribbons are modelled separately from the movable key, fill and hair lights.
export const lamps = [
  {
    name: 'Aube',
    air: 0x101524,
    sky: 0xabcaeb,
    floor: 0xad7065,
    key: 0xffe6c6,
    power: 2.17,
    side: 0xadc9ff,
    rim: 0xff9958,
    incidence: [-2.7, 3.8, 3.2],
    back: [2.3, 1.8, -2.8],
  },
  {
    name: 'Clair de lune',
    air: 0x091323,
    sky: 0x8caffe,
    floor: 0x6276cc,
    key: 0xbbdeff,
    power: 2.42,
    side: 0xe6a069,
    rim: 0x6fffed,
    incidence: [3.8, 4.8, 1.8],
    back: [-2.1, 2.4, -3.3],
  },
  {
    name: 'Éclipse',
    air: 0x190b13,
    sky: 0xc2bacc,
    floor: 0x82423b,
    key: 0xffc7aa,
    power: 1.04,
    side: 0xabc4ff,
    rim: 0xff6d32,
    incidence: [-3.6, 0.47, 1.4],
    back: [0.34, 1.54, -4.8],
  },
]

const tau = Math.PI * 2
const { cos, sin } = Math

// Linear, unclamped studio radiance. Three convolves it once for the
// different roughness levels of brass, silk, wet skin and the glazed floor.
export function studioMap() {
  const w = 256,
    h = 128
  const data = new Uint16Array(w * h * 4)
  const half = T.DataUtils.toHalfFloat
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const a = tau * ((x + 0.5) / w - 0.5)
      const b = 0.5 * tau * ((y + 0.5) / h - 0.5)
      const dx = cos(a) * cos(b),
        dy = sin(b),
        dz = sin(a) * cos(b)
      const up = Math.max(0, dy)
      const lamp = Math.exp(-63 * ((dx + 0.64) ** 2 + (0.47 - dy) ** 2)) * (dz > 0 ? 1 : 0)
      const horizon = Math.exp(-18 * Math.abs(dy + 0.13))
      const rail = dz < 0 ? Math.exp(-22 * Math.abs(dx - 0.28 * sin(3 * b))) : 0
      const side = Math.exp(-57 * Math.abs(dx - 0.83)) * Math.exp(-2 * dy * dy)
      const base = 0.027 + 0.36 * up * up + 0.047 * horizon
      const j = (y * w + x) * 4
      data[j] = half(0.79 * base + lamp * 3.4 + rail * 2.9 + side * 1.1)
      data[j + 1] = half(base + lamp * 3.13 + rail * 1.7 + side * 2.2)
      data[j + 2] = half(1.38 * base + lamp * 2.51 + rail * 0.77 + side * 3.2)
      data[j + 3] = half(1)
    }
  const map = new T.DataTexture(data, w, h, T.RGBAFormat, T.HalfFloatType)
  map.mapping = T.EquirectangularReflectionMapping
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

function traceries(root, stone, brass, glint) {
  const { put, finish } = casting(root, {
    disk: () => new T.CylinderGeometry(1, 1.015, 1, 112),
    wire: () => new T.TorusGeometry(1, 0.0045, 6, 104),
    petal: () => {
      const path = new T.CatmullRomCurve3(
        [
          [0, 0],
          [-0.17, 0.216],
          [-0.161, 0.45],
          [0, 0.88],
          [0.161, 0.45],
          [0.17, 0.216],
          [0, 0],
        ].map(([x, y]) => new T.Vector3(x, y, 0)),
      )
      return new T.TubeGeometry(path, 32, 0.012, 6, false)
    },
  })
  // An inset disc of polished blue stone, edged in hammered gold.
  put('disk', stone, 0, -0.116, 0, 2.62, 0.222, 2.62)
  put('disk', brass, 0, -0.131, 0, 2.639, 0.055, 2.639)
  put('disk', stone, 0, -0.38, 0, 2.84, 0.32, 2.84)
  put('disk', stone, 0, -0.85, 0, 9, 0.62, 9)
  for (const r of [1.32, 1.35, 1.53, 2.11, 2.26, 2.55]) {
    put('wire', r === 1.35 || r === 2.26 ? glint : brass, 0, -0.002, 0, r, r, r, Math.PI / 2)
  }
  for (let i = 0; i < 96; i++) {
    const a = (tau * i) / 96
    put(
      'box',
      brass,
      2.19 * sin(a),
      0.002,
      2.19 * cos(a),
      i % 4 ? 0.009 : 0.04,
      0.007,
      i % 4 ? 0.061 : 0.123,
      0,
      a,
    )
    if (i % 3 === 0) put('pin', brass, 1.438 * sin(a), 0.001, 1.438 * cos(a), 0.073, 0.022, 0.111, 0, a)
  }
  // A rose on the far wall. Gaps admit the light of a second, larger rose.
  for (const r of [1.86, 1.93, 2.41, 2.51, 2.67, 3.04, 3.23, 3.31]) {
    put('wire', r === 1.93 || r === 3.23 ? glint : brass, 0, 1.69, -3.84, r, r, r)
  }
  for (let i = 0; i < 32; i++) {
    const a = (tau * i) / 32
    put('petal', brass, -2.53 * sin(a), 1.69 + 2.53 * cos(a), -3.83, 1, 0.84, 1, 0, 0, a)
    put('pin', i % 4 ? brass : glint, -2.18 * sin(a), 1.69 + 2.18 * cos(a), -3.83, 0.12, 0.43, 0.09, 0, 0, a)
    if (i % 2 === 0) put('petal', brass, -1.89 * sin(a), 1.69 + 1.89 * cos(a), -3.85, 1.5, 0.65, 1, 0, 0, a)
  }
  for (const s of [-1, 1])
    for (let i = 0; i < 5; i++) {
      const x = s * (2.88 + 0.77 * i),
        z = -2.2 + 0.65 * i
      put('baluster', stone, x, 2.7, z, 0.72, 6.6, 0.72)
      for (const [h, r] of [
        [0.42, 0.66],
        [0.55, 0.61],
        [1.08, 0.54],
        [3.86, 0.51],
        [4.12, 0.58],
      ]) {
        put('rib', brass, x, h, z, r, 0.067, r)
      }
      for (const off of [-1, 1]) {
        const u = x + off * 0.34
        put('rib', brass, u, 2.48, z, 0.03, 4.09, 0.03)
        put('pin', brass, u, 1.62, z, 0.146, 0.66, 0.146)
        put('pin', glint, u, 2.34, z, 0.054, 0.78, 0.054)
      }
    }
  finish()
}

function incense() {
  const p = new Float32Array(400 * 3)
  for (let i = 0; i < p.length; i++) {
    const v = sin(i * 71.73 + 8.23) * 4931.18
    p[i] = (v - Math.floor(v)) * [12, 6, 4][i % 3] - [6, 0, 5][i % 3]
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.BufferAttribute(p, 3))
  const m = new T.ShaderMaterial({
    uniforms: { time: { value: 0 }, ink: { value: new T.Color() }, size: { value: 1 } },
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    vertexShader: `
    uniform float time,size;
    varying float energy;
    void main(){
      vec3 p=position;
      float travel=.27*time+p.x+p.z;
      p.x+=.18*sin(travel);
      p.y+=.21*cos(travel*1.4);
      vec4 v=modelViewMatrix*vec4(p,1.);
      gl_Position=projectionMatrix*v;
      float b=.5+.5*cos(p.y*86.31);
      energy=.1+.39*b*b*(.5+.5*sin(p.z*18.+time));
      gl_PointSize=clamp(size*(3.+8.*b*b)/max(.4,-v.z),1.,20.);
    }`,
    fragmentShader: `
    uniform vec3 ink;
    varying float energy;
    void main(){
      vec2 p=gl_PointCoord*2.-1.;
      gl_FragColor=vec4(ink,energy*(1.-smoothstep(.15,1.,dot(p,p))));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  })
  return new T.Points(geo, m)
}

export function portraitLight(scene, rich = true) {
  const stage = new T.Group()
  const stars = incense()
  const stone = carved('basalt', 8601)
  const brass = carved('brass', 6638)
  const glint = new T.MeshBasicMaterial()
  traceries(stage, stone, brass, glint)
  stage.traverse((o) => {
    if (o.isMesh) o.castShadow = false
  })
  const sun = new T.DirectionalLight()
  const key = new T.DirectionalLight()
  const fill = new T.DirectionalLight()
  const diffuse = new T.HemisphereLight()
  key.castShadow = true
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, { left: -3.2, right: 3.2, top: 3.2, bottom: -3.2, near: 0.1, far: 16 })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = 0.007
  key.shadow.bias = -0.00015
  const highlight = new T.Vector3()
  const target = new T.Object3D()
  target.position.set(0, 1.2, 0)
  sun.target = fill.target = key.target = target
  scene.add(stage, stars, sun, key, fill, diffuse, target)
  const field = {
    direction: new T.Vector3(),
    centre: new T.Vector3(0, 1.3, 0),
    tint: new T.Color(),
    width: 8,
    density: 0.011,
    power: 0.91,
  }
  if (rich) scene.environment = studioMap()
  scene.environmentIntensity = 0.53
  scene.background = new T.Color()
  scene.fog = new T.FogExp2(0x000000, 0.072)
  function setup(i) {
    const set = lamps[i]
    scene.background.setHex(set.air)
    scene.fog.color.setHex(set.air)
    sun.position.fromArray(set.back).add(target.position)
    sun.color.setHex(set.rim)
    sun.intensity = i === 2 ? 6.7 : 4.29
    key.position.fromArray(set.incidence).add(target.position)
    highlight.fromArray(set.incidence).normalize()
    key.color.setHex(set.key)
    key.intensity = set.power
    fill.position.set(i === 1 ? -3 : 3, 2.32, 2)
    fill.color.setHex(set.side)
    fill.intensity = i === 2 ? 1.19 : 0.64
    diffuse.color.setHex(set.sky)
    diffuse.groundColor.setHex(set.floor)
    diffuse.intensity = i === 2 ? 0.37 : 0.56
    field.direction.fromArray(set.back).normalize()
    field.tint.setHex(set.rim)
    field.power = i === 2 ? 1.5 : 0.85
    glint.color.copy(sun.color).multiplyScalar(1.26)
    stars.material.uniforms.ink.value.copy(sun.color).multiplyScalar(2.8)
  }
  setup(0)
  return {
    field,
    highlight,
    tint: key.color,
    setup,
    update(time, height) {
      stars.material.uniforms.time.value = time
      stars.material.uniforms.size.value = height / 428
    },
    dispose() {
      scene.environment?.dispose()
      scene.environment = null
      key.shadow.dispose()
      for (const obj of [stars, stage]) {
        obj.traverse((o) => {
          o.geometry?.dispose()
          if (o.isInstancedMesh) o.dispose()
        })
      }
      for (const material of [stone, brass, glint, stars.material]) material.dispose()
      scene.remove(stage, stars, key, fill, sun, diffuse, target)
    },
  }
}
