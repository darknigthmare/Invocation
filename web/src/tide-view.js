import * as T from 'three'
import { createCreature } from './creatures.js'
import { tideInstrument } from './tide-instrument.js'
import { tideRoom } from './tide-room.js'
import { wheelSpray } from './spray.js'

const { sin, cos } = Math
const tau = 2 * Math.PI
const { lerp, clamp, smoothstep } = T.MathUtils

// A short stream of bubbles leaves the wheel as it gives way to the animal.
// The bubbles are in scene space so swimming behind them occludes the model.
function current(scene) {
  const mat = new T.MeshBasicMaterial({
    color: 0x9defff,
    transparent: true,
    opacity: 0.8,
    depthWrite: false,
    blending: T.AdditiveBlending,
  })
  const cloud = new T.InstancedMesh(new T.IcosahedronGeometry(0.025, 0), mat, 174)
  cloud.frustumCulled = false
  scene.add(cloud)
  const dot = new T.Object3D()
  return (value) => {
    cloud.visible = value > 0 && value < 1
    if (!cloud.visible) return
    mat.opacity = (1 - value) * 0.95
    for (let i = 0; i < cloud.count; i++) {
      const a = 2.4 * i + value * 4
      const radius = 0.5 + (i % 13) * 0.05 + value * (1.9 + cos(i))
      dot.position.set(radius * cos(a), 1.65 + radius * sin(a) + value * 0.8, 1.1 + sin(i) * value * 2)
      dot.scale.setScalar(0.28 + (i % 7) * 0.15)
      dot.updateMatrix()
      cloud.setMatrixAt(i, dot.matrix)
    }
    cloud.instanceMatrix.needsUpdate = true
  }
}

export function createTide() {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(36, 1, 0.055, 96)
  const room = tideRoom()
  const instrument = tideInstrument()
  const spray = wheelSpray(instrument.root)
  scene.add(room, instrument.root, new T.HemisphereLight(0xebffff, 0x927c97, 1.68))
  const key = new T.DirectionalLight(0xffebcf, 2.38)
  key.position.set(-2.2, 4.6, 4)
  const rim = new T.DirectionalLight(0x54f4ff, 3.8)
  rim.position.set(1.7, 3, -4)
  const pearl = new T.PointLight(0x94ffff, 0, 4)
  pearl.position.set(0, 1.75, 1.2)
  scene.add(key, rim, pearl)
  const burst = current(scene)
  const axis = new T.Vector3()
  let active,
    mode = 'single',
    actors = [],
    stamp = '',
    angle = 0,
    partial = 0,
    yaw = 0,
    pitch = 0,
    flash = 1,
    zoom = 0
  function clear() {
    for (const actor of actors) actor.dispose()
    actors = []
  }
  function sync(a, subjects, nextMode) {
    const appearing = active?.stage === 'trace' && a.stage === 'arrived'
    // Loading or replacing a recipe isn't a physical turn of the wheel.
    if (a !== active || a.stage !== 'blend') {
      angle = a.turns * tau
      spray.clear()
    }
    active = a
    mode = nextMode
    const next = JSON.stringify(subjects.map((e) => [e.genome.seed, e.anatomy]))
    if (next !== stamp) {
      clear()
      stamp = next
      yaw = pitch = 0
      actors = subjects.map((e) => {
        const actor = createCreature(
          e.genome.rig,
          Number(BigInt(e.genome.seed) % 4294967296n),
          e.anatomy,
          e.genome.family,
        )
        actor.size = e.anatomy.scale_percent / 100
        scene.add(actor.group)
        return actor
      })
      flash = appearing ? 0 : 1
    }
    instrument.root.visible = !actors.length
    partial = 0
  }
  function gesture(kind, x = 0, y = 0) {
    if (kind === 'dial') partial = x
    if (kind === 'pan') {
      yaw += x
      pitch = clamp(pitch + y, -0.62, 0.83)
    }
    if (kind === 'reset') yaw = pitch = 0
  }
  function update(time, delta, motion) {
    const t = motion ? time : 0,
      dt = motion ? delta : 0
    const double = actors.length > 1,
      close = mode === 'portrait' && actors.length
    const lift = actors.length ? 1 : 0
    zoom = motion ? T.MathUtils.damp(zoom, Number(close), 5.5, delta) : Number(close)
    flash = motion ? Math.min(1, flash + dt * 0.71) : 1
    const appear = smoothstep(flash, 0, 0.8)
    burst(flash)
    pearl.intensity = flash < 1 ? sin(flash * Math.PI) * 4 : 0
    room.userData.update(t, !motion)
    if (!actors.length) {
      const target = (active.turns + partial) * tau
      const previous = angle
      angle = motion && !partial ? T.MathUtils.damp(angle, target, 7, dt) : target
      if (motion && active.stage === 'blend') spray.update(previous, angle, dt, active.ichor)
      else spray.clear()
      instrument.update(active, t, angle)
    }
    for (const [i, actor] of actors.entries()) {
      const { group, size } = actor
      const orbit = t * 0.34 + (i * tau) / actors.length + (actors.length === 3 ? Math.PI / 2 : 0)
      const span = double ? 1.66 : 0
      const x = double ? span * cos(orbit) : 0
      const z = double ? 0.46 * sin(orbit) : 0
      const y = double ? 1.58 + 0.81 * sin(orbit) : 1.66
      const scale = (double ? 0.49 : 1) * (0.13 + 0.87 * appear)
      group.visible = scale > 0.01
      group.scale.setScalar(scale)
      // Rotate about the body centre, not the origin below the disc.
      const lean = pitch + 0.09 * sin(0.61 * t + i)
      group.rotation.set(
        lean,
        yaw + (double ? -0.55 * sin(orbit) : 0.21 * sin(0.55 * t)),
        double ? -0.23 * cos(orbit) : 0,
        'YXZ',
      )
      axis.set(0, size * 1.63 + 0.1, 0).applyQuaternion(group.quaternion)
      group.position.set(x, y, z).addScaledVector(axis, -scale)
      actor.attention(0, 0, 'watch', 0.58)
      actor.update(t + i * 1.27, dt, double ? 'exploring' : 'idle')
    }
    const size = actors[0]?.size || 1
    const range = double ? 7.2 : lerp(7, lerp(5.78, 3.33, zoom) * size, lift)
    const width = double ? 6.26 : actors.length ? lerp(4.5, 2.02, zoom) * size : 4.7
    const height = double ? 4.6 : actors.length ? lerp(3.55, 1.78, zoom) * size : 4.55
    const y = lerp(2.4, 1.66 + size * lerp(1.03, 0.54, zoom), lift)
    const vertical = Math.max(height, width / camera.aspect)
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan(vertical / (2 * range)))
    camera.position.set(0, y, range)
    camera.lookAt(0, 1.66, 0)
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
