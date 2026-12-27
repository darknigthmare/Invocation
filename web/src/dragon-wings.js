import * as T from 'three'
import { markMembrane } from './subsurface.js'

const { sin, cos, PI } = Math
const { lerp } = T.MathUtils

// The membrane shares the same Bezier curves as the supporting fingers.
// Each extra pair has its own wrist, beat phase and silhouette.
export function makeWings(ctx, torso) {
  const {
    joint,
    panel,
    paint,
    quill,
    jewel,
    anatomy,
    moves,
    pose,
    skin,
    dark,
    sail,
    light,
    fire,
    gold,
    ivory,
  } = ctx
  const split = anatomy.wings === 4
  for (const sign of [-1, 1])
    for (const lower of split ? [false, true] : [false]) {
      const wing = joint(torso, 0.194 * sign, lower ? -0.01 : 0.18, -0.07)
      wing.name = 'Wing:' + (lower ? 'lower' : 'upper') + ':' + sign
      wing.scale.x = sign
      const wrist = lower ? [0.73, 0.116, -0.317] : [0.942, 0.832, -0.284]
      const elbow = lower ? [0.47, -0.164, -0.29] : [0.474, 0.349, -0.377]
      const tips = lower
        ? [
            [0, 0, 0],
            [0.31, -0.545, -0.81],
            [0.79, -0.738, -0.72],
            [1.235, -0.56, -0.44],
            [1.647, -0.249, -0.128],
            [1.629, 0.158, -0.043],
          ]
        : split
          ? [
              [0, 0, 0],
              [0.416, 0.134, -0.65],
              [1.01, 0.185, -0.471],
              [1.603, 0.337, -0.284],
              [1.934, 0.717, -0.153],
              [1.878, 1.065, -0.127],
            ]
          : [
              [0, 0, 0],
              [0.495, -0.596, -0.78],
              [1.119, -0.742, -0.569],
              [1.68, -0.404, -0.282],
              [1.951, 0.221, -0.173],
              [1.896, 0.881, -0.127],
            ]
      const curve = tips.map((tip, i) => {
        if (!i) return new T.QuadraticBezierCurve3(...[wrist, elbow, tip].map((p) => new T.Vector3(...p)))
        const bend = lower ? 0.082 : 0.135
        const mid = tip.map(
          (v, k) => lerp(wrist[k], v, 0.57) + [bend, bend * (i === 5 ? 1.45 : 1), -0.088][k],
        )
        return new T.QuadraticBezierCurve3(...[wrist, mid, tip].map((p) => new T.Vector3(...p)))
      })
      const color = new T.Color(sail),
        base = new T.Color(dark),
        edge = new T.Color(light)
      const mixed = new T.Color()
      const scallop = lower || split ? 0.129 : 0.212
      for (let i = 1; i < tips.length; i++) {
        const sheet = (u, v) => {
          const a = curve[i - 1].getPoint(v),
            b = curve[i].getPoint(v)
          const belly = sin(PI * u)
          const p = a.lerp(b, u)
          p.y += scallop * belly * v ** 3 * (1 - 0.12 * i)
          p.x -= scallop * belly * v ** 3 * 0.125 * i
          p.z -= belly * (0.075 + 0.036 * sin(v * PI)) * v + 0.008 * sin(u * 6 * PI) * v
          return p.toArray()
        }
        const web = panel(16, 12, sheet)
        paint(wing, web, (u, v) => {
          // Darkened attachment at the wrist, alternating translucent ribs,
          // copper along the scalloped ends.
          const streaks = 0.85 + 0.084 * sin(u * 22 * PI + sin(v * 4)) + 0.074 * cos(53 * u + 7 * v)
          const tint = mixed.copy(base).lerp(color, (0.22 + 0.65 * sin(u * PI)) * streaks)
          tint.lerp(edge, Math.pow(v, 4) * (0.16 + 0.51 * sin(u * PI)))
          return tint.multiplyScalar(0.47 + 0.57 * v)
        })
        markMembrane(web)
        const seam = Array.from({ length: 10 }, (_, k) => sheet(k / 9, 1))
        quill(wing, gold, seam, [0.004, 0.008, 0.004], 12, 4)
        for (let k = 1; k <= 5; k++) {
          const [x, y, z] = sheet(k / 6, 0.931)
          jewel(wing, gold, x, y, z + 0.006, 0.009, 0.023, -0.4 + 0.22 * i)
        }
        // Fine curved veins split from each finger into the bays.
        for (let n = 1; n < 4; n++) {
          const v = n * 0.191
          const twig = Array.from({ length: 5 }, (_, k) => {
            const p = sheet(1 - 0.125 * k, v + 0.086 * k)
            p[2] += 0.004
            return p
          })
          quill(wing, n === 1 ? skin : dark, twig, [0.012, 0.006, 0], 7, 4)
        }
        const rib = curve[i].getPoints(10).map((p) => p.toArray())
        const tip = tips[i]
        quill(
          wing,
          i === 5 ? skin : dark,
          rib,
          i === 5 ? [0.074, 0.042, 0.016] : [0.042, 0.019, 0.008],
          15,
          7,
        )
        const glint = rib.map(([x, y, z], j) => [x, y, z + lerp(i === 5 ? 0.069 : 0.041, 0.008, j / 10)])
        quill(wing, gold, glint, [0.004, 0.006, 0.002], 11, 4)
        const v = curve[i].getTangent(1)
        quill(
          wing,
          ivory,
          [
            tip,
            [tip[0] + v.x * 0.064, tip[1] + v.y * 0.065, tip[2] + 0.01],
            [tip[0] + v.x * 0.102, tip[1] + v.y * 0.12 - 0.048, tip[2] + 0.035],
          ],
          [0.018, 0.011, 0],
          6,
          6,
        )
        const p = curve[i].getPoint(0.51)
        jewel(wing, i === 5 ? gold : skin, p.x, p.y, p.z + 0.022, 0.025, 0.048, (i - 3) * 0.51)
      }
      const limb = curve[0].getPoints(12).map((p) => p.toArray())
      quill(wing, skin, limb, [0.078, 0.081, 0.099, 0.098], 18, 9)
      quill(
        wing,
        gold,
        limb.map(([x, y, z], k) => [x, y, z + 0.078 + 0.0018 * k]),
        [0.011, 0.014, 0.009],
        16,
        5,
      )
      for (let k = 0; k < 6; k++) {
        const p = curve[0].getPoint(0.1 + k * 0.132)
        const x = p.x,
          y = p.y,
          z = p.z
        quill(
          wing,
          k % 2 ? skin : dark,
          [
            [x, y, z],
            [x - 0.069, y + 0.086, z - 0.017],
            [x - 0.175, y + 0.15 - k * 0.014, z - 0.019],
          ],
          [0.063, 0.041, 0],
          8,
          6,
        )
        jewel(wing, k % 2 ? ivory : gold, x, y, z + 0.087, 0.021, 0.044, -0.59)
      }
      const [x, y, z] = wrist
      quill(
        wing,
        ivory,
        [
          wrist,
          [x + 0.015, y + 0.089, z + 0.028],
          [x - 0.019, y + 0.184, z + 0.059],
          [x - 0.079, y + 0.248, z + 0.142],
        ],
        [0.066, 0.051, 0.021, 0],
        12,
        8,
      )
      jewel(wing, gold, x, y, z + 0.084, 0.066, 0.094)
      jewel(wing, fire, x, y, z + 0.105, 0.038, 0.06, 0, true)
      for (let i = 1; i <= 4; i++)
        jewel(wing, ivory, x + 0.031 * i, y + 0.018 + 0.009 * i, z + 0.082 - 0.008 * i, 0.012, 0.026, -0.34)
      moves.push((t, b) => {
        const spread = pose.playing * 0.104 + pose.agitated * 0.068
        const folded = pose.sleeping * 0.59 + pose.resting * 0.19 + pose.hiding * 0.36
        const phase = t * 2.88 - (lower ? 0.74 : 0)
        const beat = sin(phase) * (1 - folded)
        wing.rotation.y = sign * (0.234 + folded + 0.115 * beat - spread)
        wing.rotation.z =
          sign * (0.088 * beat - 0.33 * folded + 0.012 * b + spread + (lower ? -0.078 : 0.028))
        // Clear the bars above the wrist and raise the lower membrane
        // before it grazes the floor when asleep. Outside the cells the
        // full stroke is available, including both directions of the lock.
        const enclosure = ctx.enclosure()
        if (enclosure === 'hall') wing.rotation.z += sign * (lower ? 0.38 : 0.59)
        else if (enclosure && lower) wing.rotation.z += sign * 0.27
        wing.rotation.x = 0.114 * cos(phase) + 0.083 * pose.feeding
      })
    }
}
