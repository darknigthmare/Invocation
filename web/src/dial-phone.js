import * as T from 'three'
import { casting } from './metalwork.js'
import { die } from './casting.js'
import { attach, cable } from './retort-cabinet.js'
import { dialFace } from './dial-face.js'

const { PI, sin, cos } = Math
const halves = [-1, 1]
const rib = () => new T.CylinderGeometry(0.5, 0.5, 1, 64)
const collar = () => new T.TorusGeometry(1, 0.03, 8, 64)
const button = () => new T.SphereGeometry(0.5, 16, 10)
const sleeve = () =>
  new T.LatheGeometry(
    [
      [0.017, -0.29],
      [0.238, -0.286],
      [0.269, -0.258],
      [0.272, -0.211],
      [0.194, -0.124],
      [0.149, 0.005],
      [0.163, 0.101],
      [0.126, 0.165],
      [0.086, 0.199],
      [0.003, 0.202],
    ].map((v) => new T.Vector2(...v)),
    48,
  )

// The ends stay pinned to the earpiece and the jack. Blend between two
// complete tubes, sharing the winding phase and number of coils.
export function jack(t) {
  const x = 0.816,
    z = 0.119
  return [x * cos(0.17 * t), 3.37 + 0.541 * t - x * sin(0.17 * t), z + 0.11 * t]
}
function flex(root, m) {
  function spring(lift) {
    const points = []
    const [x, y, z] = jack(lift)
    const guide = new T.CatmullRomCurve3(
      [
        [x, y, z],
        [1.192, 3.54 + 0.269 * lift, 0.176],
        [1.554, 3.18 + 0.137 * lift, 0.216],
        [1.587, 2.565, 0.236],
        [1.312, 2.221, 0.082],
        [1.185, 2.189, -0.192],
      ].map((a) => new T.Vector3(...a)),
    )
    for (let i = 0; i <= 162; i++) {
      const u = i / 162
      const axis = guide.getTangentAt(u)
      const normal = new T.Vector3().crossVectors(axis, new T.Vector3(0, 0, 1)).normalize()
      const binormal = new T.Vector3().crossVectors(axis, normal)
      const r = 0.066 * Math.min(1, u * 19, (1 - u) * 19)
      const a = 36 * PI * u
      const p = guide
        .getPointAt(u)
        .addScaledVector(normal, r * sin(a))
        .addScaledVector(binormal, r * cos(a))
      points.push(p)
    }
    return new T.TubeGeometry(new T.CatmullRomCurve3(points), 288, 0.022, 6, false)
  }
  const low = spring(0),
    high = spring(1)
  low.morphAttributes.position = [high.attributes.position]
  low.morphAttributes.normal = [high.attributes.normal]
  const cord = attach(root, m.black, low, 0, 0, 0)
  return (v) => {
    cord.morphTargetInfluences[0] = v
  }
}
function receiver(root, m) {
  const hook = new T.Group()
  hook.name = 'Receiver'
  root.add(hook)
  const { put, finish } = casting(hook, { sleeve, collar, button })
  const handle = cable(
    [
      [-0.83, -0.011, 0],
      [-0.632, 0.023, 0],
      [-0.436, 0.154, 0],
      [0.436, 0.154, 0],
      [0.632, 0.023, 0],
      [0.83, -0.011, 0],
    ],
    0.12,
    57,
  )
  attach(hook, m.black, handle, 0, 0, 0)
  for (const s of halves) {
    const x = s * 0.805
    put('sleeve', m.black, x, 0, 0, 1, 1, 1)
    put('button', m.copper, x, 0.154, 0, 0.254, 0.096, 0.254)
    put('rib', m.gold, x, -0.247, 0, 0.571, 0.093, 0.571)
    put('rib', m.blue, x, -0.303, 0, 0.492, 0.035, 0.492)
    put('rib', m.brass, x, -0.213, 0, 0.581, 0.031, 0.581)
    put('collar', m.gold, x, -0.282, 0, 0.286, 0.286, 0.286, PI / 2)
    put('collar', m.gold, x, -0.042, 0, 0.171, 0.171, 0.356, PI / 2)
    for (let i = 0; i < 18; i++) {
      const a = (i * PI) / 9
      put('pin', m.copper, x + 0.278 * cos(a), -0.248, 0.278 * sin(a), 0.045, 0.055, 0.038)
    }
  }
  for (let i = -5; i <= 5; i++) {
    const u = i / 5
    put(
      'rib',
      Math.abs(i) === 5 ? m.gold : m.copper,
      0.087 * i,
      0.18 - u * u * 0.033,
      0,
      0.258,
      0.025,
      0.258,
      0,
      0,
      PI / 2 - 0.14 * u,
    )
  }
  finish()
  return (lift) => {
    hook.position.set(0, 3.37 + 0.541 * lift, 0.11 * lift)
    hook.rotation.z = -0.17 * lift
  }
}

export function apparatus(scene, m) {
  const root = new T.Group()
  root.position.set(-1.36, 0, 0)
  scene.add(root)
  const plate = new T.Group()
  plate.position.set(0, 1.646, 0.173)
  plate.rotation.x = -0.188
  root.add(plate)
  const face = dialFace(plate, m)
  const { put, finish } = casting(root, { collar, button, cap: rib })
  for (const [w, h, d, y, wood, r] of [
    [3.16, 0.178, 1.94, 0.118, m.black, 0.084],
    [3.154, 0.063, 1.917, 0.209, m.brass, 0.028],
    [3.018, 0.216, 1.805, 0.338, m.rose, 0.103],
    [2.84, 0.041, 1.749, 0.451, m.gold, 0.017],
    [2.568, 0.171, 1.543, 0.502, m.black, 0.079],
  ])
    attach(root, wood, die(w, h, d, r), 0, y, -0.229)
  for (let i = -12; i <= 12; i++)
    put('pin', i % 3 ? m.gold : m.wire, i * 0.105, 0.328, 0.676, 0.063, 0.133, 0.044)
  for (const s of halves) {
    for (const z of [0.165, -0.653]) put('baluster', m.copper, s * 1.081, 0.706, z, 0.323, 0.601, 0.341)
    put('box', m.rose, s * 0.602, 2.639, -0.414, 0.219, 1.038, 0.251)
    put('rib', m.gold, s * 0.603, 3.031, -0.414, 0.269, 0.095, 0.266)
    put('cap', m.gold, s * 0.813, 3.027, 0, 0.514, 0.064, 0.514)
    put('cap', m.black, s * 0.813, 3.07, 0, 0.371, 0.038, 0.368)
    put('collar', m.copper, s * 0.813, 3.09, 0, 0.183, 0.183, 0.252, PI / 2)
    put('button', m.brass, s * 0.813, 2.93, 0, 0.465, 0.17, 0.442)
    put('pin', m.wire, s * 0.813, 2.847, 0, 0.115, 0.183, 0.127)
    attach(
      root,
      m.brass,
      cable(
        [
          [0.653 * s, 2.39, -0.674],
          [0.964 * s, 2.715, -0.423],
          [0.927 * s, 2.91, -0.169],
          [0.812 * s, 3.015, 0],
        ],
        0.084,
      ),
      0,
      0,
      0,
    )
    for (const q of [-1, 1]) {
      const x = 0.813 * s + 0.321 * q
      attach(
        root,
        m.gold,
        cable(
          [
            [0.81 * s, 2.973, 0],
            [x - 0.03 * q, 3.034, 0],
            [x, 3.184, 0],
          ],
          0.036,
        ),
        0,
        0,
        0,
      )
      put('button', m.copper, x, 3.186, 0, 0.111, 0.111, 0.111)
    }
    for (let i = 0; i < 2; i++) {
      put('button', m.black, 1.329 * s, 0.216, 0.12 - i * 0.631, 0.258, 0.403, 0.259)
    }
  }
  put('cap', m.rose, 0, 1.645, -0.518, 2.48, 0.63, 2.48, PI / 2 - 0.188)
  put('cap', m.brass, 0, 1.656, -0.816, 2.51, 0.112, 2.511, PI / 2 - 0.188)
  put('button', m.copper, 1.176, 2.183, -0.192, 0.241, 0.234, 0.189)
  finish()
  const cord = flex(root, m),
    handset = receiver(root, m)
  function lift(v) {
    cord(v)
    handset(v)
  }
  lift(0)
  scene.updateMatrixWorld(true)
  return { ...face, plate, lift, hook: root.getObjectByName('Receiver') }
}
