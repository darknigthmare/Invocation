import * as T from 'three'
import { loft, scute } from './morphology.js'
import { markMembrane } from './subsurface.js'
import { mantle } from './bathyal.js'

const { PI, cos, sin, abs } = Math
const halves = [-1, 1]
const plan = (radius, shoulder, neck, bulk, snout, jaws, fin, filaments) => ({
  radius,
  shoulder,
  neck,
  bulk,
  snout,
  jaws,
  fin,
  filaments,
  hadal: true,
})
export const trench = {
  'ABY-101': [
    'angler',
    0x564653,
    0x211c28,
    0xffcb71,
    plan(0.462, 0.414, 0.126, 0.594, 0.369, 'trap', 'ray', 4),
  ],
  'ABY-102': [
    'squid',
    0x982e43,
    0x381e36,
    0x76ecfe,
    plan(0.39, 0.347, 0.183, 0.394, 0.337, 'beak', 'hook', 8),
  ],
  'ABY-103': [
    'vent',
    0x625e68,
    0x201e29,
    0xff8346,
    plan(0.467, 0.438, 0.374, 0.294, 0.218, 'rasp', 'claw', 6),
  ],
  'ABY-104': [
    'siphon',
    0x566db4,
    0x232242,
    0xa1fffc,
    plan(0.251, 0.279, 0.339, 0.217, 0.227, 'bud', 'veil', 15),
  ],
  'ABY-105': [
    'pressure',
    0x666176,
    0x271f2c,
    0xa0e7f8,
    plan(0.634, 0.516, 0.096, 0.526, 0.414, 'grind', 'maul', 4),
  ],
  'ABY-106': [
    'beacon',
    0x375681,
    0x1c2041,
    0x7affda,
    plan(0.361, 0.32, 0.334, 0.328, 0.292, 'trap', 'veil', 6),
  ],
  'ABY-107': [
    'annelid',
    0xb96756,
    0x432334,
    0xfcc46a,
    plan(0.267, 0.264, 0.549, 0.323, 0.224, 'rasp', 'hook', 8),
  ],
  'ABY-108': [
    'nautilus',
    0xcb865b,
    0x5c2c39,
    0xf2cc81,
    plan(0.417, 0.364, 0.02, 0.312, 0.283, 'beak', 'coil', 19),
  ],
  'ABY-109': [
    'gulper',
    0x3e3348,
    0x221829,
    0xfd7443,
    plan(0.477, 0.418, 0.173, 0.535, 0.337, 'trap', 'hook', 3),
  ],
  'ABY-110': [
    'hadal',
    0x365364,
    0x1a232f,
    0x8be4ff,
    plan(0.513, 0.479, 0.277, 0.426, 0.297, 'grind', 'claw', 8),
  ],
}

function dentition(c, head, w, y, z) {
  const {
    kind,
    bone,
    plate,
    hide,
    fire,
    black,
    joint,
    orb,
    sweep,
    moves,
    pose,
    shape: { jaws },
  } = c
  const trap = jaws === 'trap'
  const grind = jaws === 'grind'
  const width = w * (trap ? 0.83 : grind ? 0.677 : 0.461)
  const d = trap ? 0.176 : 0.111
  const h = width * (trap ? 0.633 : grind ? 0.403 : 0.646)
  const stalk = joint(head, 0, y, z)
  stalk.name = 'Gullet'
  loft(
    c,
    stalk,
    plate,
    [
      [-0.169, 0.79 * width, 0.671 * h],
      [-0.046, 1.086 * width, h],
      [0.044, 1.028 * width, h * 1.14],
      [0.103, 0.983 * width, h * 0.911],
      [0.116, 0.876 * width, 0.8 * h],
      [0.066, 0.747 * width, 0.638 * h],
      [0.057, 0, 0],
    ],
    { power: grind ? 0.646 : 0.918, columns: 32, refine: 2 },
  )
  orb(stalk, black, 0, 0, 0.057, width * 0.874, h * 0.848, 0.063)
  const tongue = joint(stalk, 0, -0.214 * h, 0.107)
  orb(tongue, 0x652638, 0, 0, 0, width * 0.566, h * 0.384, 0.043)
  for (let j = 0; j < 7; j++) {
    const a = (PI * j) / 3.5
    orb(
      tongue,
      j === 2 ? fire : 0x9a3d4c,
      0.286 * width * cos(a),
      0.219 * h * sin(a),
      0.036,
      0.016,
      0.019,
      0.016,
      0,
      j === 2,
    )
  }
  moves.push((time, b) => {
    tongue.position.z = 0.099 + 0.019 * b + 0.087 * pose.feeding * (0.5 + 0.5 * cos(time * 8.373))
  })
  if (jaws === 'beak' || jaws === 'bud') {
    for (const s of halves) {
      const bill = joint(stalk, 0, s * 0.422 * h, 0.069)
      const length = jaws === 'beak' ? 0.206 : 0.136
      loft(
        c,
        bill,
        jaws === 'beak' ? bone : hide,
        [
          [0, width * 0.86, h * 0.669],
          [length * 0.367, width * 0.727, h * 0.739, 0.17 * h * s],
          [length * 0.787, 0.336 * width, 0.413 * h, -0.088 * s * h],
          [length, 0.006, 0.003, -s * h * 0.711],
        ],
        { power: 0.616, columns: 14, refine: 2 },
      )
      moves.push((time, b) => {
        bill.rotation.x = -s * (0.203 + 0.084 * b + 0.318 * pose.feeding * (1 + sin(time * 7.4)))
      })
    }
  } else {
    for (const s of halves) {
      const jaw = joint(stalk, 0, 0, 0.058)
      jaw.name = 'Jaw:' + s
      const count = grind ? 11 : trap ? 23 : 16
      const p = (a, k, depth) => [k * width * sin(a), s * k * h * cos(a), depth]
      const lip = Array.from({ length: 15 }, (_, j) => p((j / 14 - 0.5) * PI, 1, d * 0.438))
      sweep(jaw, hide, lip, [0.021, 0.034, grind ? 0.054 : 0.041, 0.033, 0.018])
      for (let j = 0; j < count; j++) {
        const a = ((j + 0.538 + 0.157 * s) / count - 0.5) * PI
        const size = (j % 3 === 0 ? 0.493 : 0.23) + 0.115 * c.random()
        const start = p(a, 0.953, d * 0.51)
        const root = p(a, 0.899, d * 0.746)
        const bend = p(a, 0.871 - size * 0.374, d * 1.071)
        const end = p(a, 0.973 - size, d * (j % 3 ? 0.817 : 0.916))
        if (trap) end[1] -= s * h * 0.167
        const r = grind ? 0.024 : trap ? 0.012 : 0.011
        sweep(jaw, bone, [start, root, bend, end], [r * 0.813, r, r * 0.44, 0.001])
      }
      if (trap)
        for (const k of halves) {
          const q = s * k
          c.spine(
            jaw,
            bone,
            [k * 0.786 * width, s * 0.531 * h, 0.079],
            [k * 0.887 * width, s * 0.106 * h, 0.221],
            [k * 0.737 * width, -s * 0.574 * h, 0.256],
            0.024,
          )
          orb(jaw, plate, k * 0.816 * width, s * 0.675 * h, 0.077, 0.046, 0.039, 0.036, q * 0.28)
        }
      moves.push((time, b) => {
        const opening = (1 + sin(time * 8.367)) * 0.269 * pose.feeding + 0.34 * pose.agitated + 0.053 * b
        jaw.rotation.x = -s * (0.099 + opening)
        jaw.position.y = s * h * 0.239 * opening
      })
    }
  }
  return joint(stalk, 0, 0, d + 0.076)
}

function muzzle(c, g) {
  const {
    anatomy,
    kind,
    shape: { bulk: w, neck, shoulder, snout: d, jaws },
    plate,
    hide,
    fire,
    bone,
    black,
    joint,
    gaze,
    sweep,
    orb,
    eye,
  } = c
  const long = jaws === 'trap'
  const grind = jaws === 'grind'
  const h = w * (kind === 'gulper' ? 0.698 : grind ? 0.814 : 1.034)
  const head = joint(g, 0, neck, shoulder * 0.748)
  const smooth = anatomy.head === 'none'
  head.userData.crestMount = [0, h * 0.771 - 0.745, -0.047, 0.489]
  gaze(head)
  loft(
    c,
    head,
    hide,
    [
      [-d * 1.168, 0.27 * w, 0.416 * h, -h * 0.012],
      [-d * 0.717, 0.773 * w, 0.74 * h, 0.032],
      [0, w, h],
      [0.52 * d, w * 0.979, h * 0.934, 0.032],
      [0.849 * d, w * 0.884, h * 0.69],
      [d, w * 0.497, h * 0.426, -0.037],
      [d * 1.048, 0, 0, -0.073],
    ],
    {
      columns: 28,
      power: long ? 0.739 : grind ? 0.579 : 0.928,
      emboss: ([x, y, z], a, v) => {
        const ripple = 0.023 * sin(15 * a + v * 5)
        return [x * (1 + ripple), y * (1 + ripple), z]
      },
    },
  )
  const eyes = anatomy.eyes ?? (grind ? 6 : 2)
  for (const s of halves) {
    if (eyes) {
      const n = eyes / 2
      for (let j = 0; j < n; j++) {
        const row = n === 1 ? 0 : j - 1
        const a = s * w * (0.481 + 0.123 * row)
        const b = h * ((long ? 0.437 : 0.327) + 0.226 * row)
        const z = d * (0.965 - 0.123 * row * row) + 0.019
        const r = w * (n === 1 ? (long ? 0.182 : 0.289) : 0.153)
        orb(head, plate, a, b, z - 0.074, r * 1.698, r * 1.324, 0.102, s * 0.097)
        orb(head, black, a, b, z - 0.018, r * 1.42, r, 0.039, s * 0.173)
        eye(head, a, b, z + 0.019, r, s * (long ? 0.176 : 0.071))
        const ridge = [
          [a - 1.11 * r, b + 0.272 * r, z],
          [a, b + 1.068 * r, z - 0.016],
          [a + 1.118 * r, b + 0.423 * r, z],
        ]
        sweep(head, hide, ridge, [0.009, 0.193 * r, 0.007])
      }
    } else {
      sweep(
        head,
        plate,
        [
          [s * w * 0.216, 0.403 * h, d * 0.827],
          [s * w * 0.486, 0.339 * h, d * 0.933],
          [s * w * 0.932, 0.262 * h, d * 0.578],
        ],
        [0.018, 0.036, 0.007],
      )
    }
    for (let j = 0; j < 5; j++) {
      const z = d * (0.533 - 0.257 * j)
      const path = [
        [s * w * 0.771, h * 0.469, z],
        [s * w * 1.029, h * 0.159, z - 0.037],
        [s * w * 0.977, -0.271 * h, z - 0.013],
        [s * w * 0.714, -0.631 * h, z + 0.071],
      ]
      sweep(head, plate, path, [0.029, 0.026, 0.014, 0.004])
      if (j % 2 === 0) orb(head, fire, s * w * 1.016, h * 0.184, z - 0.021, 0.021, 0.037, 0.023, 0, true)
      if (!smooth || grind)
        scute(
          c,
          head,
          j % 2 ? hide : plate,
          path[1],
          [s * w * 1.18, h * (0.346 - j * 0.173), z - 0.271],
          0.087,
          0.038,
          s * 1.198,
        )
    }
    if (long)
      for (let i = 0; i < 5; i++) {
        const y = h * (0.123 + 0.137 * i)
        const t = w * (0.918 - 0.078 * i)
        c.spine(
          head,
          i % 3 ? plate : bone,
          [s * t, y, 0],
          [s * t * 1.152, y + 0.08, -0.133],
          [s * t * 1.27, y + 0.174, -0.267],
          0.059,
        )
      }
  }
  if (kind === 'angler' || kind === 'beacon') {
    for (const s of kind === 'angler' ? [0] : [-1, 1]) {
      const root = joint(head, s * w * 0.352, h * 0.766, 0.003)
      root.name = 'Lure:' + s
      const f = s === 0 ? 1 : 0.801
      const path = [
        [0, 0, 0],
        [s * 0.07, 0.251, -0.063],
        [s * 0.131, 0.544 * f, 0.191],
        [s * 0.258, 0.433 * f, 0.56],
        [s * 0.231, 0.287 * f, 0.638],
      ]
      sweep(root, plate, path, [0.064, 0.049, 0.026, 0.022, 0.021])
      for (let j = 1; j < 4; j++) orb(root, fire, ...path[j], 0.033, 0.021, 0.025, 0, true)
      orb(root, hide, ...path[4], 0.069, 0.093, 0.069)
      orb(root, fire, s * 0.231, 0.287 * f - 0.061, 0.656, 0.077, 0.093, 0.074, 0, true)
      c.glint(root, s * 0.231, 0.287 * f - 0.061, 0.656, 0.462)
      c.moves.push((t, b) => {
        root.rotation.x = 0.066 * sin(t * 2.466) + 0.079 * b
        root.rotation.z = 0.174 * cos(t * 1.968 + s) + 0.193 * c.pose.playing
      })
    }
  }
  const y = -h * (long ? (kind === 'gulper' ? 0.739 : 0.51) : grind ? 0.483 : 0.494)
  return dentition(c, head, w, y, d * 0.863)
}

function fishingArm(c, g, s, j) {
  const {
    shape: { radius: r, fin },
    plate,
    hide,
    fire,
    bone,
    joint,
    moves,
    pose,
    orb,
    sweep,
    spine,
  } = c
  const arm = joint(g, s * r * 0.827, 0.061 - j * 0.136, 0.046 - j * 0.138)
  arm.name = 'Arm:' + s + ':' + j
  const d = fin === 'maul' || fin === 'claw' ? 0.133 : 0.082
  const origin = [0, 0, 0],
    end = [s * 0.294, -0.212, 0.153]
  const mid = [s * 0.262, -0.013, 0.051]
  sweep(arm, plate, [origin, mid, end], [d, d * 0.744, d * 0.821])
  const wrist = joint(arm, ...end)
  const root = [0, 0.036, 0],
    heel = [s * 0.056, -0.184, 0.109],
    tip = [0, -0.214, 0.312]
  const base = [root, heel, tip]
  const line = sweep(wrist, hide, base, [d * 0.93, d * 0.761, d * 0.547])
  if (fin === 'ray' || fin === 'veil') {
    const flap = c.panel(15, 13, (u, v) => {
      const p = line.getPointAt(u)
      const spread = 0.058 + u * 0.318
      const ribs = 1 + 0.069 * cos(10 * PI * u)
      return [p.x + s * spread * v * ribs, p.y + v * 0.112 * cos(u * 3.14), p.z - 0.214 * v]
    })
    markMembrane(flap)
    c.bake(wrist, flap, fin === 'ray' ? hide : 0x487299, false, 22)
    for (let i = 0; i < 7; i++) {
      const p = line.getPointAt(i / 6)
      const x = s * (0.058 + i * 0.053)
      spine(
        wrist,
        bone,
        p.toArray(),
        [p.x + x * 0.531, p.y, p.z - 0.116],
        [p.x + x, p.y + 0.112 * cos(i * 0.524), p.z - 0.203],
        0.009,
      )
    }
  } else if (fin === 'maul' || fin === 'claw') {
    orb(wrist, plate, ...tip, 0.159, 0.178, 0.211)
    for (let i = 0; i < 4; i++) {
      const x = s * (0.036 * i - 0.053)
      const point = [x, -0.153, 0.372]
      sweep(
        wrist,
        bone,
        [point, [x * 2.166, -0.25, 0.469], [x * 2.332, -0.217, 0.566], [x * 1.923, -0.107, 0.534]],
        [0.053, 0.046, 0.026, 0.004],
      )
    }
    if (fin === 'claw') spine(wrist, hide, [0, -0.127, 0.387], [0, 0.057, 0.477], [0, -0.08, 0.656], 0.085)
  } else {
    for (let i = -1; i <= 1; i++) {
      const x = 0.077 * i
      sweep(
        wrist,
        i ? plate : hide,
        [
          tip,
          [x, -0.128, 0.404],
          [x * 1.91, 0.083, 0.466],
          [x * 2.09, 0.142, 0.399],
          [x * 1.134, 0.136, 0.307],
        ],
        [0.056, 0.031, 0.026, 0.017, 0.002],
      )
      orb(wrist, fire, x * 1.943, 0.121, 0.429, 0.016, 0.03, 0.021, 0, true)
    }
  }
  moves.push((time, b) => {
    arm.rotation.z = s * (-0.103 * j + 0.164 * b + 0.167 * sin(time * 2.33 + s + j) + pose.playing * 0.366)
    arm.rotation.y = -s * (0.146 + 0.226 * pose.feeding - 0.248 * pose.hiding)
    wrist.rotation.x = -0.316 * pose.feeding - 0.163 * b + 0.341 * pose.sleeping
    wrist.rotation.y = s * (-0.101 + 0.149 * cos(time * 2.317 - j) + 0.118 * pose.agitated)
  })
}

export function diver(c) {
  const {
    shape: { radius: r, shoulder: d, neck },
    kind,
    hide,
    plate,
    anatomy,
    pose,
    body,
    joint,
    moves,
    sweep,
    orb,
  } = c
  const column = joint(body, 0, 1.169, -0.126)
  column.name = 'Siphon:' + kind
  const height = 0.571 + neck
  loft(
    c,
    column,
    hide,
    [
      [-0.416, 0.081, 0.133],
      [-0.277, r * 0.769, d * 0.876],
      [0.014, r, d],
      [height * 0.28, r * 0.889, d * 0.958, 0.021],
      [height * 0.564, r * 0.673, d * 0.784, 0.076],
      [height * 0.738, r * 0.453, d * 0.592, 0.062],
      [height * 0.877, 0.012, 0.027, 0.039],
    ],
    {
      upright: true,
      power: kind === 'pressure' ? 0.674 : 0.949,
      emboss: ([x, y, z], a, v) => {
        const rib = 1 + 0.037 * sin(a * 12 + v * 3.79)
        return [x * rib, y, z * rib]
      },
    },
  )
  for (let i = 0; i < 11; i++) {
    const a = (i * PI * 2) / 11
    const x = sin(a) * r,
      z = cos(a) * d
    sweep(
      column,
      i % 2 ? hide : plate,
      [
        [x * 0.44, -0.352, z * 0.77],
        [x * 0.981, 0.014, z],
        [x * 0.921, 0.159, z * 0.931],
        [x * 0.426, height * 0.53, z * 0.413],
      ],
      [0.041, 0.033, 0.021, 0.009],
    )
    if (i % 2) orb(column, c.fire, x * 0.991, -0.013, z * 1.019, 0.032, 0.066, 0.028, 0, true)
  }
  for (const s of halves) for (let j = 0; j < (anatomy.arms ?? 2) / 2; j++) fishingArm(c, column, s, j)
  mantle(c, column)
  moves.push((t, b) => {
    column.rotation.z = 0.082 * sin(t * 1.366) + 0.137 * pose.sleeping
    column.rotation.x = 0.066 * b + 0.167 * pose.feeding
    column.scale.y = 1 + 0.064 * b + 0.117 * pose.playing - 0.103 * pose.sleeping
  })
  return muzzle(c, column)
}

export function photophores(shader, phase) {
  shader.uniforms.neuralWave = phase
  shader.fragmentShader = shader.fragmentShader
    .replace('#include <common>', '#include <common>\nuniform float neuralWave;')
    .replace(
      '#include <lights_physical_fragment>',
      `
 if(lane==11.){
    float strut=st.x*13.;
    float rib=abs(fract(strut)-.5);
    float aa=fwidth(strut);
    float strength=(1.-smoothstep(.097,.53,aa))*(1.-smoothstep(.066,.118+aa,rib));
    vec3 fin=mix(vec3(.203,.47,.403),vec3(.436,.269,.518),.5+.5*cos(st.y*13.+grain));
    float glow=.5+.5*cos(st.y*13.+st.x*16.-neuralWave*1.314);
    diffuseColor.rgb=mix(diffuseColor.rgb,fin,(.22+.321*strength)*(.61+glow*.166));
    totalEmissiveRadiance+=vec3(.019,.066,.073)*glow*strength;
    roughnessFactor=.162+.087*grain;
    metalnessFactor=.07;
 }else if(lane==12.){
    float line=st.y*28.+.211*grain;
    float foil=cos(6.283*line)*(1.-smoothstep(.026,.478,fwidth(line)));
    diffuseColor.rgb*=1.+.117*foil;
    roughnessFactor=.42+.213*grain;
    metalnessFactor=.032;
 }
 #include <lights_physical_fragment>
 `,
    )
}
