import * as T from 'three'
import { copper } from './effigy-finish.js'
const { sin, cos, PI } = Math

// Pieces are baked in the frame that actually drives them. A wheel and its
// teeth form one draw even when the escapement is running backwards.
export function box(c, g, tint, centre, extents, z = 0, x = 0, y = 0, lane = 0) {
  const block = new T.BoxGeometry(...extents)
  block
    .rotateZ(z)
    .rotateX(x)
    .rotateY(y)
    .translate(...centre)
  c.bake(g, block, tint, false, lane)
}
export function hub(c, g, tint, centre, r, d, tilt = PI / 2, lane = copper) {
  const disc = new T.CylinderGeometry(r * 0.982, r, d, 24)
  disc.rotateX(tilt).translate(...centre)
  c.bake(g, disc, tint, false, lane)
}
export function wheel(c, parent, centre, r, teeth, velocity, name = 'Escapement') {
  const { hide, plate, brass, bone, fire, bake, orb, joint, moves, pose } = c
  const g = joint(parent, ...centre)
  g.name = name
  const band = (rad, w, tint) =>
    bake(g, new T.TorusGeometry(rad * r, w * r, 6, teeth * 2), tint, false, copper)
  band(0.826, 0.108, brass)
  band(0.726, 0.049, hide)
  const period = (2 * PI) / teeth
  for (let j = 0; j < teeth; j++) {
    const tooth = new T.BoxGeometry((3.41 * r) / teeth, 0.224 * r, 0.185 * r)
      .translate(0, 0.914 * r, 0)
      .rotateZ(j * period)
    bake(g, tooth, brass, false, copper)
  }
  for (let j = 0; j < 6; j++) {
    const a = (j * PI) / 3
    box(c, g, plate, [0.429 * r * sin(a), 0.429 * r * cos(a), 0], [r * 0.14, r * 0.686, r * 0.153], -a)
    orb(g, bone, r * 0.816 * sin(a), r * 0.816 * cos(a), r * 0.089, r * 0.041)
  }
  hub(c, g, brass, [0, 0, 0], 0.238 * r, 0.346 * r)
  orb(g, fire, 0, 0, 0.173 * r, r * 0.098, r * 0.098, r * 0.06, 0, true)
  moves.push((time, b) => {
    g.rotation.z =
      time * velocity + (0.116 * b + 0.277 * pose.playing * sin(time * 2.15)) * Math.sign(velocity)
  })
  return g
}

export function helix(c, g, tint, base, rad, height, turns, start = 0) {
  const coil = c.panel(5, turns * 11, (u, v) => {
    const a = 2 * PI * u,
      t = v * 2 * PI * turns + start
    const r = rad + 0.014 * cos(a)
    return [base[0] + sin(t) * r, base[1] + v * height + 0.014 * sin(a), base[2] + cos(t) * r]
  })
  c.bake(g, coil, tint, false, copper)
}

export function pinions(c) {
  const { anatomy, body, kind, hide, plate, brass, fire, black, joint, bake, sweep, orb, stilt } = c
  const legs = anatomy.legs ?? 4
  if (!legs) {
    const spinner = joint(body, 0, 0.765, 0)
    spinner.name = 'Governor'
    hub(c, spinner, brass, [0, 0, 0], 0.297, 0.213, 0)
    for (let j = 0; j < 8; j++) {
      const a = (j * PI) / 4
      c.jewel(spinner, j % 2 ? hide : plate, 0.294 * sin(a), -0.111, 0.294 * cos(a), 0.093, 0.204)
      orb(spinner, fire, 0.309 * sin(a), -0.175, 0.309 * cos(a), 0.028, 0.051, 0.035, 0, true)
    }
    c.moves.push((t, b) => {
      spinner.rotation.y = t * 1.63 + 0.27 * b
    })
    return
  }
  const fine = c.shape.grip === 'finger'
  const carrier = ['wheel', 'husk', 'golem', 'stitch'].includes(kind)
  const hydraulic = kind === 'pump'
  for (let i = 0; i < legs; i++) {
    const yaw = (i * PI * 2) / legs + (legs === 4 ? PI * 0.25 : 0)
    const crank = joint(body)
    crank.rotation.y = yaw
    const foot = [0.725, 0.056, 0],
      knee = [0.773, 0.796, 0],
      origin = [0.411, 1, 0]
    joint(crank, ...origin).name = 'Leg:' + i
    stilt(crank, { origin, knee, tip: foot, yaw, offset: i * PI, mechanical: true })
    orb(crank, plate, ...origin, 0.119, 0.14, 0.123)
    sweep(crank, brass, [origin, [0.611, 0.929, 0], knee], [0.079, 0.054, 0.072])
    const r = carrier ? 0.171 : hydraulic ? 0.143 : fine ? 0.088 : 0.118
    hub(c, crank, plate, knee, r, 0.174)
    for (const s of [-1, 1]) {
      const z = 0.087 * s
      bake(crank, new T.TorusGeometry(r * 0.745, 0.015, 5, 21).translate(0.773, 0.796, z), brass)
      orb(crank, fire, 0.773, 0.796, z, 0.031, 0.031, 0.019, 0, true)
      sweep(
        crank,
        hydraulic ? hide : brass,
        [
          [0.411, 1, z],
          [0.543, 1.022, z],
          [0.725, 0.925, z],
          [0.78, 0.842, z],
        ],
        [0.018, 0.024, 0.021, 0.015],
      )
    }
    sweep(crank, black, [knee, [0.61, 0.574, 0], [0.58, 0.364, 0], foot], [0.073, 0.056, 0.043, 0.039])
    sweep(
      crank,
      fine ? brass : hide,
      [
        [0.694, 0.67, 0],
        [0.61, 0.552, 0],
        [0.578, 0.351, 0],
      ],
      [0.065, r * 0.736, 0.066],
    )
    for (const y of [0.394, 0.462, 0.538])
      orb(crank, brass, 0.58 + (y - 0.394) ** 2, y, 0, r * 0.842, 0.017, r * 0.842, -0.139)
    if (carrier) {
      const yoke = kind === 'stitch' || kind === 'husk'
      const material = yoke ? hide : plate
      const base = [0.718, 0.077, 0]
      box(c, crank, plate, base, [0.392, 0.139, 0.288])
      box(c, crank, brass, [0.728, 0.083, 0], [0.416, 0.032, 0.311])
      for (const z of [-1, 1]) {
        const shaft = [
          [0.73, 0.79, 0.087 * z],
          [0.636, 0.483, 0.091 * z],
          [0.711, 0.177, 0.082 * z],
        ]
        sweep(crank, material, shaft, [0.064, 0.078, 0.073])
        for (let j = 0; j < 3; j++)
          box(
            c,
            crank,
            j % 2 ? material : hide,
            [0.65 + 0.043 * j, 0.297 + 0.137 * j, z * 0.089],
            [0.241, 0.137, 0.138],
            -0.264,
          )
        orb(crank, brass, 0.759, 0.191, 0.095 * z, 0.068, 0.071, 0.071)
        box(c, crank, hide, [0.867, 0.107, 0.079 * z], [0.167, 0.117, 0.127], -0.224)
      }
      sweep(crank, material, [origin, [0.611, 0.923, 0], knee], [0.106, 0.102, 0.107])
      if (kind === 'wheel') helix(c, crank, brass, [0.695, 0.345, 0], 0.185, 0.246, 4)
    }
    if (hydraulic) {
      sweep(
        crank,
        plate,
        [
          [0.77, 0.822, 0],
          [0.905, 0.51, 0],
          [0.842, 0.362, 0],
          [0.649, 0.288, 0],
        ],
        [0.048, 0.043, 0.043, 0.039],
      )
      helix(c, crank, brass, [0.589, 0.378, 0], 0.102, 0.197, 4)
    }
    orb(crank, plate, ...foot, 0.093, 0.053, 0.082)
    orb(crank, brass, 0.729, 0.076, 0, 0.109, 0.029, 0.093)
    orb(crank, hide, 0.813, 0.067, 0, fine ? 0.048 : 0.071, 0.051, 0.065)
  }
}
