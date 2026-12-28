import * as T from 'three'
import { arrange } from './current-fit.js'
import { guardian } from './current-guardians.js'
import { positionOf } from './current-sculpt.js'
import { createCreature } from './creatures.js'
import { lamplight } from './meridian-hall.js'
import { casting } from './metalwork.js'
import { lightRig } from './belfry-detail.js'
import { grotto, shapes } from './current-grotto.js'
import { currents, inks, pad } from './current-glass.js'
import { location, pairAt, slideTime } from './current-rules.js'

const { sin, cos, min, max, PI } = Math
const depth = 0.118
function fit(cam, r, w, h) {
  const px = max(0.01, min(r.height / 6.92, r.width / 6.867))
  cam.position.set(0, -1.017, 10.631)
  cam.lookAt(0, 0, depth)
  cam.fov = (360 / PI) * Math.atan(h / (2 * 10.56 * px))
  cam.setViewOffset(w, h, (w - r.width) / 2 - r.x, (h - r.height) / 2 - r.y, w, h)
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
}
function motes(parent, phase, waves) {
  const geo = new T.BufferGeometry()
  let val = 3154
  const rand = () => {
    val = (Math.imul(val, 1664525) + 1013904223) >>> 0
    return val / 4294967296
  }
  const pts = []
  // Interleave both splashes with drifting plankton for the same glow
  // and distribution on the 55 and 100 percent particle budgets.
  for (let i = 0; i < 228; i++) {
    pts.push(rand(), rand(), rand(), 0, rand(), rand(), rand(), 1)
    for (let n = 0; n < 6; n++) pts.push(rand(), rand(), rand(), 2)
  }
  const stride = new T.InterleavedBuffer(new Float32Array(pts), 4)
  geo.setAttribute('position', new T.InterleavedBufferAttribute(stride, 3, 0))
  geo.setAttribute('style', new T.InterleavedBufferAttribute(stride, 1, 3))
  const m = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms: { phase, waves },
    vertexShader: `
     attribute float style;
     uniform float phase;
     uniform vec3 waves[2];
     varying vec3 tint;
     void main(){
       vec3 p;
       float a=position.x*6.283;
       if(style>1.5){
          float age=fract(position.z+phase*.033);
          p=vec3((position.x-.5)*16.+.31*sin(phase+12.*age),age*14.-7.,position.y*4.48-3.63);
          float fade=smoothstep(.03,.31,age)*(1.-smoothstep(.72,.97,age));
          tint=vec3(.39,.73,1.04)*(.18+.64*position.z)*fade;
          if(abs(p.x)<2.87&&abs(p.y)<2.87)tint*=.15;
       }else{
          vec3 start=style<.5?waves[0]:waves[1];
          float age=clamp(start.z*1.643-.17*position.y,0.,1.);
          float radius=.186+(1.-exp(-3.64*age))*(.194+.54*position.y);
          p=vec3(start.xy+vec2(cos(a),sin(a))*radius,.124+age*(1.-age)*2.65*position.z);
          tint=mix(vec3(2.84,.981,.29),vec3(.23,1.915,2.411),style)*sin(3.141592*age)*(1.-age);
       }
       vec4 v=modelViewMatrix*vec4(p,1.);
       gl_Position=projectionMatrix*v;
       gl_PointSize=(1.61+3.26*position.y)*8./max(1.,-v.z);
     }`,
    fragmentShader: `
      varying vec3 tint;
      void main(){
        gl_FragColor=vec4(tint,1.-smoothstep(.0,.49,distance(gl_PointCoord,vec2(.5))));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  })
  const drops = new T.Points(geo, m)
  drops.frustumCulled = false
  parent.add(drops)
  return (q) => geo.setDrawRange(0, q >= 1 ? 1824 : q >= 0.75 ? 856 : 336)
}

function nursery(parent, m) {
  const { put, finish } = casting(parent, shapes)
  for (const [j, r] of [2.593, 2.474, 2.412, 2.15, 2.027].entries()) {
    const c = [m.blue, m.brass, m.tile, m.gold, m.abyss][j]
    put('disk', c, 0, -2.974 + 0.071 * j, 0.14, r * 2, 0.164, r * 2)
  }
  for (let i = 0; i < 48; i++) {
    const a = (PI * i) / 24
    put('pin', i % 3 ? m.pearl : m.globe, 2.184 * sin(a), -2.67, 0.14 + 2.184 * cos(a), 0.093, 0.165, 0.093)
  }
  for (const r of [2.183, 2.268, 2.54]) {
    put('circ', m.gold, 0, 0, -0.82, r, r, 2.11)
  }
  for (let i = 0; i < 60; i++) {
    const a = (i * PI) / 30
    put(
      'box',
      i % 5 ? m.brass : m.pearl,
      2.31 * sin(a),
      2.31 * cos(a),
      -0.775,
      0.043,
      i % 5 ? 0.122 : 0.469,
      0.054,
      0,
      0,
      -a,
    )
  }
  finish()
}

export function currentStage(_, wake) {
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(42, 1, 0.04, 90),
    picture = camera.clone()
  const phase = { value: 0 },
    waves = { value: [new T.Vector3(0, 0, 2), new T.Vector3(0, 0, 2)] }
  const { m, key, lit } = lamplight(scene)
  key.position.set(-4.417, 6.767, 8.514)
  key.target.position.set(0, 0, 0)
  key.intensity = 3.878
  key.color.setHex(0xfde5c6)
  for (const lamp of scene.children) {
    if (lamp.isPointLight && lamp !== lit) {
      lamp.position.y = 0.638
      lamp.position.x *= 1.229
      lamp.position.z = 1.437
      lamp.color.setHex(lamp.position.x > 0 ? 0x49e1fd : 0xf4948a)
      lamp.intensity = 3.71
    }
  }
  lit.color.setHex(0x9fe5fa)
  lit.position.set(0, -2.641, 3.966)
  lit.intensity = 7.219
  scene.fog.color.setHex(0x052a41)
  scene.fog.density = 0.027
  scene.environmentIntensity = 0.707
  inks(m)
  const stone = new T.Group()
  scene.add(stone)
  const backdrop = grotto(stone, m, phase, waves)
  scene.userData.patina = { key: 'grotto', mount: () => backdrop }
  const field = new T.Group(),
    preview = new T.Group()
  stone.add(field, preview)
  pad(field, m)
  nursery(preview, m)
  const lod = lightRig(stone)
  const drops = motes(scene, phase, waves)
  const { channels, choose } = currents(field, m, phase)
  let w = 1,
    h = 1,
    state,
    players = [],
    twist = 0,
    signature = '',
    elapsed = 2,
    from = [],
    high = -1
  const ray = new T.Raycaster(),
    point = new T.Vector3()
  const plane = new T.Plane(new T.Vector3(0, 0, 1), -depth)
  function clear() {
    for (const { actor } of players) {
      actor.group.removeFromParent()
      actor.dispose()
    }
    players = []
    twist = 0
  }
  function models(entries, vision) {
    const stamp =
      vision != null ? 'keepers' + vision : JSON.stringify(entries.map((e) => [e.genome, e.anatomy]))
    if (stamp === signature) return
    clear()
    signature = stamp
    if (vision != null) {
      for (const id of vision === -1 ? [0, 1] : [vision]) {
        const actor = guardian(id === 0)
        const { x, y, z, scale, yaw } = positionOf(id === 0, vision !== -1)
        actor.group.position.set(x, y, z)
        actor.group.scale.setScalar(scale)
        preview.add(actor.group)
        players.push({ actor, yaw, id })
      }
      return
    }
    const actors = entries.map((e) => {
      const g = e.genome
      const actor = createCreature(g.rig, Number(BigInt(g.seed) % 4294967296n), e.anatomy, g.family)
      actor.update(1.603, 0.76, 'friendly')
      return actor
    })
    if (!actors.length) return
    arrange(actors)
    for (const actor of actors) {
      players.push({ actor })
      preview.add(actor.group)
    }
  }
  function place(next, event) {
    const board = next.board
    const reset = !state || next.board.index !== state.board.index || event !== 'surge'
    if (reset || next.board.pos.some((k, i) => k !== state.board.pos[i])) {
      from = reset ? board.pos.slice() : state.board.pos.slice()
      elapsed = reset ? 2 : 0
    }
    state = next
    field.visible = !next.models.length && next.vision == null
    preview.visible = !field.visible
    models(next.models, next.vision)
    for (const { actor, id } of players) if (id != null && event === 'salute' + id) actor.call()
    backdrop.position.z = preview.visible ? -0.819 : 0
    if (event?.startsWith('call:')) players[Number(event.slice(5))]?.actor.attention(0, 0.17, 'accept', 1)
    choose(board, next.who, next.hint)
    high = next.hint ?? -1
    wake()
  }
  function update(t, q, dt) {
    if (!state) return
    phase.value = dt ? t : 2.406
    const tt = phase.value
    elapsed = dt ? min(2, elapsed + dt) : 2
    drops(q)
    const { board, who } = state
    const bodies = pairAt(from, board.pos, elapsed)
    for (const [i, { g, focus, marker }] of channels.entries()) {
      const k = board.pos[i]
      const moved = from[i] !== k
      const p = bodies[i],
        size = p.size
      g.position.set(p.x, p.y, p.z + 0.011 * sin(tt * 2.311))
      g.rotation.z = 0.046 * sin(tt * 1.452 + i * PI)
      g.scale.set(size * p.sx, size * p.sy, size * p.sz)
      focus.position.set(p.x, p.y, 0.124)
      focus.scale.setScalar(size * (1 + 0.061 * sin(tt * 3.13)))
      marker.scale.setScalar(0.962 + 0.22 * cos(tt * 5.864))
      const ripple = waves.value[i]
      if (moved && elapsed >= slideTime(from[i], k) && field.visible && dt)
        ripple.set(...location(k), p.after)
      else ripple.z = 2
    }
    if (field.visible) {
      const g = channels[who].g
      lit.position.set(g.position.x, g.position.y - 0.319, 1.44)
      lit.color.setHex(who ? 0x64edff : 0xffbf67)
      lit.intensity = 1.224 + 0.1 * sin(tt * 3.91) + (high >= 0 ? 0.46 : 0)
    } else {
      lit.position.set(-0.743, 1.78, 3.191)
      lit.color.setHex(0x8febff)
      lit.intensity = 5.341 + 0.652 * sin(tt * 2.287)
    }
    for (const [i, { actor, yaw, id }] of players.entries()) {
      if (id != null) {
        actor.group.rotation.y = twist + yaw + 0.131 * sin(tt * 0.864 + id)
        actor.update(tt, q, dt)
        continue
      }
      actor.group.rotation.y =
        twist + 0.104 * sin(tt * 1.023) + (players.length === 2 ? (i ? -0.279 : 0.279) : -0.074)
      actor.update(tt, dt, 'friendly')
    }
  }
  return {
    scene,
    camera,
    picture,
    title: 'Chambre-de-nacre',
    place,
    update,
    local(x, y) {
      ray.setFromCamera({ x: (x * 2) / w - 1, y: 1 - (y * 2) / h }, camera)
      if (!ray.ray.intersectPlane(plane, point)) return [NaN, NaN]
      return [point.x, point.y]
    },
    screen(k) {
      point.set(...location(k), depth).project(camera)
      return [((1 + point.x) * w) / 2, ((1 - point.y) * h) / 2]
    },
    resize(rect, width = innerWidth, height = innerHeight) {
      w = width
      h = height
      fit(camera, rect, w, h)
      fit(picture, { x: 0, y: 0, width: w, height: h }, w, h)
      wake()
    },
    turn(angle) {
      twist += angle
      wake()
    },
    dispose() {
      clear()
      lod.dispose()
      key.shadow.dispose()
      const pool = new Set([...Object.values(m), scene.environment])
      scene.traverse((n) => {
        if (n.isInstancedMesh) n.dispose()
        if (n.geometry && !n.isSprite) pool.add(n.geometry)
        if (n.material) pool.add(n.material)
      })
      for (const handle of pool) handle?.dispose()
      scene.clear()
    },
  }
}
