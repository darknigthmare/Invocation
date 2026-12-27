import { nextStep } from './wing-plan.js'

const { PI, atan2, sin, cos, hypot } = Math
export const bearing = (from, to) => atan2(from.x - to.x, from.z - to.z)
export const distance = (from, to) => hypot(from.x - to.x, from.z - to.z)
export const unpack = (pose) => ({ x: pose.x * 0.001, y: 0, z: pose.z * 0.001, yaw: (pose.turn * PI) / 1800 })
export const shortest = (radians) => atan2(sin(radians), cos(radians))

export function mission(deck, state) {
  const { wing, crate, cargo } = state
  if (crate) return { room: crate.room, point: unpack(crate) }
  const destination = !wing.power
    ? 'gate'
    : cargo
      ? 'store'
      : wing.seed || wing.growth != null
        ? 'dome'
        : 'store'
  return { room: destination, point: deck.centres[destination] }
}
export function navigation(deck, state, saved) {
  const room = state.wing.at
  const pose = { ...deck.centres[room], yaw: 0, pitch: -0.054 }
  let guide = null
  function aim(state) {
    const target = mission(deck, state)
    const next = nextStep(state.wing, target.room)
    const goal = next ? deck.centres[next] : target.point
    const here = deck.centres[state.wing.at]
    // Aim at the centre first if a bridge turns at this landing.
    const lead =
      next && Math.abs((goal.x - here.x) * (pose.z - here.z) - (goal.z - here.z) * (pose.x - here.x)) > 8
    return lead ? here : goal
  }
  if (
    saved &&
    ['yaw', 'pitch', 'x', 'z'].every((k) => Number.isFinite(saved[k])) &&
    Math.abs(saved.pitch) <= 1.47 &&
    deck.contains(room, saved.x, saved.z)
  ) {
    pose.yaw = shortest(saved.yaw)
    pose.pitch = saved.pitch
    pose.x = saved.x
    pose.z = saved.z
  } else if (distance(pose, aim(state)) > 0.1) pose.yaw = bearing(pose, aim(state))
  const stop = () => {
    guide = null
  }
  function turn(dx, dy) {
    if (!dx && !dy) return
    stop()
    pose.yaw = shortest(pose.yaw + dx)
    pose.pitch = Math.min(1.47, Math.max(-1.47, pose.pitch + dy))
  }
  function follow(state) {
    if (guide) return stop()
    const { room, point } = mission(deck, state)
    const list = deck.itinerary(state.wing.at, room, point)
    if (list.length > 1) {
      // Do not turn around if already on the right half-bridge.
      const here = list[0],
        to = list[1]
      const dx = to.x - here.x,
        dz = to.z - here.z
      if (
        dx * (pose.x - here.x) + dz * (pose.z - here.z) >= 0 &&
        Math.abs(dx * (pose.z - here.z) - dz * (pose.x - here.x)) < 6
      )
        list.shift()
    }
    guide = list
  }
  function travel(state, dx, dz, time, fast = false) {
    const at = state.wing.at
    const before = { ...pose }
    const manual = hypot(dx, dz) > 0.023
    if (manual) stop()
    const weight = state.cargo && !state.crate
    const obstacle = state.crate ? unpack(state.crate) : null
    if (guide && obstacle && distance(pose, obstacle) <= 1.115) {
      pose.pitch = -0.84
      pose.yaw = bearing(pose, obstacle)
      stop()
      return { distance: 0 }
    }
    const speed = weight ? (fast ? 3.14 : 2.41) : fast ? 4.7 : 2.908
    if (guide) {
      let point = guide[0]
      while (guide.length > 1 && distance(pose, point) < 0.031) {
        guide.shift()
        point = guide[0]
      }
      const close = guide.length === 1 && !!state.crate
      const delta = distance(pose, point)
      const want = delta > 0.016 ? bearing(pose, point) : pose.yaw
      pose.yaw = shortest(pose.yaw + shortest(want - pose.yaw) * Math.min(1, time * 9))
      pose.pitch += ((close && delta < 2.9 ? -0.726 : -0.054) - pose.pitch) * Math.min(1, time * 8)
      if (delta <= (close ? 1.115 : 0.031)) {
        pose.yaw = want
        if (close) pose.pitch = -0.726
        stop()
        return { distance: 0 }
      }
      const k =
        Math.min(
          delta,
          speed * time * (weight ? 1.09 : 1),
          obstacle ? Math.max(0.011, distance(pose, obstacle) - 1.065) : Infinity,
        ) / delta
      const collision = deck.slide(
        pose,
        (point.x - pose.x) * k,
        (point.z - pose.z) * k,
        deck.person,
        obstacle,
      )
      if (collision && distance(pose, before) < 0.002) stop()
    } else if (manual) {
      const c = cos(pose.yaw),
        s = sin(pose.yaw)
      const amount = (speed * time) / Math.max(1, hypot(dx, dz))
      deck.slide(pose, (dx * c + dz * s) * amount, (dz * c - dx * s) * amount, deck.person, obstacle)
    }
    const next = deck.locate(pose.x, pose.z, deck.person, at)
    if (!next) {
      Object.assign(pose, before)
      stop()
      return { distance: 0 }
    }
    return { distance: distance(before, pose), pass: next !== at ? next : null, before }
  }
  return {
    pose,
    turn,
    follow,
    travel,
    stop,
    aim,
    get guided() {
      return !!guide
    },
  }
}
