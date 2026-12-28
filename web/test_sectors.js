import { darkReef } from './src/dark-reef.js'
import test from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import { sectors } from './src/sectors.js'
import { darkHall, runnels } from './src/dark-hall.js'

const eye = () => {
  const camera = new T.PerspectiveCamera(54, 1.3, 0.04, 86)
  camera.position.set(0, 1.4, 0)
  return camera
}
test('Un secteur invisible reste vide, puis sa géométrie revient sans rechargement pendant un demi-tour', () => {
  const scene = new T.Scene(),
    camera = eye(),
    cells = sectors()
  let built = 0,
    freed = 0,
    material = 0,
    released = 0
  cells.zone([-1, 0, 3], [1, 1.8, 5], 9, ({ place, shape, finish }) => {
    built++
    const g = shape('block', () => new T.BoxGeometry())
    const m = finish('stone', () => {
      material++
      const result = new T.MeshStandardMaterial()
      result.addEventListener('dispose', () => released++)
      return result
    })
    place(g, m, 0x327733, -0.5, 0.4, 4, 1, 1, 1)
    place(g, m, 0x933836, 0.5, 0.4, 4, 1, 1, 1)
  })
  const visit = () => {
    const result = cells.visit(scene, camera, {}, 1)
    if (result.visible) {
      const mesh = scene.children[0].children[0].children[0]
      mesh.addEventListener('dispose', onDispose)
      assert.ok(mesh.isInstancedMesh)
      assert.equal(mesh.count, 2)
    }
    cells.restore()
    assert.equal(scene.children.length, 0)
    return result
  }
  function onDispose() {
    freed++
  }
  assert.equal(visit().resident, 0)
  assert.equal(built, 0)
  camera.rotation.y = Math.PI
  assert.deepEqual(visit(), { visible: 1, resident: 1, total: 1, high: 1, objects: 2 })
  camera.rotation.y = 0
  assert.equal(visit().resident, 1)
  camera.rotation.y = Math.PI
  visit()
  assert.equal(built, 1)
  camera.position.z = -3
  assert.equal(visit().high, 0)
  assert.equal(freed, 1)
  assert.equal(built, 2)
  camera.rotation.y = 0
  for (let i = 0; i < 66; i++) visit()
  assert.equal(visit().resident, 0)
  assert.equal(freed, 2)
  assert.equal(material, 1)
  assert.equal(released, 0)
  cells.dispose()
  assert.equal(released, 1)
})

test('Un reflet peut demander une région située au-dessus du cadrage', () => {
  const scene = new T.Scene(),
    camera = eye(),
    cells = sectors(0)
  let calls = 0
  cells.zone([-0.35, 3.8, -5.7], [0.35, 4, -5.1], 14, () => calls++)
  camera.lookAt(0, -4, -5.4)
  assert.equal(cells.visit(scene, camera, { reflections: false }, 1).visible, 0)
  assert.equal(cells.visit(scene, camera, {}, 0.55).visible, 0)
  assert.equal(cells.visit(scene, camera, {}, 1).visible, 1)
  assert.equal(calls, 1)
  cells.dispose()
  assert.equal(scene.children.length, 0)
})

test('Le décor de la nef garde des normales, des points d’accroche et des matrices finis à toutes les distances', () => {
  const camera = eye()
  const scene = new T.Scene()
  const chapel = darkHall([{ x: 0.11, y: 0.012, z: 0.03, r: 0.054, h: 0.33 }])
  camera.position.set(0, 1.52, 4.6)
  let detail = 0,
    coarse = 0
  for (const q of [0.55, 1, 1.25])
    for (const x of [0, 5.9, -6.5]) {
      camera.position.x = x
      camera.lookAt(x * 0.42, 2.1, -3.1)
      const stats = chapel.visit(scene, camera, {}, q)
      const assets = new Set()
      let triangles = 0
      scene.traverseVisible((node) => {
        const g = node.geometry
        if (!g) return
        const count = node.count ?? 1
        if (node.isInstancedMesh) assert.ok(node.instanceMatrix.array.every(Number.isFinite))
        triangles += ((g.index?.count ?? g.attributes.position.count) / 3) * count
        if (assets.has(g)) return
        assets.add(g)
        for (const key of ['position', 'normal']) assert.ok(g.attributes[key].array.every(Number.isFinite))
      })
      assert.ok(triangles > 4000 && triangles < 450000, triangles)
      if (x) assert.ok(stats.visible < stats.total)
      assert.ok(stats.objects >= 80 && stats.visible <= stats.total)
      if (!x && q === 0.55) coarse = triangles
      if (!x && q === 1.25) detail = triangles
      chapel.restore()
    }
  assert.ok(coarse < detail * 0.67)
  chapel.dispose()
  const g = runnels(true)
  assert.ok(g.boundingSphere.radius > 1.6)
  g.dispose()
})

test('Le décor sous-marin suit le cadrage de la chambre et reste derrière les trois plans de jeu', () => {
  const sea = darkReef()
  const scene = new T.Scene(),
    camera = eye()
  const backdrop = new T.Group()
  scene.add(backdrop)
  camera.position.set(0, -1.017, 10.631)
  camera.lookAt(0, 0, 0.118)
  let calls = 0
  for (const height of [0.55, 1]) {
    for (const z of [-0.819, 0]) {
      backdrop.position.z = z
      const plan = sea.visit(backdrop, camera, {}, height)
      assert.ok(plan.objects > 650)
      scene.updateMatrixWorld(true)
      scene.traverseVisible((node) => {
        if (!node.isMesh) return
        const material = node.material
        assert.ok(material.isMeshStandardMaterial)
        assert.ok(node.geometry.attributes.normal.array.every(Number.isFinite))
        const b = new T.Box3().setFromObject(node)
        assert.ok(Number.isFinite(b.min.x + b.max.z))
        if (b.max.x < -1.99 || b.min.x > 1.99) return
        assert.ok(b.max.z < 0.118, b.max.z)
        calls++
      })
      sea.restore()
      assert.equal(backdrop.children.length, 0)
    }
  }
  assert.ok(calls > 0)
  sea.dispose()
})
