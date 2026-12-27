const { cos, sin, PI } = Math
const cloud = 0x9de8e9,
  deep = 0x142444,
  garnet = 0x6a2846,
  teal = 0x247887

// The abdomen carries eight radial panels of a dew-laden orb web. The
// strands sag between consecutive spars. Move both endpoints with the fan.
export function dewWeb({ enclosed, joint, body, moves, pose, orb, sweep, jewel, brass, fire }) {
  const sail = joint(body, 0, 1.43, -0.773)
  sail.name = 'Dew fan'
  const spokes = 8
  function ray(i, r) {
    const a = PI * (i / spokes - 0.5) * 1.24
    return [sin(a) * r, cos(a) * r * 0.985, -0.16 * r + 0.07 * r * r]
  }
  for (let i = 0; i <= spokes; i++) {
    const length = i % 2 ? 1.39 : 1.55
    const tip = ray(i, length)
    sweep(
      sail,
      i % 2 ? teal : deep,
      [ray(i, 0), ray(i, 0.46), ray(i, 0.91), ray(i, length)],
      [0.056, 0.047, 0.021, 0.004],
    )
    jewel(sail, brass, ...ray(i, length - 0.046), 0.061, 0.144, PI * (0.5 - i / spokes) * 1.24)
    jewel(sail, fire, ...tip, 0.034, 0.071, PI * (0.5 - i / spokes) * 1.24, true)
    if (i === spokes) break
    for (let k = 0; k < 5; k++) {
      const radius = 0.496 + 0.196 * k
      const start = ray(i, radius)
      const end = ray(i + 1, radius)
      const centre = ray(i + 0.5, radius * 0.918)
      centre[1] -= 0.033
      sweep(sail, k % 2 ? cloud : 0xbac7e6, [start, centre, end], [0.009, 0.006, 0.009])
      if (k % 2 === 0) orb(sail, k === 4 ? cloud : brass, ...centre, 0.019, 0.032, 0.019, 0, k === 4)
    }
  }
  moves.push((t, b, m) => {
    sail.rotation.x = -0.19 + 0.129 * b + 0.11 * m - 0.71 * pose.sleeping - 0.49 * pose.hiding
    const cell = enclosed()
    if (cell) sail.rotation.x = Math.max(cell === 'hall' ? -0.411 : -0.684, sail.rotation.x)
    sail.rotation.z = 0.049 * sin(1.11 * t) + 0.088 * pose.playing * sin(t * 4.82)
  })
}

// The mouth is already animated by the standard spinner rig. Each palpus
// moves in its local frame so that a turn of the face also turns the fans.
export function spinnerMask({ joint, face, moves, pose, orb, jewel, sweep, brass, fire, anatomy }) {
  const masked = anatomy.head === 'masked'
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const a = i / 3
      const color = masked ? 0xebe0c7 : i % 2 ? garnet : teal
      sweep(
        face,
        color,
        [
          [s * 0.064, 1.147, 0.537],
          [s * 0.153, 1.28, 0.431],
          [s * (0.24 + 0.089 * a), 1.43 + 0.164 * a, 0.257 - 0.135 * a],
        ],
        [0.036, 0.084, 0.004],
      )
      jewel(
        face,
        brass,
        s * (0.092 + 0.061 * i),
        1.164 + 0.073 * a,
        0.534 - 0.094 * a,
        0.034,
        0.093,
        -s * (0.21 + 0.53 * a),
      )
    }
    const palm = joint(face, s * 0.243, 0.843, 0.45)
    palm.name = 'Silk comb:' + s
    sweep(
      palm,
      deep,
      [
        [0, 0, 0],
        [s * 0.252, -0.07, 0.098],
        [s * 0.319, 0.081, 0.224],
      ],
      [0.072, 0.049, 0.027],
    )
    orb(palm, teal, s * 0.271, -0.012, 0.151, 0.092, 0.063, 0.071, -s * 0.229)
    jewel(palm, fire, s * 0.267, -0.013, 0.216, 0.047, 0.071, -s * 0.229, true)
    for (let n = 0; n < 6; n++) {
      const t = n / 5
      sweep(
        palm,
        n % 2 ? brass : cloud,
        [
          [s * 0.319, 0.081, 0.224],
          [s * (0.36 + t * 0.254), 0.226, 0.267],
          [s * (0.264 + 0.477 * t), 0.431 - 0.21 * t, 0.121],
        ],
        [0.028, 0.018, 0.002],
      )
    }
    moves.push((t, b, m) => {
      palm.rotation.x = 0.22 * b + 0.154 * sin(3.44 * t + s) + 0.45 * pose.friendly
      palm.rotation.z = s * (-0.122 + 0.29 * m + 0.23 * sin(2 * t + s) - 0.732 * pose.sleeping)
      palm.rotation.y = 0.176 * sin(2.23 * t + s) + s * 0.62 * pose.feeding
    })
  }
}
