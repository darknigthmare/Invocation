const { sin, cos, PI } = Math

export function office(kit) {
  const {
    kind,
    body,
    head,
    joint,
    bake,
    panel,
    moves,
    pose,
    block,
    urn,
    trim,
    mask,
    spectacles,
    curl,
    bow,
    paws,
    orb,
    sweep,
    brooch,
    ring,
    jewel,
    halves,
    hide,
    plate,
    fire,
    brass,
    cream,
    noir,
    ruby,
  } = kit
  function stitch(y, z, col = noir) {
    sweep(
      head,
      col,
      [
        [-0.183, y + 0.04, z - 0.017],
        [-0.107, y - 0.007, z],
        [0, y, z + 0.011],
        [0.099, y + 0.02, z],
        [0.16, y + 0.053, z - 0.012],
      ],
      [0.004, 0.012, 0.014, 0.011, 0.003],
    )
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.05
      block(head, col, x, y + 0.136 * x, z + 0.009, 0.016, 0.045, 0.02, 0.005, i * 0.25 - 0.426)
    }
  }
  function tailor() {
    const demon = kind === 'clerk'
    head.position.set(0, 1.687, 0.036)
    head.userData.cap = 0.303
    head.userData.yaw = 0.852
    head.userData.pitch = 0.633
    orb(head, hide, 0, 0.033, 0, 0.364, 0.326, 0.311)
    orb(head, hide, 0, -0.071, 0.058, 0.318, 0.218, 0.268)
    mask(0.143, 0.008, 0.297, 0.083, -0.163, 0.321, demon ? 0.262 : -0.16)
    const jaw = joint(head, 0, -0.133, 0.048)
    jaw.name = 'Mandible'
    orb(head, noir, 0, -0.152, 0.209, 0.232, 0.085, 0.094)
    orb(jaw, hide, 0, -0.09, 0.133, 0.223, 0.071, 0.149)
    for (let i = 0; i < 7; i++) {
      const x = 0.056 * (i - 3),
        y = x * x * 0.721,
        z = 0.314 - x * x
      block(head, cream, x, -0.116 + y, z, 0.045, i % 2 ? 0.052 : 0.071, 0.035, 0.01, 0, 24)
      block(jaw, cream, x, -0.048 + y, z - 0.045, 0.046, 0.039, 0.037, 0.008)
    }
    moves.push((t, b) => {
      jaw.rotation.x =
        0.021 +
        0.062 * b +
        (0.21 * pose.feeding + 0.131 * pose.friendly + 0.19 * pose.agitated) * (1 + sin(t * 12))
      if (!demon) jaw.rotation.x += 0.09 * Math.max(0, cos(t * 6))
    })
    if (demon) {
      curl(0.265, 0.221, -0.069, 0.316)
      for (const s of halves) {
        sweep(
          head,
          hide,
          [
            [0.254 * s, 0, 0],
            [0.392 * s, -0.013, -0.012],
            [0.516 * s, 0.093, -0.055],
          ],
          [0.127, 0.059, 0],
        )
        ring(head, brass, 0.411 * s, -0.058, -0.017, 0.043, 0.012)
        sweep(
          head,
          noir,
          [
            [0.056 * s, 0.097, 0.285],
            [0.145 * s, 0.141, 0.256],
            [0.28 * s, 0.177, 0.154],
          ],
          [0.027, 0.023, 0],
        )
      }
      spectacles(0.143, 0.002, 0.344, 0.109)
      const visor = joint(head, 0, 0.179, 0)
      visor.name = 'Visor'
      trim(visor, noir, 0, 0, 0, 0.307, 0.037)
      trim(visor, brass, 0, 0.021, 0, 0.328, 0.012)
      orb(visor, 0x266b59, 0, 0, 0.271, 0.348, 0.02, 0.193)
      block(visor, cream, 0.165, 0.029, 0.274, 0.14, 0.116, 0.01, 0.004, [0.31, 0, -0.147], 20)
      moves.push((t, b) => {
        visor.rotation.x = 0.052 * b + 0.183 * pose.agitated
      })
      orb(body, plate, 0, 1.196, 0, 0.382, 0.317, 0.32)
      for (const s of halves)
        block(body, cream, 0.097 * s, 1.298, 0.287, 0.097, 0.292, 0.059, 0.006, -0.49 * s, 22)
      jewel(body, ruby, 0, 1.208, 0.363, 0.067, 0.179)
      orb(body, brass, 0, 1.333, 0.366, 0.053)
      // Moving wax seal, with the old documents in the other breast pocket.
      const stamp = joint(body, 0.386, 1.143, 0.311)
      stamp.name = 'Stamp'
      block(stamp, noir, 0, 0.022, 0, 0.236, 0.075, 0.161, 0.021)
      block(stamp, ruby, 0, -0.024, 0, 0.215, 0.024, 0.141, 0.011)
      urn(stamp, 0x784226, 0, 0.047, 0, [
        [0.081, 0],
        [0.032, 0.073],
        [0.057, 0.115],
        [0.029, 0.149],
        [0, 0.152],
      ])
      moves.push((t, b) => {
        stamp.position.y = 1.169 + 0.058 * b - 0.119 * Math.max(0, sin(6 * t)) ** 6
        stamp.rotation.z = -0.18 + 0.16 * b
      })
      for (let i = 0; i < 3; i++)
        block(
          body,
          i === 1 ? 0xeed878 : cream,
          -0.27 + 0.041 * i,
          1.221,
          0.267 + 0.025 * i,
          0.19,
          0.228,
          0.029,
          0.01,
          0.219 - 0.173 * i,
          20,
        )
      paws(0.341, 1.276)
    } else {
      for (const s of halves) {
        orb(head, noir, 0.139 * s, 0.006, 0.255, 0.135, 0.119, 0.052, 0.25 * s)
        orb(head, noir, 0.028 * s, -0.067, 0.32, 0.022, 0.042, 0.016, 0.32 * s)
        orb(head, hide, s * 0.232, -0.088, 0.201, 0.105, 0.054, 0.084, 0.257 * s)
        jewel(head, brass, 0.288 * s, -0.165, 0.178, 0.033, 0.077)
        sweep(
          body,
          plate,
          [
            [0.28 * s, 1.387, -0.063],
            [0.282 * s, 1.201, -0.172],
            [0.309 * s, 0.966, -0.18],
            [0.329 * s, 0.691, -0.339],
          ],
          [0.095, 0.114, 0.079, 0],
        )
      }
      const hat = joint(head, 0, 0.279, -0.063)
      hat.name = 'Top hat'
      urn(
        hat,
        noir,
        0,
        0,
        0,
        [
          [0, 0],
          [0.393, 0],
          [0.391, 0.023],
          [0.231, 0.04],
          [0.228, 0.158],
          [0.286, 0.331],
          [0.273, 0.354],
          [0, 0.354],
        ],
        26,
      )
      urn(hat, ruby, 0, 0, 0, [
        [0.236, 0.037],
        [0.235, 0.119],
      ])
      trim(hat, brass, 0, 0.113, 0, 0.233, 0.011)
      brooch(hat, 0.025, 0.085, 0.244, 0.056)
      sweep(
        hat,
        0x5bc7b9,
        [
          [0.173, 0.049, 0.142],
          [0.342, 0.228, 0.07],
          [0.42, 0.352, 0.014],
          [0.408, 0.477, -0.06],
        ],
        [0.014, 0.052, 0.037, 0],
      )
      moves.push((t, b) => {
        hat.rotation.z = -0.199 + 0.083 * b + 0.089 * sin(6 * t)
        hat.position.y = 0.281 + 0.162 * Math.max(0, sin(6 * t)) ** 8
      })
      for (let i = 0; i < 7; i++)
        orb(body, cream, 0, 1.037 + 0.06 * i, -0.039, 0.091 - 0.003 * i, 0.054, 0.098)
      for (const s of halves)
        for (let i = 0; i < 4; i++) {
          const y = 1.142 + 0.068 * i
          sweep(
            body,
            cream,
            [
              [0, y, -0.051],
              [s * 0.213, y + 0.02, -0.096],
              [s * (0.299 - 0.015 * i), y - 0.016, 0.06],
              [s * 0.217, y - 0.046, 0.192],
              [s * 0.018, y - 0.06, 0.24],
            ],
            [0.023, 0.022, 0.024, 0.027, 0.02],
          )
        }
      jewel(body, fire, 0, 1.203, 0.163, 0.1, 0.152, 0, true)
      bow(body, 1.397, 0.253, ruby)
      paws(0.268, 1.35, 'bone', 0.775)
    }
  }
  function receipt() {
    head.position.y = 1.506
    head.userData.cap = 0.481
    head.userData.yaw = 0.418
    block(body, plate, 0, 1.154, 0, 0.976, 0.257, 0.679, 0.054, 0, 24)
    block(body, brass, 0, 1.118, 0, 0.991, 0.031, 0.684, 0.014)
    block(body, noir, 0, 1.285, 0, 0.831, 0.027, 0.189, 0.011)
    for (let i = 0; i < 9; i++) {
      block(body, i === 7 ? ruby : cream, (i - 4) * 0.091, 1.287, 0.219, 0.073, 0.061, 0.101, 0.017)
    }
    const bill = (u, v) => [
      0.675 * (u - 0.5),
      -0.315 + 0.802 * v,
      0.092 + 0.053 * cos(u * PI * 2) + 0.066 * sin(5 * v),
    ]
    bake(head, panel(16, 24, bill), hide, false, 20)
    const roll = joint(head, 0, 0.431, -0.002)
    roll.name = 'Spool'
    for (let i = 0; i < 4; i++)
      orb(roll, i % 2 ? hide : cream, 0, 0, 0, 0.367 - 0.006 * i, 0.087, 0.085, i * 0.018)
    for (const s of halves) {
      orb(roll, 0xb8744b, s * 0.358, 0, 0, 0.015, 0.069, 0.069)
      orb(roll, noir, s * 0.37, 0, 0, 0.014, 0.037, 0.037)
      for (let j = 0; j < 20; j++) {
        const [x, y, z] = bill(s === 1 ? 1 : 0, j / 20)
        block(head, hide, x, y, z, 0.043, 0.028, 0.012, 0.004, 0.112 * s, 22)
      }
    }
    moves.push((t, b) => {
      roll.rotation.x = b + 0.3 * sin(7 * t)
      roll.position.y = 0.431 + 0.029 * b
    })
    curl(0.201, 0.416, 0.002, 0.262, plate)
    block(head, plate, 0, 0.184, 0.131, 0.608, 0.201, 0.067, 0.03, 0.021)
    for (const s of halves) orb(head, brass, 0.273 * s, 0.181, 0.166, 0.018)
    mask(0.138, 0.182, 0.176, 0.072, 0.041, 0.201, 0.14)
    stitch(0.015, 0.178, ruby)
    const slip = joint(head, 0, -0.001, 0.151)
    slip.name = 'Fine'
    bake(
      slip,
      panel(12, 27, (u, v) => [
        (u - 0.5) * 0.359 + 0.14 * v * v,
        -v * 0.37 + 0.073 * sin(6 * v),
        0.03 + 0.327 * v + 0.03 * sin(5 * v),
      ]),
      cream,
      false,
      20,
    )
    moves.push((t, b) => {
      slip.rotation.x = 0.133 * b + 0.276 * pose.agitated
      slip.rotation.z = 0.143 * sin(t * 3)
    })
    paws(0.44, 1.203)
  }
  function sock() {
    head.position.y = 1.592
    head.userData.cap = 0.466
    head.userData.pitch = 0.245
    head.userData.yaw = 0.401
    // A real open stocking with a turned cuff and separate stitched heel.
    urn(
      head,
      hide,
      0,
      0,
      0,
      [
        [0.115, -0.496],
        [0.266, -0.473],
        [0.331, -0.344],
        [0.304, -0.153],
        [0.294, 0.112],
        [0.339, 0.382],
        [0.304, 0.416],
      ],
      26,
    )
    urn(
      head,
      plate,
      0,
      0,
      0,
      [
        [0.328, 0.249],
        [0.371, 0.277],
        [0.373, 0.443],
        [0.349, 0.467],
        [0.303, 0.442],
        [0.297, 0.213],
      ],
      26,
    )
    for (let i = 0; i < 36; i++) {
      const a = (i * PI) / 18
      sweep(
        head,
        i % 3 ? 0xad82e7 : cream,
        [
          [0.362 * sin(a), 0.291, 0.362 * cos(a)],
          [0.374 * sin(a), 0.376, 0.374 * cos(a)],
          [0.353 * sin(a), 0.439, 0.353 * cos(a)],
        ],
        [0.014, 0.016, 0.009],
      )
    }
    trim(head, brass, 0, 0.269, 0, 0.359, 0.013)
    orb(head, plate, 0, -0.336, -0.135, 0.338, 0.202, 0.287)
    orb(head, hide, 0, -0.374, 0.211, 0.326, 0.219, 0.432)
    orb(head, plate, 0, -0.366, 0.498, 0.309, 0.206, 0.247)
    for (let i = 0; i < 14; i++) {
      const a = (i * PI) / 7
      block(head, cream, 0.306 * cos(a), -0.366 + 0.201 * sin(a), 0.484, 0.048, 0.023, 0.024, 0.01, 0.8 + a)
    }
    mask(0.128, 0.065, 0.271, 0.071, -0.081, 0.317, 0.056)
    stitch(-0.082, 0.302)
    orb(head, noir, 0, 0.415, 0, 0.313, 0.045, 0.309)
    const hole = joint(head, 0, 0.45, 0)
    hole.name = 'Wormhole'
    for (let i = 0; i < 4; i++) {
      const curve = []
      for (let j = 0; j < 16; j++) {
        const a = (i * PI) / 2 + j * 0.197,
          r = 0.042 + j * 0.016
        curve.push([r * cos(a), 0.008 * j, r * sin(a)])
      }
      sweep(
        hole,
        i % 2 ? fire : 0xb255fc,
        curve,
        curve.map((_, j) => 0.017 * sin((j * PI) / 15)),
        false,
        true,
      )
      const a = (i * PI) / 2
      jewel(hole, fire, 0.309 * cos(a), 0.127 + 0.059 * cos(i * 4), 0.309 * sin(a), 0.022, 0.052, a, true)
    }
    moves.push((t, b) => {
      hole.rotation.y = 1.3 * t
      hole.rotation.z = 0.14 * b
      hole.scale.y = 0.74 + 0.337 * b + 0.45 * pose.friendly
    })
    paws(0.32, 1.261, 'hose')
  }
  function notes() {
    head.position.y = 1.55
    head.userData.cap = 0.443
    head.userData.yaw = 0.423
    const paper = [hide, 0x68cddd, 0xff8585, 0xffe270, 0xb1e464]
    for (let i = 0; i < 16; i++) {
      const n = (j) => 0.027 * sin(j * i + 2)
      block(
        head,
        paper[(i * 3) % 5],
        n(2),
        -0.37 + 0.051 * i,
        n(4),
        0.728,
        0.067,
        0.538,
        0.012,
        [0, 0.09 * sin(2 * i), 0.029 * sin(4 * i)],
        22,
      )
      if (i % 3)
        block(
          head,
          cream,
          n(2),
          -0.351 + 0.051 * i,
          n(4),
          0.736,
          0.013,
          0.545,
          0.006,
          [0, 0.09 * sin(2 * i), 0.029 * sin(4 * i)],
          22,
        )
    }
    block(head, hide, 0, 0.032, 0.334, 0.701, 0.617, 0.031, 0.011, 0.029, 22)
    block(head, 0xc0ad68, 0, 0.319, 0.357, 0.689, 0.048, 0.014, 0.006, 0.029, 22)
    mask(0.147, 0.091, 0.363, 0.087, -0.103, 0.377, 0.29)
    stitch(-0.107, 0.369)
    for (const s of halves) {
      sweep(
        head,
        noir,
        [
          [s * 0.069, 0.17, 0.367],
          [s * 0.153, 0.202, 0.362],
          [s * 0.287, 0.227, 0.363],
        ],
        [0.018, 0.024, 0.002],
      )
      orb(head, ruby, 0.281 * s, 0.299 + 0.012 * s, 0.374, 0.043)
      block(body, paper[s + 1], 0.287 * s, 1.113, 0, 0.286, 0.274, 0.434, 0.019, 0.143 * s, 22)
    }
    for (let k = 0; k < 5; k++) {
      const sheet = joint(head, (k - 2) * 0.128, 0.391, 0)
      sheet.name = 'Note:' + k
      const w = 0.179 + 0.023 * sin(k),
        h = 0.169 + 0.199 * (0.5 + 0.5 * cos(k * 4))
      bake(
        sheet,
        panel(6, 10, (u, v) => [w * (u - 0.5), h * v, 0.18 * v ** 3 - 0.049 * sin(v * PI)]),
        paper[k],
        false,
        k % 2 ? 22 : 20,
      )
      moves.push((t, b) => {
        sheet.rotation.z = (2 - k) * 0.356 + 0.109 * sin(3.43 * t + k)
        sheet.rotation.x = 0.332 * sin(2.71 * t + k) + 0.151 * b - 0.7 * pose.agitated
      })
    }
    paws(0.421, 1.301, 'block')
  }
  function ghost() {
    head.position.y = 1.562
    head.userData.cap = 0.439
    const drape = (u, v) => {
      const a = 2 * PI * u
      const r = 0.444 * Math.sqrt(1 - v ** 4) + (0.091 + 0.047 * cos(a * 7)) * (1 - v) ** 3
      return [r * sin(a), -0.539 + 0.061 * sin(7 * a) * (1 - v) ** 5 + 1.018 * v, r * cos(a)]
    }
    bake(head, panel(70, 23, drape), hide, false, 26)
    for (let i = 0; i < 14; i++) {
      const a = (i * PI) / 7
      const [x, y, z] = drape(i / 14, 0)
      sweep(
        head,
        brass,
        [
          [x, y, z],
          [x * 1.044, y - 0.046, z * 1.044],
          [x * 0.956, y - 0.127 + 0.068 * sin(a * 5), z * 0.956],
        ],
        [0.021, 0.014, 0],
      )
    }
    orb(head, plate, 0, 0.078, 0.395, 0.336, 0.192, 0.073)
    mask(0.143, 0.079, 0.464, 0.084, -0.127, 0.441, -0.28)
    orb(head, noir, 0, -0.103, 0.433, 0.041, 0.068, 0.017)
    for (let i = 0; i < 5; i++) {
      const x = 0.136 * (i - 2)
      for (let k = 0; k < 3; k++)
        block(head, cream, x, 0.291 - x * x, 0.339 - x * x, 0.07, 0.018, 0.016, 0.006, (k * PI) / 3)
    }
    const lock = joint(head, 0, -0.17, 0.457)
    lock.name = 'Padlock'
    ring(lock, brass, 0, -0.064, 0, 0.089, 0.034)
    block(lock, plate, 0, -0.201, 0.017, 0.336, 0.241, 0.104, 0.045, 0, 24)
    block(lock, brass, 0, -0.198, 0.066, 0.266, 0.181, 0.024, 0.012)
    orb(lock, noir, 0, -0.172, 0.076, 0.044, 0.043, 0.01)
    jewel(lock, noir, 0, -0.219, 0.085, 0.029, 0.052)
    for (let i = 0; i < 6; i++) orb(lock, fire, (i - 2.5) * 0.045, -0.283, 0.078, 0.01, 0.01, 0.01, 0, true)
    moves.push((t, b) => {
      lock.rotation.z = 0.26 * sin(t * 3.54) + 0.058 * b
      lock.rotation.x = -0.114 - 0.216 * pose.friendly
    })
    for (const s of halves) {
      const orbit = joint(head, 0, 0.443, 0)
      orbit.name = 'Question:' + s
      const g = joint(orbit, 0.407 * s, 0, 0)
      sweep(
        g,
        fire,
        [
          [-0.073, 0.108, 0],
          [-0.061, 0.166, 0],
          [0.03, 0.187, 0],
          [0.079, 0.146, 0],
          [0.069, 0.074, 0],
          [0, 0.029, 0],
          [0, -0.016, 0],
        ],
        [0.002, 0.018, 0.026, 0.027, 0.028, 0.022, 0.012],
        false,
        true,
      )
      orb(g, fire, 0, -0.068, 0, 0.023, 0.023, 0.023, 0, true)
      moves.push((t, b) => {
        orbit.rotation.y = 0.466 * t + 0.094 * b
        g.rotation.y = -orbit.rotation.y
        g.position.y = 0.075 * sin(3 * t + s)
      })
    }
    paws(0.413, 1.213, 'bone')
  }
  switch (kind) {
    case 'clerk':
    case 'dancer':
      return tailor()
    case 'receipt':
      return receipt()
    case 'sock':
      return sock()
    case 'notes':
      return notes()
    case 'ghost':
      return ghost()
  }
}
