// Verify the screen-space metre at the turntable axis and the full orbit of
// the visible meshes in the studio. Does not require a graphics context.
import { Vector3 } from 'three'
import { specimens, priorities } from './cast.mjs'
import { studio, scaleView } from './src/clay-stage.js'
import { portraitBounds } from './src/portrait-stage.js'
import { orbitProfile } from './src/portrait-framing.js'
const test = studio(() => {}, false)
test.pose.fixed = true
const summary = {
  models: 0,
  poses: 0,
  measures: 0,
  metreError: 0,
  height: 0,
  radius: 0,
  horizontal: 0,
  vertical: 0,
}
const screens = [
  [1440, 940, 8, 122, 960, 730],
  [1024, 728, 8, 120, 650, 510],
  [667, 320, 8, 97, 332, 184],
  [320, 688, 8, 100, 304, 168],
]
for (const s of specimens) {
  if (process.argv.includes('--sample') && !priorities.has(s.id)) continue
  test.set({ genome: { rig: s.rig, seed: s.seed, family: s.id }, anatomy: s.anatomy })
  summary.models++
  const root = test.scene.children.at(-1)
  for (const [mood, t] of [0, 0.27, 1.36, 1.37, 0.85].entries()) {
    test.pose.mood = mood
    const [width, height, x, y, w, h] = screens[summary.poses % screens.length]
    globalThis.innerWidth = width
    globalThis.innerHeight = height
    const { aim, pitch, distance } = scaleView(w, h)
    test.size({ x, y, width: w, height: h })
    test.update(t, 1, 0.5)
    for (let i = 0; i < 5; i++) {
      const origin = new Vector3(0, i, 0).project(test.camera)
      const error = Math.hypot(
        ((origin.x + 1) * width) / 2 - (x + w / 2),
        ((1 - origin.y) * height) / 2 - (y + h / 2 + (aim - i) * pitch),
      )
      summary.metreError = Math.max(summary.metreError, error)
      summary.measures++
    }
    const bounds = portraitBounds(root)
    const bands = orbitProfile(root, bounds)
    if (!bands.length) throw Error(s.id)
    for (const { lo, hi, r } of bands) {
      // For a rotating ring the furthest horizontal projection is at
      // cos(yaw)=radius / distance, while vertical reach peaks up front.
      const lateral = r / Math.sqrt(1 - (r / distance) ** 2)
      const vertical = Math.max(aim - lo, hi - aim) / (1 - r / distance)
      summary.height = Math.max(summary.height, hi)
      summary.radius = Math.max(summary.radius, r)
      summary.horizontal = Math.max(summary.horizontal, (lateral * 2) / 7.7)
      summary.vertical = Math.max(summary.vertical, (vertical * 2) / 6.25)
    }
    summary.poses++
  }
}
test.dispose()
console.log(JSON.stringify(summary))
if (summary.metreError > 1e-6 || summary.horizontal >= 1 || summary.vertical >= 1) process.exitCode = 1
