import * as T from 'three'
import { buildBridges } from './gantry-masonry.js'
import { cargoModel } from './gantry-chest.js'
import { createDeck, launch } from './gantry-floor.js'
import { bearing, distance, mission, navigation, shortest, unpack } from './gantry-walk.js'
import { impact, sound } from './sound.js'

const { sin, PI } = Math
const { smoothstep, clamp } = T.MathUtils

export function createGantry(game, settings, redraw, dispatch) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(64, 1, 0.04, 110)
  const { state, catalog } = game
  const deck = createDeck({ ...state.wing.rooms }, catalog.gantry)
  const nav = navigation(deck, state, game.gantryPose)
  const pose = nav.pose
  const art = buildBridges(scene, deck)
  const orders = state.orders.filter((o) => state.cargo?.includes(o.id))
  let chest = orders.length ? cargoModel(scene, orders.length) : null
  const steps = { progress: 0, stride: 0 }
  let flying = null,
    opening = null,
    pending = '',
    signature = '',
    glance = null,
    turn = null,
    done = false
  let age = 0
  function note(save = false) {
    game.gantryPose = { ...pose }
    // A crossing already committed the room. Keep the final metres as well,
    // even if the player reloads immediately on reaching the unloading spot.
    if (save && !pending && !game.pending && !done && game.place === 'gantry') game.record('auto')
  }
  function resize(aspect) {
    camera.aspect = aspect
    camera.fov = 64 + clamp((1 - aspect) * 2, 0, 1) * 24
    camera.updateProjectionMatrix()
  }
  function snapshot() {
    const current = game.state
    const goal = mission(deck, current)
    const far = distance(pose, goal.point)
    const here = current.wing.at
    const grounded = !!current.crate
    return {
      room: here,
      goal: goal.room,
      grounded,
      near: grounded && far <= deck.reach - 0.002,
      carrying: !!current.cargo && !grounded,
      guided: nav.guided,
      catching: !!flying,
      settled: distance(pose, deck.centres[here]) < 2.63,
      distance: far,
      bearing: shortest(bearing(pose, nav.aim(current)) - pose.yaw),
    }
  }
  function watch() {
    const { room, goal, near, grounded, carrying, guided, catching, settled, distance, bearing } = snapshot()
    const key = [room, goal, near, grounded, carrying, guided, catching, settled].join()
    if (key !== signature) {
      signature = key
      redraw()
    }
    const label = document.getElementById('gantry-range')
    if (label) {
      const next = distance.toFixed(1).replace('.', ',') + ' m'
      if (label.textContent !== next) label.textContent = next
      label.parentElement.style.setProperty('--course', -bearing + 'rad')
    }
  }
  function travel(dx, dz, dt, raw, fast) {
    if (done || pending || flying || game.pending) return
    const moving = nav.guided || steps.stride > 0
    const tick = nav.guided ? Math.min(raw, 0.35) : dt
    const move = nav.travel(game.state, dx, dz, tick, fast)
    steps.progress += move.distance * 1.472
    steps.stride = move.distance > 0.001 ? 1 : 0
    if (steps.progress >= 1) {
      steps.progress %= 1
      sound('step')
    }
    if (move.distance || nav.guided) glance = null
    note(moving && !nav.guided && !steps.stride && !move.pass)
    if (move.pass) {
      pending = move.pass
      dispatch('gantry-pass:' + move.pass).finally(() => {
        pending = ''
        if (done || game.place !== 'gantry') return
        if (game.state.wing.at !== move.pass) {
          Object.assign(pose, move.before)
          nav.stop()
        }
        note()
        watch()
      })
    }
  }
  function carry() {
    const dist = 1.008 + clamp((1 - camera.aspect) * 2, 0, 1) * 0.245
    return deck.carry(pose, 0, dist)
  }
  function knock(material, force, body) {
    if (!settings.motion) return
    impact(material, Math.min(0.94, force / 18), [body.x, body.y + 0.1, body.z])
  }
  function look(yaw, pitch) {
    if (settings.motion) glance = { yaw, pitch, from: pose.yaw, rise: pose.pitch, start: age }
    else {
      pose.yaw = yaw
      pose.pitch = pitch
      note()
    }
  }
  function lift() {
    recover()
    look(pose.yaw, -0.084)
    if (!settings.motion) note(true)
  }
  function drop(lob) {
    nav.stop()
    const origin = carry()
    const prediction = launch(deck, origin, pose, orders, lob)
    prediction.advance(3)
    const result = deck.ground(prediction.body)
    if (settings.motion) flying = launch(deck, origin, pose, orders, lob)
    else impact('wood', 0.55, [result.x * 0.001, 0.07, result.z * 0.001])
    look(bearing(pose, prediction.body), -Math.atan2(1.37, distance(pose, prediction.body)))
    return result
  }
  function recover() {
    flying = turn = glance = null
    nav.stop()
  }
  function rotate() {
    if (!game.state.crate) return
    const p = unpack(game.state.crate)
    impact('wood', 0.32, [p.x, 0.11, p.z])
    if (settings.motion) turn = { start: age, initial: p.yaw }
  }
  function follow() {
    nav.follow(game.state)
    watch()
  }
  function present() {
    nav.stop()
    if (!chest) return
    opening = { start: age, body: carry() }
  }
  function update(raw, quality, photo = false) {
    const motion = settings.motion
    const delta = photo ? 0 : Math.min(0.36, raw)
    age += delta
    const t = motion ? age : 0.714
    const { cargo, crate, wing } = game.state
    if (flying && (!motion || flying.advance(delta, knock))) flying = null
    if (turn && (!motion || age - turn.start > 0.336)) turn = null
    if (glance) {
      const u = motion ? smoothstep(age - glance.start, 0, 0.423) : 1
      pose.yaw = glance.from + shortest(glance.yaw - glance.from) * u
      pose.pitch = T.MathUtils.lerp(glance.rise, glance.pitch, u)
      note()
      if (u >= 1) {
        glance = null
        note(true)
      }
    }
    const sway = motion ? steps.stride : 0
    camera.position.set(pose.x, 1.65 + 0.026 * sway * sin(steps.progress * PI * 2), pose.z)
    camera.rotation.set(pose.pitch, pose.yaw, 0, 'YXZ')
    camera.updateMatrixWorld(true)
    art.update(
      camera.position,
      t,
      motion,
      wing.power,
      !!settings.shadows && settings.cinema && quality >= 0.75,
    )
    art.detail(!photo && settings.meshLOD && quality < 0.85)
    if (chest) {
      const inHand = !!cargo && !crate && !flying
      const body = flying?.body ?? (crate ? unpack(crate) : carry())
      if (turn && crate) body.yaw = turn.initial + PI * 0.5 * smoothstep(age - turn.start, 0, 0.336)
      if (inHand && motion) body.y += 0.005 * sin(t * 3.1) + sway * 0.016 * sin(steps.progress * PI * 2)
      if (opening) {
        const dt = age - opening.start
        chest.update(opening.body, t, false, motion ? smoothstep(dt, 0.049, 0.55) : 1, 0)
        if (dt >= 1.466 || !motion) {
          chest.dispose()
          chest = null
          opening = null
        }
      } else {
        chest.frame.visible = !!cargo
        chest.update(body, t, inHand, 0, bearing(pose, nav.aim(game.state)), sway)
      }
    }
    if (!photo) watch()
  }
  function rotateView(dx, dy) {
    if (!dx && !dy) return
    glance = null
    nav.turn(dx, dy)
    note()
  }
  function pick(ndc, ray) {
    if (!game.state.crate || !chest || flying) return false
    ray.setFromCamera(ndc, camera)
    return !!ray.intersectObject(chest.frame, true).length
  }
  function dispose() {
    done = true
    chest?.dispose()
    art.dispose()
    const assets = new Set()
    scene.traverse((o) => {
      if (o.isInstancedMesh) o.dispose()
      if (o.geometry && !o.isSprite) assets.add(o.geometry)
      if (o.material && !art.materials.includes(o.material)) assets.add(o.material)
    })
    for (const a of assets) a.dispose()
    scene.clear()
  }
  note()
  return {
    scene,
    camera,
    resize,
    snapshot,
    turn: rotateView,
    travel,
    follow,
    drop,
    lift,
    present,
    rotate,
    recover,
    update,
    pick,
    dispose,
    get passing() {
      return pending
    },
    get active() {
      return !!(steps.stride || nav.guided || pending || flying || glance || turn || opening)
    },
    position() {
      return { x: Math.round(pose.x * 1e3), z: Math.round(pose.z * 1e3) }
    },
    detail(q, photo) {
      art.detail(!photo && settings.meshLOD && q < 0.85)
    },
  }
}
