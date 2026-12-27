import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { die } from './casting.js'
import { glowMap } from './hall-art.js'

const { PI, sin, cos } = Math
const gold = 0xf2bb65,
  bone = 0xfff0cc,
  red = 0xb62533,
  teal = 0x44cfc2,
  black = 0x261432

// These are tiny props carried on the signal ring. One indexed draw per
// visible incident, including the repeated chairs around the committee table.
function symbol(i) {
  const parts = []
  function part(geo, ink, x = 0, y = 0, z = 0, a = 0) {
    const color = new T.Color(ink)
    const rgb = new T.Float32BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3)
    for (let n = 0; n < rgb.count; n++) rgb.setXYZ(n, color.r, color.g, color.b)
    geo.setAttribute('color', rgb)
    parts.push(geo.rotateZ(a).translate(x, y, z))
  }
  const box = (c, x, y, z, w, h, d, r = 0) => part(die(w, h, d, 0.031, 1), c, x, y, z, r)
  const orb = (c, x, y, z, w, h = w, d = w) => part(new T.SphereGeometry(1, 12, 8).scale(w, h, d), c, x, y, z)
  const ring = (c, z, r, d) => part(new T.TorusGeometry(r, d, 6, 24), c, 0, 0, z)
  const both = [-1, 1]
  switch (i) {
    case 0:
      for (const s of both) {
        box(gold, 0, s * 0.181, 0, 0.891, 0.081, 0.083)
        part(new T.ConeGeometry(0.152, 0.299, 8), s > 0 ? red : teal, 0.431 * s, 0.181 * s, 0, (-s * PI) / 2)
      }
      break
    case 1:
      box(bone, 0, 0, 0, 0.724, 1.006, 0.065)
      for (let j = 0; j < 4; j++)
        box(black, -0.029, 0.341 - 0.176 * j, 0.036, 0.482 - 0.059 * j, 0.041, 0.045)
      orb(red, 0.153, -0.261, 0.045, 0.147, 0.147, 0.061)
      break
    case 2:
      orb(black, 0, 0, 0, 0.446, 0.446, 0.13)
      ring(teal, 0.077, 0.411, 0.077)
      ring(gold, 0.137, 0.279, 0.033)
      ring(teal, 0.173, 0.154, 0.018)
      break
    case 3:
      box(red, 0, 0, 0, 1.12, 0.728, 0.27)
      box(gold, 0, 0.394, 0, 0.38, 0.162, 0.126)
      box(black, 0, 0.404, 0.051, 0.23, 0.076, 0.102)
      for (const s of both) box(gold, 0.297 * s, 0, 0, 0.068, 0.771, 0.312)
      break
    case 4:
      for (let j = -2; j <= 2; j++) {
        const h = [0.305, 0.776, 1.126, 0.683, 0.377][j + 2]
        box(j % 2 ? teal : bone, j * 0.178, 0, 0, 0.097, h, 0.14)
      }
      break
    case 5:
      part(new T.ConeGeometry(0.367, 0.449, 4), teal, 0, 0.296)
      box(gold, 0, -0.139, 0, 0.183, 0.583, 0.199)
      box(bone, 0, -0.463, 0, 0.454, 0.077, 0.223)
      break
    case 6:
      box(red, 0, 0.247, -0.22, 0.706, 0.683, 0.116)
      box(black, 0, -0.101, 0, 0.742, 0.143, 0.57)
      orb(gold, 0, 0.261, -0.127, 0.112)
      for (const s of both) for (const d of both) box(gold, 0.274 * s, -0.293, 0.202 * d, 0.077, 0.393, 0.077)
      break
    case 7:
      box(gold, 0, -0.312, 0, 0.093, 0.72, 0.096)
      box(bone, 0, 0.127, 0.066, 1.19, 0.727, 0.099)
      box(red, 0, 0.119, 0.162, 0.844, 0.129, 0.072, 0.46)
      break
    case 8:
      orb(black, 0, -0.04, 0, 0.429, 0.424, 0.393)
      for (const s of both) {
        part(new T.ConeGeometry(0.127, 0.472, 8), red, s * 0.316, 0.312, 0, -0.455 * s)
        box(bone, s * 0.131, 0.039, 0.398, 0.156, 0.085, 0.078, 0.36 * s)
      }
      break
    case 9:
      orb(gold, 0, 0.261, 0, 0.227, 0.332, 0.062)
      box(gold, 0, -0.211, 0, 0.079, 0.651, 0.058)
      orb(gold, 0, -0.518, 0, 0.073, 0.127, 0.056)
  }
  return mergeGeometries(parts)
}

export function anomalies(scene, m, seeded) {
  const motifs = []
  const plate = new T.MeshStandardMaterial({ vertexColors: true, metalness: 0.29, roughness: 0.36 })
  for (let i = 0; i < 10; i++) {
    const prop = new T.InstancedMesh(symbol(i), plate, 8)
    prop.visible = false
    prop.frustumCulled = false
    motifs.push(prop)
    scene.add(prop)
  }
  const mask = glowMap()
  const speck = new T.PointsMaterial({
    map: mask,
    transparent: true,
    opacity: 0.883,
    size: 0.052,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  speck.addEventListener('dispose', () => mask.dispose())
  const geom = new T.BufferGeometry()
  const count = 630
  const starts = Array.from({ length: count }, () => [seeded(), seeded() * PI * 2, seeded()])
  const positions = new T.Float32BufferAttribute(new Float32Array(3 * count), 3)
  positions.setUsage(T.DynamicDrawUsage)
  geom.setAttribute('position', positions)
  const cloud = new T.Points(geom, speck)
  cloud.frustumCulled = false
  scene.add(cloud)
  const dummy = new T.Object3D()
  let previous = -1
  return (t, q, noMotion, caseId, pulse, ink) => {
    if (caseId !== previous) {
      if (previous >= 0) motifs[previous].visible = false
      if (caseId >= 0) motifs[caseId].visible = true
      previous = caseId
    }
    const turn = noMotion ? 0 : t
    if (caseId >= 0) {
      const prop = motifs[caseId]
      const n = [4, 6, 3, 3, 5, 6, 7, 5, 3, 4][caseId]
      prop.count = n
      for (let i = 0; i < n; i++) {
        const a = (i * PI * 2) / n + turn * (caseId === 0 ? -0.44 : 0.38)
        const r = 1.316 + 0.039 * sin(4 * turn + 2 * i)
        dummy.position.set(1.719 + cos(a) * r, 2.185 + sin(a) * r, -0.646 + 0.065 * cos(a * 3 + turn))
        dummy.rotation.set(
          0.19 * sin(2 * a),
          0.21 * sin(i + turn),
          caseId === 5 ? 0 : 0.288 * cos(3 * a + turn),
        )
        dummy.scale.setScalar((0.239 + 0.081 * pulse) * (caseId === 8 ? 1.39 : 1))
        dummy.updateMatrix()
        prop.setMatrixAt(i, dummy.matrix)
      }
      prop.instanceMatrix.needsUpdate = true
    }
    cloud.visible = caseId >= 0 && !noMotion
    if (!cloud.visible) return
    speck.color.copy(ink)
    speck.size = 0.061 + 0.022 * pulse
    const n = q < 0.75 ? 192 : count
    for (let i = 0; i < n; i++) {
      const [u, a, r] = starts[i]
      const f = (u + turn * (0.183 + 0.061 * r)) % 1
      if (i % 3 === 0) {
        const x = -1.194 + f * 2.664
        const rise = sin(f * PI)
        const y = 3.116 + 0.58 * rise + 0.124 * cos(a + 5 * turn)
        positions.setXYZ(i, x, y, 0.158 + 0.182 * r * sin(a + 7 * turn))
      } else {
        const d = 1.109 + 0.227 * r + 0.236 * pulse
        positions.setXYZ(i, 1.541 + cos(a + t * 0.165) * d, 0.811 + f * 2.476, 0.131 + d * sin(a + t * 0.165))
      }
    }
    geom.setDrawRange(0, n)
    positions.needsUpdate = true
  }
}
