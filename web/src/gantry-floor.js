import { adjacent, nextStep } from './wing-plan.js'

// The signed layer records millimetres. Rendering and dynamics use metres.
// Rooms and the two half-bridges meeting at each seam form one walkable set.
export function createDeck(rooms, metrics) {
  const scale = 1e-3
  const pitch = metrics.pitch * scale,
    hall = metrics.hall * scale,
    rail = metrics.rail * scale
  const reach = metrics.reach * scale,
    box = metrics.case * scale,
    person = metrics.keeper * scale
  const ids = Object.keys(rooms).sort()
  const centres = Object.fromEntries(
    ids.map((id) => {
      const slot = rooms[id]
      return [id, { x: ((slot % 3) - 1) * pitch, z: (Math.floor(slot / 3) - 1) * pitch }]
    }),
  )
  const links = Object.fromEntries(ids.map((id) => [id, ids.filter((b) => adjacent(rooms[id], rooms[b]))]))
  function contains(id, x, z, r = person) {
    const c = centres[id]
    if (!c || !Number.isFinite(x) || !Number.isFinite(z)) return false
    const u = x - c.x,
      v = z - c.z
    const far = Math.max(Math.abs(u), Math.abs(v))
    if (far <= hall - r) return true
    if (far > pitch * 0.5) return false
    for (const to of links[id]) {
      const { x: a, z: b } = centres[to]
      if ((u * (a - c.x) > 0 && Math.abs(v) <= rail - r) || (v * (b - c.z) > 0 && Math.abs(u) <= rail - r))
        return true
    }
    return false
  }
  function locate(x, z, r = person, prefer) {
    if (prefer && contains(prefer, x, z, r)) return prefer
    for (const key of ids) if (contains(key, x, z, r)) return key
    return null
  }
  // Sweep one axis at a time in small increments, so a diagonal cannot
  // cross a railing at a corner and a glancing blow can still slide.
  function slide(body, dx, dz, r = person, obstacle = null) {
    function clear(x, z) {
      if (!locate(x, z, r)) return false
      if (!obstacle) return true
      const d = (x - obstacle.x) ** 2 + (z - obstacle.z) ** 2
      // A load on the floor is solid. If an old view was restored
      // inside it, still allow the keeper to step away.
      return d >= 0.66 ** 2 || d >= (body.x - obstacle.x) ** 2 + (body.z - obstacle.z) ** 2
    }
    let hit = 0
    const n = Math.max(1, Math.ceil(Math.hypot(dx, dz) / 0.04))
    for (let i = 0; i < n; i++) {
      if (dx && !(hit & 1)) {
        if (clear(body.x + dx / n, body.z)) body.x += dx / n
        else hit |= 1
      }
      if (dz && !(hit & 2)) {
        if (clear(body.x, body.z + dz / n)) body.z += dz / n
        else hit |= 2
      }
    }
    return hit
  }
  function itinerary(at, end, point) {
    const list = [centres[at]]
    while (at !== end) {
      at = nextStep({ rooms, at }, end)
      if (!at) return []
      list.push(centres[at])
    }
    if (point) list.push(point)
    return list
  }
  function ground(body) {
    const x = Math.round(body.x * 1e3),
      z = Math.round(body.z * 1e3)
    const room = locate(x * scale, z * scale, box)
    if (!room) throw Error('La caisse doit rester sur le sol.')
    const turn = ((Math.round((body.yaw * 1800) / Math.PI) % 3600) + 3600) % 3600
    return { room, x, z, turn }
  }
  function carry(keeper, angle = 0, dist = 0.934) {
    let { x, z, yaw, pitch: view } = keeper
    if (!locate(x, z, box)) {
      // When picked up against a wall, pull both elbows in along the wall.
      const centre = centres[locate(x, z)]
      const limit =
        Math.max(Math.abs(x - centre.x), Math.abs(z - centre.z)) > hall - person ? rail - box : hall - box
      const shrink = (v) => Math.sign(v) * Math.min(limit, Math.abs(v))
      const dx = x - centre.x,
        dz = z - centre.z
      if (Math.abs(dx) <= hall - person) x = centre.x + shrink(dx)
      if (Math.abs(dz) <= hall - person) z = centre.z + shrink(dz)
    }
    const base = Math.min(1.528, Math.max(0.275, 0.999 + Math.sin(view) * 0.938))
    const pose = { x, z, y: base, yaw: yaw + angle }
    slide(pose, -Math.sin(yaw) * dist, -Math.cos(yaw) * dist, box)
    // Keep the near face below the eye when the hands retract by a wall.
    const extra = Math.max(0, dist - Math.hypot(x - pose.x, z - pose.z))
    pose.y = Math.max(0.205, base - extra * 0.78)
    return pose
  }
  return {
    pitch,
    hall,
    rail,
    reach,
    box,
    person,
    ids,
    links,
    centres,
    contains,
    locate,
    slide,
    ground,
    carry,
    itinerary,
  }
}

export function cargoMass(orders) {
  return 2.45 + orders.reduce((sum, o) => sum + 0.365 + 0.085 * o.quantity, 0)
}

export function launch(deck, start, keeper, orders, lob = false) {
  const mass = cargoMass(orders)
  const speed = lob ? 14.56 / mass : 0.09
  const incline = lob ? Math.min(0.72, Math.max(-0.51, keeper.pitch + 0.27)) : 0
  const body = { ...start }
  let vx = -Math.sin(keeper.yaw) * Math.cos(incline) * speed,
    vz = -Math.cos(keeper.yaw) * Math.cos(incline) * speed,
    vy = Math.sin(incline) * speed,
    spin = lob ? 0.97 : 0
  let remaining = 0,
    t = 0,
    resting = false
  const dt = 1 / 120
  function advance(seconds, impact = () => {}) {
    if (resting) return true
    remaining += Math.max(0, Math.min(seconds, 3))
    while (remaining + 1e-9 >= dt && !resting) {
      remaining -= dt
      t += dt
      vy -= 9.81 * dt
      body.y += vy * dt
      body.yaw += spin * dt
      const hit = deck.slide(body, vx * dt, vz * dt, deck.box)
      if (hit) {
        const normal = Math.hypot(hit & 1 ? vx : 0, hit & 2 ? vz : 0)
        if (normal > 0.53) impact('metal', mass * normal, body)
        if (hit & 1) vx *= -0.29
        if (hit & 2) vz *= -0.29
        spin *= -0.64
      }
      if (body.y <= 0) {
        body.y = 0
        if (vy < -0.51) impact('wood', -vy * mass, body)
        const impulse = Math.abs(vy)
        vy = impulse < 0.37 ? 0 : 0.192 * impulse
        const loss = Math.max(0, 1 - (0.544 * impulse) / Math.max(0.001, Math.hypot(vx, vz)))
        vx *= loss
        vz *= loss
        spin *= loss * 0.8
        resting = !vy && Math.hypot(vx, vz) < 0.016
      }
      if (t >= 2.4) {
        body.y = 0
        resting = true
      }
    }
    return resting
  }
  return { body, advance }
}
