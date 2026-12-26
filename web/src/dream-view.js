import * as T from 'three'
import { dreamRoom } from './dream-room.js'
import { looms } from './dream-looms.js'
import { createCreature } from './creatures.js'

const { sin, cos, PI } = Math
const { damp, lerp, smoothstep, clamp } = T.MathUtils

// Golden scales peel off the opening pod and settle around the wings.
function scales(scene) {
  const mat = new T.MeshBasicMaterial({
    color: 0xffe6a3,
    transparent: true,
    side: T.DoubleSide,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  const dust = new T.InstancedMesh(new T.PlaneGeometry(0.035, 0.068), mat, 186)
  dust.frustumCulled = false
  scene.add(dust)
  const flake = new T.Object3D()
  return (x, t) => {
    dust.visible = t < 1
    if (!dust.visible) return
    mat.opacity = 1 - t * t
    for (let i = 0; i < dust.count; i++) {
      const a = 2.399 * i + 1.6 * t,
        r = 0.22 + ((i % 17) + 6) * t * 0.11
      flake.position.set(x + r * cos(a), 1.69 + r * sin(a) + t * (0.9 - 1.6 * t), 0.55 + r * sin(i * 1.1))
      flake.rotation.set(i - t * 8, a + 7 * t, i * 7 + t * 11)
      flake.scale.setScalar(0.32 + (i % 6) * 0.17)
      flake.updateMatrix()
      dust.setMatrixAt(i, flake.matrix)
    }
    dust.instanceMatrix.needsUpdate = true
  }
}

export function createDream() {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(36, 1, 0.055, 96)
  const room = dreamRoom(),
    instrument = looms()
  const key = new T.DirectionalLight(0xffedcd, 2.3)
  key.position.set(-2.2, 4.6, 4)
  const rim = new T.DirectionalLight(0x9bdcff, 3.2)
  rim.position.set(1.7, 3, -4)
  const pulse = new T.PointLight(0xffbc72, 0, 4)
  scene.add(room, instrument.root, new T.HemisphereLight(0xebffff, 0x927c97, 1.65), key, rim, pulse)
  const burst = scales(scene)
  const axis = new T.Vector3()
  let world,
    routes,
    draft,
    mode,
    actors = [],
    stamp = '',
    yaw = 0,
    pitch = 0,
    partial = 0,
    opening = 1,
    zoom = 0,
    origin = 0
  function clear() {
    for (const a of actors) a.dispose()
    actors = []
  }
  function sync(nextWorld, table, selection, subjects, nextMode) {
    const born =
      subjects.length === 1 &&
      !actors.length &&
      world?.nests[selection.index]?.step === 3 &&
      !nextWorld.nests[selection.index]
    world = nextWorld
    routes = table
    draft = selection
    mode = nextMode
    const next = JSON.stringify(subjects.map((e) => [e.genome.seed, e.anatomy]))
    if (next !== stamp) {
      clear()
      stamp = next
      yaw = pitch = zoom = 0
      actors = subjects.map((e) => {
        const a = createCreature(
          e.genome.rig,
          Number(BigInt(e.genome.seed) % 4294967296n),
          e.anatomy,
          e.genome.family,
        )
        a.size = e.anatomy.scale_percent / 100
        scene.add(a.group)
        return a
      })
      opening = born ? 0 : 1
      origin = (selection.index - 1) * 1.72
    }
    partial = 0
  }
  function gesture(kind, x = 0, y = 0) {
    if (kind === 'dial') partial = x
    if (kind === 'pan') {
      yaw += x
      pitch = clamp(pitch + y, -0.76, 0.7)
    }
    if (kind === 'reset') yaw = pitch = 0
  }
  function update(time, delta, motion) {
    const dt = motion ? delta : 0,
      t = motion ? time : 0
    const flight = actors.length > 1,
      close = Number(mode === 'portrait')
    zoom = motion ? damp(zoom, close, 6, dt) : close
    opening = motion ? Math.min(1, opening + 0.63 * dt) : 1
    const emerge = smoothstep(opening, 0, 0.79)
    const startX = origin * (1 - emerge)
    burst(startX, opening)
    pulse.position.set(startX, 1.73, 0.65)
    pulse.intensity = opening < 1 ? sin(PI * opening) * 5 : 0
    room.userData.update(t, !motion)
    instrument.root.visible = !actors.length || opening < 0.6
    if (instrument.root.visible) {
      instrument.root.position.z = actors.length ? -1.35 * smoothstep(opening, 0, 0.24) : 0
      instrument.root.position.y = actors.length ? -4 * smoothstep(opening, 0.05, 0.6) : 0
      instrument.update(world, routes, draft, t, dt, motion, partial)
    }
    for (const [i, actor] of actors.entries()) {
      const { group, size } = actor
      const a = (i * 2 * PI) / actors.length
      const x = flight
        ? (actors.length === 2 ? (i ? 1.32 : -1.32) : 1.81 * sin(a)) + 0.16 * cos(0.73 * t + i)
        : startX
      const y = flight
        ? 1.58 + (actors.length === 2 ? (i ? 0.37 : -0.37) : 0.99 * cos(a)) + 0.16 * sin(0.96 * t + i * 2)
        : 1.65
      const z = flight ? 0.37 * sin(a + 0.7 * t) : 0
      const scale = (flight ? 0.61 / size : 1) * (0.08 + 0.92 * emerge)
      group.scale.setScalar(scale)
      group.rotation.set(
        pitch + 0.06 * sin(0.61 * t + i),
        yaw + (flight ? -0.26 * x + 0.14 * sin(t + i) : 0.16 * sin(0.56 * t)),
        flight ? 0.18 * cos(0.69 * t + i) : 0,
        'YXZ',
      )
      axis.set(0, 1.7 * size, 0).applyQuaternion(group.quaternion)
      group.position.set(x, y, z).addScaledVector(axis, -scale)
      actor.attention(0, 0, 'watch', 0.5)
      actor.update(t + i * 1.13, dt, flight ? 'exploring' : 'idle')
    }
    const size = actors[0]?.size || 1
    const focus = actors.length === 1 ? emerge : 0
    const range = lerp(8, lerp(5.65, 3.08, zoom) * size, focus)
    const width = lerp(6.7, lerp(4.4, 1.85, zoom) * size, focus)
    const height = lerp(4.65, lerp(4, 1.59, zoom) * size, focus)
    const vertical = Math.max(height, width / camera.aspect)
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan(vertical / (2 * range)))
    const target = 1.66 + 0.16 * zoom
    camera.position.set(0, lerp(2.4, target + 0.31 * size, focus), range)
    camera.lookAt(0, target, 0)
    camera.updateProjectionMatrix()
  }
  return {
    scene,
    camera,
    update,
    sync,
    gesture,
    resize(aspect) {
      camera.aspect = aspect
      camera.updateProjectionMatrix()
    },
    dispose() {
      clear()
      room.userData.dispose()
      const assets = new Set()
      scene.traverse((n) => {
        if (n.isInstancedMesh) n.dispose()
        if (n.geometry) assets.add(n.geometry)
        if (n.material) assets.add(n.material)
      })
      for (const a of assets) a.dispose()
    },
  }
}
