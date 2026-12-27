import * as T from 'three'
import { detailRig } from './creature-detail.js'
import { createCreature } from './creatures.js'
import { scriptorium } from './scriptorium.js'
import { deskFrame, approach } from './basket-frame.js'
import { basketState, stations, soundPoint } from './basket-rules.js'

const { PI, sin, cos } = Math
const TAU = 2 * PI
const { smoothstep } = T.MathUtils
function haloTexture() {
  const n = 96,
    canvas = new Uint8Array(4 * n * n)
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = 4 * (j * n + i),
        r = Math.hypot((i + 0.5) / n - 0.5, (j + 0.5) / n - 0.5) * 2
      canvas[k] = canvas[k + 1] = canvas[k + 2] = 255
      canvas[k + 3] = 255 * Math.exp(-4.33 * r) * (1 - smoothstep(r, 0.76, 1))
    }
  const texture = new T.DataTexture(canvas, n, n)
  texture.magFilter = T.LinearFilter
  texture.minFilter = T.LinearFilter
  texture.needsUpdate = true
  return texture
}

function lighting(scene, map) {
  const sky = new T.HemisphereLight(0xffeed9, 0xc0adcc, 1.24)
  const key = new T.DirectionalLight(0xffedd7, 2.4)
  key.position.set(-1.86, 5.1, 2.12)
  key.shadow.mapSize.set(1024, 1024)
  Object.assign(key.shadow.camera, {
    left: -3.57,
    right: 3.57,
    top: 3.05,
    bottom: -3.05,
    near: 0.21,
    far: 11,
  })
  key.shadow.camera.updateProjectionMatrix()
  key.shadow.normalBias = 0.011
  key.shadow.bias = -0.00015
  const rim = new T.DirectionalLight(0x7bcfff, 3.21)
  rim.position.set(1.67, 1.73, -2.16)
  const light = new T.PointLight(0xff953b, 2.6, 3.6)
  const [x, z] = stations[5]
  light.position.set(x, 0.532, z)
  scene.add(key, light, sky, rim)
  const flames = new T.SpriteMaterial({
    map,
    color: 0xffae44,
    blending: T.AdditiveBlending,
    depthWrite: false,
    transparent: true,
  })
  const glow = new T.Sprite(flames)
  glow.position.set(x, 0.522, z + 0.021)
  glow.scale.setScalar(1.29)
  scene.add(glow)
  for (const s of [-1, 1]) {
    const wall = new T.PointLight(0xff9b54, 2.1, 3.06)
    wall.position.set(2.07 * s, 0.76, -2.39)
    scene.add(wall)
    for (let j = 0; j < 4; j++) {
      const wick = new T.Sprite(flames)
      wick.scale.setScalar(1.16)
      wick.position.set(
        s * (2.71 + j * 0.303),
        0.481 + 0.522 * (0.5 + 0.5 * cos(j * 2.7)),
        -2.62 + 0.192 * sin(j) + 0.039,
      )
      scene.add(wick)
    }
  }
  const focus = new T.PointLight(0xffd464, 0, 2.28)
  scene.add(focus)
  return { key, light, focus }
}

function lucioles(scene, map) {
  const flare = new T.SpriteMaterial({
    map,
    color: 0xffcd48,
    depthWrite: false,
    transparent: true,
    blending: T.AdditiveBlending,
  })
  const shells = new T.MeshBasicMaterial({ color: new T.Color(3.2, 2.29, 0.53) })
  const veil = new T.MeshBasicMaterial({
    color: 0xc2ffff,
    transparent: true,
    opacity: 0.77,
    depthWrite: false,
  })
  const wings = new T.InstancedMesh(new T.SphereGeometry(1, 8, 7), veil, 6)
  const larvae = new T.InstancedMesh(new T.SphereGeometry(1, 10, 7), shells, 3)
  larvae.frustumCulled = wings.frustumCulled = false
  scene.add(wings, larvae)
  const traces = Array.from({ length: 3 }, () => {
    const lamp = new T.Sprite(flare)
    scene.add(lamp)
    lamp.scale.setScalar(0.529)
    return lamp
  })
  const size = 54,
    positions = new T.BufferAttribute(new Float32Array(size * 3), 3).setUsage(T.DynamicDrawUsage)
  const dust = new T.BufferGeometry()
  dust.setAttribute('position', positions)
  const motes = new T.Points(
    dust,
    new T.PointsMaterial({
      color: 0xffd271,
      size: 0.047,
      map,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  motes.frustumCulled = false
  scene.add(motes)
  const matrix = new T.Object3D(),
    origin = new T.Vector3(),
    v = new T.Vector3()
  function update(time, count, from, flight, motion) {
    wings.count = 2 * count
    larvae.count = count
    for (let i = 0; i < traces.length; i++) {
      const lamp = traces[i]
      lamp.visible = i < count
      if (!lamp.visible) continue
      const a = (TAU * i) / 3 + 0.61 * time
      v.set(0.654 * cos(a), 0.649 + 0.173 * sin(1.85 * time + 3 * i), 0.595 * sin(a))
      if (i === count - 1 && flight < 1 && from != null) {
        origin.fromArray(soundPoint(from))
        origin.y += 0.31
        v.lerp(origin, 1 - flight)
        v.y += 0.83 * sin(flight * PI)
      }
      lamp.position.copy(v)
      matrix.position.copy(v)
      matrix.rotation.set(0.18 * smoothstep(sin(time * 4), -0.49, 0.49), a, 0.116)
      matrix.scale.set(0.047, 0.048, 0.077)
      matrix.updateMatrix()
      larvae.setMatrixAt(i, matrix.matrix)
      for (const s of [-1, 1]) {
        matrix.position.copy(v)
        const beat = 0.664 + 0.46 * sin(time * 39 + i * 5)
        matrix.position.x += s * 0.064 * cos(beat)
        matrix.position.y += 0.023 + 0.063 * sin(beat)
        matrix.rotation.set(0.18, 0, s * beat)
        matrix.scale.set(0.063, 0.008, 0.028)
        matrix.updateMatrix()
        wings.setMatrixAt(i * 2 + (s > 0 ? 1 : 0), matrix.matrix)
      }
    }
    larvae.instanceMatrix.needsUpdate = wings.instanceMatrix.needsUpdate = true
    motes.visible = motion && count > 0
    if (motes.visible) {
      for (let j = 0; j < size; j++) {
        const v = traces[j % count].position
        const age = (j * 0.371 + time * 0.87) % 1
        positions.setXYZ(
          j,
          v.x + 0.31 * age * cos(j * 2.7),
          v.y - 0.41 * age,
          v.z + 0.34 * age * sin(j * 2.7),
        )
      }
      positions.needsUpdate = true
    }
  }
  return update
}

export function createBasket() {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(52, 1, 0.04, 48)
  scene.background = new T.Color(0x100f19)
  scene.fog = new T.FogExp2(0x221425, 0.028)
  scene.add(camera)
  const decor = new T.Group()
  decor.name = 'Writing desk'
  scene.add(decor)
  const foldHandle = scriptorium(decor)
  const geometry = detailRig(decor, 3.8)
  const map = haloTexture()
  const { key, light, focus } = lighting(scene, map)
  const flicker = lucioles(scene, map)
  const brass = new T.MeshBasicMaterial()
  const dials = new T.InstancedMesh(new T.TorusGeometry(0.466, 0.011, 7, 60).rotateX(-PI / 2), brass, 6)
  scene.add(dials)
  dials.frustumCulled = false
  const stamp = new T.Object3D()
  const tint = new T.Color()
  const where = new T.Vector3(),
    target = new T.Vector3()
  let actor,
    uid,
    last,
    age = 1.6,
    tip = null
  let model,
    fromNest = false
  let upper = 0,
    lower = 0
  function resize(aspect, top = upper, bottom = lower) {
    upper = top
    lower = bottom
    return deskFrame(camera, aspect, top, bottom)
  }
  function sync(state, selected, motion = true, reset = false) {
    const next = basketState(state, selected)
    if (reset || next?.uid !== uid) {
      actor?.dispose()
      uid = next?.uid
      const e = next?.entity
      actor = null
      // A hidden or departed resident cannot be summoned by revisiting the desk.
      if (e && Object.hasOwn(state.trail.helpers, uid)) {
        const { genome, anatomy } = e
        actor = createCreature(genome.rig, Number(BigInt(genome.seed) % 4294967296n), anatomy, genome.family)
        actor.group.scale.setScalar(0.498 / ((anatomy.scale_percent ?? 100) / 100))
        scene.add(actor.group)
      }
      last = null
    }
    model = next
    const site = next?.site
    const changed = last != null && next?.serial === last.serial && next?.step === last.step + 1
    if (!next || reset || last?.serial !== next.serial || next.step !== last.step) {
      age = motion && changed ? 0 : 1.6
      tip = site
      fromNest = changed && last.site == null
      if (actor) where.copy(actor.group.position)
      target.fromArray(approach(site))
      if (actor)
        actor.attention(
          site == null ? 0 : -0.32 * target.x,
          0.91,
          site == null ? 'watch' : next.distance ? 'watch' : 'accept',
          0.89,
        )
    }
    for (let i = 0; i < 6; i++)
      dials.setColorAt(
        i,
        tint.setHex(next?.caught.includes(i) ? 0xffc257 : next?.echoes[i] ? 0x65d6cf : 0x9b6948),
      )
    dials.instanceColor.needsUpdate = true
    last = next
  }
  function update(t, dt, motion, shadows) {
    if (!motion) {
      t = 0.717
      age = 1.6
    }
    age = Math.min(1.6, age + dt)
    key.castShadow = shadows
    light.intensity = 2.61 + 0.139 * sin(t * 11.3) + 0.121 * cos(t * 18.57)
    foldHandle(tip == null ? 0 : fromNest ? smoothstep(age, 0, 0.139) : 1)
    if (actor) {
      const delay = fromNest ? 0.139 : 0.026
      const u = T.MathUtils.clamp((age - delay) / 0.526, 0, 1)
      const jump = 4 * u * (1 - u)
      const landing = smoothstep(u, 0, 1)
      actor.group.position.lerpVectors(where, target, landing)
      actor.group.position.y = T.MathUtils.lerp(where.y, target.y, u) + (fromNest ? 0.892 : 1.03) * jump
      actor.group.rotation.y = actor.group.position.x * 0.155 + 0.207 * jump * (target.x - where.x)
      actor.group.rotation.x = 0.158 * jump * (2 * u - 1)
      actor.update(
        t,
        motion ? dt : 0.49,
        model.blocked ? 'sleeping' : model.finished ? 'friendly' : u < 1 ? 'exploring' : 'idle',
      )
    }
    for (const [i, [x, z]] of stations.entries()) {
      const halo = i === tip && age < 1.6
      stamp.position.set(x, 0.05 + (halo ? 0.052 * sin((age * PI) / 1.6) : 0), z)
      stamp.scale.setScalar(halo ? 1 + 0.141 * sin(age * PI * 4) ** 2 : 1)
      stamp.updateMatrix()
      dials.setMatrixAt(i, stamp.matrix)
    }
    dials.instanceMatrix.needsUpdate = true
    focus.intensity = 0
    if (tip != null) {
      focus.position.fromArray(soundPoint(tip))
      focus.color.setHex(model.distance ? 0x41ffe9 : 0xffc475)
      focus.intensity = 0.192 + 1.93 * (1 - age / 1.6)
    }
    flicker(t, model?.caught.length ?? 0, tip, model?.distance ? 1 : smoothstep(age, 0.27, 1.39), motion)
  }
  function dispose() {
    actor?.dispose()
    geometry.dispose()
    key.shadow.dispose()
    const resources = new Set([map])
    scene.traverse((o) => {
      if (o.isInstancedMesh) o.dispose()
      if (o.geometry && !o.isSprite) resources.add(o.geometry)
      if (o.material) resources.add(o.material)
    })
    for (const item of resources) item.dispose()
    scene.clear()
  }
  return { scene, camera, resize, sync, update, dispose }
}
