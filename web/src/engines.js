const { sin, cos, PI } = Math

export function engines(k) {
  const {
    kind,
    head,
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
    exhaust,
    bearing,
    anatomy,
    orb,
  } = k
  head.userData.cap = 0.287
  if (kind === 'node') {
    arms('probe', 0.344, 1.293)
    head.position.y = 1.815
    block(body, plate, 0, 1.361, 0, 0.739, 0.602, 0.553, 0.052, 0, 22)
    for (let i = 0; i < 5; i++) {
      const g = joint(body, 0, 1.156 + i * 0.095, 0.275)
      g.name = 'Rack:' + i
      block(g, tin, 0, 0, 0.007, 0.582, 0.08, 0.063, 0.012)
      block(g, oil, -0.037, 0, 0.029, 0.454, 0.049, 0.043, 0.007)
      for (let j = 0; j < 4; j++)
        block(g, j % 2 ? hide : wire, -0.228 + 0.053 * j, 0, 0.049, 0.037, 0.021, 0.011, 0.003)
      block(g, fire, 0.221, 0, 0.049, 0.063, 0.031, 0.011, 0.003, 0, -1)
      moves.push((t, b) => {
        const signal = 0.5 + 0.5 * sin(t * 2.761 - i * 1.1)
        g.position.z = 0.279 + 0.043 * signal ** 7 + 0.103 * pose.friendly * signal
      })
    }
    for (const s of halves) {
      exhaust(body, 0.371 * s, 1.411, -0.227, 0.093, 0.533)
      for (let i = 0; i < 3; i++) {
        const d = 0.117 * i
        const x = (0.427 + 0.049 * i) * s
        pen(
          body,
          i === 1 ? fire : wire,
          [
            [0.33 * s, 1.646, -0.041],
            [x, 1.637, -0.097 + d],
            [x, 1.432, 0.139],
            [0.34 * s, 1.17, 0.063],
          ],
          i === 1 ? 0.018 : 0.029,
          i === 1,
        )
      }
    }
    block(head, hide, 0, 0, 0, 0.627, 0.443, 0.528, 0.084)
    block(head, oil, 0, 0, 0.224, 0.539, 0.283, 0.148, 0.037)
    for (let j = 0; j < 6; j++) block(head, tin, (j - 2.5) * 0.032, -0.061, 0.308, 0.011, 0.061, 0.018, 0.002)
    face(head, 0.132, 0.029, 0.314, 0.068, -0.076, 0.327)
    rotor(head, tin, 0, 0.237, 0, 0.128, 0.203, 0.079)
    socket(head, 0, 0.237, 0.152, 0.058)
    return
  }
  if (kind === 'shark') {
    // A chain of vertebrae follows the leading head. Each centre pivots
    // around its seat, so the wave stops before the tips unseat.
    arms('claw', 0.315, 1.207)
    head.position.set(0, 1.612, 0.333)
    head.userData.focus = 0.529
    ball(head, plate, 0, 0.014, -0.161, 0.362, 0.27, 0.39, 22)
    block(head, hide, 0, 0.032, 0.069, 0.657, 0.281, 0.489, 0.097)
    block(head, oil, 0, 0.025, 0.278, 0.505, 0.127, 0.097, 0.022)
    const jaw = joint(head, 0, -0.091, -0.154)
    block(jaw, tin, 0, -0.133, 0.176, 0.559, 0.103, 0.513, 0.043)
    for (let i = -3; i <= 3; i++) {
      const x = 0.069 * i
      jewel(jaw, wire, x, -0.085, 0.386, 0.034, 0.069)
      jewel(head, tin, x, -0.114, 0.269, 0.032, 0.051)
    }
    face(head, 0.146, 0.039, 0.334, 0.067, -0.147, 0.294)
    for (const s of halves) {
      const fin = joint(head, 0.251 * s, 0, -0.131)
      fin.name = 'Pectoral:' + s
      for (let j = 0; j < 3; j++) {
        const t = j * 0.117
        sweep(
          fin,
          j === 0 ? wire : hide,
          [
            [0, 0, 0],
            [0.191 * s, 0.115 - t, -0.081],
            [0.281 * s, 0.161 - t, -0.235],
            [0.387 * s, 0.302 - t, -0.382],
          ],
          [0.071, 0.048, 0.036, 0.004],
        )
        pen(
          head,
          tin,
          [
            [0.279 * s, 0.041, -0.197],
            [0.367 * s, 0.076, -0.251],
            [0.389 * s, 0.118 + t * 0.3, -0.294],
          ],
          0.012,
        )
      }
      moves.push((t) => (fin.rotation.x = 0.175 * sin(t * 2.15 + 0.34 * s) + 0.23 * pose.friendly))
    }
    moves.push((t) => (jaw.rotation.x = 0.012 + 0.084 * sin(t * 3.86) + 0.243 * pose.feeding))
    for (let j = 0; j < 7; j++) {
      const a = j * 0.426
      const x = 0.498 * sin(a),
        y = 1.601 - 0.379 * sin(a * 0.769),
        z = -0.08 - 0.392 * sin(a) + 0.342 * (1 - cos(a))
      const p = joint(body, x, y, z)
      p.name = 'Vertebra:' + j
      const r = 0.209 - 0.011 * j
      ball(p, oil, 0, 0, 0, r, r * 0.984, r * 1.07, 22)
      ring(p, tin, 0, 0, 0.011, r + 0.011, 0.026)
      ring(p, fire, 0, 0, 0.061, r, 0.009, 0, true)
      jewel(p, wire, 0, 0.191, 0, 0.071, 0.156)
      moves.push((t) => {
        const w = t * 2.261 - 0.863 * j
        p.rotation.y = -1.145 - a
        p.position.y = y + 0.062 * sin(w)
        p.position.x = x + 0.043 * cos(w)
      })
    }
    return
  }
  const fibre = kind === 'fibre'
  arms('heavy', 0.413, 1.396)
  // Two broad chassis share the same shoulder axis. One is furnace-lined,
  // the other has a glass bundle instead of pistons and cooling pipes.
  block(body, plate, 0, 1.317, 0, 0.763, 0.506, 0.547, 0.067, 0, 22)
  for (const s of halves) {
    const x = s * 0.357
    block(body, hide, x, 1.481, -0.042, 0.319, 0.366, 0.478, 0.071, -s * 0.238)
    block(body, tin, x, 1.406, 0.197, 0.256, 0.269, 0.119, 0.039)
    bearing(body, x, 1.406, 0.258, 0.081, s * 0.331)
    if (fibre) {
      for (let j = 0; j < 6; j++) {
        const a = 0.307 * j
        const height = 1.868 + 0.166 * sin(a * 2)
        const points = [
          [0.306 * s, 1.27, 0.064],
          [s * (0.591 + 0.051 * cos(a)), 1.336, 0.026 - 0.064 * j],
          [s * (0.672 + 0.076 * cos(a)), 1.799, -0.199 + 0.071 * j],
          [s * 0.531, height, 0.058 * j - 0.164],
          [0.363 * s, 1.57, -0.162],
        ]
        pen(body, j % 2 ? wire : fire, points, 0.016, j % 2 === 0)
        ball(body, tin, ...points[1], 0.037)
      }
    } else {
      exhaust(body, 0.337 * s, 1.674, -0.244, 0.142, 0.723)
      block(body, 0xffbf22, 0.434 * s, 1.596, 0.149, 0.246, 0.112, 0.087, 0.014, -0.276 * s, 26)
    }
  }
  const wheel = drive(body, 1.316, 0.289, 0.207, fibre ? -0.31 : 0.61, 'z', fibre ? 12 : 9)
  socket(body, 0, 1.316, 0.317, 0.143)
  if (fibre) {
    for (let j = 0; j < 3; j++) {
      const node = joint(wheel)
      node.rotation.z = (j * PI * 2) / 3
      jewel(node, fire, 0.135, 0, 0.086, 0.038, 0.054, 0.4, true)
    }
  }
  head.position.y = 1.815
  head.userData.focus = 0.568
  block(head, hide, 0, 0, 0, 0.485, 0.374, 0.447, 0.072)
  block(head, oil, 0, 0.014, 0.194, 0.434, 0.166, 0.113, 0.029)
  face(head, 0.107, 0.026, 0.267, 0.059, -0.112, 0.226)
  for (let i = -2; i <= 2; i++) block(head, tin, i * 0.048, -0.107, 0.22, 0.021, 0.069, 0.048, 0.006)
  if (fibre) {
    for (let j = -2; j <= 2; j++) {
      const x = j * 0.069
      const g = joint(head, x, 0.125, 0)
      g.name = 'Filament:' + j
      const length = 0.299 - 0.033 * Math.abs(j)
      pen(
        g,
        wire,
        [
          [0, 0, 0],
          [x * 0.21, 0.119, -0.031],
          [x * 0.551, length, -0.164],
        ],
        0.023,
      )
      orb(g, fire, x * 0.551, length, -0.164, 0.036, 0.049, 0.036, 0, true)
      moves.push((t) => (g.rotation.x = 0.162 * sin(t * 2.68 + j * 0.411)))
    }
  } else {
    block(head, tin, 0, 0.124, 0.116, 0.592, 0.094, 0.337, 0.029)
    const lamp = joint(head, 0, 0.218, 0)
    lamp.name = 'Beacon'
    rotor(lamp, plate, 0, 0, 0, 0.106, 0.133, 0.079)
    rotor(lamp, fire, 0, 0.082, 0, 0.078, 0.082, 0.141, 0, 24)
    block(lamp, tin, 0.076, 0.086, 0, 0.04, 0.173, 0.114, 0.011)
    moves.push((t) => (lamp.rotation.y = t * 3.77))
  }
}
