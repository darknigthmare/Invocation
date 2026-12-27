import * as T from 'three'
import { glowMap, marble } from './hall-art.js'
import { atmospherics } from './hall-surface.js'
import { forge, gold, brass, ink, pi, sides } from './wing-metal.js'
import { board, centers } from './wing-board.js'
import { sanctuary } from './wing-world.js'
import { createWingModel } from './wing-models.js'

const ids = ['gate', 'store', 'dome', 'lab']

function keeper(tools) {
  const { shaft, put, band, gem } = tools
  const mantle = 0xe63351
  shaft(0, 0.263, 0, 0.261, 0.493, mantle, 0.151, 6, 14)
  shaft(0, 0.083, 0, 0.268, 0.041, gold, 0.262)
  shaft(0, 0.338, 0, 0.199, 0.051, brass, 0.191)
  shaft(0, 0.481, 0, 0.231, 0.137, mantle, 0.136, 6)
  put(new T.SphereGeometry(0.252, 18, 12).scale(1, 1.18, 1), 0, 0.697, -0.013, mantle, 6)
  shaft(0, 0.871, -0.032, 0.207, 0.307, mantle, 0.017, 6)
  put(new T.SphereGeometry(0.18, 16, 9).scale(1, 1.04, 0.46).rotateX(-0.56), 0, 0.698, 0.158, ink, 0)
  put(new T.TorusGeometry(0.181, 0.021, 5, 20).rotateX(-0.56), 0, 0.705, 0.177, gold)
  for (const s of sides) {
    gem(0.064 * s, 0.749, 0.222, 0.036, 0.067, 0xffdb94, 3)
    put(
      new T.CylinderGeometry(0.065, 0.098, 0.241, 8).rotateZ(-s * 0.713),
      s * 0.226,
      0.394,
      0.033,
      mantle,
      6,
    )
    gem(0.295 * s, 0.323, 0.061, 0.075, 0.088, brass)
  }
  shaft(-0.323, 0.46, 0.092, 0.019, 0.917, gold)
  gem(-0.323, 0.973, 0.092, 0.081, 0.148, 0xffdc89, 3)
  put(new T.TorusGeometry(0.132, 0.017, 5, 20), -0.323, 0.969, 0.092, gold)
  band(0, 0.025, 0, 0.351, 0.023, 0xffd989, 3, 28)
  const player = tools.finish()
  const shadow = new T.Mesh(
    new T.PlaneGeometry(1.33, 1.33),
    new T.MeshBasicMaterial({
      map: glowMap(true),
      transparent: true,
      opacity: 0.87,
      color: 0x160712,
      depthWrite: false,
    }),
  )
  shadow.rotation.x = -pi / 2
  player.add(shadow)
  gem(0, 0, 0, 0.123, 0.216, 0xffdd85, 3)
  put(new T.OctahedronGeometry(1).scale(0.062, 0.134, 0.059), 0, 0, 0.077, 0xda6319)
  const mark = tools.finish()
  player.add(mark)
  // A germinating jewel lights the hand while the seed is in transit.
  gem(0.355, 0.556, 0.188, 0.084, 0.162, 0xfc75ed, 3)
  for (const s of sides) {
    put(
      new T.OctahedronGeometry(1).scale(0.059, 0.133, 0.036).rotateZ(-s * 0.713),
      0.355 + 0.072 * s,
      0.506,
      0.214,
      0x41e49b,
      3,
    )
  }
  const sprout = tools.finish()
  player.add(sprout)
  tools.box(0.28, 0.39, 0.32, 0.49, 0.39, 0.44, 0x904321)
  for (const x of [0.13, 0.43]) tools.box(x, 0.39, 0.32, 0.04, 0.42, 0.46, gold)
  tools.box(0.28, 0.41, 0.55, 0.49, 0.04, 0.03, brass)
  gem(0.28, 0.41, 0.59, 0.056, 0.084, 0x72ffff, 3)
  const crate = tools.finish()
  player.add(crate)
  return { player, mark, sprout, crate }
}

export function createWingView() {
  const scene = new T.Scene()
  scene.background = new T.Color(0x04091c)
  const camera = new T.PerspectiveCamera(23, 1, 0.1, 220)
  function resize(aspect) {
    camera.aspect = aspect
    const a = T.MathUtils.degToRad(48.4)
    const slope = Math.tan((camera.fov * pi) / 360)
    const half = Math.max(7.37, 6.09 / aspect + 0.78)
    const distance = half / slope
    camera.position.set(0, Math.sin(a) * distance, Math.cos(a) * distance)
    // Keep the near plinth and the keeper above the action bar.
    const inset = aspect < 1 ? 0 : innerHeight < 550 ? 0.067 : 0.043
    camera.setViewOffset(aspect, 1, 0, inset, aspect, 1)
    camera.lookAt(0, 0, 0)
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld()
  }
  resize(1)
  let seed = 105632
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const root = new T.Group()
  scene.add(root)
  const time = { value: 0 }
  const uniforms = {
    time,
    stone: { value: marble(rand) },
    trim: { value: centers.map(() => new T.Color()) },
    filled: { value: new Float32Array(9) },
    vein: { value: -1 },
  }
  const tools = forge(uniforms)
  const air = atmospherics(root, glowMap(), rand, time, { value: 0 })
  const grid = board(root, tools, uniforms)
  sanctuary(root, tools, air.billboard, uniforms, rand)
  air.finish()
  root.add(new T.HemisphereLight(0xbde9ff, 0x6974bf, 1.35))
  const key = new T.DirectionalLight(0xffceac, 3.54)
  key.position.set(-4, 5, 4)
  const back = new T.DirectionalLight(0x66fffa, 4.2)
  back.position.set(2, 3, -4)
  root.add(key, back)
  const { player, mark, sprout, crate } = keeper(tools)
  root.add(player)
  const resting = crate.clone()
  resting.visible = false
  root.add(resting)
  const models = ids.map((id) => {
    const model = createWingModel(id)
    scene.add(model.group)
    return { id, model, from: new T.Vector3(), slot: null, progress: 1 }
  })

  let wing,
    at,
    step,
    passenger,
    progress = 1
  const landing = new T.Vector3(1.09, 0.042, 1.263)
  const dest = new T.Vector3()
  function sync(next, selected, targets = [], vein = -1, cargo = false, placed = null) {
    wing = next
    sprout.visible = wing.seed
    crate.visible = cargo
    resting.visible = !!placed
    if (placed) {
      const angle = (placed.turn * Math.PI) / 1800
      resting.rotation.y = angle
      resting.position.set(
        placed.x * 0.0004 - 0.28 * Math.cos(angle) - 0.32 * Math.sin(angle),
        0.037,
        placed.z * 0.0004 - 0.32 * Math.cos(angle) + 0.28 * Math.sin(angle),
      )
    }
    grid.sync(wing, selected, targets, vein)
    for (const entry of models) {
      const pos = next.rooms[entry.id]
      entry.model.group.visible = pos !== undefined
      if (pos === undefined) {
        entry.slot = null
        continue
      }
      if (entry.slot === pos) continue
      entry.from.copy(entry.model.group.position)
      entry.progress = entry.slot === null ? 1 : 0
      entry.slot = pos
      if (entry.progress === 1) entry.model.group.position.copy(centers[pos])
    }
    const here = next.rooms[next.at]
    if (here !== at) {
      dest.copy(centers[here]).add(landing)
      passenger = models.find((entry) => entry.id === wing.at && entry.progress < 1)
      if (at === undefined || passenger) {
        progress = 1
        player.position.copy(dest)
      } else {
        // Walk round the miniature before stepping onto a bridge. A
        // change of course starts at the keeper's actual visual position.
        const origin = centers[at],
          end = centers[here]
        const mid = origin.clone().lerp(end, 0.5)
        mid.y = 0.209
        const east = Math.sign(end.x - origin.x),
          south = Math.sign(end.z - origin.z)
        const offset = (point, x, z) => new T.Vector3(point.x + x, 0.141, point.z + z)
        const approach = (point, dir) =>
          east
            ? [offset(point, east * dir * 1.287, 1.411), offset(point, east * dir * 1.514, 0.614)]
            : [offset(point, 1.462, south * dir * 0.918), offset(point, 0.682, south * dir * 1.503)]
        step = new T.CatmullRomCurve3([
          player.position.clone(),
          ...approach(origin, 1),
          mid,
          ...approach(end, -1).reverse(),
          dest.clone(),
        ])
        progress = 0
      }
      at = here
    }
  }

  const plane = new T.Plane(new T.Vector3(0, 1, 0), 0)
  const hit = new T.Vector3()
  function pick(ndc, ray) {
    ray.setFromCamera(ndc, camera)
    if (!ray.ray.intersectPlane(plane, hit)) return null
    // Hit the roofs too, including spires extending beyond the far edge
    // of a square. A travelling room never steals the target underneath.
    let picked = null,
      distance = Infinity
    for (const entry of models) {
      if (entry.slot === null || entry.progress < 1) continue
      const group = entry.model.group
      group.updateWorldMatrix(true, true)
      group.traverseVisible((node) => {
        if (!node.isMesh) return
        const first = ray.intersectObject(node, false)[0]
        if (first && first.distance < distance) {
          distance = first.distance
          picked = entry.slot
        }
      })
    }
    if (picked !== null) return picked
    const x = Math.floor((hit.x + 6) / 4)
    const z = Math.floor((hit.z + 6) / 4)
    return x >= 0 && x < 3 && z >= 0 && z < 3 ? z * 3 + x : null
  }

  function update(t, dt, motion = true) {
    if (!wing) return
    time.value = motion ? t : 0
    grid.animate(time.value)
    for (const entry of models) {
      const { id, model, slot, from } = entry
      if (slot === null) continue
      entry.progress = motion ? Math.min(1, entry.progress + dt / 0.636) : 1
      const k = T.MathUtils.smoothstep(entry.progress, 0, 1)
      const arc = Math.sin(pi * k)
      const pos = model.group.position
      pos.lerpVectors(from, centers[slot], k)
      pos.y += (id === 'dome' ? 2.86 : 1.04) * arc
      const offset = arc * 0.951
      pos.x += (centers[slot].z - from.z) * offset * 0.25
      pos.z -= (centers[slot].x - from.x) * offset * 0.25
      model.update(time.value, motion, wing)
    }
    progress = motion ? Math.min(1, progress + dt / 1.065) : 1
    if (passenger && passenger.progress < 1) {
      player.position.copy(passenger.model.group.position).add(landing)
    } else if (progress < 1) {
      step.getPointAt(T.MathUtils.smoothstep(progress, 0, 1), player.position)
      player.position.y += Math.sin(pi * progress) * 0.146
    } else {
      player.position.copy(dest)
    }
    player.position.y += 0.038 + 0.037 * Math.sin(time.value * 2.18)
    player.rotation.y = -0.23 + 0.082 * Math.cos(time.value * 2.3)
    mark.position.y = 1.44 + 0.091 * Math.sin(time.value * 3.23)
    mark.rotation.y = time.value * 1.72
  }

  function dispose() {
    for (const { model } of models) model.dispose()
    root.removeFromParent()
    const assets = new Set()
    root.traverse((node) => {
      if (!node.material) return
      assets.add(node.geometry)
      assets.add(node.material)
      if (node.material.map) assets.add(node.material.map)
      for (const u of Object.values(node.material.uniforms ?? {})) if (u.value?.isTexture) assets.add(u.value)
    })
    for (const asset of assets) asset.dispose()
  }
  return { scene, camera, resize, sync, pick, update, dispose }
}
