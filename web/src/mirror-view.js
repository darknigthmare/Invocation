import * as T from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { createCreature } from './creatures.js'
import { mirrorRoom } from './mirror-room.js'
import { createMimic } from './mimic.js'
import { createAirlock } from './airlock-view.js'
import { passage } from './mirror-rules.js'

const tau = 2 * Math.PI
const X = (i) => (i === 0 ? -1.42 : 1.42)
const { clamp } = T.MathUtils
function add(root, geometry, mat, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geometry, mat)
  m.position.set(x, y, z)
  root.add(m)
  return m
}
function cast(geometry, material, count, place) {
  const mesh = new T.InstancedMesh(geometry, material, count)
  const o = new T.Object3D()
  for (let i = 0; i < count; i++) {
    place(o, i, (tau * i) / count)
    o.updateMatrix()
    mesh.setMatrixAt(i, o.matrix)
  }
  return mesh
}
function ring(root, mat, r, y, w) {
  const m = add(root, new T.TorusGeometry(r, w, 6, 80), mat, 0, y, 0)
  m.rotation.x = Math.PI / 2
  return m
}
function emblem(symbol) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 256
  const c = canvas.getContext('2d')
  c.translate(128, 128)
  c.strokeStyle = c.fillStyle = '#ffedbe'
  c.lineWidth = 7
  c.lineCap = c.lineJoin = 'round'
  function circle(x, y, r, fill = false) {
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    fill ? c.fill() : c.stroke()
  }
  c.lineWidth = 2
  circle(0, 0, 120)
  circle(0, 0, 110)
  for (let i = 0; i < 32; i++) {
    c.rotate(tau / 32)
    c.fillRect(-1, 110, 2, 10)
  }
  c.lineWidth = 8
  if (symbol === 0) {
    circle(0, 0, 44)
    for (let i = 0; i < 12; i++) {
      c.rotate(tau / 12)
      c.beginPath()
      c.moveTo(0, 61)
      c.lineTo(0, 87)
      c.stroke()
    }
  } else if (symbol === 1) {
    const p = new Path2D('M -6 -76 A 78 78 0 1 0 76 12 A 66 66 0 0 1 -6 -76 Z')
    c.fill(p)
    circle(49, -40, 8, true)
  } else if (symbol === 2) {
    c.beginPath()
    for (let i = 0; i < 10; i++) {
      const a = (i * tau) / 10,
        r = i % 2 ? 38 : 91
      c.lineTo(Math.sin(a) * r, -Math.cos(a) * r)
    }
    c.closePath()
    c.stroke()
  } else {
    c.stroke(new Path2D('M -91 0 Q0 -109 91 0 Q0 109 -91 0Z'))
    circle(0, 0, 27, true)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}
// These armillaries mark idle platforms. Both are hidden before the
// subject arrives, so their tint never points to the correct answer.
function armillary(root, metal, side) {
  const g = new T.Group()
  root.add(g)
  const ice = side === 1
  const glow = new T.MeshBasicMaterial({ color: ice ? 0x98faff : 0xffd697 })
  const gem = new T.MeshStandardMaterial({
    color: ice ? 0x32b4ee : 0xd3235d,
    emissive: ice ? 0x006a95 : 0xa00838,
    metalness: 0.26,
    roughness: 0.18,
    flatShading: true,
    transparent: true,
    opacity: 0.73,
  })
  const arcs = []
  for (const [r, w, x, y] of [
    [0.65, 0.018, 0, 0],
    [0.6, 0.008, 0, 0],
    [0.48, 0.014, 0, 0.62],
    [0.48, 0.014, 0, -0.62],
    [0.56, 0.014, 1.24, 0.5],
  ]) {
    arcs.push(new T.TorusGeometry(r, w, 7, 72).rotateX(x).rotateY(y))
  }
  add(g, mergeGeometries(arcs), metal)
  arcs.forEach((a) => a.dispose())
  const crown = cast(new T.OctahedronGeometry(1), metal, 32, (o, i, a) => {
    o.position.set(0.62 * Math.sin(a), 0.62 * Math.cos(a), 0)
    o.rotation.z = -a
    o.scale.set(i % 4 ? 0.013 : 0.063, i % 4 ? 0.055 : i % 8 ? 0.139 : 0.24, 0.038)
  })
  const stars = cast(new T.IcosahedronGeometry(0.034, 1), glow, 8, (o, i, a) => {
    o.position.set(0.62 * Math.sin(a), 0.62 * Math.cos(a), 0.034)
  })
  g.add(crown, stars)
  const lens = add(g, new T.OctahedronGeometry(1, 1), gem)
  lens.scale.set(0.235, 0.455, 0.235)
  add(g, new T.OctahedronGeometry(1), glow).scale.set(0.098, 0.35, 0.098)
  const lozenge = add(g, new T.OctahedronGeometry(1), metal, 0, 0, 0.245)
  lozenge.scale.set(0.087, 0.16, 0.026)
  add(g, new T.OctahedronGeometry(1), glow, 0, 0, 0.273).scale.set(0.041, 0.091, 0.012)
  return g
}
function platform(scene, metal, stone, side) {
  const root = new T.Group()
  scene.add(root)
  const trim = new T.MeshBasicMaterial({ color: 0x96edff })
  const base = add(root, new T.CylinderGeometry(0.965, 1.055, 0.165, 80), stone, 0, 0.098)
  const rings = []
  for (const [r, y, w] of [
    [1.045, 0.035, 0.021],
    [0.993, 0.128, 0.018],
    [0.963, 0.177, 0.019],
    [0.796, 0.184, 0.007],
    [0.562, 0.184, 0.009],
  ]) {
    rings.push(new T.TorusGeometry(r, w, 6, 80).rotateX(Math.PI / 2).translate(0, y, 0))
  }
  add(root, mergeGeometries(rings), metal)
  rings.forEach((g) => g.dispose())
  ring(root, trim, 1.025, 0.081, 0.009)
  const disk = ring(root, trim, 0.698, 0.186, 0.006)
  const segments = cast(new T.OctahedronGeometry(1), metal, 48, (o, i, a) => {
    o.position.set(0.9 * Math.sin(a), 0.188, 0.9 * Math.cos(a))
    o.rotation.y = a
    o.scale.set(0.022, 0.016, i % 4 ? 0.04 : 0.105)
  })
  root.add(segments)
  const signal = cast(new T.OctahedronGeometry(1), trim, 4, (o, i) => {
    const a = (i - 1.5) * 0.165
    o.position.set(0.998 * Math.sin(a), 0.128, 0.998 * Math.cos(a))
    o.scale.set(0.045, 0.065, 0.028)
  })
  root.add(signal)
  const medallion = add(root, new T.CylinderGeometry(0.199, 0.199, 0.043, 48), metal, 0, 0.3, 1.012)
  medallion.rotation.x = Math.PI / 2
  const inset = add(root, new T.CircleGeometry(0.18, 48), stone, 0, 0.3, 1.036)
  const badge = add(
    root,
    new T.PlaneGeometry(0.35, 0.35),
    new T.MeshBasicMaterial({ transparent: true }),
    0,
    0.3,
    1.039,
  )
  const shell = add(
    root,
    new T.CylinderGeometry(0.84, 0.91, 2.4, 64, 1, true),
    new T.ShaderMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      side: T.DoubleSide,
      uniforms: { time: { value: 0 }, power: { value: 0 }, tone: { value: trim.color } },
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;uniform float time,power;uniform vec3 tone;
    void main(){
      float f=pow(.5+.5*cos(v.x*207.345+sin(25.*v.x+time)*4.+v.y*2.),9.);
      float stripe=sin(time*2.6)*.43+.5;
      float intensity=power*pow(1.-abs(stripe-v.y),38.)+power*.08;
      gl_FragColor=vec4(tone,(intensity+(.08+f*.29)*pow(1.-v.y,4.))*(1.-smoothstep(.85,1.,v.y)));
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
    }),
    0,
    1.39,
  )
  const wave = ring(root, trim, 1, 0.21, 0.014)
  const jewel = armillary(root, metal, side)
  const contact = add(
    root,
    new T.PlaneGeometry(1.45, 1.1),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 v;void main(){v=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;void main(){gl_FragColor=vec4(.008,.002,.024,.8*(1.-smoothstep(.0,1.,length(v))));}`,
    }),
    0,
    0.191,
  )
  contact.rotation.x = -Math.PI / 2
  const light = new T.PointLight(0xffcc88, 1.15, 3.8)
  light.position.set(0, 0.72, 0.95)
  root.add(light)
  return { root, trim, light, base, disk, inset, badge, medallion, wave, shell, jewel, signal }
}

export function createMirrorView() {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(36, 1, 0.055, 96)
  const room = mirrorRoom()
  scene.add(room, new T.HemisphereLight(0xfff1de, 0x806679, 1.64))
  const key = new T.DirectionalLight(0xffe1b5, 2.45)
  key.position.set(-2.2, 4.6, 4)
  const rim = new T.DirectionalLight(0x74deff, 3.4)
  rim.position.set(2, 3, -4)
  scene.add(key, rim)
  const metal = new T.MeshStandardMaterial({ color: 0xe49343, metalness: 0.49, roughness: 0.27 })
  const stone = new T.MeshStandardMaterial({ color: 0x142232, metalness: 0.42, roughness: 0.29 })
  const maps = [0, 1, 2, 3].map(emblem)
  const pods = [0, 1].map((i) => {
    const p = platform(scene, metal, stone, i)
    p.root.position.set(X(i), 0, 0.65)
    return p
  })
  const beam = add(
    scene,
    new T.PlaneGeometry(0.58, 2.84),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 v;
    void main(){float d=abs(v.x-.5)*2.;gl_FragColor=vec4(.38,.93,1.,(pow(1.-d,3.)*.45+pow(1.-d,72.))*sin(v.y*3.14159));}`,
    }),
    0,
    1.57,
    1.5,
  )
  let state = null,
    stamp = '',
    authentic = -1,
    step = 0,
    progress = 0,
    flare = 0,
    listenUntil = 0,
    scan = null,
    zoom = -1,
    yaw = 0
  let airlock
  let actors = [],
    phantom
  function discard(a) {
    if (a) {
      a.group.removeFromParent()
      a.dispose()
    }
  }
  function sync(uid, e, m, report) {
    const nextStamp = e ? JSON.stringify([uid, e.anatomy, e.echo_of]) : ''
    if (m?.airlock && e) {
      if (airlock?.key !== nextStamp) {
        airlock?.dispose()
        airlock = createAirlock(nextStamp, e, m.step)
      } else airlock.set(m.step)
      return
    }
    if (m || !report || airlock?.key !== nextStamp || !airlock?.finish()) {
      airlock?.dispose()
      airlock = null
    }
    const nextSide =
      e && m && m.stage !== 'scan' ? m.readings.findIndex((v) => v.symbol === m.target.symbol) : -1
    const completed = !m && !!report
    const changed = nextStamp !== stamp
    const departing = state && state.step === 3 && completed && !changed
    if (changed) {
      actors.forEach(discard)
      actors = []
      stamp = nextStamp
      zoom = -1
      if (e)
        for (const p of pods) {
          const { genome, anatomy } = e
          const actor = createCreature(
            genome.rig,
            Number(BigInt(genome.seed) % 4294967296n),
            anatomy,
            genome.family,
          )
          if (e.echo_of) actor.resonance.value = 0.29
          actor.update(0, 0, 'idle')
          actor.group.updateMatrixWorld(true)
          const box = new T.Box3().setFromObject(actor.group, true)
          const size = box.getSize(new T.Vector3())
          // Scale the model on the carriage, leaving its inherited size unchanged.
          const factor = Math.min(1.1, 1.91 / Math.max(0.01, size.x, size.z), 2.08 / Math.max(0.01, size.y))
          actor.group.scale.setScalar(factor)
          actor.group.position.y = 0.225 - Math.max(-0.25, box.min.y) * factor
          p.root.add(actor.group)
          actors.push(actor)
        }
    }
    if (!m?.pulse || m.stage !== 'scan') listenUntil = 0
    if (changed || nextSide !== authentic) {
      if (!departing) {
        discard(phantom)
        phantom = null
        authentic = nextSide
        if (nextSide !== -1) {
          phantom = createMimic(Number(BigInt(e.genome.seed) % 4294967296n))
          phantom.group.position.y = 0.2
          pods[1 - nextSide].root.add(phantom.group)
          flare = changed ? 0 : 1
        }
      }
    }
    if (m && !state) progress = m.step
    if (changed || (!m && !departing) || (m && m.step < step)) progress = m?.step || 0
    step = m?.step ?? (departing ? 4 : 0)
    state = m
    scan = null
    if (!e || (!m && completed && !departing)) zoom = -1
    for (const [i, p] of pods.entries()) {
      const v = m?.readings[i]
      p.badge.material.map = maps[v?.symbol ?? 0]
      p.badge.material.needsUpdate = true
      p.badge.visible = p.medallion.visible = p.inset.visible = v?.symbol != null
      p.signal.count = v?.beats || 0
    }
  }
  function update(time, delta, motion) {
    const t = motion ? time : 0
    const dt = motion ? delta : 0
    if (airlock) {
      if (!airlock.update(t, dt, motion, camera.aspect)) return
      airlock.dispose()
      airlock = null
    }
    progress = motion ? Math.min(step, progress + dt * 1.35) : step
    flare = motion ? Math.max(0, flare - dt * 0.86) : 0
    // The audio clock runs at full speed even if a long frame clamps dt.
    const heard = motion ? Math.max(0, listenUntil - performance.now() / 1000) : 0
    // When the doors close, return to the selectable preview, including
    // with reduced motion. A fresh inspection must never frame an empty pod.
    if (progress >= 4) {
      discard(phantom)
      phantom = null
      authentic = -1
      step = progress = 0
    }
    const { open, z, intact } = passage(progress)
    const resolved = authentic !== -1
    room.userData.update(t, !motion, authentic === 1 ? 1 : 0, open, z, intact)
    beam.visible = scan != null
    if (beam.visible) beam.position.x = (scan - 0.5) * 5.35
    for (const [i, p] of pods.entries()) {
      const falseImage = resolved && i !== authentic
      const isReal = i === authentic
      const a = actors[i]
      p.root.position.z = isReal ? z : 0.65
      p.root.visible = !resolved || intact > 0.001
      p.jewel.visible = !a
      p.jewel.rotation.y = (i === 0 ? 1 : -1) * (0.18 + 0.34 * Math.sin(t * 0.68))
      p.jewel.position.y = 1.28 + Math.sin(t * 1.55) * 0.084
      const beats = state?.readings[i].beats || 0
      const moment = 3.95 - heard - i * 2.05
      const wave = beats && heard > 0 && moment >= 0 && moment < beats * 0.45
      const u = (moment / 0.45) % 1
      p.wave.visible = !!wave
      p.wave.scale.setScalar(0.32 + u * 0.68)
      p.wave.position.y = 0.27 + u * 1.39
      const lit = beam.visible ? Math.max(0, 1 - Math.abs(X(i) - beam.position.x)) : 0
      p.trim.color
        .set(falseImage ? 0xff3886 : isReal ? 0x55ffb1 : 0x73ddff)
        .multiplyScalar(1.36 + (wave ? 2 : 0) + lit * 2)
      p.light.color.copy(p.trim.color)
      const power = lit + (wave ? 1 - u : 0) + flare
      p.light.intensity = 0.87 + power * 1.4
      p.shell.material.uniforms.time.value = t
      p.shell.material.uniforms.power.value = power
      p.disk.rotation.z = t
      if (a) {
        a.group.visible = !falseImage
        if (!falseImage) {
          a.group.rotation.y = yaw + (i === 0 ? 0.146 : -0.146) * (1 - open) + open * Math.PI
          a.attention(
            scan == null ? 0 : clamp(beam.position.x - X(i), -1, 1),
            0.1,
            'watch',
            beam.visible ? 1 : 0.2,
          )
          a.update(t, dt, 'idle')
        }
      }
      if (falseImage && phantom) {
        phantom.group.scale.setScalar((1 - 0.71 * flare) * intact)
        phantom.group.rotation.y = yaw
        phantom.update(t, dt, 0.26 + 0.7 * open)
      }
    }
    const focus = zoom !== -1
    const x = focus ? X(zoom) : 0
    const width = focus ? 2.77 : 5.86
    const fov = focus ? 33 : 36
    const distance = focus ? 5.42 : 7
    camera.fov = Math.max(
      fov,
      T.MathUtils.radToDeg(2 * Math.atan(width / (2 * (distance - 0.78) * camera.aspect))),
    )
    camera.position.set(x, focus ? 1.66 : 2.08, distance)
    camera.lookAt(x, focus ? 1.41 : 1.39, 0)
    camera.updateProjectionMatrix()
  }
  return {
    get scene() {
      return airlock?.scene || scene
    },
    get camera() {
      return airlock?.camera || camera
    },
    get flight() {
      return !!airlock
    },
    switch() {
      airlock?.switch()
    },
    update,
    sync,
    resize(aspect) {
      camera.aspect = aspect
      camera.updateProjectionMatrix()
    },
    inspect(side) {
      zoom = side
      yaw = 0
    },
    turn(value) {
      yaw += value
    },
    sweep(x) {
      scan = x
    },
    listen() {
      listenUntil = performance.now() / 1000 + 3.95
    },
    dispose() {
      airlock?.dispose()
      actors.forEach(discard)
      discard(phantom)
      room.userData.dispose()
      const assets = new Set(maps)
      scene.traverse((n) => {
        if (n.isInstancedMesh) n.dispose()
        if (n.geometry) assets.add(n.geometry)
        if (n.material) assets.add(n.material)
      })
      for (const a of assets) a.dispose()
    },
  }
}
