import * as T from 'three'
import { attachmentPosition } from './sockets.js'
import { createCreature } from './creatures.js'
import { orbitDistance, orbitProfile } from './portrait-framing.js'
import { portraitLight } from './portrait-light.js'

export const expressions = [
  { label: 'Au repos', name: 'idle', mood: 'watch', sound: 'greet' },
  { label: 'Accueil', name: 'friendly', mood: 'accept', sound: 'greet' },
  { label: 'Jeu', name: 'playing', mood: 'accept', sound: 'play' },
  { label: 'Vigilance', name: 'agitated', mood: 'refuse', sound: 'alert' },
  { label: 'Sommeil', name: 'sleeping', mood: 'watch', sound: 'rest' },
]

// Fit the mesh, excluding the shadow planes, glow sprites and loose props.
// A stable framing prevents a blink or breath from pumping the camera.
export function portraitBounds(group) {
  const p = new T.Vector3()
  const bounds = new T.Box3(),
    box = new T.Box3()
  group.updateWorldMatrix(true, true)
  group.traverseVisible((node) => {
    if (!node.isMesh || !node.material.depthWrite || node.name === 'Ground contact') return
    if (node.userData.articulatedCluster) {
      // Long chains can curl far from the bind pose. Sample once when
      // framing the portrait, without fixing a stale box on the moving rig.
      for (let j = 0; j < node.geometry.attributes.position.count; j++) {
        node.getVertexPosition(j, p).applyMatrix4(node.matrixWorld)
        bounds.expandByPoint(p)
      }
      return
    }
    const geometry = node.isInstancedMesh ? node : node.geometry
    if (!geometry.boundingBox) geometry.computeBoundingBox()
    bounds.union(box.copy(geometry.boundingBox).applyMatrix4(node.matrixWorld))
  })
  return bounds
}

export function portraitStage(rich = true) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(32, 1, 0.04, 90)
  const lighting = portraitLight(scene, rich)
  let actor,
    extent,
    centre,
    profile,
    size = 1
  const gaze = new T.Vector3(),
    target = new T.Vector3()
  const direction = new T.Vector3(),
    lamp = new T.Vector3()
  const subject = new T.Group()
  scene.add(subject)
  function set(entity) {
    actor?.dispose()
    const { genome, anatomy } = entity
    actor = createCreature(genome.rig, Number(BigInt(genome.seed) % 4294967296n), anatomy, genome.family)
    subject.rotation.y = 0
    subject.add(actor.group)
    actor.group.traverse((o) => {
      if (o.isMesh && o.material.isMeshStandardMaterial) {
        o.castShadow = true
        o.receiveShadow = true
      }
    })
    actor.update(0.42, 0.2, 'idle')
    size = (anatomy.scale_percent ?? 100) / 100
    const frame = portraitBounds(actor.group)
    extent = frame.getSize(new T.Vector3())
    centre = frame.getCenter(new T.Vector3())
    profile = orbitProfile(actor.group, frame)
    return actor
  }
  function pose({
    time,
    dt,
    mood = 0,
    yaw = 0,
    zoom = 0,
    tilt = 0,
    look = [0, 0],
    angle = 0,
    w,
    h,
    quality = 1,
    full = true,
    focus = null,
    travel = 1,
    gauge = null,
  }) {
    const active = expressions[mood]
    const strength = mood === 4 ? 0 : mood === 0 ? 0.34 : 0.95
    actor.attention(look[0], look[1], active.mood, strength)
    actor.update(time, dt, active.name)
    subject.rotation.y = yaw
    subject.updateMatrixWorld(true)
    lighting.setup(angle)
    lighting.update(time, h)
    const aspect = w / h
    camera.aspect = aspect
    const f = Math.tan((camera.fov * Math.PI) / 360)
    const aim = gauge?.aim ?? centre.y * 0.992,
      elevation = gauge ? 0 : 0.067 + tilt
    const distance = gauge?.distance ?? orbitDistance(profile, aim, f, aspect, elevation) * travel
    // Follow the true eye cluster on the close-up, even when the head bows.
    if (focus) attachmentPosition(focus, gaze)
    else actor.portraitFocus(gaze)
    const weight = gauge ? 0 : 1 - (1 - zoom) ** 2
    target.set(0, aim, 0).lerp(gaze, weight)
    const close = ((1.03 * size) / Math.min(aspect, 1)) * travel
    const span = gauge?.span ?? T.MathUtils.lerp(distance * f * 2, close, zoom)
    direction.set(0, Math.sin(elevation), Math.cos(elevation))
    camera.position.copy(target).addScaledVector(direction, distance)
    camera.lookAt(target)
    camera.zoom = (distance * f * 2) / span
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld(true)
    actor.reflectLamp(
      lamp.copy(lighting.highlight).transformDirection(camera.matrixWorldInverse),
      lighting.tint,
    )
    return actor.detail(camera, quality, full)
  }
  return {
    camera,
    scene,
    field: lighting.field,
    set,
    pose,
    get actor() {
      return actor
    },
    get extent() {
      return extent
    },
    dispose() {
      actor?.dispose()
      lighting.dispose()
      subject.removeFromParent()
    },
  }
}
