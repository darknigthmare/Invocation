import * as T from 'three'
import { bench, gold, ivory, bronze, lacquer, lamp, crystal } from './wing-models-bench.js'
import { centers } from './wing-board.js'

// Éclat's four amber foils flex independently. No duplicate Myr geometry.
export function lanternFly() {
  const b = bench('spark')
  const body = b.group
  const iris = 0x9b2519,
    fire = 0xff820e
  const pairs = []
  for (const s of [-1, 1]) {
    const hinge = new T.Group()
    body.add(hinge)
    pairs.push(hinge)
    for (const i of [0, 1]) {
      const curve = (u, v) => {
        const width = 0.19 * Math.sin(Math.PI * u) ** 0.82
        return [
          s * (0.113 + u * (1 - i * 0.2) - width * v * 0.36),
          u * (i ? -0.34 : 0.41) + v * width + 0.19 * u * u,
          -0.23 * u * u + 0.035 * v + 0.06 * (1 - v * v) * Math.sin(u * Math.PI),
        ]
      }
      b.surface(15, 6, (u, v) => curve(u, v * 2 - 1), i ? iris : fire, lacquer)
      for (const row of [-1, 0, 1]) {
        const points = Array.from({ length: 10 }, (_, k) => curve(k / 9, row))
        b.rib(points, 0.012, row === 0 ? ivory : gold, row === 0 ? lamp : 0, 14)
      }
      for (let k = 1; k <= 3; k++) {
        const [x, y, z] = curve(0.58 + 0.1 * k, 0.45)
        b.gem(x, y, z + 0.03, 0.02, 0.025, ivory, lamp)
      }
    }
    b.finish(hinge)
  }
  for (const s of [-1, 1]) {
    b.rib(
      [
        [s * 0.04, 0.29, 0.12],
        [s * 0.14, 0.55, 0.09],
        [s * 0.27, 0.66, 0],
        [s * 0.29, 0.56, 0],
      ],
      0.013,
      gold,
      0,
    )
    b.gem(s * 0.29, 0.56, 0, 0.029, 0.045, ivory, lamp)
    for (const i of [0, 1, 2])
      b.rib(
        [
          [s * 0.1, 0.07 - i * 0.102, 0.1],
          [s * 0.28, 0.08 - i * 0.2, 0.2],
          [s * 0.34, 0.02 - i * 0.25, 0.26],
        ],
        0.019,
        bronze,
        0,
      )
  }
  b.ring(0, 0, -0.09, 0.46, 0.017, gold, 0, 0, 40)
  b.gem(0, 0.15, 0, 0.227, 0.28, gold, 0)
  b.gem(0, 0.16, 0.124, 0.179, 0.215, iris, lacquer)
  b.gem(0, 0.19, 0.28, 0.091, 0.108, ivory, lamp)
  b.gem(0, 0.19, 0.344, 0.027, 0.077, 0x151321, lacquer)
  for (let k = 0; k < 4; k++)
    b.pillar(
      0,
      -0.113 - 0.082 * k,
      0,
      0.128 - k * 0.02,
      0.09,
      k % 2 ? gold : iris,
      k % 2 ? 0 : lacquer,
      0.14 - k * 0.02,
    )
  b.gem(0, -0.523, 0, 0.116, 0.2, fire, crystal)
  b.finish()
  const at = new T.Vector3(),
    goal = new T.Vector3()
  let visible = false
  function pose(wing, detail, t, dt, motion) {
    const { scout, power } = wing
    const active = scout.enabled && power
    body.visible = !!scout.support || (!detail && !!scout.spark)
    if (!body.visible) {
      visible = false
      return
    }
    const awake = active && scout.support
    goal.copy(centers[wing.rooms[scout.spark?.at || 'gate']])
    goal.x += 1.36
    goal.y += awake ? 1.69 : 0.72
    goal.z += 0.92
    if (!motion || !visible) at.copy(goal)
    else at.lerp(goal, 1 - Math.exp(-5.4 * dt))
    visible = true
    body.scale.setScalar(detail ? 0.62 : 0.427)
    if (detail) body.position.set(1.71 + 0.085 * Math.sin(1.3 * t), -1.09 + 0.137 * Math.sin(t * 2.7), 0.38)
    else {
      body.position.copy(at)
      if (awake) body.position.y += 0.13 * Math.sin(3 * t)
    }
    body.rotation.set(detail ? 0 : -0.71, 0.132 * Math.sin(t), 0.11 + 0.056 * Math.cos(t * 2.4))
    pairs.forEach((g, i) => (g.rotation.y = (i ? 1 : -1) * (awake ? 0.37 + 0.33 * Math.sin(14 * t) : 0.82)))
    b.uniforms.power.value = awake ? 1 : 0.08
    b.uniforms.time.value = t
  }
  return { body, pose, dispose: b.dispose }
}
