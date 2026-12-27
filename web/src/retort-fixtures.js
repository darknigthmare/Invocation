import * as T from 'three'
import { casting } from './metalwork.js'
import { die } from './retort-cabinet.js'

const { PI, sin, cos } = Math
const center = 3.469
const forks = [
  [0, 0.435],
  [-0.494, -0.319],
  [0.494, -0.319],
]
const into = (i) => [sin((i * PI) / 2), cos((i * PI) / 2)]
export function pivot(c, v) {
  switch (c.move) {
    case 'pour':
      return [(c.part === 0 ? -1 : 1) * 2.211, 0.983, 0.785]
    case 'stir':
      return [0, center, 0.782]
    case 'tune':
      return [forks[c.part][0], center + forks[c.part][1], 0.813]
    case 'join': {
      const [x, y] = into(c.part)
      return [x * 0.854, center + y * 0.854, 0.79]
    }
    case 'release':
      return [0, center - 0.568, 0.874]
    case 'pump':
      return [0, center + 0.118, 0.833]
    case 'draw':
      return [0.834, 0.839, 1.228]
    default:
      return [0, 1.61, 1.26]
  }
}

function group(root, x, y, z) {
  const n = new T.Group()
  n.position.set(x, y, z)
  root.add(n)
  return n
}
const rim = (put, m, r, z, t = 0.068) => {
  put('round', m, 0, 0, z, 2 * r, t, 2 * r, PI / 2)
}
function wheel(root, m, x, y, z, r, spokes, mat) {
  const g = group(root, x, y, z)
  const { put, finish } = casting(g, die)
  put('fillet', mat, 0, 0, 0, r, r, r * 2.35)
  put('circ', m.gold, 0, 0, 0.074 * r, r * 0.884, r * 0.884, r)
  for (let i = 0; i < spokes; i++) {
    const a = (PI * i * 2) / spokes,
      u = sin(a),
      v = cos(a)
    put('box', mat, u * r * 0.562, v * r * 0.562, 0, r * 0.107, r * 0.866, r * 0.129, 0, 0, -a)
    put('pin', m.gold, u * r * 0.874, v * r * 0.874, 0.038, r * 0.174, r * 0.22, r * 0.147, 0, 0, -a)
  }
  rim(put, m.brass, r * 0.227, 0.025, r * 0.341)
  put('rivet', m.wire, 0, 0, r * 0.146 + 0.04, r * 0.269, r * 0.269, r * 0.16)
  put('rib', m.steel, 0, r * 0.82, 0.083 * r, r * 0.183, r * 0.389, r * 0.183, PI / 2)
  put('rivet', m.ivory, 0, r * 0.82, r * 0.32, r * 0.242, r * 0.242, r * 0.242)
  finish()
  return g
}
function mixer(root, m) {
  const rotor = wheel(root, m, 0, 0, 0.322, 0.737, 8, m.gold)
  const drum = group(root, 0, 0, 0.249)
  const { put, finish } = casting(drum, die)
  for (let i = 0; i < 24; i++) {
    const a = (PI * i) / 12
    put('box', m.copper, sin(a) * 0.56, cos(a) * 0.56, 0, 0.034, 0.169, 0.045, 0, 0, -a + 0.568)
  }
  put('fillet', m.steel, 0, 0, 0, 0.517, 0.517, 0.763)
  for (let i = 0; i < 8; i++) {
    put(
      'pin',
      m.ivory,
      0.241 * sin((i * PI) / 4),
      0.241 * cos((i * PI) / 4),
      0,
      0.136,
      0.236,
      0.093,
      0,
      0,
      (-PI * i) / 4,
    )
  }
  finish()
  return ({ gear: [a] }, time) => {
    const angle = ((a <= 360 ? a : 720 - a) * PI) / 180
    rotor.rotation.z = -angle
    drum.rotation.z = angle * 1.7 + time * 0.031
  }
}
function resonator(root, m) {
  const frames = group(root, 0, 0, 0.246)
  const { put, finish } = casting(frames, die)
  const dials = forks.map(([x, y], i) => {
    const pointer = group(root, x, y, 0.362)
    const stop = group(root, x, y, 0.311)
    put('round', m.steel, x, y, 0, 0.819, 0.071, 0.819, PI / 2)
    put('fillet', m.brass, x, y, 0.044, 0.39, 0.39, 0.711)
    for (let n = 0; n < 8; n++) {
      const a = (n * PI) / 4
      put('pin', m.gold, x + 0.332 * sin(a), y + 0.332 * cos(a), 0.044, 0.056, 0.118, 0.049, 0, 0, -a)
    }
    const p = casting(pointer, die)
    p.put('pin', m.ivory, 0, 0.136, 0.05, 0.083, 0.32, 0.052)
    p.put('round', m.gold, 0, 0, 0.059, 0.165, 0.068, 0.165, PI / 2)
    p.put('rivet', m.wire, 0, 0, 0.101, 0.105, 0.105, 0.065)
    p.finish()
    const hook = casting(stop, die)
    hook.put('box', m.wire, 0, 0.367, 0.043, 0.114, 0.092, 0.032)
    hook.put('pin', m.wire, 0, 0.275, 0.04, 0.063, 0.151, 0.041)
    hook.finish()
    return { pointer, stop }
  })
  finish()
  return ({ gear, target }) => {
    dials.forEach(({ pointer, stop }, i) => {
      pointer.rotation.z = (-gear[i] * PI) / 4
      stop.rotation.z = (-target[i] * PI) / 4
    })
  }
}
function transmuter(root, m) {
  const dial = group(root, 0, 0.102, 0.251)
  const { put, finish } = casting(dial, die)
  const angle = (value) => (value - 50) * 0.0132 * PI
  put('round', m.ivory, 0, 0, 0, 1.451, 0.041, 1.451, PI / 2)
  put('fillet', m.copper, 0, 0, 0.026, 0.726, 0.726, 0.846)
  for (let i = 0; i <= 50; i++) {
    const a = angle(2 * i)
    put(
      'box',
      m.blue,
      sin(a) * 0.626,
      cos(a) * 0.626,
      0.031,
      i % 5 === 0 ? 0.025 : 0.014,
      i % 5 === 0 ? 0.134 : 0.078,
      0.015,
      0,
      0,
      -a,
    )
  }
  for (const s of [-1, 1]) {
    for (let k = 0; k < 6; k++)
      put(
        'pin',
        m.brass,
        (0.139 + 0.052 * k) * s,
        -0.296 - 0.036 * sin(k * 0.642),
        0.042,
        0.061,
        0.17 - k * 0.014,
        0.018,
        0,
        0,
        -s * 0.452,
      )
  }
  finish()
  const needle = group(dial, 0, 0, 0.131)
  const a = casting(needle, die)
  a.put('pin', m.copper, 0, 0.23, 0, 0.102, 0.827, 0.048)
  rim(a.put, m.steel, 0.124, 0.034)
  a.put('rivet', m.gold, 0, 0, 0.063, 0.116, 0.116, 0.093)
  a.finish()
  const range = group(dial, 0, 0, 0.081)
  const b = casting(range, die)
  for (let k = -3; k <= 3; k++) {
    const u = angle(50 + k)
    b.put('box', m.gold, 0.638 * sin(u), 0.638 * cos(u), 0, 0.029, 0.145, 0.012, 0, 0, -u)
  }
  b.put('pin', m.blue, 0, 0.496, 0.013, 0.104, 0.143, 0.022)
  b.finish()
  const key = wheel(root, m, 0, -0.565, 0.439, 0.271, 6, m.copper)
  return ({ gear: [n, pressure], target }) => {
    range.visible = n < 3
    range.rotation.z = -angle(target[n] ?? 50)
    needle.rotation.z = -angle(pressure)
    key.rotation.z = -n * PI * 0.52
  }
}
function assembler(root, m) {
  const { put, finish } = casting(root, die)
  const pins = Array.from({ length: 4 }, (_, i) => {
    const [u, v] = into(i)
    const joint = group(root, u * 0.771, v * 0.771, 0.283)
    joint.rotation.z = (-i * PI) / 2
    put('box', m.steel, u * 0.457, v * 0.457, 0.187, 0.241, 0.834, 0.092, 0, 0, (-i * PI) / 2)
    const p = casting(joint, die)
    p.put('box', m.brass, 0, 0.06, 0, 0.156, 0.441, 0.093)
    p.put('pin', m.gold, 0, -0.162, 0, 0.217, 0.34, 0.086)
    p.put('round', m.copper, 0, 0.063, 0.049, 0.364, 0.088, 0.364, PI / 2)
    p.put('round', m.blue, 0, 0.063, 0.101, 0.28, 0.044, 0.28, PI / 2)
    for (let j = 0; j <= i; j++)
      p.put('rib', m.wire, (j - i * 0.5) * 0.051, 0.063, 0.124, 0.025, 0.146, 0.011)
    p.finish()
    return joint
  })
  put('fillet', m.gold, 0, 0, 0.249, 0.293, 0.293, 0.502)
  put('rivet', m.wire, 0, 0, 0.257, 0.266, 0.266, 0.172)
  finish()
  return ({ gear: [n, travel], target }) => {
    pins.forEach((g, i) => {
      const [u, v] = into(i)
      const j = target.indexOf(i)
      const r = 0.782 - 0.397 * (j < n ? 1 : j === n ? travel / 100 : 0)
      g.position.set(u * r, v * r, 0.283)
    })
  }
}
export function instruments(root, m) {
  const engine = group(root, 0, center, 0.372)
  const { put, finish } = casting(engine, die)
  for (const [r, z, mat] of [
    [1.117, -0.201, m.steel],
    [1.078, -0.127, m.copper],
    [1.041, -0.056, m.blue],
    [0.985, 0.03, m.brass],
    [0.921, 0.091, m.blue],
  ]) {
    rim(put, mat, r, z, 0.103)
  }
  put('circ', m.gold, 0, 0, 0.106, 0.946, 0.946, 1)
  for (let i = 0; i < 48; i++) {
    const a = (PI * i) / 24
    put(
      'box',
      i % 2 === 0 ? m.brass : m.steel,
      1.101 * sin(a),
      1.101 * cos(a),
      -0.143,
      0.069,
      0.154,
      0.196,
      0,
      0,
      -a,
    )
    put(
      'pin',
      i % 4 === 0 ? m.wire : m.gold,
      1.007 * sin(a),
      1.007 * cos(a),
      0.079,
      0.057,
      i % 4 === 0 ? 0.142 : 0.087,
      0.069,
      0,
      0,
      -a,
    )
  }
  finish()
  const heads = Object.entries({ mixer, resonator, transmuter, assembler }).map(([id, factory]) => {
    const arm = group(engine, 0, 0, 0)
    return { id, arm, animate: factory(arm, m) }
  })
  const inlet = [-1, 1].map((s) => wheel(root, m, s * 2.211, 0.983, 0.742, 0.353, 6, m.gold))
  const drain = wheel(root, m, 0.834, 0.839, 1.228, 0.302, 5, m.copper)
  return (v, time) => {
    inlet.forEach((tap, i) => {
      tap.visible = i < v.fill.length
      tap.rotation.z = (i === 0 ? -1 : 1) * 0.067 * (v.fill[i] || 0)
    })
    for (const { id, arm, animate } of heads) {
      arm.visible = id === v.station
      if (arm.visible) animate(v, time)
    }
    drain.rotation.z = -0.048 * v.out
  }
}
