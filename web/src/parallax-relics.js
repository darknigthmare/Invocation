import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { registerBatch } from './creature-detail.js'
import { die } from './casting.js'
import { cable } from './retort-cabinet.js'
import { polish } from './polish.js'
import { wavelengths } from './parallax-rules.js'

const { PI, cos, sin } = Math
const halves = [-1, 1]

// One small metallic casting and one emissive inlay for each artefact.
// Preserve the individual UV charts for the mobile simplifier.
export function printMetal(colour) {
  const gilding = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.717, roughness: 0.245 })
  gilding.onBeforeCompile = polish
  const glass = new T.MeshPhysicalMaterial({
    color: colour,
    emissive: colour,
    emissiveIntensity: 1.027,
    roughness: 0.134,
    metalness: 0.215,
    clearcoat: 1,
    iridescence: 0.671,
    iridescenceIOR: 1.607,
  })
  return [gilding, glass]
}

export function evidence(k) {
  const root = new T.Group()
  root.name = 'Relic:' + k
  const mats = printMetal(wavelengths[k])
  const parts = [[], []]
  const light = 0xffffff,
    bronze = 0xe08c41,
    gold = 0xfed48a,
    iron = 0x304462,
    blue = 0x162136,
    ivory = 0xffecd4
  function add(geo, c, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0) {
    if (!geo.index) geo.setIndex(Array.from({ length: geo.attributes.position.count }, (_, i) => i))
    const color = new T.Color(c)
    const rgb = []
    for (let i = 0; i < geo.attributes.position.count; i++) rgb.push(color.r, color.g, color.b)
    geo.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    parts[Number(c === light)].push(geo.rotateZ(rz).rotateY(ry).rotateX(rx).translate(x, y, z))
  }
  function gem(c, x, y, z, w, h = w, tilt = 0) {
    add(new T.OctahedronGeometry().scale(w, h, w), c, x, y, z, 0, 0, tilt)
  }
  function tube(c, points, r = 0.026) {
    add(cable(points, r, 16), c)
  }
  function ring(c, x, y, z, r, thick = 0.021, rx = 0) {
    add(new T.TorusGeometry(r, thick, 6, 40), c, x, y, z, rx)
  }
  function tile(c, x, y, z, w, h, d, rot = 0) {
    add(die(w, h, d, 0.024, 1), c, x, y, z, 0, 0, rot)
  }
  function bead(c, x, y, z, r) {
    add(new T.SphereGeometry(r, 16, 10), c, x, y, z)
  }
  if (k === 0) {
    gem(blue, 0, 0, 0, 0.421, 0.719, -0.338)
    for (let i = 0; i < 5; i++) {
      const c = [bronze, iron, gold, light, ivory][i]
      const x = 0.164 * (i - 2)
      gem(c, x, x * 0.55, 0.319 - 0.113 * Math.abs(i - 2), 0.143, 0.482 - 0.147 * Math.abs(i - 2), -0.529)
    }
    for (const s of halves)
      tube(gold, [
        [0.238 * s, 0.661 * s, 0],
        [0.536 * s, 0.11, 0],
        [0.337 * s, -0.461 * s, 0],
        [-0.194 * s, -0.643 * s, 0],
      ])
  } else if (k === 1) {
    for (let i = 0; i < 6; i++) {
      const a = (PI * i) / 3
      gem(i % 2 ? iron : gold, 0.339 * sin(a), -0.068, 0.339 * cos(a), 0.183, 0.414, 0.167 * sin(a))
      gem(light, 0.411 * sin(a), 0.175, 0.411 * cos(a), 0.049, 0.14)
    }
    gem(light, 0, 0.096, 0, 0.229, 0.686)
    ring(bronze, 0, 0.18, 0, 0.48, 0.011, PI / 2)
    ring(gold, 0, -0.209, 0, 0.49, 0.032, PI / 2)
  } else if (k === 2) {
    for (let j = 0; j < 5; j++) {
      const d = (j - 2) * 0.173
      ring(
        j === 2 ? light : j % 2 ? bronze : gold,
        d,
        0,
        -d,
        0.32 + 0.148 * cos((j * PI) / 4),
        j % 2 ? 0.052 : 0.017,
      )
    }
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4
      bead(blue, 0.344 * sin(a), 0.344 * cos(a), 0, 0.05)
    }
    bead(light, 0, 0, 0, 0.17)
  } else if (k === 3) {
    const profile = [
      [0.21, -0.477],
      [0.327, -0.426],
      [0.22, -0.341],
      [0.429, -0.078],
      [0.446, 0.143],
      [0.166, 0.315],
      [0.166, 0.457],
      [0.248, 0.52],
      [0.081, 0.581],
    ]
    add(
      new T.LatheGeometry(
        profile.map((p) => new T.Vector2(...p)),
        24,
      ),
      bronze,
    )
    for (let i = 0; i < 8; i++) {
      const a = (i * PI) / 4
      gem(i % 2 ? blue : light, sin(a) * 0.398, 0.017, cos(a) * 0.398, 0.085, 0.202)
    }
    for (const s of halves) ring(gold, s * 0.371, 0.193, 0, 0.217, 0.048)
    ring(iron, 0, -0.4, 0, 0.326, 0.032, PI / 2)
    ring(gold, 0, 0.095, 0, 0.443, 0.024, PI / 2)
    gem(light, 0, 0.544, 0, 0.109, 0.177)
  } else if (k === 4) {
    for (const s of halves) {
      tube(
        bronze,
        [
          [0.464 * s, -0.472, 0],
          [0.464 * s, 0.18, 0],
          [0.368 * s, 0.364, 0],
          [0, 0.692, 0],
        ],
        0.081,
      )
      tube(
        light,
        [
          [0.326 * s, -0.366, 0],
          [0.326 * s, 0.139, 0],
          [0.291 * s, 0.234, 0],
          [0, 0.524, 0],
        ],
        0.021,
      )
      gem(iron, 0.462 * s, -0.392, 0, 0.168, 0.232)
    }
    ring(gold, 0, -0.104, 0, 0.178, 0.035)
    gem(light, 0, -0.135, 0, 0.073, 0.178)
    tile(gold, 0, -0.581, 0, 1.141, 0.089, 0.42)
    gem(gold, 0, 0.576, 0.051, 0.157, 0.246)
  } else if (k === 5) {
    for (const s of halves) {
      const lathe = [
        [0.041, 0],
        [0.079, 0.112],
        [0.317, 0.466],
        [0.312, 0.498],
        [0.109, 0.516],
      ]
      add(
        new T.LatheGeometry(
          lathe.map((p) => new T.Vector2(...p)),
          16,
        ),
        s > 0 ? bronze : iron,
        0,
        0,
        0,
        s > 0 ? 0 : PI,
      )
      tile(blue, 0, 0.547 * s, 0, 0.869, 0.073, 0.712)
      ring(gold, 0, 0.496 * s, 0, 0.394, 0.021, PI / 2)
      for (const q of halves) tile(bronze, s * 0.322, 0, q * 0.258, 0.045, 1.195, 0.044)
      for (let j = 1; j <= 4; j++)
        ring(light, 0, s * (0.092 + 0.061 * j), 0, 0.075 + j * 0.042, 0.012, PI / 2)
    }
    bead(light, 0, 0, 0, 0.082)
  } else if (k === 6) {
    ring(bronze, 0, 0, 0, 0.534, 0.055)
    ring(gold, 0, 0, 0, 0.437, 0.012)
    for (let i = 0; i < 24; i++) {
      const r = (i * PI) / 12
      tile(i % 3 ? ivory : gold, 0.49 * sin(r), 0.49 * cos(r), 0.06, 0.027, i % 3 ? 0.068 : 0.141, 0.042, -r)
      if (i % 6 === 0) gem(iron, 0.613 * sin(r), 0.613 * cos(r), 0, 0.103, 0.155, -r)
    }
    for (const s of halves) gem(s < 0 ? iron : light, s * 0.123, s * 0.233, 0.081, 0.109, 0.344, -0.483)
    bead(gold, 0, 0, 0.118, 0.128)
  } else if (k === 7) {
    for (const s of halves) {
      const p = Array.from({ length: 27 }, (_, j) => {
        const t = (j - 13) / 13
        return [s * 0.267 * sin(t * 4.391), 0.664 * t, s * 0.268 * cos(t * 4.391)]
      })
      tube(s === 1 ? gold : bronze, p, 0.066)
      for (let i = 0; i < 8; i++) bead(light, ...p[i * 3 + 2], 0.067)
    }
    for (let j = -3; j <= 3; j++) {
      const a = j * 1.013
      const x = 0.247 * sin(a),
        z = 0.247 * cos(a)
      tube(
        iron,
        [
          [-x, j * 0.153, -z],
          [x, j * 0.153, z],
        ],
        0.022,
      )
    }
  } else if (k === 8) {
    for (let j = 0; j < 3; j++) {
      const r = 0.167 + 0.146 * j
      ring(j === 1 ? iron : bronze, 0, 0, 0, r, 0.051)
      for (let i = 0; i < 20; i++) {
        if (i === 2 && j === 2) continue
        const a = (i * PI) / 10
        tile(gold, r * sin(a), r * cos(a), 0, 0.061, 0.215, 0.059, -a)
        if (j === 2 && !(i % 2)) gem(light, r * sin(a), r * cos(a), 0.073, 0.025, 0.048, -a)
      }
    }
    bead(blue, 0, 0, 0, 0.158)
    tile(light, 0.154, 0.172, 0.137, 0.025, 0.547, 0.038, -0.723)
    bead(gold, 0, 0, 0.17, 0.061)
    ring(gold, 0, 0.636, 0, 0.139, 0.032)
  } else if (k === 9) {
    for (const s of halves) {
      add(
        new T.SphereGeometry(1, 18, 14).scale(0.251, 0.387, 0.212),
        ivory,
        s * 0.168,
        0.074,
        0,
        0,
        0,
        -s * 0.241,
      )
      gem(iron, s * 0.176, 0.121, 0.215, 0.156, 0.078, s * 0.312)
      gem(light, s * 0.175, 0.122, 0.277, 0.066, 0.032, s * 0.312)
      for (let j = 0; j < 3; j++)
        gem(
          j === 1 ? bronze : gold,
          s * (0.145 + j * 0.152),
          0.427 - j * 0.101,
          -0.104,
          0.106,
          0.277,
          -s * (0.24 + j * 0.414),
        )
    }
    gem(bronze, 0, -0.181, 0.065, 0.133, 0.361)
    gem(blue, 0, 0.35, 0.177, 0.104, 0.182)
    gem(light, 0, 0.341, 0.241, 0.04, 0.068)
  } else if (k === 10) {
    ring(gold, 0, 0.515, 0, 0.128, 0.052)
    tile(iron, 0, -0.011, 0, 0.127, 1.021, 0.151)
    tile(bronze, 0, 0.226, 0, 0.783, 0.087, 0.134)
    for (const s of halves) {
      tube(
        iron,
        [
          [0, -0.593, 0],
          [s * 0.322, -0.455, 0],
          [s * 0.577, -0.101, 0],
        ],
        0.078,
      )
      gem(gold, s * 0.508, -0.162, 0, 0.151, 0.239, -s * 0.427)
      gem(light, s * 0.403, 0.224, 0, 0.079, 0.119)
    }
    gem(light, 0, 0, 0.081, 0.093, 0.198)
    tile(bronze, 0, -0.397, 0, 0.192, 0.154, 0.173)
  } else {
    ring(gold, 0, 0.21, 0, 0.432, 0.025)
    for (const s of halves) {
      tube(
        bronze,
        [
          [0, -0.714, 0],
          [0, -0.156, 0],
          [s * 0.216, 0.073, 0],
          [s * 0.255, 0.571, 0],
        ],
        0.065,
      )
      gem(light, s * 0.252, 0.521, 0, 0.092, 0.218)
      ring(iron, s * 0.252, 0.502, 0, 0.143, 0.031)
    }
    bead(light, 0, 0.207, 0, 0.107)
    for (let i = 0; i < 5; i++) ring(gold, 0, -0.357 - 0.073 * i, 0, 0.127 - 0.016 * i, 0.022, PI / 2)
  }
  for (const [i, pool] of parts.entries()) {
    const geometry = mergeGeometries(pool)
    registerBatch(geometry, pool)
    const mesh = new T.Mesh(geometry, mats[i])
    mesh.castShadow = mesh.receiveShadow = !i
    root.add(mesh)
    pool.forEach((geo) => geo.dispose())
  }
  return root
}
