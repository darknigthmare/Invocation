// The forge builds five machines around a neck bearing. Both masks of
// the divided memory move independently, with a central light guide.
const { sin, cos, PI } = Math
export function pantheon(k) {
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
  } = k
  const bishop = kind === 'bishop',
    split = kind === 'split',
    doll = kind === 'doll',
    ember = kind === 'ember',
    sentry = kind === 'sentry'
  arms(sentry ? 'heavy' : doll ? 'probe' : 'claw', 0.351, 1.293)
  head.position.y = sentry ? 1.641 : 1.602
  head.userData.cap = sentry ? 0.338 : doll ? 0.32 : 0.315
  const chest = joint(body, 0, 1.248)
  chest.name = 'Harness'
  rotor(chest, plate, 0, 0, 0, 0.378, 0.303, 0.326, 0, 22)
  rotor(chest, tin, 0, 0.151, 0, 0.388, 0.369, 0.05)
  ring(chest, wire, 0, 0.086, 0, 0.382, 0.018, PI / 2)
  rotor(chest, oil, 0, 0.237, 0, 0.182, 0.194, 0.182)
  for (const s of halves) {
    const c = bishop || split ? tin : hide
    block(chest, c, s * 0.187, -0.019, 0.269, 0.171, 0.196, 0.135, 0.021, 0.294 * s)
    for (let i = 0; i < 3; i++)
      block(chest, oil, s * 0.189, -0.062 + i * 0.041, 0.341, 0.121, 0.016, 0.018, 0.004, 0.33 * s)
    pen(
      chest,
      wire,
      [
        [0.281 * s, 0.183, 0.137],
        [0.312 * s, 0.02, 0.192],
        [0.092 * s, -0.073, 0.407],
      ],
      0.026,
    )
  }
  socket(chest, 0, 0, 0.395, 0.098)
  if (ember) {
    // Suspended plasma heart between paired armour plates.
    const prism = joint(chest, 0, 0.025, 0.443)
    prism.name = 'Heart'
    jewel(prism, fire, 0, 0, 0, 0.112, 0.181, 0, true)
    glint(prism, 0, 0.009, 0.087, 0.682)
    drive(chest, 0.017, 0.444, 0.157, 0.78, 'z', 6, wire)
    moves.push((t) => (prism.rotation.y = t * 1.72))
  }
  if (bishop || split) {
    const ivory = split ? 0xede4c2 : hide
    const cap = drive(
      head,
      0.081,
      -0.192,
      0.468,
      bishop ? 0.267 : -0.181,
      'z',
      split ? 14 : 10,
      split ? tin : wire,
    )
    if (bishop) ring(head, wire, 0, 0.078, -0.196, 0.548, 0.011)
    ball(head, plate, 0, 0.055, -0.008, 0.323, 0.318, 0.261, 22)
    const jaw = joint(head, 0, -0.116, 0.123)
    jaw.name = 'Canines'
    block(jaw, oil, 0, -0.061, 0.042, 0.334, 0.144, 0.247, 0.057)
    block(jaw, tin, 0, -0.115, 0.067, 0.287, 0.042, 0.195, 0.017)
    for (let j = -3; j <= 3; j++) {
      const z = 0.14 - 0.007 * j * j
      block(jaw, ivory, j * 0.038, -0.012, z + 0.032, 0.032, 0.07, 0.061, 0.009)
      block(head, ivory, j * 0.038, -0.078, z + 0.173, 0.032, 0.061, 0.041, 0.008)
    }
    moves.push(
      (t) =>
        (jaw.rotation.x =
          0.12 +
          0.103 * sin(t * 4.49) +
          pose.feeding * (0.231 + 0.225 * sin(12 * t)) +
          0.142 * pose.friendly),
    )
    for (const s of halves) {
      const visor = joint(head, s * 0.132, 0.047, 0.169)
      block(visor, ivory, 0, 0.056, 0, 0.257, 0.293, 0.255, 0.079, -0.106 * s)
      block(visor, oil, 0, -0.008, 0.114, 0.193, 0.123, 0.082, 0.033, 0.247 * s)
      block(visor, ivory, s * 0.048, -0.093, 0.079, 0.126, 0.069, 0.126, 0.019, 0.42 * s)
      for (let j = 0; j < 4; j++)
        block(visor, wire, s * (0.011 + 0.033 * j), 0.137, 0.119, 0.021, 0.073, 0.018, 0.004, -0.114 * s)
      pen(
        head,
        tin,
        [
          [0.288 * s, 0.016, -0.009],
          [0.343 * s, -0.062, 0.03],
          [0.319 * s, -0.164, 0.121],
          [0.134 * s, -0.225, 0.105],
        ],
        0.019,
      )
      if (split) {
        const shard = joint(head, 0.221 * s, 0.235, 0)
        shard.name = 'Loss:' + s
        block(shard, oil, 0.104 * s, 0.018, 0, 0.116, 0.153, 0.283, 0.013, -0.491 * s, 22)
        block(shard, tin, 0.182 * s, 0.108, -0.038, 0.07, 0.13, 0.194, 0.006, -0.331 * s)
        block(shard, fire, 0.112 * s, 0.031, 0.149, 0.061, 0.087, 0.019, 0.004, -0.491 * s, -1)
        moves.push((t, b) => {
          const w = 0.5 + 0.5 * sin(t * 2.7 + 0.639 * s)
          visor.position.y = 0.047 + 0.027 * w
          visor.position.x = s * (0.143 + 0.024 * w)
          shard.rotation.z = -s * w * 0.399
          shard.position.y = 0.258 + 0.156 * w + 0.026 * b
        })
      } else {
        const apex = joint(cap, 0.191 * s, 0.398, 0)
        jewel(apex, tin, 0, 0, 0, 0.058, 0.103, -s * 0.41)
        jewel(apex, fire, 0, 0.012, 0.042, 0.027, 0.059, -s * 0.41, true)
      }
    }
    if (!split) {
      rotor(head, oil, 0, 0.311, -0.017, 0.157, 0.282, 0.192, 0, 22, 10)
      for (let j = -2; j <= 2; j++) {
        const d = Math.abs(j)
        block(
          head,
          wire,
          j * 0.081,
          0.425 - 0.032 * d,
          0.071,
          0.056,
          0.321 - 0.044 * d,
          0.066,
          0.015,
          -j * 0.193,
        )
        jewel(head, fire, j * 0.109, 0.565 - 0.051 * d, 0.103, 0.032, 0.074, -j * 0.193, true)
      }
    } else {
      block(head, fire, 0, 0.123, 0.276, 0.022, 0.253, 0.034, 0.007, 0, 24)
      glint(head, 0, 0.166, 0.286, 0.269)
    }
    face(head, 0.139, 0.04, 0.331, 0.074, -0.134, 0.348, -0.202)
  } else if (doll) {
    // A porcelain face with independently gimballed listening cups.
    ball(head, tin, 0, 0.028, -0.019, 0.307, 0.36, 0.282)
    ball(head, hide, 0, -0.024, 0.107, 0.253, 0.283, 0.237)
    block(head, oil, 0, 0.014, 0.283, 0.453, 0.141, 0.129, 0.054)
    for (const s of halves) {
      const cup = joint(head, 0.288 * s, 0.023, -0.026)
      cup.name = 'Cup:' + s
      ball(cup, plate, 0, 0, 0, 0.086, 0.173, 0.155)
      block(cup, tin, 0.045 * s, 0.107, 0.021, 0.057, 0.374, 0.071, 0.017, -0.179 * s)
      socket(cup, 0.025 * s, 0.012, 0.129, 0.052)
      block(head, wire, 0.122 * s, -0.111, 0.294, 0.121, 0.032, 0.047, 0.009, s * 0.41)
      pen(
        head,
        plate,
        [
          [0.172 * s, -0.116, 0.222],
          [0.153 * s, -0.184, 0.203],
          [0.087 * s, -0.26, 0.125],
        ],
        0.011,
      )
      moves.push((t) => (cup.rotation.x = -0.19 - 0.26 * sin(2.342 * t + s) - 0.43 * pose.friendly))
    }
    // A separate halo slips behind the head. There are no free wire ends.
    const g = joint(head, 0, 0.479, -0.036)
    ring(g, wire, 0, 0, 0, 0.316, 0.012, PI / 2)
    ring(g, fire, 0, -0.024, 0, 0.272, 0.009, PI / 2, true)
    moves.push((t) => (g.rotation.z = 0.174 * sin(t * 1.13)))
    block(head, oil, 0, -0.151, 0.321, 0.112, 0.024, 0.021, 0.006)
    face(head, 0.109, 0.012, 0.351, 0.062, -0.156, 0.335)
  } else if (sentry) {
    // Copper guard, rotating visor and radial helmet ribs.
    rotor(head, plate, 0, 0, 0, 0.327, 0.269, 0.43, 0, 22, 16)
    rotor(head, wire, 0, 0.192, 0, 0.239, 0.426, 0.201, 0, 20, 16)
    for (let j = 0; j < 16; j++) {
      const a = (j * PI) / 8
      block(head, hide, 0.328 * sin(a), 0.18, 0.328 * cos(a), 0.071, 0.058, 0.289, 0.012, [-0.799, a, 0])
    }
    block(head, oil, 0, 0.008, 0.252, 0.518, 0.14, 0.145, 0.041)
    for (let j = -2; j <= 2; j++)
      block(head, tin, 0.049 * j, -0.116, 0.292 - 0.006 * j * j, 0.031, 0.109, 0.055, 0.01)
    const fin = joint(head, 0, 0.207, 0)
    fin.name = 'Helm'
    for (let i = 0; i < 7; i++) {
      const a = i * 0.21
      block(fin, i % 2 ? wire : hide, 0, 0.206 * cos(a), -0.28 * sin(a), 0.073, 0.267, 0.081, 0.017, [
        -a,
        0,
        0,
      ])
    }
    moves.push((t) => (fin.rotation.y = 0.097 * sin(t * 2.313)))
    face(head, 0.129, 0.019, 0.344, 0.073, -0.123, 0.337)
  } else {
    ball(head, plate, 0, 0.067, 0, 0.311, 0.281, 0.286, 22)
    for (const s of halves) {
      block(head, hide, s * 0.143, 0.074, 0.191, 0.262, 0.248, 0.232, 0.061, -s * 0.39)
      block(head, oil, s * 0.149, 0, 0.266, 0.221, 0.103, 0.121, 0.029, s * 0.369)
      const horn = joint(head, s * 0.207, 0.151, 0)
      sweep(
        horn,
        wire,
        [
          [0, 0, 0],
          [s * 0.243, 0.093, 0],
          [s * 0.337, 0.312, 0.061],
          [s * 0.23, 0.466, 0.135],
          [s * 0.119, 0.514, 0.116],
        ],
        [0.118, 0.103, 0.069, 0.041, 0.002],
        true,
      )
      for (let j = 0; j < 3; j++)
        jewel(horn, fire, s * (0.145 + 0.063 * j), 0.111 + 0.061 * j, 0.109, 0.03, 0.063, -0.472 * s, true)
      moves.push((t) => (horn.rotation.y = s * 0.141 * sin(1.953 * t + s)))
      block(head, tin, 0.124 * s, -0.122, 0.202, 0.084, 0.173, 0.132, 0.029, -0.47 * s)
    }
    rotor(head, oil, 0, -0.136, 0.203, 0.157, 0.091, 0.143)
    jewel(head, fire, 0, 0.149, 0.305, 0.039, 0.096, 0, true)
    face(head, 0.129, 0.006, 0.331, 0.073, -0.127, 0.322, 0.281)
  }
}
