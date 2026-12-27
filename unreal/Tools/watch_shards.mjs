// Independent double precision reference using the real WebGL launch
// buffer. One row of clock inputs and 42 particles for each sampled frame.
import { inlaidSeal, scatter } from '../../web/src/seal-shards.js'
import { ritualFrame } from '../../web/src/ritual-clock.js'
const fps = Number(process.argv[2] || 60)
if (!Number.isInteger(fps) || fps < 1 || fps > 240) throw Error('Use an integer frequency in 1..240 Hz')
const geometry = inlaidSeal()
const { launch: chips, position, bevel } = geometry.attributes
if (chips.count !== 4 + 42 * 24) throw Error('Incompatible launch attributes')
const { sin, cos, exp, max, min, PI } = Math
function fade(x) {
  const t = max(0, min(1, x))
  return 1 - t * t * (3 - 2 * t)
}
const frames = [],
  values = []
for (let tick = 0; tick / fps < 3.6; tick++) {
  const f = ritualFrame(tick / fps)
  frames.push([f.age, f.phase + f.progress])
  for (let i = 4; i < chips.count; i += 24) {
    const a = chips.getX(i),
      speed = chips.getZ(i)
    const dt = max(0, tick / fps - chips.getY(i))
    const flight = speed / 4.905
    const t = min(dt, flight),
      rebound = max(0, min(dt - flight, 0.24 * flight))
    const h = speed * t + 0.24 * speed * rebound - 4.905 * (t * t + rebound * rebound)
    const drag = 1 - exp(-1.48 * dt)
    const r = 168 + 100 * chips.getW(i) * drag
    const angle = a + 0.12 * drag * cos(3 * a)
    values.push([
      -r * cos(angle),
      -r * sin(angle),
      8.1 + 100 * max(0, h),
      (2 * PI * t) / flight + 0.44 * sin((PI * rebound) / (0.24 * flight)),
      2 * sin((PI * t) / flight) * sin(a * 19),
      fade((f.phase + f.progress - 3) / (0.85 + 0.11 * sin(7 * a))),
      fade(Math.abs(dt - flight) / 0.13),
    ])
  }
}
const cameras = [
  [0, 8],
  [0, 0],
  [-4.8, -0.16],
  [0.55, -4.4],
]
if (process.argv[3] === '--shader') {
  const inputs = { scatter, cameras, frames, fps }
  for (const [name, attr] of Object.entries(geometry.attributes))
    inputs[name] = Array.from(attr.array.slice(4 * attr.itemSize))
  process.stdout.write(JSON.stringify(inputs))
} else if (process.argv[3] === '--mesh') {
  const result = new Float32Array(values.length * 24 * 6)
  let index = 0
  for (const [n, [x, y, z, tumble, roll, scale, impact]] of values.entries()) {
    const tick = Math.floor(n / 42)
    const cue = frames[tick][1]
    const envelope = (1 - fade(cue / 0.42)) * fade((cue - 2.85) / 1.15)
    const [ex, ez] = cameras[tick % 4]
    const radius = Math.hypot(x, y)
    const view = (x * ez - y * ex) / (radius * max(0.01, Math.hypot(ex, ez)))
    const alpha =
      0.62 *
      scale *
      (1 - 0.7 * (1 - fade((view - 0.55) / 0.44)) * (1 - fade((z - 49.1) / 59))) *
      (1 + 0.68 * impact) *
      envelope *
      (tick % 5 === 0 ? 0.26 : 1)
    for (let k = 0; k < 24; k++) {
      const i = 4 + 24 * (n % 42) + k
      const dx = position.getX(i)
      const dy = position.getY(i)
      const dz = position.getZ(i)
      const depth = sin(tumble) * dy + cos(tumble) * dz
      const radial = sin(roll) * dx + cos(roll) * depth
      const tangent = cos(roll) * dx - sin(roll) * depth
      result[index++] = x + (100 * scale * (x * radial - y * tangent)) / radius
      result[index++] = y + (100 * scale * (y * radial + x * tangent)) / radius
      result[index++] = z + 100 * scale * (cos(tumble) * dy - sin(tumble) * dz)
      result[index++] = bevel.getX(i)
      result[index++] = bevel.getY(i)
      result[index++] = alpha
    }
  }
  process.stdout.write(Buffer.from(result.buffer))
} else process.stdout.write(JSON.stringify({ frames, values }))
