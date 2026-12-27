import * as T from 'three'
import { die } from './casting.js'

const { PI, sin, cos } = Math

export function pantry(kit) {
  const {
    kind,
    body,
    head,
    joint,
    bake,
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
  function tooth(g, x, y, z, w, h, sign = 1) {
    sweep(
      g,
      cream,
      [
        [x, y, z],
        [x * 0.985, y - h * 0.45 * sign, z + 0.026],
        [x * 0.89, y - h * sign, z + 0.024],
      ],
      [w, w * 0.61, 0],
    )
  }
  function snarl(y, z, n = 7) {
    orb(head, noir, 0, y, z, 0.265, 0.088, 0.037)
    for (let i = 0; i < n; i++) {
      const x = ((i - (n - 1) * 0.5) * 0.443) / n
      const k = i % 2 === 0 ? 1 : -1
      tooth(head, x, y + (0.057 - x * x * 0.55) * k, z + 0.014, 0.21 / n, 0.07 + 0.021 * sin(i * 8), k)
    }
  }
  function steam(y, z) {
    const cloud = joint(head, 0, y, z)
    cloud.name = 'Vapour'
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 0.117
      sweep(
        cloud,
        i === 1 ? fire : cream,
        [
          [x, 0, 0],
          [x - 0.048, 0.092, 0],
          [x + 0.037, 0.196 + i * 0.026, -0.074],
          [x - 0.064, 0.32 + i * 0.05, -0.103],
        ],
        [0, 0.016, 0.024, 0],
        false,
        i === 1,
      )
    }
    moves.push((t, b) => {
      cloud.scale.y = 0.7 + 0.33 * b + 0.28 * pose.feeding
      cloud.rotation.z = 0.27 * sin(t * 2.7)
    })
  }
  function fowl() {
    const hen = kind === 'hen',
      civil = kind === 'inspector'
    head.position.set(0, 1.589, 0.144)
    head.userData.cap = 0.273
    orb(body, hide, 0, 1.208, -0.061, 0.481, 0.376, 0.544)
    orb(body, hen ? plate : hide, 0, 1.346, -0.399, 0.266, 0.281, 0.338)
    trim(body, plate, 0, 1.382, 0.039, 0.334, 0.059)
    trim(body, brass, 0, 1.413, 0.046, 0.362, 0.014)
    orb(head, hide, 0, 0, 0, 0.369, 0.315, 0.343)
    for (const s of halves) {
      orb(head, hide, 0.191 * s, -0.067, 0.154, 0.153, 0.143, 0.152)
      orb(head, hen ? ruby : 0xf58359, 0.252 * s, -0.07, 0.293, 0.051, 0.021, 0.012, 0.16 * s)
    }
    const beak = joint(head, 0, -0.074, 0.271)
    beak.name = 'Bill'
    const ochre = hen ? 0xffbe4c : 0xed632b
    orb(head, noir, 0, -0.068, 0.39, 0.193, 0.026, 0.148)
    orb(head, ochre, 0, -0.021, 0.39, hen ? 0.131 : 0.216, 0.059, 0.174)
    for (const s of halves) orb(head, noir, 0.045 * s, 0.032, 0.429, 0.016, 0.008, 0.021)
    orb(beak, ochre, 0, -0.036, 0.123, hen ? 0.115 : 0.193, 0.031, 0.137)
    moves.push((t, b) => {
      beak.rotation.x =
        0.066 +
        0.05 * b +
        (0.31 * pose.feeding + 0.16 * pose.friendly + 0.26 * pose.agitated) * (1 + sin(t * 16))
    })
    mask(0.143, 0.065, 0.318, 0.078, -0.075, 0.556, hen ? 0.045 : 0.28)
    paws(0.383, 1.243, 'wing')
    if (civil) {
      spectacles(0.143, 0.069, 0.366, 0.112)
      block(head, plate, 0, 0.287, 0.009, 0.591, 0.107, 0.476, 0.048, -0.085)
      block(head, plate, 0, 0.333, 0.032, 0.55, 0.09, 0.499, 0.039, -0.085)
      orb(head, noir, 0, 0.255, 0.264, 0.337, 0.018, 0.156, -0.085)
      brooch(head, 0.0, 0.309, 0.295, 0.052)
      head.userData.cap = 0.377
      bow(body, 1.317, 0.442, plate)
      block(body, plate, -0.134, 1.156, 0.431, 0.223, 0.181, 0.074, 0.026, 0.083)
      block(body, cream, -0.129, 1.202, 0.479, 0.173, 0.156, 0.01, 0.004, -0.05, 20)
      block(body, brass, -0.106, 1.131, 0.494, 0.201, 0.029, 0.012, 0.006, 0.056)
    } else if (hen) {
      for (let i = 0; i < 4; i++) {
        orb(
          head,
          ruby,
          0,
          0.302 + sin(i) * 0.047,
          0.161 - 0.119 * i,
          0.061,
          0.161 - i * 0.009,
          0.091,
          -0.04 * i,
        )
        sweep(
          body,
          i % 2 ? plate : 0x56b5ce,
          [
            [0, 1.2, -0.25],
            [(i - 1.5) * 0.092, 1.31, -0.549],
            [(i - 1.5) * 0.149, 1.64, -0.711],
            [(i - 1.5) * 0.136, 1.803, -0.565],
          ],
          [0.109, 0.117, 0.081, 0],
        )
      }
      for (const s of halves) orb(head, ruby, s * 0.061, -0.19, 0.28, 0.078, 0.152, 0.073, 0.22 * s)
      const cosmos = joint(body, 0, 1.385, 0)
      cosmos.name = 'Equator'
      const ecliptic = joint(cosmos)
      ecliptic.rotation.z = 0.243
      trim(ecliptic, brass, 0, 0, 0, 0.726, 0.012)
      trim(ecliptic, fire, 0, 0.036, 0, 0.739, 0.006)
      for (let i = 0; i < 5; i++) {
        const a = i * PI * 0.4,
          r = 0.089 - i * 0.011
        const x = 0.73 * sin(a),
          z = 0.73 * cos(a)
        orb(ecliptic, [0xebb248, 0x9398ff, 0xd97583, 0x55c6bc, 0xfea337][i], x, 0, z, r)
        trim(ecliptic, brass, x, 0, z, r * 1.41, 0.006)
        jewel(ecliptic, fire, x, 0.08 + r, z, 0.019, 0.036, 0, true)
      }
      moves.push((t, b) => {
        cosmos.rotation.y = 0.59 * t + 0.058 * b
      })
    } else {
      curl(0.211, 0.199, -0.011, 0.301, plate)
      brooch(body, 0, 1.262, 0.478, 0.094)
      ring(body, brass, 0, 1.249, 0.476, 0.136, 0.011)
      for (let i = 0; i < 8; i++) {
        const a = (i * PI) / 4
        jewel(body, brass, sin(a) * 0.151, 1.251 + 0.151 * cos(a), 0.469, 0.019, 0.029, -a)
      }
      sweep(
        body,
        ruby,
        [
          [0, 1.144, -0.416],
          [0.376, 1.342, -0.498],
          [0.512, 1.624, -0.365],
          [0.619, 1.693, -0.377],
        ],
        [0.055, 0.03, 0.021, 0.033],
      )
      jewel(body, ruby, 0.665, 1.722, -0.36, 0.083, 0.132, -0.84)
    }
  }
  function toaster() {
    head.position.y = 1.393
    head.userData.cap = 0.298
    block(head, hide, 0, 0, 0, 1.027, 0.639, 0.687, 0.104, 0, 24)
    block(head, noir, 0, -0.279, 0, 1.04, 0.119, 0.695, 0.051)
    block(head, brass, 0, -0.239, 0, 1.048, 0.027, 0.701, 0.013)
    block(head, brass, 0, 0.303, 0, 0.998, 0.076, 0.65, 0.033)
    block(head, plate, 0, 0.327, 0, 0.944, 0.057, 0.58, 0.027)
    for (const s of halves) {
      block(head, noir, 0, 0.351, s * 0.136, 0.771, 0.032, 0.145, 0.014)
      block(head, fire, 0, 0.369, s * 0.136, 0.695, 0.012, 0.112, 0.006)
      for (const k of halves) orb(head, brass, 0.422 * s, 0.041 + 0.159 * k, 0.338, 0.023)
      const bread = joint(head, 0, 0.32, s * 0.136)
      bread.name = 'Toast:' + s
      block(bread, 0x99432a, 0, 0, 0, 0.59, 0.392, 0.082, 0.041)
      block(bread, 0xf6c776, 0, 0.017, s * 0.016, 0.515, 0.361, 0.061, 0.027)
      for (const k of halves) {
        orb(bread, 0xaf502a, 0.143 * k, 0.173, 0, 0.187, 0.109, 0.045)
        orb(bread, 0xf7cb7f, 0.143 * k, 0.169, s * 0.016, 0.154, 0.081, 0.033)
        orb(bread, 0x78341c, 0.091 * k, 0.148, s * 0.049, 0.028, 0.041, 0.009, -0.15 * k)
      }
      for (let j = 0; j < 5; j++)
        orb(bread, 0xbe632f, 0.025 * (j - 2), 0.118 - 0.007 * j * (4 - j), s * 0.051, 0.015, 0.013, 0.008)
      moves.push((t, b) => {
        const hop = Math.max(0, sin(t * 3.1 + s * 1.57)) ** 4
        bread.position.y = 0.327 + 0.023 * b + hop * (0.147 + 0.096 * pose.playing)
        bread.rotation.z = s * (0.084 + hop * 0.12)
      })
    }
    block(head, noir, 0.516, 0.021, 0, 0.03, 0.349, 0.042)
    curl(0.368, 0.299, -0.055, 0.227)
    const lever = joint(head, 0.542, 0.031, 0)
    lever.name = 'Lever'
    block(lever, brass, 0.051, 0.02, 0, 0.122, 0.034, 0.033)
    block(lever, plate, 0.129, 0.031, 0, 0.096, 0.073, 0.191, 0.026)
    moves.push((t, b) => {
      lever.position.y = 0.056 + 0.081 * b - 0.134 * pose.feeding
    })
    mask(0.174, 0.089, 0.356, 0.091, -0.091, 0.39, 0.29)
    snarl(-0.08, 0.352)
    for (let i = 0; i < 6; i++) block(head, noir, -0.46, 0.01, 0.131 - i * 0.056, 0.133, 0.107, 0.029, 0.012)
    paws(0.466, 1.236, 'hose')
  }
  function pizza() {
    head.position.y = 1.48
    head.userData.cap = 0.506
    // Flattened dough, sauce, cheese. Narrow the three solids in register
    // so the crust retains real thickness in profile.
    for (const [color, z, w, h, d] of [
      [0xb65821, -0.019, 1.141, 1.02, 0.244],
      [ruby, 0.083, 1.103, 0.983, 0.157],
      [hide, 0.122, 1.066, 0.964, 0.128],
    ]) {
      const geo = die(w, h, d, 0.06, 3)
      const p = geo.attributes.position
      for (let i = 0; i < p.count; i++) p.setX(i, p.getX(i) * (0.107 + 0.892 * (0.5 + p.getY(i) / h)))
      geo.computeVertexNormals()
      bake(head, geo.translate(0, 0, z), color, false, color === hide ? 24 : 0)
    }
    sweep(
      head,
      0xc96a32,
      [
        [-0.58, 0.44, 0],
        [-0.302, 0.48, 0.015],
        [0, 0.491, 0.025],
        [0.32, 0.473, 0.016],
        [0.58, 0.44, 0],
      ],
      [0.079, 0.101, 0.114, 0.104, 0.081],
    )
    for (let i = 0; i < 27; i++) {
      const x = i * 0.042 - 0.538
      orb(
        head,
        i % 3 ? 0xec9e45 : 0x9b4424,
        x,
        0.49 - 0.143 * x * x + 0.031 * sin(4 * i),
        0.111 + 0.021 * cos(x * 3),
        0.015 + 0.009 * cos(i),
        0.018,
        0.012,
      )
    }
    curl(0.441, 0.481, -0.003, 0.236)
    for (const [x, y, r] of [
      [-0.316, 0.313, 0.104],
      [0.023, 0.323, 0.119],
      [0.323, 0.266, 0.106],
      [-0.198, -0.054, 0.062],
      [0.089, -0.23, 0.063],
      [0.207, -0.028, 0.051],
    ]) {
      orb(head, plate, x, y, 0.177, r, r, 0.031)
      for (let i = 0; i < 6; i++)
        orb(
          head,
          i % 2 ? 0xf9a385 : 0x832738,
          x + 0.635 * r * sin(i * 1.047),
          y + 0.635 * r * cos(i * 1.047),
          0.202,
          0.012,
          0.012,
          0.006,
        )
    }
    for (const s of halves) {
      for (let i = 0; i < 3; i++) {
        const x = s * (0.271 + 0.057 * i),
          y = -0.032 + 0.106 * i
        sweep(
          head,
          hide,
          [
            [x, y + 0.063, 0.153],
            [x + 0.024 * s, y - 0.056, 0.177],
            [x, y - 0.13 - 0.041 * i, 0.214],
          ],
          [0.047, 0.033, 0.02],
        )
        orb(head, hide, x, y - 0.146 - 0.041 * i, 0.212, 0.031, 0.055, 0.033)
      }
      ring(head, 0x26452c, s * 0.162, 0.352, 0.198, 0.042, 0.016)
    }
    mask(0.149, 0.111, 0.202, 0.085, -0.067, 0.212, 0.29)
    orb(head, noir, 0, -0.065, 0.184, 0.131, 0.071, 0.032)
    for (const s of halves) tooth(head, 0.078 * s, -0.023, 0.2, 0.031, 0.084)
    paws(0.265, 1.261)
    orb(body, plate, 0, 1.212, -0.15, 0.269, 0.268, 0.227)
  }
  function chair() {
    head.position.set(0, 1.606, -0.272)
    head.userData.cap = 0.457
    head.userData.pitch = 0.232
    head.userData.yaw = 0.25
    block(body, plate, 0, 1.034, 0.036, 1.037, 0.161, 0.897, 0.052)
    block(body, brass, 0, 1.092, 0.036, 1.04, 0.032, 0.909)
    block(body, hide, 0, 1.154, 0.039, 0.973, 0.148, 0.824, 0.061, 0, 26)
    block(head, plate, 0, 0, 0, 0.941, 0.96, 0.163, 0.077)
    block(head, brass, 0, 0.008, 0.047, 0.841, 0.892, 0.139, 0.064)
    block(head, hide, 0, 0.006, 0.09, 0.783, 0.837, 0.149, 0.061, 0, 26)
    for (const s of halves) {
      sweep(
        head,
        plate,
        [
          [0.423 * s, -0.41, 0],
          [0.471 * s, 0.007, 0],
          [0.417 * s, 0.403, 0],
          [0.203 * s, 0.474, 0.03],
          [0, 0.538, 0],
        ],
        [0.071, 0.041, 0.087, 0.07, 0.092],
      )
      orb(head, brass, s * 0.422, 0.431, 0.016, 0.081, 0.099, 0.085)
      sweep(
        body,
        plate,
        [
          [0.451 * s, 1.149, 0.292],
          [0.451 * s, 1.412, 0.285],
          [0.447 * s, 1.467, 0.002],
          [0.437 * s, 1.405, -0.285],
        ],
        [0.061, 0.07, 0.058, 0.068],
      )
      block(body, hide, 0.447 * s, 1.465, 0.076, 0.168, 0.088, 0.526, 0.041)
      for (let j = 0; j < 7; j++) orb(head, brass, 0.387 * s, 0.378 - 0.113 * j, 0.147, 0.021)
    }
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 0.128
      for (const s of halves) {
        sweep(
          head,
          plate,
          [
            [x - 0.077 * s, 0.38, 0.163],
            [x, 0.304, 0.167],
            [x + 0.097 * s, 0.2, 0.165],
          ],
          [0.002, 0.009, 0.002],
        )
      }
      orb(head, brass, x, 0.305, 0.172, 0.021)
    }
    mask(0.176, 0.096, 0.176, 0.091, -0.073, 0.223, 0.238)
    snarl(-0.068, 0.17, 9)
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * 0.095
      tooth(body, x, 1.209, 0.402, 0.043, 0.093 + 0.005 * i, -1)
    }
    const tongue = joint(head, 0, -0.116, 0.186)
    tongue.name = 'Tongue'
    sweep(
      tongue,
      0xee4f66,
      [
        [0, 0, 0],
        [-0.057, -0.083, 0.061],
        [0, -0.16, 0.19],
        [0.128, -0.213, 0.311],
        [0.168, -0.16, 0.457],
      ],
      [0.045, 0.064, 0.043, 0.034, 0.014],
    )
    moves.push((t, b) => {
      tongue.rotation.y = 0.234 * sin(3.41 * t)
      tongue.rotation.x = 0.114 * b - 0.44 * pose.feeding
    })
    brooch(head, 0, 0.493, 0.144, 0.082)
    paws(0.439, 1.22)
  }
  function drink(coffee) {
    head.position.y = 1.41
    head.userData.cap = 0.369
    head.userData.yaw = 0.47
    const radius = coffee ? 0.465 : 0.49
    urn(
      head,
      hide,
      0,
      0,
      0,
      coffee
        ? [
            [0, -0.311],
            [0.239, -0.311],
            [0.331, -0.269],
            [0.418, -0.16],
            [0.451, 0.03],
            [0.468, 0.326],
            [0.458, 0.349],
            [0.425, 0.363],
            [0.399, 0.325],
            [0.379, 0.156],
            [0, 0.132],
          ]
        : [
            [0, -0.326],
            [0.316, -0.326],
            [0.436, -0.252],
            [0.504, -0.152],
            [0.531, -0.022],
            [0.504, 0.09],
            [0.421, 0.202],
            [0.33, 0.263],
            [0.261, 0.326],
            [0, 0.321],
          ],
      24,
    )
    trim(head, brass, 0, -0.25, 0, coffee ? 0.356 : 0.441)
    trim(head, brass, 0, 0.323, 0, coffee ? 0.458 : 0.302, 0.024)
    trim(head, brass, 0, 0.243, 0, coffee ? 0.463 : 0.374, 0.01)
    if (coffee) {
      orb(head, 0x522317, 0, 0.319, 0, 0.411, 0.026, 0.41)
      for (let k = 0; k < 2; k++) {
        const pts = Array.from({ length: 18 }, (_, i) => {
          const a = k * PI + i * 0.503,
            r = 0.331 - 0.017 * i
          return [r * cos(a), 0.345, r * sin(a)]
        })
        sweep(
          head,
          0xe39c4f,
          pts,
          pts.map((_, i) => 0.022 - 0.001 * i),
        )
      }
      sweep(
        head,
        hide,
        [
          [0.422, 0.237, 0],
          [0.713, 0.214, 0],
          [0.718, 0.042, 0],
          [0.582, -0.08, 0],
          [0.32, -0.164, 0],
        ],
        [0.077, 0.058, 0.052, 0.059, 0.069],
      )
      curl(0.346, 0.283, 0.147, 0.234)
      steam(0.342, -0.011)
      urn(body, cream, 0, 1.092, 0, [
        [0, -0.041],
        [0.309, -0.041],
        [0.551, 0.004],
        [0.617, 0.072],
        [0.559, 0.041],
        [0.37, 0.032],
        [0, 0.03],
      ])
      trim(body, brass, 0, 1.158, 0, 0.61)
      for (let i = 0; i < 5; i++) {
        const a = i - 0.3,
          r = 0.523
        orb(body, 0x4a1f26, r * sin(a), 1.163, r * cos(a), 0.053, 0.032, 0.035, a)
      }
    } else {
      const cover = joint(head, 0, 0.331, -0.22)
      cover.name = 'Whistle'
      urn(
        cover,
        plate,
        0,
        0,
        0.22,
        [
          [0, -0.02],
          [0.314, -0.019],
          [0.306, 0.031],
          [0.231, 0.084],
          [0, 0.102],
        ],
        24,
      )
      trim(cover, brass, 0, 0.047, 0.22, 0.266)
      orb(cover, brass, 0, 0.1, 0.22, 0.087, 0.073, 0.087)
      jewel(cover, fire, 0, 0.159, 0.22, 0.051, 0.081, 0, true)
      moves.push((t, b) => {
        cover.rotation.x = 0.035 * b - (0.18 + 0.24 * pose.agitated) * Math.max(0, sin(7 * t)) ** 4
      })
      sweep(
        head,
        brass,
        [
          [0.279, 0.127, -0.127],
          [0.503, 0.461, -0.09],
          [0.281, 0.69, -0.067],
          [-0.288, 0.69, -0.067],
          [-0.513, 0.461, -0.09],
          [-0.303, 0.139, -0.131],
        ],
        [0.069, 0.029, 0.026, 0.026, 0.029, 0.069],
      )
      sweep(
        head,
        plate,
        [
          [0.344, 0.669, -0.067],
          [0, 0.73, -0.074],
          [-0.344, 0.669, -0.067],
        ],
        [0.046, 0.057, 0.046],
        true,
      )
      sweep(
        head,
        hide,
        [
          [-0.323, -0.162, 0],
          [-0.581, -0.067, 0],
          [-0.661, 0.197, 0.041],
          [-0.796, 0.312, 0.063],
        ],
        [0.178, 0.122, 0.064, 0.081],
      )
      ring(head, brass, -0.796, 0.312, 0.063, 0.078, 0.016, 0.91)
      orb(head, noir, -0.795, 0.318, 0.061, 0.071, 0.029, 0.081, 0.906)
      steam(0.336, -0.046)
      for (let i = 0; i < 7; i++) {
        const a = (i - 3) * 0.297
        jewel(head, brass, sin(a) * 0.408, 0.214, cos(a) * 0.408, 0.029, 0.058)
      }
    }
    const z = coffee ? 0.421 : 0.488
    mask(0.183, 0.076, z, 0.085, -0.073, radius, 0.252)
    snarl(-0.076, coffee ? 0.427 : 0.497, 7)
    paws(0.416, 1.217, 'hand')
  }
  function vacuum() {
    head.position.y = 1.445
    head.userData.cap = 0.451
    urn(
      head,
      hide,
      0,
      0,
      0,
      [
        [0, -0.349],
        [0.416, -0.342],
        [0.477, -0.266],
        [0.489, -0.177],
        [0.442, 0.271],
        [0.421, 0.357],
        [0.324, 0.413],
        [0, 0.432],
      ],
      24,
    )
    trim(head, plate, 0, -0.228, 0, 0.483, 0.039)
    trim(head, brass, 0, -0.236, 0, 0.524, 0.014)
    trim(head, brass, 0, 0.229, 0, 0.459, 0.021)
    trim(head, plate, 0, 0.293, 0, 0.446, 0.016)
    const intake = mask(0.18, 0.086, 0.423, 0.093, -0.206, 0.92, 0.242)
    orb(head, plate, 0, -0.088, 0.445, 0.187, 0.17, 0.066)
    ring(head, brass, 0, -0.091, 0.503, 0.133, 0.026)
    const hose = joint(head, 0, -0.092, 0.466)
    hose.name = 'Suction'
    hose.add(intake)
    intake.position.set(-0.217, 0.071, 0.706)
    sweep(
      hose,
      noir,
      [
        [0, 0, 0],
        [0, -0.086, 0.164],
        [-0.159, -0.164, 0.266],
        [-0.269, -0.095, 0.421],
        [-0.215, 0.071, 0.561],
      ],
      [0.099, 0.089, 0.092, 0.081, 0.091],
      true,
    )
    block(hose, brass, -0.216, 0.061, 0.555, 0.244, 0.154, 0.097, 0.04, -0.223)
    block(hose, plate, -0.217, 0.071, 0.623, 0.486, 0.137, 0.123, 0.039, -0.223)
    block(hose, noir, -0.214, 0.072, 0.69, 0.416, 0.065, 0.016, 0.006, -0.223)
    for (let i = -3; i <= 3; i++)
      block(hose, cream, -0.212 + i * 0.05, 0.079 - i * 0.011, 0.701, 0.018, 0.062, 0.01, 0.004, -0.22)
    moves.push((t, b) => {
      hose.rotation.z = 0.355 * sin(2.4 * t)
      hose.rotation.x = 0.116 * b + 0.321 * pose.feeding
      hose.rotation.y = 0.17 * sin(1.38 * t)
    })
    for (const s of halves) {
      block(head, plate, s * 0.197, 0.424, -0.032, 0.073, 0.246, 0.094, 0.035)
      for (let i = 0; i < 5; i++)
        block(head, noir, 0.329 * s, 0.291, 0.204 - i * 0.079, 0.156, 0.036, 0.041, 0.017)
    }
    block(head, brass, 0, 0.521, -0.031, 0.453, 0.082, 0.101, 0.038)
    orb(head, ruby, 0.268, 0.407, 0.082, 0.084, 0.049, 0.067)
    paws(0.423, 1.261, 'hose')
  }
  switch (kind) {
    case 'duck':
    case 'hen':
    case 'inspector':
      return fowl()
    case 'toaster':
      return toaster()
    case 'pizza':
      return pizza()
    case 'chair':
      return chair()
    case 'coffee':
    case 'kettle':
      return drink(kind === 'coffee')
    case 'vacuum':
      return vacuum()
  }
}
