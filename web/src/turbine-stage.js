import * as T from 'three'
import { createCreature } from './creatures.js'
import { lamplight } from './meridian-hall.js'
import { lightRig } from './belfry-detail.js'
import { detailRig } from './creature-detail.js'
import { wheel } from './turbine-wheels.js'
import { works } from './foundry.js'
import { centre, holder, trace, values, location, points } from './turbine-rules.js'

const { PI, sin, cos, min, max } = Math
const depth = 0.246
function fit(cam, r, w, h) {
  const px = max(0.1, min(r.height / 4.771, r.width / 7.19))
  cam.position.set(0, centre, 9.81)
  cam.fov = (360 / PI) * Math.atan(h / (2 * (9.81 - depth) * px))
  cam.setViewOffset(w, h, (w - r.width) / 2 - r.x, (h - r.height) / 2 - r.y, w, h)
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
}
function shower(environment, clock) {
  let seed = 1057
  const rand = () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(Array.from({ length: 3 * 821 }, rand), 3))
  const mat = new T.ShaderMaterial({
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
    uniforms: { clock },
    vertexShader: `
      uniform float clock;
      varying vec3 spark;
      void main(){
        float life=fract(position.x+clock*(.096+.082*position.z));
        float a=position.y*6.283+clock*.354;
        float r=2.21+1.63*position.z;
        vec3 p=vec3(r*cos(a)+.11*sin(life*10.),2.313+r*sin(a)+.8*(life-.5),-2.631+2.62*position.z);
        spark=sin(life*3.14159)*vec3(2.4,.513+position.y*.473,.124);
        float size=.003+.005*position.y;
        vec4 mv=modelViewMatrix*vec4(p,1.);
        gl_Position=projectionMatrix*mv;
        gl_PointSize=(1.61+size*315.)*10./max(1.,-mv.z);
      }
    `,
    fragmentShader: `
      varying vec3 spark;
      void main(){
        vec2 loc=gl_PointCoord-.5;
        float ember=1.-smoothstep(.0,.44,length(vec2(loc.x*2.,loc.y)));
        gl_FragColor=vec4(spark,ember);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const embers = new T.Points(geo, mat)
  embers.frustumCulled = false
  environment.add(embers)
  return embers
}

// A damped snap settles into the detent with a small overshoot. Motion is
// evaluated at absolute elapsed time so a long frame cannot launch a piece.
export function spring(t) {
  if (t >= 0.401) return 1
  return 1 - Math.exp(-14 * t) * (cos(16 * t) + 0.875 * sin(16 * t))
}
const glide = (x) => {
  const v = max(0, min(x, 1))
  return v * v * (3 - 2 * v)
}
const carryDepth = 1.319

// Lift both gears clear of their neighbours before traversing the plate.
// The gear in the hand passes over the returning gear, including diagonal
// exchanges. Damping is confined to the final approach to the recess.
function shuttle(out, { start, target, lane }, elapsed) {
  const plane = lane ? carryDepth : 0.737
  const raised = start.z + (plane - start.z) * glide(elapsed / 0.092)
  const crossing = glide((elapsed - 0.092) / 0.183)
  out.lerpVectors(start, target, crossing)
  const lower = max(0, elapsed - 0.275)
  out.z = raised + (target.z - raised) * glide(lower / 0.117)
  out.z += 0.017 * sin(PI * glide(lower / 0.126))
}
export function armatureStage(_, wake) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(42, 1, 0.05, 94),
    picture = camera.clone()
  const clock = { value: 0 }
  const { m, key, lit } = lamplight(scene)
  scene.fog.color.setHex(0x291734)
  scene.environmentIntensity = 0.711
  key.position.set(-4.113, 5.673, 5.61)
  key.target.position.set(0.03, 2.13, 0)
  const { panel, environment, connect } = works(scene, m, clock)
  const particles = shower(environment, clock)
  const stageLOD = lightRig(environment)
  const discs = new T.Group()
  scene.add(discs)
  const gears = values.map((p) => wheel(p))
  for (const g of gears) discs.add(g.root)
  const partsLOD = detailRig(discs, 1.687)
  const selector = new T.Mesh(new T.TorusGeometry(0.578, 0.013, 6, 56), m.edge)
  const cursor = new T.Mesh(new T.TorusGeometry(0.617, 0.014, 6, 56), m.wire)
  scene.add(selector, cursor)
  const pedestal = new T.Group()
  pedestal.position.set(0, 0.419, 0.038)
  scene.add(pedestal)
  let operator,
    twist = 0,
    w,
    h,
    live = null,
    active = [],
    snapshot,
    age = 1,
    change
  function leave() {
    operator?.group.removeFromParent()
    operator?.dispose()
    operator = null
    twist = 0
  }
  function place(next, event) {
    const { board, plan, preview } = next
    const reset = !snapshot || snapshot.board.family !== board.family || snapshot.board.motor !== board.motor
    if (reset || !preview) leave()
    if (preview && !operator) {
      operator = createCreature(
        plan.rig,
        Number(BigInt(plan.genome) % 4294967296n),
        plan.anatomy,
        board.family,
      )
      pedestal.add(operator.group)
      const scale = plan.rig === 'arachnid' ? 1.414 : plan.rig === 'quadruped' ? 1.472 : 1.576
      operator.group.scale.setScalar((scale * 100) / plan.anatomy.scale_percent)
      operator.update(0.78, 0.28, 'idle')
    }
    if (event === 'call') operator?.attention(0.34, 0.16, 'accept', 1)
    if (event === 'seat' || event === 'turn') {
      age = 0
      const previous = snapshot.board
      const moved = values.filter((p) => location(previous, p) !== location(board, p))
      const top = moved.includes(live?.part) ? live.part : moved[0]
      change = gears.map(({ root }, p) => {
        const [x, y] = location(board, p)
        const [u, v] = location(previous, p)
        const z = board.seats.includes(p) ? 0.164 : 0.159
        const base = root.rotation.z,
          delta = (-board.turns[p] * PI) / 2 - base
        return {
          moving: moved.includes(p),
          lane: p === top,
          start:
            live?.part === p && live.dragged
              ? root.position.clone()
              : new T.Vector3(u, v + centre, previous.seats.includes(p) ? 0.164 : 0.159),
          target: new T.Vector3(x, y + centre, z),
          base,
          turn: Math.atan2(sin(delta), cos(delta)),
        }
      })
    } else if (reset || !event) age = 1
    live = null
    snapshot = next
    active = trace(board, plan)
    connect(plan, active.length)
    panel.visible = discs.visible = !preview
    wake()
  }
  function update(t, q, dt) {
    if (!snapshot) return
    const { board, plan, preview, selected } = snapshot
    clock.value = dt ? t : 2.418
    const tt = clock.value
    age = dt ? min(1, age + dt) : 1
    const blend = spring(age)
    lit.color.setHex(preview ? 0x97e1ff : active.length === 4 ? 0x63ffe9 : 0xffae6c)
    lit.intensity = 4.084 + active.length * 0.61 + 0.357 * sin(tt * 1.229) + 5.18 * max(0, 1 - age * 4)
    lit.position.set(preview ? 1.347 : 0.586, preview ? 2.492 : 1.046, 1.663)
    particles.geometry.setDrawRange(0, q >= 1 ? 821 : q >= 0.75 ? 525 : 214)
    selector.visible = !preview
    cursor.visible = !preview && live?.key === 'move' && live.target >= 0 && live.target != null
    if (preview) {
      pedestal.rotation.y = twist + 0.091 * sin(tt * 0.959)
      operator.update(tt, dt, 'friendly')
      return
    }
    if (cursor.visible) {
      const [x, y] = points[live.target]
      cursor.position.set(x, y + centre, 0.298)
    }
    for (const [p, g] of gears.entries()) {
      const { root } = g
      const spinning = live?.part === p && live.key === 'spin'
      const carried = live?.part === p && live.key === 'move' && live.dragged
      const [x, y] = location(board, p)
      const z = board.seats.includes(p) ? 0.164 : 0.159
      root.position.set(x, y + centre, z)
      root.rotation.set(0, 0, (-board.turns[p] * PI) / 2)
      if (age < 0.401 && change) {
        const { base, turn, moving } = change[p]
        if (moving) shuttle(root.position, change[p], age)
        root.rotation.z = base + blend * turn
      }
      if (spinning) root.rotation.z = (-board.turns[p] * PI) / 2 - live.swept
      if (carried) {
        const lift = carryDepth
        const r = (9.81 - lift) / (9.81 - depth)
        root.position.set(live.tip[0] * r, centre + live.tip[1] * r, lift)
        root.rotation.x = -0.082
      }
      if (p === selected) {
        selector.position.copy(root.position)
        selector.position.z += 0.091
      }
      g.update(tt, active.includes(p) && !carried && !spinning, p === selected, holder(board, p, plan).turn)
    }
  }
  const point = new T.Vector3(),
    ray = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 0, 1), -depth)
  function local(px, py) {
    ray.setFromCamera({ x: (px * 2) / w - 1, y: 1 - (py * 2) / h }, camera)
    if (!ray.ray.intersectPlane(plane, point)) return [NaN, NaN]
    return [point.x, point.y - centre]
  }
  function screen(x, y) {
    point.set(x, y + centre, depth).project(camera)
    return [((1 + point.x) * w) / 2, ((1 - point.y) * h) / 2]
  }
  return {
    scene,
    camera,
    picture,
    title: 'Forge',
    place,
    update,
    local,
    screen,
    resize(rect, width = innerWidth, height = innerHeight) {
      w = width
      h = height
      fit(camera, rect, w, h)
      fit(picture, { x: 0, y: 0, width: w, height: h }, w, h)
      wake()
    },
    drag(hand) {
      live = hand
      wake()
    },
    pivot(angle) {
      twist += angle
      wake()
    },
    dispose() {
      leave()
      stageLOD.dispose()
      partsLOD.dispose()
      key.shadow.dispose()
      const pool = new Set([...Object.values(m), scene.environment])
      scene.traverse((n) => {
        if (n.isInstancedMesh) n.dispose()
        if (n.geometry && !n.isSprite) pool.add(n.geometry)
        if (n.material) pool.add(n.material)
      })
      for (const obj of pool) obj?.dispose()
      scene.clear()
    },
  }
}
