import * as T from 'three'
import { createCreature } from './creatures.js'
import { createCharm } from './talismans.js'
import { whisperRoom } from './whisper-room.js'
import { charms } from './concord.js'

const { clamp, lerp } = T.MathUtils

export function createWhisperView() {
  const scene = new T.Scene()
  scene.background = new T.Color(0x101329)
  const camera = new T.PerspectiveCamera(36, 1, 0.04, 55)
  camera.position.set(0, 1.73, 6)
  camera.lookAt(0, 1.22, 0)
  camera.updateMatrixWorld()
  const room = whisperRoom()
  const key = new T.DirectionalLight(0xffddb4, 2.45)
  key.position.set(-3, 4, 4)
  const rim = new T.DirectionalLight(0x87ceff, 3)
  rim.position.set(2, 3, -4)
  const candle = new T.PointLight(0xffaa62, 2, 5)
  candle.position.set(1.42, 1.6, 1.45)
  scene.add(room, camera, key, rim, candle, new T.HemisphereLight(0xcfe8ff, 0x77566a, 1.35))
  const gifts = charms.map((id, i) => {
    const { seal, base, tint } = createCharm(i)
    scene.add(seal, base)
    return { seal, base, id, tint, rest: new T.Vector3() }
  })
  const halo = new T.Mesh(
    new T.RingGeometry(0.5, 0.516, 64),
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.7,
      color: 0xffe6be,
      depthWrite: false,
      toneMapped: false,
    }),
  )
  const spark = new T.PointLight(0xffeda0, 0, 3)
  const sparks = new T.InstancedMesh(
    new T.OctahedronGeometry(0.012),
    new T.MeshBasicMaterial({
      color: 0xfbca86,
      toneMapped: false,
      blending: T.AdditiveBlending,
      transparent: true,
      depthWrite: false,
    }),
    48,
  )
  sparks.frustumCulled = false
  const transform = new T.Object3D()
  scene.add(halo, spark, sparks)
  halo.position.set(0, 1.32, 1.42)
  let resident,
    actor,
    identity,
    held,
    response,
    responding,
    scale,
    portrait = false
  const gaze = new T.Vector2()
  const pointer = new T.Vector3(),
    plane = new T.Plane(new T.Vector3(0, 0, 1), -1.6)
  const target = new T.Vector3(0, 1.32, 1.6)

  function resize(aspect) {
    camera.aspect = aspect
    const rig = resident?.genome.rig
    const height = {
      biped: 1.75,
      quadruped: 1.43,
      floating: 1.91,
      flying: 1.63,
      arachnid: 1.21,
      serpentine: 1.78,
      amorphous: 1.5,
      articulated_object: 1.35,
    }[rig]
    const aperture = portrait ? (rig === 'quadruped' ? 0.188 : 0.138) : Math.tan(Math.PI / 10)
    camera.position.set(0, portrait ? height + 0.14 : 1.73, portrait ? 5 : 6)
    camera.lookAt(0, portrait ? height : 1.22, 0)
    camera.updateMatrixWorld()
    camera.fov = T.MathUtils.radToDeg(2 * Math.atan(aperture / Math.min(1, aspect)))
    camera.updateProjectionMatrix()
    scale = Math.min(1, 0.84 * Math.max(1, aspect))
    gifts.forEach(({ base, seal, rest }, i) => {
      const x = (i - 1) * Math.min(1.16, 0.89 * Math.max(1, aspect))
      base.visible = seal.visible = !portrait
      base.position.set(x, 0, 1.6)
      base.scale.setScalar(scale)
      rest.set(x, 0.632 * scale, 1.6)
      seal.position.copy(rest)
      seal.scale.setScalar(scale)
    })
  }
  function cancel() {
    held = null
  }
  function frameFace(value) {
    portrait = value && !!resident
    cancel()
    responding = null
    gaze.set(0, 0)
    if (actor) {
      actor.attention(0, 0, 'watch', 0)
      actor.update(0, 1, 'idle')
    }
    resize(camera.aspect)
  }
  function sync(uid, e) {
    const id = e ? JSON.stringify([uid, e.anatomy, e.echo_of]) : ''
    resident = e
    if (identity === id) return
    identity = id
    cancel()
    responding = null
    actor?.dispose()
    actor = null
    if (!e) return frameFace(false)
    const { genome, anatomy } = e
    actor = createCreature(genome.rig, Number(BigInt(genome.seed) % 4294967296n), anatomy, genome.family)
    if (e.echo_of) actor.resonance.value = 0.29
    // Keep an anatomical study framed across all adult body scales. The
    // comparative studio continues to use the real height of each resident.
    const factor = {
      biped: 1.04,
      quadruped: 1.1,
      floating: 1.04,
      flying: 0.87,
      arachnid: 1.12,
      serpentine: 1,
      amorphous: 1.16,
      articulated_object: 1.06,
    }[genome.rig]
    actor.group.scale.setScalar(factor / clamp((anatomy.scale_percent ?? 100) / 100, 0.75, 1.5))
    scene.add(actor.group)
    if (portrait) frameFace(true)
  }
  function locate(ndc, ray) {
    ray.setFromCamera(ndc, camera)
    ray.ray.intersectPlane(plane, pointer)
  }
  function pick(ndc, ray) {
    if (portrait || !resident?.bond.request) return
    locate(ndc, ray)
    return gifts.find((gift) => gift.rest.distanceTo(pointer) < 0.43 * scale)
  }
  function grab(ndc, ray) {
    if (portrait) {
      gaze.copy(ndc)
      return true
    }
    held = pick(ndc, ray)
    if (held) responding = null
    return !!held
  }
  const inReach = () => Math.hypot(pointer.x, pointer.y - target.y) < 0.55
  function drag(ndc, ray) {
    if (portrait) return gaze.copy(ndc)
    if (!held) return
    locate(ndc, ray)
    pointer.y = clamp(pointer.y, 0.34, 2.72)
    pointer.x = clamp(pointer.x, -1.74, 1.74)
  }
  function release(ndc, ray, tap) {
    if (!held) return
    locate(ndc, ray)
    const result = inReach() || (tap && held.rest.distanceTo(pointer) < 0.43 * scale) ? held.id : null
    cancel()
    return result
  }
  function respond(id, result) {
    cancel()
    responding = gifts.find((gift) => gift.id === id)
    response = { age: 0, mood: result === 'wrong' ? 'refuse' : 'accept', bright: result === 'bonded' }
  }
  const scratch = new T.Vector3()
  function update(time, delta, motion) {
    const t = motion ? time : 0
    const dt = motion ? delta : 0
    room.userData.update(t, !motion)
    if (responding) {
      response.age += dt
      if (!motion || response.age > 1.65) responding = null
    }
    const u = responding ? response.age / 1.65 : 0
    const depth = Math.sin(Math.PI * u)
    const active = held || responding
    const aim = held ? pointer : target
    if (actor) {
      const strength = held ? 1 : depth
      if (portrait) actor.attention(gaze.x, gaze.y, 'watch', 1)
      else actor.attention(aim.x / 1.8, (aim.y - 1.42) / 1.44, responding ? response.mood : 'watch', strength)
      // Reduced motion still lets a photographer direct a single pose.
      actor.update(
        t,
        motion ? dt : portrait ? 1 : 0,
        portrait ? 'idle' : resident.escaped ? 'escaped' : resident.behavior,
      )
    }
    halo.visible = !!held
    if (held) {
      halo.material.color.set(inReach() ? 0x67ffdc : 0xffe4be)
      halo.material.opacity = inReach() ? 1 : 0.53
    }
    for (const gift of gifts) {
      const { seal, rest } = gift
      scratch.copy(rest)
      scratch.y += 0.033 * Math.sin(t * 1.72 + rest.x * 2)
      if (held === gift) {
        scratch.copy(pointer)
      } else if (responding === gift) {
        scratch.lerp(target, Math.min(1, depth * 1.4))
        scratch.z -= 0.35 * depth
        scratch.y += 0.14 * depth
        scratch.x += (response.mood === 'refuse' ? 0.16 * Math.sin(u * 29) : 0) * depth
      }
      seal.position.lerp(scratch, motion ? 1 - Math.exp(-dt * (held ? 46 : 14)) : 1)
      seal.rotation.y = Math.sin(t * 1.34 + rest.x) * 0.24
      seal.rotation.z = responding === gift ? Math.sin(u * 9) * depth * 0.48 : 0
      seal.scale.setScalar(scale * (1 - (responding === gift ? 0.46 * depth : 0)))
    }
    spark.intensity = active ? (held ? 0.74 : 1.75 * depth) : 0
    if (active) {
      spark.position.copy(active.seal.position)
      spark.position.z += 0.14
      spark.color.set(active.tint)
    }
    sparks.visible = !!responding
    if (responding) {
      sparks.material.color.set(response.mood === 'refuse' ? 0xe75845 : responding.tint)
      sparks.material.opacity = depth
      for (let i = 0; i < sparks.count; i++) {
        const a = i * 2.4 + u * 3
        const r = (0.33 + (i % 7) / 12) * u * (response.bright ? 2 : 1)
        transform.position.copy(responding.seal.position)
        transform.position.x += Math.cos(a) * r
        transform.position.y += Math.sin(a) * r + lerp(0, 0.37, u)
        transform.position.z += Math.sin(i * 7) * r
        transform.scale.set(1, 2.75, 1).multiplyScalar(depth)
        transform.rotation.z = a
        transform.updateMatrix()
        sparks.setMatrixAt(i, transform.matrix)
      }
      sparks.instanceMatrix.needsUpdate = true
    }
  }
  function dispose() {
    actor?.dispose()
    room.userData.dispose?.()
    sparks.dispose()
    scene.traverse((o) => {
      o.geometry?.dispose()
      if (Array.isArray(o.material)) o.material.forEach((m) => m.dispose())
      else o.material?.dispose()
    })
  }
  return {
    scene,
    camera,
    update,
    dispose,
    resize,
    sync,
    frameFace,
    grab,
    pick,
    drag,
    release,
    respond,
    cancel,
  }
}
