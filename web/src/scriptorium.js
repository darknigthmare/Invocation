import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { registerBatch } from './creature-detail.js'
import { carved } from './engraving.js'
import { polish } from './polish.js'
const { cos, sin, PI } = Math
const TAU = 2 * PI,
  sides = [-1, 1]
import { stations } from './basket-rules.js'
const gold = 0xffdbac,
  amber = 0xbd7444,
  leather = 0x5e3428,
  bark = 0x431d21,
  iron = 0x22232c,
  blue = 0x224553,
  jade = 0x50736a,
  paper = 0xffebc3,
  red = 0xaa2738

// Transform individual components before batching. Every station contributes
// to the same small set of draws, including the binding and the basket weave.
function cabinet(scene) {
  const bronze = carved('brass', 78621)
  const painted = new T.MeshStandardMaterial({ roughness: 0.568, metalness: 0.145, side: T.DoubleSide })
  const ingot = new T.MeshBasicMaterial({ toneMapped: false, side: T.DoubleSide })
  const glass = new T.MeshPhysicalMaterial({
    color: 0x72dbda,
    transparent: true,
    opacity: 0.175,
    depthWrite: false,
    roughness: 0.143,
    metalness: 0.41,
    clearcoat: 1,
    clearcoatRoughness: 0.113,
    side: T.DoubleSide,
  })
  glass.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
    float fresnel=pow(1.-saturate(abs(dot(normal,normalize(vViewPosition)))),2.);
    diffuseColor.a+=.63*fresnel;
    outgoingLight+=vec3(.39,.91,1.)*fresnel;
    #include <opaque_fragment>
   `,
    )
  }
  for (const m of [bronze, painted, ingot]) m.vertexColors = true
  bronze.side = T.DoubleSide
  painted.onBeforeCompile = polish
  const bins = new Map(),
    tint = new T.Color(),
    origin = new T.Vector3(),
    reverse = new T.Vector3()
  const stamped = new Map(),
    dummy = new T.Object3D()
  let angle = 0
  const move = (x, y, z, theta = 0) => {
    origin.set(x, y, z)
    angle = theta
  }
  function add(g, color, material = painted) {
    g.rotateY(angle).translate(...origin)
    if (!g.index) g.setIndex(Array.from({ length: g.attributes.position.count }, (_, i) => i))
    if (material.vertexColors) {
      const n = g.attributes.position.count
      tint.setHex(color)
      const colors = new T.Float32BufferAttribute(new Float32Array(3 * n), 3)
      for (let i = 0; i < n; i++) colors.setXYZ(i, tint.r, tint.g, tint.b)
      g.setAttribute('color', colors)
    }
    if (!bins.has(material)) bins.set(material, [])
    bins.get(material).push(g)
  }
  function box(color, x, y, z, w, h, d, m, turn = 0, tilt = 0) {
    add(new T.BoxGeometry(w, h, d).rotateZ(tilt).rotateY(turn).translate(x, y, z), color, m)
  }
  function spin(color, profile, m, x = 0, z = 0, n = 40) {
    add(
      new T.LatheGeometry(
        profile.map((p) => new T.Vector2(...p)),
        n,
      ).translate(x, 0, z),
      color,
      m,
    )
  }
  function torus(color, y, r, bore, m = bronze, rx = PI / 2, x = 0, z = 0) {
    add(new T.TorusGeometry(r, bore, 7, 48).rotateX(rx).translate(x, y, z), color, m)
  }
  function cord(color, points, gauge, m = painted, closed = false) {
    const path = new T.CatmullRomCurve3(
      points.map((p) => new T.Vector3(...p)),
      closed,
    )
    const tube = new T.TubeGeometry(
      path,
      Math.max(7, points.length * (points.length < 20 ? 3 : 1)),
      gauge,
      5,
      closed,
    )
    add(tube, color, m)
  }
  function stamp(color, x, y, z, w, h, d, theta = 0, slope = 0, m = bronze, gem = false) {
    const key = m.id + ':' + gem
    if (!stamped.has(key)) stamped.set(key, { gem, m, list: [] })
    dummy.rotation.set(0, theta + angle, slope, 'YXZ')
    dummy.position
      .set(x, y, z)
      .applyAxisAngle(reverse.set(0, 1, 0), angle)
      .add(origin)
    dummy.scale.set(w, h, d)
    dummy.updateMatrix()
    stamped.get(key).list.push([dummy.matrix.clone(), color])
  }
  function finish() {
    for (const [m, source] of bins) {
      const geometry = mergeGeometries(source)
      registerBatch(geometry, source)
      source.forEach((o) => o.dispose())
      const mesh = new T.Mesh(geometry, m)
      if (m.name === 'Willow') {
        mesh.name = 'Willow'
        mesh.position.y = 0.326
      }
      mesh.castShadow = mesh.receiveShadow = m !== glass && m !== ingot
      scene.add(mesh)
    }
    for (const { gem, m, list } of stamped.values()) {
      const geometry = gem ? new T.OctahedronGeometry(0.5) : new T.BoxGeometry()
      const colors = new Float32Array(geometry.attributes.position.count * 3).fill(1)
      geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
      const mesh = new T.InstancedMesh(geometry, m, list.length)
      list.forEach(([matrix, color], i) => {
        mesh.setMatrixAt(i, matrix)
        mesh.setColorAt(i, tint.setHex(color))
      })
      mesh.castShadow = mesh.receiveShadow = m !== ingot
      mesh.computeBoundingSphere()
      scene.add(mesh)
    }
  }
  return { add, move, box, stamp, cord, torus, spin, bronze, painted, glass, ingot, finish }
}

function tabletop(scene, c) {
  // Leather inlay, embossed borders and two leaves of polished walnut.
  const top = carved('calfskin', 155)
  top.normalScale.set(0.33, 0.33)
  for (const tex of [top.map, top.normalMap, top.aoMap]) tex.repeat.set(3.2, 2.1)
  const pad = new T.Mesh(new T.CylinderGeometry(3.11, 3.126, 0.074, 128), top)
  pad.position.y = -0.037
  pad.scale.z = 0.821
  pad.receiveShadow = true
  scene.add(pad)
  const { stamp, box, add, move, cord, bronze, painted, ingot } = c
  const wood = carved('walnut', 8913)
  wood.vertexColors = true
  for (const tex of [wood.map, wood.aoMap, wood.normalMap]) tex.repeat.set(4, 1)
  wood.normalScale.set(0.59, 0.59)
  for (let i = -5; i <= 5; i++) {
    box(i % 2 ? leather : 0x643a2f, 0, -0.139, i * 0.832, 17, 0.162, 0.829, wood)
  }
  for (const scale of [1.01, 0.992, 0.943, 0.934, 0.582, 0.564]) {
    const outline = Array.from({ length: 136 }, (_, i) => [
      3.11 * scale * cos((i * TAU) / 136),
      0.005,
      2.55 * scale * sin((i * TAU) / 136),
    ])
    cord(
      scale === 1.01 ? amber : gold,
      outline,
      scale === 1.01 ? 0.056 : scale === 0.943 ? 0.012 : 0.006,
      bronze,
      true,
    )
  }
  for (let j = 0; j < 288; j++) {
    const a = (j * TAU) / 288
    stamp(
      j % 12 ? amber : gold,
      3.02 * sin(a),
      0.006,
      2.466 * cos(a),
      j % 12 ? 0.01 : 0.031,
      0.012,
      j % 12 ? 0.039 : 0.093,
      a,
    )
  }
  for (let j = 0; j < 12; j++) {
    const a = (TAU * j) / 12
    const frame = Array.from({ length: 49 }, (_, i) => {
      const t = (TAU * i) / 48,
        dx = 0.27 * sin(t),
        dz = 1.05 * (1 - cos(t)) + 0.12
      return [dx * cos(a) + dz * sin(a), 0.012, 0.817 * (dz * cos(a) - dx * sin(a))]
    })
    cord(j % 2 ? 0xa88862 : amber, frame, 0.006, bronze, true)
    stamp(gold, 1.6 * sin(a), 0.015, 1.306 * cos(a), 0.116, 0.035, 0.293, a, 0, bronze, true)
  }
  for (const s of sides) {
    for (let i = 0; i < 6; i++) {
      const x = s * (3.517 + 0.216 * cos(i)),
        z = 0.556 * i - 1.716
      move(x, 0, z, 0.17 * s + 0.19 * sin(i))
      const color = [bark, jade, blue, 0x743c41, iron, leather][i]
      const h = 0.138 + 0.041 * (i % 3)
      box(color, -0.356, h * 0.5 - 0.026, 0, 0.102, h, 0.47, painted)
      for (let j = 0; j < 4; j++)
        stamp(gold, -0.405, h * 0.5 - 0.017, -0.174 + j * 0.116, 0.012, h + 0.029, 0.023)
      for (const k of sides) stamp(gold, k * 0.324, h + 0.008, 0, 0.011, 0.013, 0.396)
      stamp(amber, 0, h + 0.016, 0, 0.048, 0.039, 0.517, 0.965, 0, bronze, true)
      stamp(amber, 0, h + 0.016, 0, 0.048, 0.039, 0.517, -0.965, 0, bronze, true)
      box(paper, 0.012, h * 0.5 - 0.019, 0, 0.719, h * 0.68, 0.45, painted)
      for (const k of sides) box(color, 0, h * 0.5 - 0.016 + k * h * 0.49, 0, 0.806, 0.036, 0.485)
      for (const k of sides) stamp(gold, 0, h + 0.009, 0.199 * k, 0.74, 0.012, 0.008)
      stamp(gold, 0, h + 0.028, 0, 0.171, 0.012, 0.278, 0, 0.003, bronze, true)
    }
    for (let j = 0; j < 4; j++) {
      move(s * (2.71 + j * 0.303), -0.059, -2.62 + 0.192 * sin(j))
      const h = 0.42 + 0.522 * (0.5 + 0.5 * cos(j * 2.7))
      c.spin(
        amber,
        [
          [0, 0],
          [0.202, 0],
          [0.202, 0.037],
          [0.115, 0.072],
          [0.055, 0.097],
          [0.051, 0.18],
          [0.126, 0.22],
          [0.127, 0.254],
          [0, 0.255],
        ],
        bronze,
      )
      c.spin(
        paper,
        [
          [0.083, 0.242],
          [0.084, h],
          [0.06, h + 0.012],
          [0, h - 0.008],
        ],
        painted,
      )
      add(
        new T.SphereGeometry(1, 10, 7).scale(0.041, 0.122, 0.041).translate(0, h + 0.12, 0),
        0xffce62,
        ingot,
      )
    }
  }
  move(0, 0, 0)
  // Recessed pigeonholes stand behind the working surface, and keep the
  // room continuous even when a portrait screen looks past its far edge.
  box(iron, 0, 4.35, -4.59, 17, 9, 0.32)
  for (let j = -5; j <= 5; j++) {
    const x = j * 1.27
    for (let i = 0; i < 5; i++) {
      const y = 0.287 + i * 0.69
      box(iron, x, y, -3.66, 1.284, 0.707, 0.91)
      box(i % 2 ? 0x522620 : leather, x, y, -3.154, 1.233, 0.654, 0.119, wood)
      box(bark, x, y, -3.091, 1.081, 0.523, 0.048)
      box(0x754533, x, y, -3.042, 0.953, 0.4, 0.061, wood)
      stamp(gold, x, y, -2.974, 0.142, 0.227, 0.132, 0, 0, bronze, true)
      for (const s of sides) {
        stamp(amber, x + s * 0.47, y, -3.007, 0.019, 0.399, 0.025)
        stamp(amber, x, y + s * 0.2, -3.007, 0.959, 0.019, 0.025)
      }
    }
    stamp(amber, x, 0.009, -2.932, 1.258, 0.128, 0.088)
    for (let i = 0; i < 5; i++) {
      const h = 1.27 + 0.553 * sin(6.65 * j + 4.41 * i),
        u = x + (i - 2) * 0.247
      box([blue, bark, iron, jade, leather][i], u, 3.376 + h * 0.5, -3.42, 0.235, h, 0.735)
      for (const k of sides) stamp(gold, u, 3.38 + h * 0.5 + k * h * 0.34, -3.041, 0.247, 0.037, 0.016)
    }
  }
}

function nest({ spin, add, cord, torus, stamp, bronze, painted }) {
  spin(leather, [
    [0, 0.009],
    [0.497, 0.009],
    [0.59, 0.316],
    [0.554, 0.318],
    [0.478, 0.055],
    [0, 0.055],
  ])
  for (let j = 0; j < 24; j++) {
    const a = (TAU * j) / 24
    const points = [0.051, 0.105, 0.321].map((y) => [
      (0.497 + 0.316 * y) * sin(a),
      y,
      (0.497 + 0.316 * y) * cos(a),
    ])
    cord(0x794329, points, 0.021)
  }
  for (let k = 0; k < 8; k++) {
    const y = 0.047 + k * 0.035
    const row = Array.from({ length: 120 }, (_, i) => {
      const a = (i / 120) * TAU
      const r = 0.513 + y * 0.275 + 0.017 * cos(12 * a + k * PI)
      return [r * sin(a), y + 0.006 * sin(a * 12), r * cos(a)]
    })
    cord(k % 3 ? 0xc98651 : 0xa96544, row, 0.019, painted, true)
  }
  torus(amber, 0.036, 0.516, 0.024)
  torus(gold, 0.325, 0.603, 0.023)
  torus(amber, 0.337, 0.564, 0.033, painted)
  // Separate the two plies from the fixed weave. The hinged braid
  // folds against the rim before the first leap.
  const braid = painted.clone()
  braid.onBeforeCompile = polish
  braid.name = 'Willow'
  const handle = Array.from({ length: 49 }, (_, i) => {
    const a = (i * PI) / 48
    return [0.603 * cos(a), 0.93 * sin(a), 0]
  })
  for (let j = 0; j < 2; j++) {
    cord(
      j ? 0xa96841 : 0xeac288,
      handle.map(([x, y, z], i) => [
        x + 0.012 * sin(i * 1.52 + j * PI),
        y,
        z + 0.015 * cos(i * 1.52 + PI * j),
      ]),
      0.024,
      braid,
    )
  }
  for (const s of sides) stamp(gold, s * 0.611, 0.324, 0, 0.079, 0.151, 0.134, 0, 0, bronze, true)
  spin(0x7b2c3c, [
    [0, 0.223],
    [0.355, 0.244],
    [0.537, 0.226],
    [0.543, 0.168],
    [0, 0.036],
  ])
  add(new T.SphereGeometry(1, 18, 12).scale(0.535, 0.078, 0.547).translate(0, 0.222, 0), 0xa83949)
}

function inkwell(c) {
  const { spin, torus, cord, stamp, add, bronze, painted } = c
  spin(
    0x183950,
    [
      [0, 0.019],
      [0.251, 0.019],
      [0.277, 0.081],
      [0.281, 0.312],
      [0.172, 0.399],
      [0.152, 0.531],
      [0.115, 0.531],
      [0.105, 0.309],
      [0, 0.309],
    ],
    painted,
    0,
    0,
    8,
  )
  for (const [y, r] of [
    [0.055, 0.272],
    [0.321, 0.257],
    [0.469, 0.156],
    [0.524, 0.154],
  ])
    torus(gold, y, r, 0.021)
  const point = (u, v) => {
    const w = 0.155 * (1 - v) * sin(2.74 * u) ** 0.73 * (1 + 0.097 * sin(u * 68))
    return [0.592 * u - w, 0.317 + 0.94 * u + 0.18 * w, 0.002 + 0.166 * u - 0.32 * w + 0.066 * sin(u * PI)]
  }
  cord(
    paper,
    Array.from({ length: 18 }, (_, i) => point(i / 17, 1)),
    0.013,
  )
  for (const s of sides) {
    for (let j = 0; j < 29; j++) {
      const u = j / 35 + 0.07
      const t = point(u, 1)
      const b = point(u + 0.094, 1 - s)
      const d = point(u + 0.143, 1 - 1.14 * s)
      cord(j < 4 ? paper : s === 1 ? 0x9fe5cf : 0x4ea2a0, [t, b, d], 0.015)
    }
  }
  stamp(0x8cf5ff, 0, 0.205, 0.27, 0.15, 0.166, 0.057, 0, 0, bronze, true)
  add(new T.CircleGeometry(0.114, 24).rotateX(-PI / 2).translate(0, 0.455, 0), 0x090c15)
}

function herbarium(c) {
  const { box, cord, stamp, add, bronze, painted } = c
  box(bark, 0, 0.062, 0, 0.822, 0.089, 0.597)
  for (const s of sides) {
    box(paper, s * 0.184, 0.139, 0, 0.359, 0.116, 0.536, painted, 0, s * 0.044)
    box(0xe4c18b, s * 0.358, 0.138, 0, 0.022, 0.087, 0.531, painted)
    for (let j = 0; j < 3; j++) stamp(gold, s * 0.114, 0.198, 0, 0.008, 0.01, 0.46, 0, j * 0.023, bronze)
    for (let i = 0; i < 8; i++) {
      const v = i / 8,
        z = -0.17 + 0.369 * v
      if (s === -1) box(0x653824, -0.194, 0.201, z, 0.136 + 0.094 * sin(i * 2.1) ** 2, 0.007, 0.008, painted)
    }
  }
  cord(
    0x955133,
    [
      [0, 0.211, -0.265],
      [0, 0.22, 0.07],
      [0.027, 0.192, 0.287],
      [0.069, 0.018, 0.341],
    ],
    0.019,
  )
  cord(
    jade,
    [
      [0.114, 0.221, 0.214],
      [0.198, 0.219, 0.006],
      [0.101, 0.269, -0.173],
    ],
    0.012,
  )
  for (let i = 0; i < 6; i++) {
    const s = i % 2 ? 1 : -1
    const z = 0.146 - i * 0.051
    add(
      new T.SphereGeometry(1, 12, 6)
        .scale(0.091, 0.018, 0.038)
        .rotateY(s * 0.6)
        .rotateZ(s * 0.385)
        .translate(0.172 + 0.065 * s, 0.252 + 0.013 * i, z),
      i % 3 ? 0x3c8475 : 0x94a550,
    )
  }
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5
    add(
      new T.SphereGeometry(1, 12, 6)
        .scale(0.051, 0.023, 0.085)
        .rotateY(a)
        .translate(0.126 + 0.067 * sin(a), 0.32, -0.152 + 0.067 * cos(a)),
      0xc63c50,
    )
  }
  stamp(gold, 0.126, 0.343, -0.152, 0.102, 0.069, 0.102, 0, 0, bronze, true)
}

function cloche(c) {
  const { spin, torus, stamp, cord, add, glass, bronze, painted } = c
  spin(
    iron,
    [
      [0, 0.013],
      [0.319, 0.013],
      [0.345, 0.061],
      [0.267, 0.126],
      [0, 0.126],
    ],
    painted,
  )
  for (const [y, r] of [
    [0.027, 0.343],
    [0.094, 0.313],
    [0.127, 0.254],
    [0.766, 0.052],
  ])
    torus(gold, y, r, 0.015)
  spin(
    0,
    [
      [0.264, 0.098],
      [0.264, 0.501],
      [0.251, 0.606],
      [0.207, 0.677],
      [0.139, 0.714],
      [0.036, 0.742],
    ],
    glass,
  )
  stamp(gold, 0, 0.837, 0, 0.114, 0.157, 0.114, 0, 0, bronze, true)
  for (let j = 0; j < 2; j++) {
    const k = j ? 0.84 : 1
    const x = j ? 0.061 : -0.046,
      z = j ? -0.022 : 0.039
    cord(
      jade,
      [
        [x, 0.116, z],
        [x + 0.07, 0.279, z],
        [x, 0.49 * k, z],
      ],
      0.022,
    )
    add(
      new T.SphereGeometry(1, 24, 13, 0, TAU, 0, PI * 0.56)
        .scale(0.119 * k, 0.148 * k, 0.122 * k)
        .translate(x, 0.48 * k, z),
      j ? 0xbd452c : 0xed9d52,
    )
    for (let i = 0; i < 7; i++) {
      const a = (TAU * i) / 7
      stamp(
        paper,
        x + 0.107 * k * sin(a),
        0.538 * k,
        z + 0.102 * k * cos(a),
        0.038,
        0.042,
        0.037,
        0,
        0,
        painted,
        true,
      )
    }
  }
}
function bobbin(c) {
  const { spin, torus, stamp, cord, bronze, painted } = c
  spin(
    leather,
    [
      [0, 0.023],
      [0.287, 0.023],
      [0.293, 0.084],
      [0.168, 0.136],
      [0.168, 0.491],
      [0.295, 0.531],
      [0.297, 0.596],
      [0.071, 0.596],
      [0.071, 0.023],
    ],
    painted,
  )
  for (const y of [0.05, 0.563]) torus(gold, y, 0.288, 0.013)
  for (let j = 0; j < 23; j++) {
    const angle = ((j % 3) - 1) * 0.063
    torus(
      j % 4 ? red : 0xd54d4f,
      0.123 + 0.017 * j,
      0.253 + 0.012 * sin(j * 0.7),
      0.018,
      painted,
      PI / 2 + angle,
    )
  }
  cord(
    red,
    [
      [0.237, 0.139, 0.043],
      [0.269, 0.012, 0.209],
      [0.447, 0.014, 0.415],
      [0.352, 0.011, 0.504],
      [0.079, 0.012, 0.493],
      [-0.221, 0.011, 0.442],
      [-0.394, 0.014, 0.553],
    ],
    0.012,
  )
  for (const s of sides) {
    cord(
      0xc5c8ca,
      [
        [0, 0.229, 0],
        [0.213 * s, 0.581, 0.031],
        [0.321 * s, 0.807, 0.102],
      ],
      0.01,
      bronze,
    )
    stamp(s < 0 ? red : gold, 0.321 * s, 0.807, 0.102, 0.127, 0.121, 0.121, 0.4, 0, bronze, true)
  }
}

function sand(c) {
  const { torus, spin, cord, glass, bronze, painted } = c
  for (const y of [0.018, 0.745]) {
    spin(
      iron,
      [
        [0, y],
        [0.263, y],
        [0.274, y + 0.039],
        [0.207, y + 0.074],
        [0, y + 0.074],
      ],
      painted,
    )
    torus(gold, y + 0.04, 0.267, 0.015)
  }
  for (let i = 0; i < 4; i++) {
    const a = (TAU * i) / 4 + 0.68
    const x = 0.207 * sin(a),
      z = 0.207 * cos(a)
    spin(
      gold,
      [
        [0.041, 0.079],
        [0.048, 0.154],
        [0.021, 0.239],
        [0.024, 0.619],
        [0.047, 0.687],
        [0.047, 0.773],
      ],
      bronze,
      x,
      z,
      12,
    )
  }
  spin(
    0,
    [
      [0, 0.092],
      [0.133, 0.092],
      [0.178, 0.113],
      [0.173, 0.258],
      [0.021, 0.399],
      [0.02, 0.428],
      [0.171, 0.557],
      [0.175, 0.679],
      [0.148, 0.735],
      [0, 0.735],
    ],
    glass,
  )
  spin(
    gold,
    [
      [0.164, 0.591],
      [0.137, 0.542],
      [0.018, 0.423],
      [0.016, 0.402],
      [0, 0.391],
    ],
    painted,
  )
  spin(
    gold,
    [
      [0, 0.24],
      [0.14, 0.167],
      [0.156, 0.098],
      [0, 0.098],
    ],
    painted,
  )
  cord(
    gold,
    [
      [0, 0.401, 0],
      [0, 0.309, 0],
      [0, 0.231, 0],
    ],
    0.007,
  )
}

function lamp(c) {
  const { torus, spin, stamp, add, ingot, painted, bronze } = c
  spin(
    iron,
    [
      [0, 0.013],
      [0.282, 0.013],
      [0.286, 0.072],
      [0.221, 0.143],
      [0, 0.143],
    ],
    painted,
  )
  for (const y of [0.054, 0.129, 0.711, 0.746]) torus(gold, y, y === 0.054 ? 0.281 : 0.234, 0.015)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU
    stamp(gold, 0.233 * sin(a), 0.401, 0.233 * cos(a), 0.027, 0.645, 0.024, a)
    stamp(amber, 0.248 * sin(a), 0.281, 0.248 * cos(a), 0.078, 0.352, 0.036, a, 0, bronze, true)
  }
  spin(
    iron,
    [
      [0.248, 0.708],
      [0.279, 0.754],
      [0.114, 0.873],
      [0.076, 0.969],
      [0, 0.969],
    ],
    painted,
    0,
    0,
    8,
  )
  torus(gold, 1.05, 0.099, 0.015, bronze, 0)
  torus(gold, 0.921, 0.105, 0.015)
  spin(
    paper,
    [
      [0.076, 0.142],
      [0.077, 0.368],
      [0.052, 0.388],
      [0, 0.358],
    ],
    painted,
  )
  add(new T.SphereGeometry(1, 14, 9).scale(0.062, 0.12, 0.064).translate(0, 0.492, 0), 0xffca5e, ingot)
  add(new T.SphereGeometry(1, 10, 7).scale(0.036, 0.073, 0.035).translate(0, 0.469, 0.036), 0xfff9cd, ingot)
}
export function scriptorium(scene) {
  const c = cabinet(scene)
  const { stamp, move, torus, bronze, spin, painted } = c
  tabletop(scene, c)
  nest(c)
  const props = [inkwell, herbarium, cloche, bobbin, sand, lamp]
  for (const [i, [x, z]] of stations.entries()) {
    move(x, 0.017, z, [0.119, 0.32, -0.157, -0.38, 0.257, 0.122][i])
    spin(
      0x142331,
      [
        [0, 0],
        [0.493, 0],
        [0.475, 0.014],
        [0, 0.014],
      ],
      painted,
    )
    torus(gold, 0.018, 0.481, 0.012)
    torus(amber, 0.019, 0.423, 0.005)
    for (let n = 0; n < 12; n++) {
      const a = (TAU * n) / 12
      stamp(gold, 0.449 * sin(a), 0.02, 0.449 * cos(a), 0.016, 0.014, 0.039, a, 0, bronze)
    }
    props[i](c)
  }
  c.finish()
  const braid = scene.getObjectByName('Willow')
  return (fold) => {
    braid.rotation.x = -(0.716 + (PI / 2 - 0.716) * fold)
    braid.scale.y = 1 - 0.355 * fold
  }
}
