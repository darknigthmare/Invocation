// Independent double precision reference using the real WebGL launch
// buffer. One row of clock inputs and 42 particles for each sampled frame.
import { inlaidSeal } from '../../web/src/seal-shards.js'
import { ritualFrame } from '../../web/src/ritual-clock.js'
const fps = Number(process.argv[2] || 60)
if (!Number.isInteger(fps) || fps < 1 || fps > 240) throw Error('Use an integer frequency in 1..240 Hz')
const chips = inlaidSeal().getAttribute('launch')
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
process.stdout.write(JSON.stringify({ frames, values }))
