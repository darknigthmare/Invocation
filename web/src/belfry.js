import * as T from 'three'
import { createCreature } from './creatures.js'
import { carved } from './engraving.js'
import { studioMap } from './portrait-light.js'
import { portraitBounds } from './portrait-stage.js'
import { glowMap } from './hall-art.js'
import { eclipse, marbleStage, spandrels } from './belfry-vault.js'
import { arcs } from './belfry-vfx.js'
import { lightRig } from './belfry-detail.js'
import { bronze, mouths } from './belfry-bronze.js'

const { sin, PI } = Math
function lighting(scene) {
  const high = new T.HemisphereLight(0xffeddf, 0xe49eaa, 0.92)
  const key = new T.DirectionalLight(0xffe6cb, 2.95)
  key.position.set(-3.9, 6.45, 3.8)
  key.target.position.set(0.03, 1.08, -0.41)
  key.castShadow = true
  key.shadow.mapSize.set(1536, 1536)
  key.shadow.normalBias = 0.009
  key.shadow.bias = -0.00015
  Object.assign(key.shadow.camera, { left: -5.5, right: 5.5, top: 5.5, bottom: -5.5, near: 0.21, far: 16 })
  key.shadow.camera.updateProjectionMatrix()
  const rim = new T.DirectionalLight(0x71d2ff, 3.88)
  rim.position.set(1.48, 1.893, -4.75)
  const veil = new T.PointLight(0xff8c39, 17.4, 6.2)
  veil.position.set(-1.3, 1.1, -0.616)
  const side = new T.PointLight(0x71c8ff, 7.63, 5.25)
  side.position.set(2.865, 2.23, 1.4)
  scene.add(key, key.target, rim, side, veil, high)
  scene.environment = studioMap()
  scene.environmentIntensity = 0.85
  scene.background = new T.Color(0x081427)
  scene.fog = new T.FogExp2(0x1d3858, 0.042)
  return { key, veil }
}

function fit(camera, width, height, rect) {
  const { x, y, width: w, height: h } = rect
  const dist = 8.24
  const scale = Math.min(w / 7.44, h / 5.86)
  camera.position.set(0, 2.207, dist)
  camera.lookAt(0, 2.244, 0)
  camera.fov = (Math.atan(height / (2 * dist * Math.max(scale, 0.01))) * 360) / PI
  camera.setViewOffset(width, height, (width - w) / 2 - x, (height - h) / 2 - y, width, height)
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}

export function belfry(_, wake, mask = glowMap) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(42, 1, 0.05, 110)
  const picture = camera.clone()
  const glow = mask()
  let seed = 87326
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const time = { value: 0 }
  const mats = {
    brass: carved('brass', 631),
    stone: carved('basalt', 155),
    gilt: new T.MeshStandardMaterial({ color: 0xffd686, roughness: 0.245, metalness: 0.82 }),
    dark: new T.MeshStandardMaterial({ color: 0x101931, roughness: 0.32, metalness: 0.46 }),
  }
  const lights = lighting(scene)
  eclipse(scene, time)
  const fixtures = new T.Group()
  scene.add(fixtures)
  marbleStage(fixtures, mats.stone, mats.brass, mats.gilt)
  spandrels(fixtures, mats, rand, time, glow)
  const contact = mask(true)
  const baseShadow = new T.Mesh(
    new T.PlaneGeometry(3, 2.05),
    new T.MeshBasicMaterial({
      map: contact,
      transparent: true,
      color: 0x020205,
      opacity: 0.64,
      depthWrite: false,
    }),
  )
  baseShadow.rotation.x = -PI / 2
  baseShadow.position.set(0, 0.103, 0.25)
  scene.add(baseShadow)
  const bells = mouths.map((_, i) => bronze(i, fixtures, mats, glow))
  const detail = lightRig(fixtures)
  const voice = arcs(scene, rand)
  const group = new T.Group()
  group.name = 'Interprète'
  scene.add(group)
  let actor,
    stamp,
    score,
    aim = 1,
    beat,
    elapsed = 3
  const accent = new T.Color()
  function place(entity, run, school, target, move = null) {
    const { genome: g, anatomy } = entity
    const next = JSON.stringify([g.family, g.seed, anatomy])
    if (next !== stamp) {
      stamp = next
      actor?.dispose()
      group.scale.setScalar(1)
      group.position.set(0, 0, 0)
      group.rotation.y = 0
      actor = createCreature(g.rig, Number(BigInt(g.seed) % 4294967296n), anatomy, g.family)
      group.add(actor.group)
      actor.group.traverse((o) => {
        if (o.isMesh && o.material.isMeshStandardMaterial) o.castShadow = o.receiveShadow = true
      })
      actor.update(0.47, 0.18, 'idle')
      group.updateMatrixWorld(true)
      const bounds = portraitBounds(actor.group)
      const extent = bounds.getSize(new T.Vector3())
      const centre = bounds.getCenter(new T.Vector3())
      let scale = Math.min(2.162 / extent.y, 3.86 / extent.x, 2.83 / extent.z)
      // The hind feet of the eight-legged rigs sit outside the shell's
      // bounds. Centre their turning axis on the disc and fit the actual
      // arc of the pads, leaving clearance for a step toward the audience.
      const spider = g.rig === 'arachnid'
      if (spider) {
        const pad = new T.Vector3()
        actor.group.traverse((node) => {
          if (node.isSkinnedMesh && node.name === 'Stilt') {
            node.skeleton.bones[2].getWorldPosition(pad)
            scale = Math.min(scale, 1.52 / (Math.hypot(pad.x, pad.z) + 0.25))
          }
        })
      }
      group.scale.setScalar(scale)
      // Feet and the bottom of the hover cycle are authored relative to
      // the ground. A frame taken at the top of a bob must not move this origin.
      // Leave space for the downward stroke, including the two trailing
      // sails of four-winged forms. Their rest bounds omit the lower arc.
      const wings = ['serpentine', 'flying'].includes(g.rig)
      const airborne =
        wings ||
        g.rig === 'amorphous' ||
        g.rig === 'floating' ||
        (g.rig === 'articulated_object' && !anatomy.legs)
      const floor = g.rig === 'articulated_object' || g.rig === 'flying' ? 0.421 : 0.323
      // An idle specimen can be near the top of its 13.8 cm vertical
      // cycle when measured. Reserve that stroke after fitting its size.
      const lift = g.rig === 'amorphous' ? Math.max(0.407, 0.282 + 0.138 * scale) : floor
      group.position.set(
        spider ? 0 : -scale * centre.x,
        airborne ? lift - scale * bounds.min.y : 0.103,
        spider ? 0.25 : (wings ? 0.72 : 0.37) - scale * centre.z,
      )
    }
    if (run.key !== score?.key || !run.moves.length) elapsed = 3
    aim = target
    score = run
    accent.set(school.color)
    if (move !== null) {
      elapsed = 0
      voice.start(move, run, school)
      beat = { move, hit: run.waves[run.moves.length - 1][0] }
    }
    wake()
  }
  function update(t, q, dt) {
    if (!score) return
    time.value = t
    elapsed = dt ? Math.min(elapsed + dt, 3) : 3
    const u = elapsed
    const active = u < 1.26 && beat
    const r = active ? beat.move % 3 : aim
    const pulse = active ? Math.max(0, 1.0 - u * 0.765) * sin(Math.min(1, u * 0.88) * PI) : 0
    const n = score.moves.length
    const danger = score.waves[n]?.[0]
    for (const [i, b] of bells.entries()) {
      const struck = active && u >= 0.57 && i === beat.hit
      const prior = active && u < 0.36 ? score.previous : score
      b.set(prior.lights[i], prior.wards[i], i === aim, danger === i, accent)
      const power = active ? (struck ? 0.85 : r === i ? 1.13 : 0) : 0
      b.swing(struck ? u - 0.57 : u, power, i)
    }
    group.rotation.y = 0.36 * (r - 1) + 0.09 * sin(t * 0.614)
    actor.attention(0.63 * (r - 1), r === 1 ? -0.3 : 0.04, active ? 'accept' : 'watch', 0.82)
    actor.resonance.value = (score.won ? 0.22 : 0.048) + pulse * 0.376
    actor.update(t + 0.47, dt, score.won ? 'friendly' : active ? 'playing' : 'idle')
    voice.update(actor, elapsed, q)
    lights.veil.intensity = 16.48 + 0.85 * sin(t * 4.3) + pulse * 14
  }
  function resize(rect, width = innerWidth, height = innerHeight) {
    fit(camera, width, height, rect)
    fit(picture, width, height, { x: 0, y: 0, width, height })
    wake()
  }
  function project(i) {
    const p = new T.Vector3(...mouths[i]).project(camera)
    return [((p.x + 1) * innerWidth) / 2, ((1 - p.y) * innerHeight) / 2]
  }
  return {
    scene,
    camera,
    picture,
    place,
    update,
    resize,
    project,
    title: 'Carillon',
    dispose() {
      voice.dispose()
      detail.dispose()
      lights.key.shadow.dispose()
      actor?.dispose()
      const items = new Set([scene.environment, glow, contact])
      scene.traverse((n) => {
        if (n.isInstancedMesh) n.dispose()
        if (n.geometry && !n.isSprite) items.add(n.geometry)
        if (n.material) items.add(n.material)
      })
      for (const item of items) item.dispose()
      scene.clear()
    },
  }
}
