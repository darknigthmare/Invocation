import * as T from 'three'
import { printMetal, chasing } from './artifact.js'
import { shell } from './turbine-rules.js'

const { PI, sin, cos } = Math
const halves = [-1, 1]
const copper = 0xd0734d,
  coal = 0x1c2531,
  pewter = 0xb3cad6
function disc(c, x, y, z, r, h = 0.029, segments = 40) {
  return [new T.CylinderGeometry(r, r, h, segments), c, x, y, z, PI / 2]
}
function stud(m, x, y, z, size = 0.026, angle = 0) {
  m.add(...disc(pewter, x, y, z, size, 0.021, 8))
  m.tile(coal, x, y, z + 0.012, size * 1.52, size * 0.37, 0.009, angle)
}
function toothed(m, r, z, n, depth, width, alloy) {
  m.ring(alloy, 0, 0, z, r, 0.038)
  for (let j = 0; j < n; j++) {
    const a = (PI * 2 * j) / n
    m.tile(alloy, r * sin(a), r * cos(a), z, width, depth, 0.054, -a)
  }
}
// The inlet is an ivory chevron. The outlet is a solid copper lug.
// Each can be read with the shell colours disabled.
function lead(m, inward) {
  for (const s of halves) {
    m.tile(m.bronze, s * 0.053, 0.419, 0.068, 0.018, 0.196, 0.035)
    m.tile(m.gold, s * 0.074, 0.508, 0.098, 0.021, 0.063, 0.029)
    if (inward) m.tile(m.light, 0.047 * s, 0.433, 0.148, 0.043, 0.144, 0.034, 0.722 * s)
  }
  m.tile(m.iron, 0, 0.473, 0.093, 0.132, 0.093, 0.039)
  m.tile(inward ? m.ivory : copper, 0, 0.534, 0.097, inward ? 0.164 : 0.108, 0.089, 0.059)
  if (!inward) m.tile(copper, 0, 0.409, 0.117, 0.077, 0.124, 0.036)
  m.tile(m.gold, 0, 0.564, 0.131, 0.086, 0.013, 0.012)
}
export function wheel(k) {
  const root = new T.Group()
  root.name = 'Module:' + k
  const materials = printMetal(shell[k])
  const colored = new T.Color(shell[k]).multiplyScalar(0.534).getHex()
  const m = chasing(materials)
  m.add(...disc(coal, 0, 0, -0.076, 0.496, 0.188, 56))
  m.add(...disc(m.iron, 0, 0, 0.011, 0.448, 0.057, 56))
  m.add(...disc(m.blue, 0, 0, 0.043, 0.381, 0.036))
  m.ring(m.gold, 0, 0, 0.023, 0.47, 0.026)
  m.ring(colored, 0, 0, 0.048, 0.369, 0.031)
  m.ring(copper, 0, 0, 0.059, 0.322, 0.016)
  for (let i = 0; i < 32; i++) {
    const a = (PI * i) / 16
    if (i % 8 === 0) continue
    m.tile(i % 2 ? m.bronze : colored, 0.493 * sin(a), 0.493 * cos(a), -0.023, 0.054, 0.072, 0.089, -a)
    if (i % 4 === 0) stud(m, 0.414 * sin(a), 0.414 * cos(a), 0.048, 0.025, -a)
    else
      m.tile(i % 8 === 2 ? m.light : m.gold, 0.415 * sin(a), 0.415 * cos(a), 0.054, 0.015, 0.031, 0.023, -a)
  }
  lead(m, true)
  m.finish(root)
  const out = chasing(materials)
  lead(out, false)
  const plug = out.finish()
  root.add(plug)
  const fixed = chasing(materials)
  const moving = chasing(materials)
  const { add, tile, ring, tube, gem, bead, light, bronze, gold, iron, ivory } = moving
  if (k === 0) {
    // Copper induction winding, two opposed pole shoes and a quartz axis.
    for (const s of halves) {
      fixed.tile(iron, 0, 0.193 * s, 0.11, 0.342, 0.088, 0.117)
      fixed.tile(gold, 0, 0.244 * s, 0.135, 0.232, 0.023, 0.098)
      for (const q of halves) stud(fixed, q * 0.129, 0.191 * s, 0.169, 0.024, 0.38 * q)
    }
    fixed.add(new T.CylinderGeometry(0.113, 0.113, 0.349, 24), light, 0, 0, 0.116)
    for (let i = -5; i <= 5; i++) ring(i % 3 ? copper : gold, 0, 0.027 * i, 0.131, 0.134, 0.015, PI / 2)
    for (let i = 0; i < 3; i++) {
      const a = (i * PI * 2) / 3
      tile(m.light, 0.124 * sin(a), 0, 0.131 + 0.124 * cos(a), 0.011, 0.287, 0.019)
    }
  } else if (k === 1) {
    toothed(moving, 0.224, 0.15, 16, 0.077, 0.048, bronze)
    ring(light, 0, 0, 0.136, 0.167, 0.011)
    for (let j = 0; j < 6; j++) {
      const a = (j * PI) / 3
      tile(pewter, 0.124 * sin(a), 0.124 * cos(a), 0.172, 0.047, 0.151, 0.041, -a)
      stud(moving, 0.196 * sin(a), 0.196 * cos(a), 0.189, 0.021, a)
    }
    add(...disc(iron, 0, 0, 0.187, 0.089, 0.089, 8))
    stud(moving, 0, 0, 0.235, 0.051, -0.27)
  } else if (k === 2) {
    // Twin leaves of the accordion move above a stationary nozzle.
    fixed.add(new T.CylinderGeometry(0.116, 0.191, 0.081, 8), copper, 0, 0.19, 0.127)
    fixed.tile(iron, 0, -0.207, 0.117, 0.317, 0.059, 0.12)
    fixed.tile(m.gold, 0, 0.241, 0.124, 0.171, 0.035, 0.071)
    for (let j = -3; j <= 3; j++) {
      const w = 0.207 - 0.017 * Math.abs(j)
      tile(j % 2 ? iron : pewter, 0.0, 0.046 * j, 0.124, 2 * w, 0.042, 0.093, -0.037 * j)
      for (const s of halves) bead(bronze, w * s, 0.046 * j, 0.161, 0.021)
    }
    for (const s of halves)
      tube(
        light,
        [
          [s * 0.122, -0.126, 0.196],
          [s * 0.142, 0, 0.219],
          [s * 0.121, 0.126, 0.196],
        ],
        0.013,
      )
    gem(gold, 0, 0, 0.214, 0.042, 0.062)
  } else {
    // Segmented wheel of memory, orbiting reader and write head.
    for (let i = 0; i < 3; i++) ring(i === 0 ? light : gold, 0, 0, 0.145, 0.116 + 0.051 * i, 0.012)
    for (let j = 0; j < 12; j++) {
      const a = (j * PI) / 6
      const x = sin(a),
        y = cos(a)
      tile(iron, 0.226 * x, 0.226 * y, 0.145, 0.062, 0.091, 0.063, -a)
      tile(j % 3 === 0 ? light : pewter, 0.213 * x, 0.213 * y, 0.186, 0.033, 0.074, 0.022, -a)
    }
    add(...disc(copper, 0, 0, 0.136, 0.077, 0.077, 12))
    stud(moving, 0, 0, 0.174, 0.039, 0.47)
    fixed.tube(
      gold,
      [
        [-0.216, -0.233, 0.102],
        [-0.171, -0.145, 0.24],
        [-0.094, 0.019, 0.229],
      ],
      0.016,
    )
    fixed.tile(ivory, -0.103, 0.003, 0.222, 0.069, 0.083, 0.061, 0.398)
  }
  fixed.finish(root)
  const spindle = moving.finish()
  root.add(spindle)
  function update(t, active, selected, exit) {
    plug.rotation.z = (-exit * PI) / 2
    const age = active ? t : 1.021
    if (k === 0) {
      spindle.position.z = 0.131
      spindle.rotation.y = age * 2.15
      spindle.position.x = -sin(spindle.rotation.y) * 0.131
      spindle.position.z -= cos(spindle.rotation.y) * 0.131
    } else if (k === 2) spindle.scale.y = 0.891 + 0.163 * sin(age * 6.129)
    else spindle.rotation.z = age * (k === 1 ? -1.798 : 0.811)
    materials[1].emissiveIntensity = (active ? 2.19 : selected ? 1.27 : 0.66) + 0.113 * sin(t * 4.371 + k)
  }
  return { root, update, materials }
}
