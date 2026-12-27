import * as T from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'

const { PI, sin, cos } = Math
const sides = [-1, 1]
const coral = 0xea8170,
  cream = 0xffe6c1

function block(c, g, color, x, y, z, w, h, d, r = 0.02, roll = 0) {
  const box = mergeVertices(new RoundedBoxGeometry(w, h, d, 2, r))
  c.bake(g, box.rotateZ(roll).translate(x, y, z), color)
}

function leaf(c, g, x, y, z, r, tilt, color) {
  const blade = c.panel(8, 12, (u, v) => {
    const a = (u - 0.5) * r * 0.83 * sin(PI * v)
    const b = r * v
    const h = r * (0.19 * sin(PI * v) + 0.19 * (u - 0.5) ** 2)
    return [x + a * cos(tilt) - b * sin(tilt), y + a * sin(tilt) + b * cos(tilt), z + h]
  })
  c.bake(g, blade, color)
  const dx = -sin(tilt) * r,
    dy = cos(tilt) * r
  c.sweep(
    g,
    0xeccd8c,
    [
      [x, y, z],
      [x + 0.48 * dx, y + 0.48 * dy, z + 0.196 * r],
      [x + dx, y + dy, z],
    ],
    [r * 0.029, 0.006, 0],
  )
}

function shroom(c, head) {
  const { joint, orb, bake, sweep, jewel, brass, bone, fire, kind, pose, moves, panel } = c
  const flute = kind === 'minstrel'
  const cap = joint(head, 0, 0.209, -0.024)
  cap.name = 'Pileus'
  const tint = flute ? 0x574298 : 0xbb2d2b
  function spot(u, v) {
    const a = PI * 2 * u,
      t = (PI / 2) * v
    const belly = cos(t) * (0.99 + 0.025 * cos(6 * a) * cos(t))
    return [
      0.602 * belly * sin(a),
      0.31 * sin(t) - 0.082 * belly + 0.017 * cos(5 * a) * cos(t),
      0.518 * belly * cos(a),
    ]
  }
  bake(cap, panel(52, 15, spot), tint)
  orb(cap, cream, 0, -0.074, 0.003, 0.6, 0.069, 0.51)
  for (let i = 0; i < 32; i++) {
    const a = (PI * 2 * i) / 32
    sweep(
      cap,
      0xae6d4b,
      [
        [0.339 * sin(a), -0.121, 0.272 * cos(a)],
        [0.487 * sin(a), -0.116, 0.418 * cos(a)],
        [0.585 * sin(a), -0.086, 0.488 * cos(a)],
      ],
      [0.005, 0.014, 0.006],
    )
  }
  for (let j = 0; j < 2; j++)
    for (let i = 0; i < (j ? 5 : 9); i++) {
      const a = (i + 0.23 + j * 0.5) / (j ? 5 : 9)
      const [x, y, z] = spot(a, 0.18 + j * 0.32 + 0.044 * sin(i * 3))
      if (flute) jewel(cap, i % 3 === 0 ? fire : brass, x, y, z, 0.052, 0.086, -x * 0.57, i % 3 === 0)
      else orb(cap, bone, x, y, z, 0.073, 0.051, 0.07, x * 0.75)
    }
  if (flute) {
    leaf(c, cap, 0.345, 0.115, 0.084, 0.368, -0.604, 0x68b9a2)
    leaf(c, cap, 0.379, 0.113, 0.083, 0.237, -1.23, 0xdd9143)
    jewel(cap, brass, 0.411, 0.113, 0.227, 0.058, 0.103, -0.42)
  }
  head.userData.bonnet = 0.469
  moves.push((t, b) => {
    cap.rotation.x = -0.14 + 0.047 * b
    cap.rotation.z = (flute ? 0.15 : -0.07) + (0.055 + 0.083 * pose.playing) * sin(t * (flute ? 4.7 : 2.6))
  })
}

function clockwork(c, g) {
  const { kind, hide, plate, brass, fire, bake, orb, brooch, jewel, sweep, ring, joint, moves, pose } = c
  const chest = kind === 'casket'
  const stone = kind === 'golem'
  const frame = stone ? 0x5c514b : brass
  const skew = stone ? 0.086 : 0
  const top = joint(g, 0, chest ? 0.108 : 0, 0)
  top.name = chest ? 'Lid' : 'Brow plate'
  block(c, g, plate, 0, -0.046, 0, 0.824, 0.522, 0.685, 0.101)
  if (!chest) {
    block(c, g, hide, 0, -0.005, -0.042, 0.897, 0.676, 0.671, stone ? 0.102 : 0.132)
    block(c, g, frame, 0, -0.013, 0.184, 0.871, 0.485, 0.32, 0.11)
    block(c, g, stone ? hide : plate, 0, -0.034, 0.31, 0.769, 0.397, 0.077, 0.041)
    for (const s of sides) {
      block(c, g, frame, 0.439 * s, -0.013, 0, 0.159, 0.265, 0.296, 0.062, -s * 0.18)
      orb(g, plate, s * 0.437, 0, 0.151, 0.055, 0.061, 0.025)
      jewel(g, fire, s * 0.443, -0.008, 0.173, 0.024, 0.044, 0, true)
    }
  } else {
    for (let j = 0; j < 5; j++) block(c, g, hide, 0, -0.305 + 0.085 * j, 0.009, 0.864, 0.084, 0.656, 0.009)
    block(c, top, hide, 0, 0.091, 0, 0.899, 0.292, 0.676, 0.113)
    for (const s of sides) {
      block(c, g, brass, s * 0.303, -0.111, 0, 0.049, 0.46, 0.704)
      block(c, top, brass, s * 0.303, 0.067, 0, 0.051, 0.316, 0.704)
    }
    block(c, g, frame, 0, -0.296, 0, 0.903, 0.078, 0.711)
    block(c, top, frame, 0, -0.023, 0, 0.925, 0.066, 0.717)
    block(c, top, 0x461e2b, 0, -0.021, 0.357, 0.191, 0.144, 0.069)
    brooch(top, 0, -0.021, 0.397, 0.044)
    for (let j = -2; j <= 2; j++) {
      sweep(
        g,
        cream,
        [
          [0.089 * j, -0.116, 0.363],
          [0.089 * j, -0.134, 0.379],
          [0.089 * j, -0.173, 0.381],
        ],
        [0.034, 0.021, 0],
      )
    }
    moves.push((t, b) => {
      top.rotation.x = -0.05 - 0.065 * pose.feeding * (1 + sin(t * 12)) - 0.052 * b
    })
  }
  if (stone) {
    for (const s of sides) {
      for (let i = 0; i < 3; i++) {
        block(
          c,
          g,
          i === 1 ? plate : hide,
          s * (0.184 + 0.139 * i),
          0.243 + i * 0.057,
          -0.073,
          0.203,
          0.171,
          0.414,
          0.043,
          -s * (skew + 0.37 * i),
        )
        jewel(
          g,
          i === 1 ? fire : brass,
          s * (0.186 + 0.136 * i),
          0.248 + i * 0.057,
          0.142,
          0.051,
          0.068,
          -s * i * 0.43,
          i === 1,
        )
      }
    }
    brooch(g, 0, 0.241, 0.272, 0.091)
  } else if (!chest) {
    const flowerpot = joint(g, 0, 0.305, -0.016)
    flowerpot.name = 'Seedling'
    bake(flowerpot, new T.CylinderGeometry(0.217, 0.147, 0.175, 30).translate(0, 0.039, 0), 0xb35434)
    ring(flowerpot, brass, 0, 0.106, 0, 0.213, 0.019, PI / 2)
    orb(flowerpot, 0x412128, 0, 0.119, 0, 0.21, 0.036, 0.21)
    sweep(
      flowerpot,
      0x456b2c,
      [
        [0, 0.127, 0],
        [0.049, 0.251, 0],
        [0.017, 0.388, 0],
      ],
      [0.025, 0.016, 0.008],
    )
    leaf(c, flowerpot, 0.049, 0.217, 0, 0.311, 0.98, 0x73bc4f)
    leaf(c, flowerpot, 0.023, 0.278, 0, 0.254, -0.92, 0xbacc5b)
    for (let j = 0; j < 6; j++) {
      const a = (j * PI) / 3
      orb(flowerpot, 0xffcb61, 0.017 + 0.07 * sin(a), 0.405 + 0.07 * cos(a), 0, 0.044, 0.065, 0.037, -a)
    }
    orb(flowerpot, 0x7e3926, 0.017, 0.405, 0.028, 0.051, 0.051, 0.052)
    moves.push((t) => {
      flowerpot.rotation.z = 0.116 * sin(3.21 * t)
    })
  }
  g.userData.bonnet = stone ? 0.252 : 0.26
}

function horns(c, head) {
  const { hide, plate, brass, fire, orb, kind, bake, jewel, sweep, panel } = c
  const puppy = kind === 'pup',
    origami = kind === 'fold',
    wyvern = kind === 'wyvern'
  for (const side of sides) {
    if (puppy) {
      const ear = (u, v) => {
        const a = 0.183 + (u - 0.48) * 0.29 * (1 - v) + v * 0.217
        const b = 0.169 + 0.404 * v + 0.036 * sin(v * PI)
        return [side * a, b, -0.023 + 0.134 * sin(PI * v) * sin(PI * u) + 0.076 * sin(PI * u)]
      }
      bake(head, panel(12, 14, ear), plate)
      bake(
        head,
        panel(8, 10, (u, v) => {
          const [x, y, z] = ear(0.2 + 0.6 * u, 0.16 + v * 0.66)
          return [x, y, z + 0.009]
        }),
        coral,
      )
      orb(head, hide, side * 0.319, 0.157, 0.041, 0.092, 0.218, 0.14, -side * 0.61)
      sweep(
        head,
        brass,
        [
          [side * 0.166, 0.284, 0.113],
          [side * 0.176, 0.398, 0.147],
          [side * 0.193, 0.477, 0.136],
        ],
        [0.079, 0.054, 0],
        true,
      )
    } else {
      const antler = [
        [side * 0.242, 0.226, 0.003],
        [side * 0.355, 0.342, -0.11],
        [side * 0.448, 0.462, -0.178],
        [side * 0.439, 0.497, -0.253],
      ]
      if (origami) jewel(head, cream, side * 0.317, 0.336, -0.01, 0.094, 0.36, -0.5 * side)
      else sweep(head, kind === 'hydra' ? brass : cream, antler, [0.087, 0.078, 0.028, 0], true)
      const scale = origami ? 1.12 : 1
      for (let j = 0; j < 3; j++) {
        const x = 0.34 + (0.214 - j * 0.037) * scale
        jewel(
          head,
          j === 1 ? brass : plate,
          side * x,
          0.111 - j * 0.129,
          -0.097,
          0.081,
          (origami ? 0.213 : 0.17) - 0.013 * j,
          -side * (0.91 + j * 0.38),
        )
      }
      if (wyvern)
        sweep(
          head,
          brass,
          [
            [side * 0.19, -0.082, 0.355],
            [side * 0.405, -0.009, 0.357],
            [side * 0.638, -0.107, 0.194],
            [side * 0.649, -0.166, 0.212],
          ],
          [0.013, 0.015, 0.013, 0.004],
        )
      if (kind === 'hydra') orb(head, fire, side * 0.297, 0.036, 0.282, 0.022, 0.041, 0.02, 0, true)
    }
  }
  const dog = puppy || wyvern
  if (dog) {
    orb(head, cream, 0, -0.128, 0.311, 0.193, 0.112, 0.156)
    if (puppy) {
      orb(head, plate, 0, -0.091, 0.461, 0.075, 0.05, 0.041)
      for (const s of sides) orb(head, 0xffc7ba, 0.071 * s, -0.141, 0.406, 0.077, 0.057, 0.044)
    } else for (const s of sides) orb(head, plate, 0.055 * s, -0.107, 0.457, 0.019, 0.012, 0.011, 0.23 * s)
    orb(head, coral, 0, -0.197, 0.427, 0.051, 0.061, 0.022, 0.043)
  }
}

function regalia(c, g) {
  const { kind, hide, plate, brass, bone, jewel, orb, brooch, ring, joint, moves, sweep, bake, panel, fire } =
    c
  if (kind === 'cloud') {
    const mist = joint(g, 0, 0.165, -0.077)
    mist.name = 'Squall'
    for (let j = 0; j < 12; j++) {
      const a = (PI * j) / 6
      const r = 0.173 + 0.024 * cos(j * 5)
      orb(mist, j % 2 ? hide : 0x99a3cf, 0.357 * sin(a), 0.101 + 0.077 * sin(4 * a), 0.26 * cos(a), r, r, r)
    }
    for (const s of sides) {
      sweep(
        g,
        brass,
        [
          [s * 0.44, 0.119, 0.042],
          [s * 0.531, -0.046, 0.078],
          [s * 0.421, -0.039, 0.109],
          [s * 0.481, -0.221, 0.128],
        ],
        [0.071, 0.044, 0.056, 0.003],
      )
      orb(g, plate, s * 0.167, 0.082, 0.326, 0.124, 0.024, 0.021, s * 0.31)
      jewel(g, fire, s * 0.377, -0.182, 0.208, 0.018, 0.041, 0, true)
    }
    moves.push((t, b) => {
      mist.rotation.y = 0.126 * sin(2 * t)
      mist.position.y = 0.158 + 0.014 * b
    })
  } else if (kind === 'night') {
    const planets = joint(g, 0, 0.07, -0.12)
    planets.name = 'Orrery'
    planets.rotation.z = 0.35
    ring(planets, brass, 0, 0.023, 0, 0.576, 0.018, 1.22)
    ring(planets, brass, 0, 0.023, 0, 0.617, 0.005, 1.22)
    for (let i = 0; i < 5; i++) {
      const a = (PI * 2 * i) / 5
      orb(
        planets,
        i % 2 ? 0xa9d2fe : 0xdd6047,
        0.576 * cos(a),
        0.023 + 0.198 * sin(a),
        0.541 * sin(a),
        i === 2 ? 0.083 : 0.048,
      )
    }
    moves.push((t) => {
      planets.rotation.y = -0.24 + 0.4 * sin(0.61 * t)
    })
    for (let i = 0; i < 12; i++) {
      const a = (i / 6) * PI
      jewel(
        g,
        i % 2 ? brass : fire,
        0.397 * sin(a),
        0.362 * cos(a),
        0.092,
        0.039,
        i % 2 ? 0.164 : 0.108,
        -a,
        i % 2 === 0,
      )
    }
    brooch(g, 0, 0.194, 0.298, 0.074)
  } else if (kind === 'beetle') {
    sweep(
      g,
      plate,
      [
        [0, 0.163, 0.25],
        [0, 0.354, 0.17],
        [0, 0.419, 0.148],
        [0, 0.598, 0.218],
      ],
      [0.115, 0.097, 0.067, 0.002],
    )
    for (const s of sides) {
      sweep(
        g,
        brass,
        [
          [0, 0.387, 0.18],
          [s * 0.121, 0.472, 0.187],
          [s * 0.178, 0.568, 0.221],
        ],
        [0.043, 0.044, 0.001],
      )
      orb(g, plate, s * 0.377, 0.167, 0, 0.116, 0.226, 0.173, -s * 0.88)
      orb(g, brass, s * 0.435, 0.222, 0.103, 0.069, 0.118, 0.074, -s * 0.88)
    }
    brooch(g, 0, 0.176, 0.323, 0.064)
  } else if (kind === 'sheet' || kind === 'cowl') {
    const dark = kind === 'cowl'
    const cloth = dark ? plate : hide
    orb(g, cloth, 0, 0.063, -0.113, 0.51, 0.48, 0.399)
    if (dark) {
      sweep(
        g,
        plate,
        [
          [0, 0.174, -0.049],
          [0.073, 0.416, -0.056],
          [0.243, 0.538, -0.137],
          [0.327, 0.492, -0.219],
        ],
        [0.352, 0.24, 0.135, 0],
      )
      for (const s of sides) orb(g, brass, s * 0.449, 0.016, -0.016, 0.031, 0.083, 0.167)
      jewel(g, brass, 0.341, 0.458, -0.227, 0.061, 0.099)
    }
    bake(
      g,
      panel(52, 15, (u, v) => {
        const a = 1.317 + u * (2 * PI - 2.634)
        const r = 0.45 + 0.075 * v + 0.033 * sin(12 * a) * v
        return [r * sin(a), 0.167 - 0.625 * v - 0.083 * sin(7 * a) * v * v, r * cos(a) - 0.012]
      }),
      cloth,
    )
    brooch(g, 0, 0.29, 0.232, 0.081)
  }
}

function shell(c) {
  const { body, kind, joint, fire, orb, plate, brass, jewel, hide, sweep, moves } = c
  const carapace = joint(body, 0, kind === 'turtle' ? 0.808 : 0.918, kind === 'turtle' ? -0.117 : -0.242)
  carapace.name = 'Carapace'
  if (kind === 'turtle') {
    orb(carapace, plate, 0, 0.014, 0, 0.49, 0.362, 0.49)
    orb(carapace, brass, 0, -0.074, 0, 0.521, 0.098, 0.518)
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * 2 * PI
      const h = 0.214 + 0.094 * sin(i * 7)
      jewel(
        carapace,
        i % 2 ? 0x93ddec : 0x468f94,
        0.378 * sin(a),
        0.23,
        0.353 * cos(a),
        0.136,
        h,
        -0.62 * sin(a),
      )
      orb(carapace, fire, 0.41 * sin(a), 0.131, 0.398 * cos(a), 0.029, 0.025, 0.023, 0, true)
    }
    jewel(carapace, 0x68b7cd, 0, 0.34, -0.143, 0.247, 0.336)
  } else {
    for (const s of sides) {
      const wing = joint(carapace, 0.17 * s, 0.16, -0.023)
      wing.name = 'Elytron:' + s
      orb(wing, hide, s * 0.126, -0.094, 0, 0.25, 0.426, 0.15, 0.46 * s)
      for (let i = 0; i < 4; i++) {
        const x = 0.056 * i
        sweep(
          wing,
          brass,
          [
            [s * (x - 0.077), 0.146, -0.09],
            [s * (x + 0.043), -0.12, -0.156],
            [s * 0.282, -0.41, -0.04],
          ],
          [0.003, 0.014, 0.006],
        )
      }
      moves.push((t, b) => {
        wing.rotation.z = s * (0.126 + 0.23 * c.pose.playing + 0.068 * b)
      })
    }
  }
}

export function masks(c, head, aux, eyes) {
  const { kind, plate, hide, brass, orb, bake, sweep, jewel, black, pose, joint, moves, fire } = c
  if (['golem', 'casket', 'sprout'].includes(kind)) clockwork(c, head)
  else {
    const face = new T.SphereGeometry(1, 36, 24)
    face.scale(0.433, 0.373, 0.353)
    bake(head, face, kind === 'cowl' ? cream : hide, false, 20)
    if (['pup', 'fold', 'wyvern', 'hydra'].includes(kind)) horns(c, head)
    if (kind === 'bolete' || kind === 'minstrel') shroom(c, head)
    regalia(c, head)
  }
  if (!aux) {
    if (['turtle', 'beetle'].includes(kind)) shell(c)
    if (kind === 'turtle')
      for (let j = 0; j < 3; j++)
        jewel(
          head,
          j !== 1 ? brass : 0x50cde3,
          (j - 1) * 0.142,
          0.238,
          0.221,
          0.08,
          j === 1 ? 0.176 : 0.118,
          -(j - 1) * 0.223,
        )
  }
  if (kind !== 'pup' && kind !== 'wyvern' && kind !== 'casket') {
    const lips = joint(head, 0, -0.119, 0.354)
    lips.name = 'Smile'
    const frown = kind === 'cloud' ? -1 : 1
    sweep(
      lips,
      black,
      [
        [-0.064, 0.007, 0],
        [0, -0.029 * frown, 0.018],
        [0.064, 0.007, 0],
      ],
      [0.009, 0.014, 0.009],
    )
    moves.push((t) => {
      lips.scale.y = 0.74 + 0.25 * Math.sin(t * 5) + pose.feeding + 0.34 * pose.playing
    })
  }
  if (eyes)
    for (const s of sides) {
      const rivet = kind === 'golem' || kind === 'sprout' || kind === 'casket'
      if (rivet) orb(head, brass, s * 0.286, -0.113, 0.352, 0.031, 0.029, 0.022)
      else {
        orb(head, coral, s * 0.274, -0.12, 0.244, 0.079, 0.031, 0.035, -s * 0.24)
        if (kind === 'sheet' || kind === 'hydra')
          jewel(head, fire, s * 0.262, -0.122, 0.284, 0.012, 0.02, 0.025, true)
      }
    }
}

// Tools are attached to the wrist. The free arm can still point, wave
// and recoil. They never add an independent collision volume to the desk.
export function vestments(c, hand, side, index) {
  if (index) return
  const { kind, joint, orb, sweep, plate, brass, ring, fire, jewel, bake, panel } = c
  const g = joint(hand, 0.208, -0.259, 0.135)
  if (kind === 'cowl' && side === 1) {
    g.name = 'Sickle'
    sweep(
      g,
      0x77392b,
      [
        [0, -0.406, 0],
        [0.01, 0.012, 0],
        [0.039, 0.421, 0],
      ],
      [0.027, 0.023, 0.024],
    )
    orb(g, brass, 0.039, 0.412, 0, 0.073)
    bake(
      g,
      panel(20, 5, (u, v) => {
        const a = (u - 0.126) * PI * 0.981
        const radius = 0.145 + 0.097 * (1 - u * u) * v
        return [0.239 - radius * cos(a), 0.418 + radius * sin(a), 0.035 * v]
      }),
      0xd9e6f4,
    )
    jewel(g, fire, 0.039, 0.422, 0.061, 0.039, 0.056, 0, true)
  } else if (kind === 'sprout' && side === -1) {
    g.name = 'Spade'
    sweep(
      g,
      0x953e2f,
      [
        [0, -0.206, 0],
        [0.019, 0.051, 0],
        [0, 0.179, 0],
      ],
      [0.022, 0.031, 0.021],
    )
    ring(g, brass, 0, -0.216, 0, 0.077, 0.015)
    bake(
      g,
      panel(14, 9, (u, v) => [0.238 * (u - 0.5) * (1 - v ** 4), 0.117 + 0.287 * v, -0.043 * sin(PI * u)]),
      plate,
    )
  } else if (kind === 'minstrel' && side === 1) {
    g.name = 'Tambourine'
    g.position.x += 0.093
    g.rotation.y = 1.278
    g.rotation.x = 0.175
    g.scale.setScalar(0.887)
    ring(g, 0xd18c45, 0, 0, 0.043, 0.19, 0.031)
    ring(g, brass, 0, 0, 0.099, 0.192, 0.013)
    bake(g, new T.CylinderGeometry(0.183, 0.183, 0.042, 32).rotateX(PI / 2).translate(0, 0, 0.068), 0xd6ac88)
    for (let i = 0; i < 7; i++) {
      const a = (i * PI * 2) / 7
      orb(g, brass, 0.218 * sin(a), 0.218 * cos(a), 0.054, 0.043, 0.043, 0.015)
    }
  }
}

// Work aprons, bellies, bibs and sleeves have their own construction, even
// when two helpers were born with exactly the same base measurements.
export function coat(c, trunk, length) {
  const { kind, hide, plate, brass, bone, bake, panel, sweep, orb, brooch, jewel, fire, ring } = c
  const draped = kind === 'cowl' || kind === 'sheet'
  const apron = kind === 'sprout'
  if (draped || apron) {
    const dark = kind === 'cowl'
    const dye = apron ? 0x39505d : dark ? plate : hide
    const fall = apron ? 0.533 : 0.695,
      folds = apron ? 6 : 11
    function edge(u, v) {
      const a = (u - 0.5) * PI * (apron ? 0.842 : 2)
      const wave = sin(a * folds + 0.142 * v)
      const end = (0.042 * wave + 0.013 * sin(2 * a * folds)) * v * v
      const r = 0.311 + 0.089 * sin(v * PI) + 0.167 * v + 0.027 * v * wave
      return [r * sin(a), 0.283 - fall * v - end, r * 0.918 * cos(a) + 0.03]
    }
    bake(trunk, panel(64, 18, edge), dye, false, 22)
    for (const v of [0.87, 0.94]) {
      const points = Array.from({ length: 43 }, (_, i) => edge(i / 42, v))
      sweep(trunk, dark ? brass : apron ? 0xab8354 : bone, points, [0.007, 0.007])
    }
    if (apron) {
      for (const s of sides) {
        sweep(
          trunk,
          0x85482a,
          [
            [s * 0.239, 0.265, 0.168],
            [s * 0.2, 0.122, 0.311],
            [s * 0.115, 0.054, 0.426],
          ],
          [0.053, 0.043, 0.039],
        )
        orb(trunk, brass, s * 0.119, 0.071, 0.452, 0.028)
      }
      block(c, trunk, 0x915a37, 0, -0.077, 0.48, 0.316, 0.172, 0.049, 0.038)
      leaf(c, trunk, 0.028, -0.031, 0.503, 0.154, -0.867, 0x92be60)
      leaf(c, trunk, 0.015, -0.031, 0.503, 0.129, 0.842, 0x9eae61)
    } else {
      ring(trunk, brass, 0, 0.225, 0.03, 0.379, 0.014, PI / 2)
      for (let i = 0; i < 5; i++) {
        const a = 0.46 * (i - 2)
        jewel(
          trunk,
          i % 2 ? brass : fire,
          0.519 * sin(a),
          -0.206,
          0.48 * cos(a) + 0.028,
          0.018,
          0.041,
          -0.044 * i,
          i % 2 === 0,
        )
      }
    }
    brooch(trunk, 0, 0.177, 0.413, 0.074)
  } else if (kind === 'golem' || kind === 'casket') {
    const rock = kind === 'golem'
    block(c, trunk, plate, 0, 0.078, 0, 0.674, 0.573, 0.577, 0.09)
    for (let i = -1; i <= 1; i++) {
      const w = rock ? 0.679 + i * 0.059 : 0.672
      block(c, trunk, hide, 0, 0.055 + i * 0.177, 0, w, 0.153, 0.656, rock ? 0.053 : 0.024, -i * 0.017)
      for (const s of sides)
        orb(trunk, brass, s * (w * 0.5 - 0.066), 0.064 + 0.176 * i, 0.325, 0.025, 0.024, 0.021)
    }
    if (rock) {
      for (const s of sides)
        block(c, trunk, hide, 0.318 * s, 0.243, -0.019, 0.28, 0.234, 0.526, 0.058, -s * 0.286)
      brooch(trunk, 0, 0.078, 0.351, 0.117)
    } else {
      ring(trunk, brass, 0, 0.095, 0.349, 0.14, 0.026)
      orb(trunk, plate, 0, 0.095, 0.333, 0.132, 0.132, 0.039)
      orb(trunk, brass, 0, 0.119, 0.374, 0.043)
      block(c, trunk, brass, 0, 0.075, 0.377, 0.039, 0.084, 0.013)
    }
  } else if (kind === 'beetle') {
    for (let i = 0; i < 4; i++) {
      const y = 0.206 - i * 0.118
      orb(trunk, i % 2 ? plate : brass, 0, y, 0.178, 0.342 - 0.017 * i, 0.113, 0.211 - 0.014 * i)
      jewel(trunk, fire, 0, y, 0.388 - 0.014 * i, 0.023, 0.039, 0, true)
    }
  } else if (kind === 'cloud') {
    for (let j = 0; j < 8; j++) {
      const a = (PI * j) / 4
      orb(
        trunk,
        j % 2 ? 0xa2a4c7 : 0xd9e4fa,
        0.26 * sin(a),
        -0.057 + 0.051 * sin(3 * a),
        0.256 * cos(a),
        0.155,
      )
    }
    sweep(
      trunk,
      brass,
      [
        [0.045, 0.262, 0.248],
        [-0.093, 0.055, 0.377],
        [0.072, 0.061, 0.398],
        [-0.017, -0.174, 0.427],
      ],
      [0.017, 0.072, 0.054, 0.004],
    )
  } else {
    const patch = new T.SphereGeometry(1, 28, 17)
      .scale(0.274, 0.287, 0.155)
      .translate(0, 0.034, length - 0.103)
    bake(trunk, patch, kind === 'night' ? plate : bone, false, 22)
    brooch(trunk, 0, 0.169, length + 0.063, 0.063)
    if (kind === 'night') {
      for (let j = 0; j < 7; j++) {
        const a = (j * PI * 2) / 7
        jewel(trunk, fire, 0.134 * sin(a), 0.006 + 0.108 * cos(a), length + 0.042, 0.009, 0.023, -a, true)
      }
    } else if (kind === 'fold') {
      for (const s of sides) jewel(trunk, plate, s * 0.132, 0, 0.386, 0.084, 0.207, s * 0.615)
    } else if (kind === 'minstrel' || kind === 'bolete') {
      for (const s of sides) {
        leaf(c, trunk, 0, -0.162, 0.375, 0.203, 0.84 * s, kind === 'bolete' ? 0x668645 : 0x9b69b0)
      }
    }
  }
}

export function shoes(c, pad, x, toe) {
  const { kind, brass, plate, hide, orb } = c
  if (!['sprout', 'golem', 'casket'].includes(kind)) return false
  block(c, pad, plate, x, 0.088, toe + 0.04, 0.296, 0.172, 0.356, 0.049)
  block(c, pad, kind === 'sprout' ? 0x974b35 : hide, x, 0.122, toe + 0.051, 0.302, 0.138, 0.359, 0.049)
  for (const s of sides) orb(pad, brass, x + s * 0.088, 0.092, toe + 0.23, 0.021)
  return true
}
