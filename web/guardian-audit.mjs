// Independent CPU reconstruction of the mantle shader and the optical pivots.
// The exported GLB is read back separately, using skinning and morph weights.
import { ocular } from './src/current-sculpt.js'

const { cos, sin } = Math
export function evaluatePose({ pos, signals }, pose, eye, visit) {
  const { phase: t, sx, sy, rx, rz, y: rise, blink } = pose
  const cz = cos(rz),
    sz = sin(rz),
    cx = cos(rx),
    sine = sin(rx)
  const pivot = eye && ocular(eye.side, eye.warm)
  const angle = pivot && pivot.angle + (eye.warm ? 0.2 : -0.2) + 0.066 * cos(t * 1.86)
  const ce = cos(angle),
    se = sin(angle)
  for (let i = 0, j = 0; i < pos.length; i += 3, j += 4) {
    const amp = signals[j + 1],
      f = signals[j + 2]
    let u, v, w
    if (eye) {
      const x = pos[i] - pivot.x,
        z = pos[i + 2] - pivot.z
      u = pivot.x + ce * x + se * z
      v = pivot.y + (pos[i + 1] - pivot.y) * (1.08 - 0.911 * blink)
      w = pivot.z - se * x + ce * z
    } else {
      u = pos[i] + 0.644 * amp * sin(2.15 * t + f)
      v = pos[i + 1] + 0.5 * amp * cos(2.63 * t + f)
      w = pos[i + 2] + amp * sin(1.63 * t + f)
    }
    const a = u * sx * sz + v * sy * cz
    visit(i, u * sx * cz - v * sy * sz, a * cx - w * sine + rise, a * sine + w * cx)
  }
}
