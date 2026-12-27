// Coordinates in metres relative to the mortar floor. One step always
// represents 1/120 s so resumed frames never impart an artificial impulse.
export function chips() {
  const bodies = []
  const tick = 1 / 120
  let age = 2,
    bank = 0
  function strike(stage, count, animated) {
    bodies.length = 0
    age = animated ? 0 : 2
    bank = 0
    const n = count * (7 + stage * 3)
    for (let i = 0; i < n; ++i) {
      const theta = i * 2.399963 + stage * 0.47
      const x = Math.cos(theta),
        z = Math.sin(theta)
      const r = 0.18 + Math.sqrt((i + 0.5) / n) * 0.444
      const size = (0.07 + 0.016 * Math.sin(i * 37.1)) * (1 - 0.139 * stage)
      const kick = 0.92 + 0.57 * Math.sin(theta * 6.37)
      bodies.push({
        x: r * x,
        z: r * z,
        y: size,
        r: size,
        vx: x * kick,
        vz: z * kick,
        vy: 1.75 + 1.09 * Math.cos(i * 13.187 + stage),
        spin: 18 * Math.sin(i * 2.863),
        angle: theta,
      })
    }
  }
  function constrain(a, hammer) {
    const norm = Math.hypot(a.x, a.z)
    const limit = 0.731 - a.r + Math.min(0.13, Math.max(0, a.y) * 0.25)
    const inner = a.y + a.r > hammer ? 0.219 + a.r : 0
    if (norm > limit || norm < inner) {
      const x = norm ? a.x / norm : 1,
        z = norm ? a.z / norm : 0
      const along = a.vx * x + a.vz * z
      const target = norm > limit ? limit : inner
      a.x = x * target
      a.z = z * target
      if (along * (norm - target) > 0) {
        a.vx -= 1.42 * along * x
        a.vz -= 1.42 * along * z
        a.spin *= -0.42
      }
    }
    if (a.y < a.r) {
      a.y = a.r
      a.vy = a.vy < -0.26 ? -0.31 * a.vy : 0
      a.vx *= 0.83
      a.vz *= 0.83
      a.spin *= 0.72
    }
  }
  function collision(a, b) {
    const dx = b.x - a.x,
      dy = b.y - a.y,
      dz = b.z - a.z
    const sum = a.r + b.r
    const dist2 = dx * dx + dy * dy + dz * dz
    if (dist2 >= sum * sum || dist2 < 1e-12) return
    const d = Math.sqrt(dist2)
    const x = dx / d,
      y = dy / d,
      z = dz / d
    const massA = a.r ** 3,
      massB = b.r ** 3,
      fa = massB / (massA + massB),
      fb = 1 - fa
    const move = sum - d
    a.x -= x * fa * move
    a.y -= y * fa * move
    a.z -= z * fa * move
    b.x += x * fb * move
    b.y += y * fb * move
    b.z += z * fb * move
    const impulse = Math.min(0, (b.vx - a.vx) * x + (b.vy - a.vy) * y + (b.vz - a.vz) * z) * 1.32
    a.vx += fa * x * impulse
    a.vy += fa * y * impulse
    a.vz += fa * z * impulse
    b.vx -= fb * x * impulse
    b.vy -= fb * y * impulse
    b.vz -= fb * z * impulse
  }
  function integrate(hammer) {
    for (const a of bodies) {
      a.vy -= 9.81 * tick
      a.x += a.vx * tick
      a.y += a.vy * tick
      a.z += a.vz * tick
      a.angle += a.spin * tick
      constrain(a, hammer)
    }
    for (let i = 0; i < bodies.length; i++) {
      for (let j = i + 1; j < bodies.length; j++) collision(bodies[i], bodies[j])
      constrain(bodies[i], hammer)
    }
  }
  function update(dt, hammer) {
    if (age >= 1.5) return false
    age += dt
    bank += Math.min(0.125, dt)
    while (bank + 1e-9 >= tick) {
      integrate(hammer)
      bank -= tick
    }
    return true
  }
  return {
    strike,
    update,
    bodies,
    get age() {
      return age
    },
  }
}
