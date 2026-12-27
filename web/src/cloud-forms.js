import * as T from 'three'
const { sin, cos, PI } = Math

// All three projections have a physical projector below the image plane.
// A detached drone keeps its own propellers and barometer in a single batch.
export function cloudForms(k) {
  const {
    head,
    kind,
    body,
    block,
    ball,
    rotor,
    arms,
    hide,
    fire,
    plate,
    oil,
    tin,
    wire,
    halves,
    ring,
    sweep,
    drive,
    socket,
    pen,
    jewel,
    joint,
    face,
    moves,
    pose,
    glint,
    bake,
    panel,
  } = k
  const flock = kind === 'flock',
    prism = kind === 'prism',
    haze = kind === 'haze'
  arms(flock ? 'claw' : 'probe', 0.349, 1.169)
  rotor(body, oil, 0, 1.132, 0, 0.359, 0.312, 0.138, 0, 22, 18)
  rotor(body, tin, 0, 1.189, 0, 0.331, 0.358, 0.045)
  ring(body, fire, 0, 1.212, 0, 0.276, 0.017, PI / 2, true)
  rotor(body, fire, 0, 1.21, 0, 0.257, 0.231, 0.016, 0, 24)
  for (const s of halves) {
    const x = 0.29 * s
    socket(body, x, 1.115, 0.242, 0.043)
    block(body, hide, x, 1.146, -0.147, 0.137, 0.107, 0.254, 0.014, [0, -0.572 * s, 0])
  }
  head.userData.cap = prism ? 0.291 : flock ? 0.218 : 0.32
  head.position.y = flock ? 1.667 : 1.689
  head.userData.focus = 0.772
  if (flock) {
    // A queen with a pair of flanking sentries and a smaller third scout.
    ball(head, hide, 0, 0.012, 0, 0.352, 0.263, 0.298)
    block(head, plate, 0, 0.029, 0.208, 0.574, 0.205, 0.181, 0.074)
    face(head, 0.139, 0.028, 0.309, 0.077, -0.103, 0.291)
    block(head, oil, 0, -0.099, 0.267, 0.182, 0.047, 0.056, 0.014)
    for (const s of halves) {
      pen(
        head,
        tin,
        [
          [0.139 * s, 0.154, -0.062],
          [0.249 * s, 0.293, -0.055],
          [0.301 * s, 0.353, 0.041],
        ],
        0.016,
      )
      orbLight(head, 0.304 * s, 0.353, 0.041, 0.033)
      block(head, 0xfcb928, s * 0.324, 0.022, 0.019, 0.106, 0.141, 0.217, 0.015, [0, s * 0.182, 0], 26)
    }
    drive(head, -0.185, 0, 0.266, 1.12, 'y', 8, tin)
    for (const j of [-1, 0, 1]) {
      const drone = joint(body, j * 0.638, 1.734, -0.121)
      drone.name = 'Scout:' + j
      drone.scale.setScalar(j === 0 ? 0.81 : 1)
      block(drone, plate, 0, 0.012, 0, 0.278, 0.148, 0.181, 0.054)
      block(drone, hide, 0, 0.067, 0, 0.264, 0.063, 0.17, 0.027)
      socket(drone, 0, 0, 0.098, 0.053)
      for (const s of halves) {
        const x = s * 0.133
        ring(drone, tin, x, 0.089, 0, 0.092, 0.012, PI / 2)
        block(drone, oil, x, 0.089, 0, 0.153, 0.016, 0.026, 0.004, [0, PI * s * 0.26, 0])
        orbLight(drone, x, 0.101, 0, 0.022)
        block(drone, tin, x * 0.6, -0.066, 0, 0.023, 0.071, 0.036, 0.009, s * 0.459)
      }
      moves.push((t, b) => {
        const a = t * (1.36 + 0.07 * j) + j * 2.35
        const follow = 0.038 * pose.playing + 0.068 * pose.friendly
        drone.position.x = j ? j * (0.622 + 0.031 * cos(a)) : 0.287 * cos(a)
        drone.position.z = (j ? 0.117 : -0.204) + 0.147 * sin(a)
        drone.position.y = (j ? 1.773 : 2.271) + 0.118 * cos(a) + follow + 0.038 * b - 0.13 * pose.sleeping
        drone.rotation.set(0.111 * sin(a), 0.38 * cos(a) - 0.189 * j, 0.144 * sin(a + 0.41))
      })
    }
    return
  }
  function orbLight(p, x, y, z, r) {
    k.orb(p, fire, x, y, z, r, r, r, 0, true)
  }
  if (prism) {
    const prismPart = joint(head)
    prismPart.name = 'Crystal'
    const facets = new T.OctahedronGeometry(0.409).scale(0.978, 1.109, 0.828)
    facets.setIndex(Array.from({ length: facets.attributes.position.count }, (_, i) => i))
    bake(prismPart, facets, hide, false, 24)
    face(head, 0.106, 0.011, 0.293, 0.059, -0.111, 0.296)
    for (const s of halves) {
      for (const y of [-1, 1]) {
        pen(
          head,
          tin,
          [
            [0, 0.451 * y, 0],
            [0.197 * s, 0.231 * y, 0],
            [0.417 * s, 0, 0],
          ],
          0.015,
        )
        pen(
          head,
          wire,
          [
            [0, 0.451 * y, 0],
            [0.008 * s, 0.237 * y, 0.164],
            [0, 0, 0.322],
          ],
          0.009,
        )
      }
    }
    const a = drive(head, 0.046, 0, 0.492, 0.539, 'y', 10, tin)
    const b = drive(head, 0.027, 0, 0.545, -0.432, 'y', 10, wire)
    moves.push((t) => {
      a.rotation.x = 1.032 + 0.127 * sin(2.312 * t)
      b.rotation.x = 2.137 - 0.147 * sin(t * 1.617)
      prismPart.rotation.y = 0.041 * sin(1.59 * t)
    })
    for (let i = 0; i < 8; i++) {
      const s = (i * PI) / 4
      jewel(body, fire, 0.201 * cos(s), 1.297, 0.201 * sin(s), 0.013, 0.071, 0, true)
    }
    return
  }
  const tone = haze ? fire : hide
  // Flowing scalloped lines on an opaque glass shell. The projecting
  // copper loops sit between the folds and remain visible in profile.
  const contour = (u, v) => {
    const a = PI * 2 * u
    const f = 0.978 + 0.049 * cos(a * 8)
    const r = f * (0.309 + 0.141 * (1 - v) ** 3) * sin((Math.min(1, (1.005 - v) * 1.74) * PI) / 2)
    const y = 0.341 - 0.658 * (1 - v) + (0.079 * cos(5 * a) + 0.027 * sin(13 * a)) * (1 - v) ** 5
    return [r * sin(a), y, r * cos(a)]
  }
  const cloth = panel(52, 16, contour)
  bake(head, cloth, haze ? 0x4681b6 : 0x62426e, false, haze ? 24 : 22)
  for (let i = 0; i < 12; i++) {
    const a = i / 12
    pen(
      head,
      i % 3 === 0 ? wire : tone,
      [0.011, 0.287, 0.542, 0.793, 0.931].map((v) => contour(a, v).map((w, j) => (j === 1 ? w : w * 1.007))),
      0.008,
      i % 3 !== 0,
    )
  }
  ball(head, oil, 0, 0.007, 0.264, 0.282, 0.206, 0.113)
  face(head, 0.114, 0.036, 0.357, 0.066, -0.103, 0.362, haze ? 0.204 : -0.089)
  for (const s of halves) {
    block(head, tin, 0.251 * s, 0.056, 0.271, 0.041, 0.156, 0.116, 0.017, -0.181 * s)
    for (let i = 0; i < 3; i++)
      jewel(head, fire, (0.121 + 0.03 * i) * s, -0.083, 0.361 - 0.008 * i, 0.009, 0.038, -0.213 * s, true)
  }
  if (haze) {
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.103
      const strip = joint(head, x, -0.204, 0.28 - 0.022 * Math.abs(i - 2))
      strip.name = 'Pixel:' + i
      const h = i % 2 ? 0.224 : 0.187
      block(strip, i % 2 ? tin : tone, 0, -0.048, 0.019, 0.069, h, 0.059, 0.011, 0, i % 2 ? 20 : 24)
      moves.push((t) => (strip.position.y = -0.224 + 0.049 * sin(4.291 * t + i * 1.41)))
    }
    const aurora = drive(head, 0.316, 0, 0.352, -0.632, 'y', 12, tin)
    moves.push((t) => (aurora.rotation.x = 1.573 + 0.197 * sin(1.718 * t)))
  } else {
    const visor = joint(head, 0, 0.283, -0.072)
    visor.name = 'Antenna'
    block(visor, plate, 0, 0.032, 0, 0.396, 0.129, 0.421, 0.058)
    for (const s of halves) {
      const x = 0.302 * s
      pen(
        visor,
        wire,
        [
          [s * 0.127, 0, 0],
          [x, 0.104, 0],
          [0.39 * s, 0.296, 0.031],
        ],
        0.024,
      )
      socket(visor, s * 0.39, 0.296, 0.056, 0.056)
      for (let j = 0; j < 3; j++) {
        const d = 0.132 + j * 0.048
        block(visor, hide, x, d, -0.01, 0.213, 0.023, 0.251, 0.009, -0.319 * s, 22)
      }
    }
    for (let i = 0; i < 7; i++) {
      const h = 0.033 + 0.116 * (0.5 + 0.5 * cos(i * 1.73))
      block(head, fire, (i - 3) * 0.039, -0.085, 0.379, 0.021, h * 0.57, 0.015, 0.006, 0, -1)
    }
    moves.push((t, b) => {
      visor.rotation.y = 0.187 * sin(t * 2.108)
      visor.rotation.z = 0.099 * cos(t * 1.529) + 0.044 * b
    })
    glint(head, 0, -0.086, 0.389, 0.39)
  }
}
