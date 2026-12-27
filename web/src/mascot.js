import * as T from 'three'
import { masks, vestments, coat, shoes } from './mascot-regalia.js'
const { sin, cos, PI } = Math
const sides = [-1, 1]

// A lower pelvis and short, fully skinned legs keep the overall silhouette
// clear of the stair, including at the largest saved size.
function pawsFor(c) {
  const { paws, legs, body, joint, rig, hide, plate, brass, bone, bake, orb, sweep, moves, pose, kind } = c
  const quad = rig === 'quadruped'
  for (const z of quad ? [-0.236, 0.238] : [0])
    for (const side of sides) {
      const back = z < 0,
        x = side * (quad ? 0.187 : 0.162),
        toe = z + 0.031
      const length = 0.55,
        h = 0.96 * length
      const avian = rig === 'flying'
      const mount = joint(body, x, h, z)
      mount.name = 'Leg:' + x + ':' + z
      const pad = joint(mount, -x, -h, -z)
      const knee = [x * 1.25, 0.354, z + 0.123],
        ankle = [x * 1.28, 0.162, z - 0.044]
      if (avian) {
        moves.push((t, b) => {
          mount.rotation.x = 0.7 + 0.23 * sin(3 * t + side) + 0.25 * pose.sleeping
          mount.rotation.z = 0.31 * side
          mount.position.y = h + 0.073 + 0.039 * b
        })
      } else {
        const contact = new T.Vector3()
        paws.push(contact)
        legs.set(pad, { x, z, knee, ankle, back, toe, contact, length })
      }
      const ink = kind === 'sprout' || kind === 'golem' ? brass : plate
      sweep(pad, hide, [[x, h + 0.044, z], knee, ankle, [x * 1.32, 0.08, toe]], [0.129, 0.134, 0.093, 0.083])
      orb(pad, ink, knee[0], knee[1] + 0.015, knee[2] + 0.087, 0.09, 0.093, 0.074)
      if (shoes(c, pad, x * 1.32, toe)) continue
      orb(pad, ink, x * 1.32, 0.087, toe + 0.049, 0.148, 0.085, 0.161)
      const cuff = new T.TorusGeometry(0.098, 0.018, 7, 24)
        .rotateX(PI / 2)
        .translate(ankle[0], 0.176, ankle[2] + 0.025)
      bake(pad, cuff, brass)
      for (let j = -1; j <= 1; j++) {
        orb(
          pad,
          kind === 'pup' ? bone : hide,
          1.32 * x + 0.077 * j,
          0.071,
          toe + 0.156 - 0.02 * Math.abs(j),
          0.058,
          0.061,
          0.083,
        )
      }
    }
}
function wingsFor(c, trunk) {
  const { joint, anatomy, bake, panel, sweep, kind, hide, brass, plate, fire, jewel, orb, moves, pose } = c
  const paper = kind === 'fold'
  for (const s of sides)
    for (let j = 0; j < (anatomy.wings ?? 2) / 2; j++) {
      const wing = joint(trunk, s * 0.185, 0.226 - 0.135 * j, -0.229 - 0.014 * j)
      wing.name = 'Wing:' + s + ':' + j
      if (j) wing.scale.set(0.74, 0.58, 0.77)
      const point = (u, v) => {
        const scallop = 0.109 * sin(3 * PI * u) ** 2
        const x = 0.791 * u + 0.068 * v
        const top = 0.091 + 0.68 * u + (paper ? 0 : 0.18 * sin(PI * u))
        const hem = -0.39 + 0.686 * u + scallop
        return [
          s * x,
          T.MathUtils.lerp(hem, top, v),
          -0.26 * u -
            0.169 * (1 - v) +
            (paper ? 0.128 * (0.5 - Math.abs(3 * u - Math.round(3 * u))) : 0.072 * v * sin(PI * u * 3) ** 2),
        ]
      }
      const sail = panel(paper ? 6 : 30, paper ? 2 : 10, point)
      bake(wing, sail, paper ? 0xffdda1 : hide)
      sweep(wing, plate, [[0, 0, 0], point(0.38, 1), point(0.91, 1), point(1, 1)], [0.085, 0.06, 0.04, 0])
      for (let i = 0; i < 4; i++) {
        const u = i / 3
        sweep(
          wing,
          i === 0 ? plate : brass,
          [point(u, 1), point(u, 0.62), point(u, 0)],
          [0.023, 0.014, 0.006],
        )
        if (!paper) orb(wing, fire, ...point(u, 0), 0.02, 0.024, 0.021, 0, true)
      }
      jewel(wing, plate, s * 0.394, 0.224, -0.154, 0.071, 0.122, -0.43 * s)
      moves.push((t, b) => {
        const flap = (0.31 + 0.18 * pose.playing - 0.25 * pose.sleeping) * sin(5.37 * t - 0.69 * j)
        wing.rotation.set(
          0.16 + 0.07 * b,
          s * (0.25 + 0.49 * pose.sleeping + flap),
          s * (0.08 - j * 0.55 + 0.48 * flap),
        )
      })
    }
}
function mittens(c, trunk) {
  const { kind, rig, anatomy, joint, orb, moves, sweep, brass, hide, plate, bone, pose } = c
  for (const s of sides)
    for (let i = 0; i < (anatomy.arms ?? (rig === 'quadruped' ? 0 : 2)) / 2; i++) {
      const hand = joint(trunk, s * (i ? 0.292 : 0.28), 0.19 - i * 0.185, 0.011 - 0.088 * i)
      hand.name = 'Arm:' + s + ':' + i
      hand.scale.set(s, 1, 1)
      const metal = kind === 'sprout' || kind === 'golem'
      const wrist = [0.196, -0.268, 0.091]
      sweep(
        hand,
        metal ? brass : hide,
        [[0, 0, 0], [0.104, -0.098, 0.013], wrist],
        [0.096, 0.125, 0.11, 0.087],
      )
      orb(hand, plate, 0.157, -0.195, 0.078, 0.115, 0.061, 0.11, 0.54)
      orb(hand, metal ? plate : hide, ...wrist, 0.12, 0.126, 0.118)
      orb(hand, metal ? brass : bone, 0.133, -0.242, 0.189, 0.057, 0.068, 0.064)
      if (kind === 'golem') {
        const guard = new T.BoxGeometry(0.257, 0.246, 0.257).rotateZ(0.285).translate(...wrist)
        c.bake(hand, guard, hide)
        c.jewel(hand, brass, 0.221, -0.248, 0.225, 0.072, 0.101, 0)
      }
      const fold = kind === 'minstrel' && !i
      moves.push((t, b, m) => {
        const wave = sin(t * 3.13 + s * 0.66 + i) * (0.11 + 0.42 * pose.playing)
        hand.rotation.z =
          s * (0.12 + wave + 0.24 * pose.friendly - 0.24 * pose.sleeping + 0.329 * (i ? -0.88 : 1) + 0.14 * m)
        hand.rotation.x =
          -1 *
          (fold
            ? 1 + 0.13 * sin(8 * t + s)
            : 0.44 + 0.13 * b + 0.18 * sin(2.153 * t + s * 0.521) + 0.44 * pose.feeding)
        hand.rotation.y = -s * (fold ? 1.12 : 0.31 + 0.16 * b)
        // The wrist strikes the tambourine below the bib. Both elbows
        // stay outside the cheeks as the cap tilts to greet the player.
        if (fold) {
          hand.rotation.x = -0.528 + 0.086 * sin(8 * t + s)
          hand.rotation.y = -s * (s === 1 ? 1.31 : 1.75)
          hand.rotation.z = s * (0.012 + 0.085 * sin(t * 4 + s))
        }
      })
      vestments(c, hand, s, i)
    }
}
function train(c) {
  const { rig, kind, anatomy, joint, body, orb, sweep, jewel, hide, plate, fire, brass, bone, moves, pose } =
    c
  const snake = rig === 'serpentine'
  if (!snake && (anatomy.tail ?? (rig === 'biped' ? 'none' : 'spined')) === 'none') return
  const tail = joint(body, 0, snake ? 0.56 : 0.71, rig === 'quadruped' ? -0.38 : -0.245)
  tail.name = 'Tail:0'
  if (snake) {
    const path = []
    for (let i = 0; i <= 24; i++) {
      const a = (PI * 2.35 * i) / 24 - 0.7
      const r = 0.168 + (0.383 * i) / 24
      path.push([
        r * sin(a),
        -0.368 + 0.298 * Math.exp(-0.4 * i) + (0.1 * Math.max(0, i - 18)) / 6,
        r * cos(a),
      ])
    }
    sweep(tail, hide, path, [0.205, 0.162, 0.126, 0.104, 0.094, 0.035])
    for (let i = 6; i < 24; i += 2) {
      const [x, y, z] = path[i]
      jewel(tail, i % 4 ? brass : plate, x, y + 0.095, z, 0.044, 0.081, 0.27)
    }
    jewel(tail, fire, ...path.at(-1), 0.061, 0.12, -0.66, true)
    moves.push((t) => {
      tail.rotation.y = 0.27 * sin(t * 1.74)
    })
  } else {
    const arc = [
      [0, 0, 0],
      [0.12, 0.018, -0.22],
      [0.256, 0.196, -0.347],
      [0.223, 0.399, -0.41],
    ]
    sweep(tail, hide, arc, [0.127, 0.106, 0.092, 0.057])
    if (kind === 'pup') orb(tail, bone, 0.22, 0.388, -0.41, 0.092, 0.14, 0.088, 0.33)
    else jewel(tail, plate, ...arc[3], 0.09, 0.167, 0.34)
    if (anatomy.tail === 'spined')
      for (let j = 1; j < 3; j++) {
        const [x, y, z] = arc[j]
        jewel(tail, brass, x + 0.038, y, z - 0.076, 0.061, 0.116, -0.685)
      }
    moves.push((t, b) => {
      tail.rotation.x = b * 0.14
      tail.rotation.y = 0.12 + (0.38 + 0.45 * pose.playing) * sin(t * 2.77)
    })
  }
}

// The eye is a spherical cap. Closing the eye changes its actual contour
// in silhouette as well as darkening the iris. Side heads blink separately.
function eyesFor(c, head, count, index) {
  const { joint, bake, panel, pupils, fire, eyelids, irisState, moves, kind, brass, jewel, expressionState } =
    c
  if (!count) {
    for (const s of sides) jewel(head, brass, 0.162 * s, 0, 0.33, 0.109, 0.024, 0.23 * s)
    return
  }
  const cap = kind === 'casket' || kind === 'sprout' || kind === 'golem'
  for (let i = 0; i < Math.ceil(count / 2); i++) {
    const y = i === 0 ? -0.018 : i === 1 ? 0.118 : 0.158
    const g = joint(head, 0, y, 0)
    g.name = 'Lids:' + i
    for (const s of count === 1 ? [0] : sides) {
      const size = i === 0 ? 0.104 : i === 1 ? 0.043 : 0.036
      const x = s * (i === 0 ? 0.173 : i === 1 ? 0.261 : 0.102),
        z = cap ? 0.354 : count === 1 ? 0.36 : i === 0 ? 0.327 : i === 1 ? 0.257 : 0.311
      const tilt = (cap ? 0.17 : i === 1 ? 0.68 : 0.421) * s
      const height = kind === 'cloud' && i === 0 ? 0.85 : 1.09
      pupils.push({ g, point: new T.Vector3(x, 0, z), size })
      const capGeo = panel(i === 0 ? 22 : 14, i === 0 ? 14 : 8, (u, v) => {
        const a = 2 * u - 1,
          b = (1 - 2 * v) * Math.sqrt(Math.max(0, 1 - a * a))
        const h = Math.sqrt(Math.max(0, 1 - 0.852 * (a * a + b * b))) - 0.382
        return [a * size, b * size * height, 0.009 + h * 0.97 * size]
      })
      const uv = capGeo.attributes.uv
      for (let j = 0; j < uv.count; j++) uv.setX(j, uv.getX(j) + 8 + 2 * index)
      bake(g, capGeo, fire, true)
      capGeo.rotateY(tilt).translate(x, 0, z)
    }
    moves.push(() => {
      const lid = Math.max(eyelids.value.getComponent(index), irisState.value.z)
      g.scale.y = Math.max(0.083, 1 - 0.922 * lid - 0.163 * expressionState.value.x)
    })
  }
}
export function pocketCreature(c) {
  const {
    kind,
    heads,
    rig,
    anatomy,
    body,
    hide,
    plate,
    fire,
    brass,
    bone,
    orb,
    sweep,
    joint,
    gaze,
    moves,
    pose,
    brooch,
  } = c
  const quad = rig === 'quadruped',
    serpent = rig === 'serpentine'
  const trunk = joint(body, 0, quad ? 0.647 : 0.708, 0)
  trunk.name = 'Pinafore'
  const length = quad ? 0.516 : 0.342
  orb(trunk, hide, 0, 0.037, 0, 0.365, quad ? 0.324 : 0.414, length)
  coat(c, trunk, length)
  const scarf = kind === 'bolete' || kind === 'minstrel' ? plate : 0xac3c3a
  orb(trunk, scarf, 0, 0.31, 0, 0.368, 0.09, quad ? 0.335 : 0.293)
  const { ring } = c
  ring(trunk, brass, 0, 0.308, 0, 0.312, 0.021, PI / 2)
  if (!serpent) pawsFor(c)
  if (rig === 'flying') wingsFor(c, trunk)
  mittens(c, trunk)
  train(c)
  moves.push((t, b) => {
    trunk.scale.x = 1 + 0.026 * b
    trunk.scale.y = 1 + 0.022 * b
    trunk.position.y = (quad ? 0.647 : 0.708) + 0.016 * b - 0.031 * pose.sleeping
    trunk.rotation.x = 0.022 * b + 0.06 * pose.friendly
  })
  let mouth
  const n = anatomy.eyes ?? (heads === 3 ? 6 : 2)
  for (const i of heads === 3 ? [0, -1, 1] : [0]) {
    const aux = !!i
    const y = quad ? (aux ? 0.431 : 0.623) : serpent ? (aux ? 0.433 : 0.721) : 0.663
    const z = quad ? (aux ? 0.258 : 0.42) : serpent ? 0.092 : 0.046
    const x = i * (serpent ? 0.593 : 0.512)
    const head = joint(trunk, x, y, z)
    head.scale.setScalar(aux ? 0.631 : heads === 3 ? 0.886 : 1)
    const eyes = aux ? (n === 6 ? 2 : n === 4 ? 1 : 0) : Math.min(n, heads === 3 ? 2 : n)
    if (aux || serpent) {
      sweep(
        trunk,
        hide,
        [
          [0, 0.013, 0.046],
          [x * 0.706, 0.247, z * 0.63],
          [x, y, z],
        ],
        [0.178, 0.154, 0.139],
      )
      orb(trunk, plate, x * 0.58, 0.189, z * 0.62, 0.149, 0.143, 0.143)
    }
    gaze(head, i * 0.31)
    head.userData.bonnet = 0.235
    masks(c, head, aux, eyes)
    eyesFor(c, head, eyes, i === 0 ? 0 : i < 0 ? 1 : 2)
    if (!aux) mouth = joint(head, 0, -0.153, kind === 'pup' || kind === 'wyvern' ? 0.466 : 0.369)
  }
  return mouth
}
