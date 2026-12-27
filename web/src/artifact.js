import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { registerBatch } from './creature-detail.js'
import { die } from './casting.js'
import { cable } from './retort-cabinet.js'
import { polish } from './polish.js'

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

export function chasing(mats) {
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
  function finish(root = new T.Group()) {
    for (const [i, pool] of parts.entries()) {
      if (!pool.length) continue
      const geometry = mergeGeometries(pool)
      registerBatch(geometry, pool)
      const mesh = new T.Mesh(geometry, mats[i])
      mesh.castShadow = mesh.receiveShadow = !i
      root.add(mesh)
      pool.forEach((geo) => geo.dispose())
    }
    return root
  }

  return { add, gem, tube, ring, tile, bead, light, bronze, gold, iron, blue, ivory, finish }
}
