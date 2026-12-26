import * as T from 'three'
import { bronze, gold, ebony, ink } from './depot-light.js'

const tau = Math.PI * 2
const sides = [-1, 1]
const jade = 0x164249,
  blue = 0x45fff2,
  velvet = 0x3e1024
const colors = {
  mineralist: 0x58abff,
  occultist: 0xc274ff,
  biologist: 0xfe6472,
  herbalist: 0x47f3a6,
  technician: 0xffae51,
}

export function coffer(root, tools, glow, open, status) {
  const { put, finish, box, column, gem, ring, vial } = tools
  const chest = new T.Group(),
    lid = new T.Group(),
    contents = new T.Group()
  chest.add(lid, contents)
  root.add(chest)
  lid.position.set(0, 1.49, -0.46)
  function bar(x, y, z, length, r, c) {
    put(new T.CylinderGeometry(r, r, length, 12).rotateZ(Math.PI / 2), x, y, z, c)
  }
  function coin(x, y, z, r, w, c, kind) {
    put(new T.CylinderGeometry(r, r, w, 48).rotateX(Math.PI / 2), x, y, z, c, kind)
  }
  function line(points, w, c) {
    const path = new T.CatmullRomCurve3(points.map(([x, y, z]) => new T.Vector3(x, y, z)))
    put(new T.TubeGeometry(path, 16, w, 6), 0, 0, 0, c)
  }

  // Open body of the strongbox. The four raised panels leave the centre
  // free for a velvet-lined tray which rises as the lid swings open.
  box(0, 1.014, 0, 1.61, 0.12, 0.964, ebony)
  box(0, 1.044, 0, 1.64, 0.034, 0.975, gold)
  for (const s of sides) {
    box(0, 1.26, s * 0.428, 1.57, 0.412, 0.064, jade)
    box(0.76 * s, 1.26, 0, 0.068, 0.412, 0.9, ebony)
    for (const y of [1.093, 1.442, 1.473]) {
      const d = y === 1.442 ? 0.046 : 0.017
      box(0, y, s * 0.451, 1.626, d, 0.062, y === 1.442 ? bronze : gold)
      box(0.781 * s, y, 0, 0.067, d, 0.922, y === 1.442 ? bronze : gold)
    }
    for (const k of sides) {
      column(0.718 * s, 0.961, 0.387 * k, 0.093, 0.094, gold, 0.057, undefined, 8)
      for (const x of [0.548, 0.751]) {
        box(s * x, 1.267, 0.468 * k, 0.087, 0.419, 0.038, bronze)
        for (const y of [1.123, 1.263, 1.407]) gem(s * x, y, k * 0.486, 0.022, 0.023, gold, 1)
      }
      box(s * 0.792, 1.265, 0.37 * k, 0.035, 0.43, 0.127, bronze)
      // Side handles mounted on brackets.
      box(s * 0.831, 1.317, 0.169 * k, 0.111, 0.068, 0.069, bronze)
    }
    line(
      [
        [s * 0.869, 1.31, -0.17],
        [s * 0.872, 1.18, -0.147],
        [s * 0.872, 1.18, 0.147],
        [s * 0.869, 1.31, 0.17],
      ],
      0.023,
      gold,
    )
    // Swept copper wings, inlaid in green enamel.
    for (let i = 0; i < 4; i++) {
      const y = 1.396 - i * 0.066
      line(
        [
          [s * 0.142, y - 0.04, 0.469],
          [s * 0.239, y - 0.054, 0.469],
          [s * 0.36, y + 0.007, 0.469],
          [s * (0.519 - 0.028 * i), y + 0.034, 0.469],
        ],
        0.012,
        i % 2 ? bronze : gold,
      )
    }
    for (let j = 0; j < 7; j++) {
      const h = 1.107 + j * 0.044
      box(0.649 * s, h, 0.467, 0.029, 0.029, 0.013, gold, Math.PI / 4)
    }
    bar(0.516 * s, 1.49, -0.46, 0.242, 0.051, bronze)
    for (const j of sides) bar((0.516 + j * 0.071) * s, 1.49, -0.46, 0.041, 0.056, gold)
  }
  finish(chest)

  // A barrel-vaulted lid built as a shell. The hinge is the local X axis.
  function vault(x, width, c, outer, inner) {
    const shape = new T.Shape()
    const point = (i, r) => [
      0.46 - r * Math.cos((i * Math.PI) / 28),
      0.018 + r * 0.53 * Math.sin((i * Math.PI) / 28),
    ]
    shape.moveTo(...point(0, outer))
    for (let i = 1; i <= 28; i++) shape.lineTo(...point(i, outer))
    for (let i = 28; i >= 0; i--) shape.lineTo(...point(i, inner))
    shape.closePath()
    const g = new T.ExtrudeGeometry(shape, { depth: width, bevelEnabled: false }).rotateY(-Math.PI / 2)
    put(g, x + width / 2, 0, 0, c)
  }
  vault(0, 1.57, ebony, 0.46, 0.424)
  box(0, 0.026, 0.46, 1.53, 0.042, 0.887, velvet)
  for (const s of sides) {
    vault(0.767 * s, 0.064, bronze, 0.47, 0.002)
    vault(0.548 * s, 0.102, bronze, 0.471, 0.417)
    for (const x of [0.492, 0.599, 0.741]) {
      vault(x * s, 0.019, gold, 0.479, 0.445)
    }
    for (let i = 1; i < 12; i++) {
      const a = (i * Math.PI) / 12
      gem(s * 0.55, 0.018 + 0.251 * Math.sin(a), 0.46 - 0.473 * Math.cos(a), 0.019, 0.021, gold, 1)
    }
    box(0.762 * s, 0.019, 0.46, 0.079, 0.049, 0.924, gold)
    for (const z of [0.054, 0.866]) box(s * 0.418, 0.003, z, 0.686, 0.017, 0.024, gold)
  }
  box(0, 0.016, 0.915, 1.62, 0.056, 0.072, bronze)
  box(0, 0.052, 0.937, 1.611, 0.012, 0.026, gold)
  box(0, 0.069, 0.94, 0.181, 0.115, 0.038, bronze)
  box(0, 0.069, 0.964, 0.109, 0.081, 0.013, gold)
  for (const r of [0.159, 0.225, 0.251]) ring(0, 0.003, 0.427, r, 0.013, gold, true, 46)
  // The ten sockets sit above the tallest crystal. Each lit gem marks
  // one item from the selected order.
  for (let i = 0; i < 10; i++) {
    const x = (i - 4.5) * 0.136,
      z = 0.747
    ring(x, 0.001, z, 0.049, 0.006, gold, true, 16)
    gem(x, 0.003, z, 0.043, 0.027, blue, 11 + i)
  }
  finish(lid)

  // A single pickable medallion. The dark keyhole belongs to the same mesh
  // as the bezel even while the lock rotates and withdraws into the front.
  coin(0, 0, 0, 0.209, 0.058, bronze)
  coin(0, 0, 0.039, 0.174, 0.041, ink)
  for (const r of [0.133, 0.178, 0.204]) ring(0, 0, 0.047, r, 0.009, gold, false, 46)
  for (let i = 0; i < 24; i++) {
    const a = (tau * i) / 24
    box(0.156 * Math.sin(a), 0.156 * Math.cos(a), 0.061, 0.012, i % 3 ? 0.014 : 0.036, 0.012, gold, -a)
  }
  coin(0, 0, 0.065, 0.114, 0.016, blue, 5)
  ring(0, 0, 0.073, 0.118, 0.008, gold)
  coin(0, 0.029, 0.077, 0.041, 0.011, ink)
  put(new T.CylinderGeometry(0.017, 0.036, 0.091, 6), 0, -0.033, 0.079, ink)
  const seal = finish(chest)
  seal.userData.depotSeal = true
  seal.position.set(0, 1.35, 0.49)

  // Vials of different silhouettes around a crown of raw crystals.
  box(0, 0, 0, 1.414, 0.066, 0.751, velvet)
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const h = 0.375 + 0.094 * ((i + (s > 0 ? 1 : 0)) % 3)
      vial(
        s * (0.313 + 0.134 * i),
        0.03,
        i === 1 ? 0.147 : -0.121,
        h,
        s < 0 ? [0x8c58fb, 0x1fb1d9, 0x35d197][i] : [0xbe225f, 0xea462a, 0xff971d][i],
        10,
      )
    }
  }
  for (let i = 0; i < 11; i++) {
    const a = i * 2.39
    const radius = 0.036 + 0.057 * (i % 3)
    const length = 0.26 + 0.045 * (11 - i)
    const g = new T.OctahedronGeometry(1).scale(0.094, length * 0.56, 0.115)
    g.rotateZ(0.18 + 0.21 * (i % 3)).rotateY(a)
    put(g, -radius * Math.cos(a), length * 0.42, 0.067 + radius * Math.sin(a), i % 2 ? 0xdfefff : 0x99a9c5, 9)
  }
  finish(contents)
  const halo = new T.Sprite(
    new T.SpriteMaterial({
      map: glow,
      transparent: true,
      blending: T.AdditiveBlending,
      depthWrite: false,
      color: blue,
    }),
  )
  halo.scale.set(2.94, 1.61, 1)
  halo.position.set(0, 1.67, 0.24)
  // Sprites stay outside the pickable group so the transparent margin
  // around a light can never trigger collection.
  root.add(halo)
  const latch = new T.Sprite(halo.material.clone())
  latch.scale.set(0.93, 0.93, 1)
  latch.position.set(0, 1.35, 0.604)
  root.add(latch)
  let dye
  function update(t, dt, current, motion, order) {
    if (order && dye !== order) {
      dye = order
      const shift = (((Number(order.ingredient.split('-').at(-1)) || 0) % 7) - 3) * 0.016
      tools.parcelTint.value.setHex(colors[order.supplier] ?? blue).offsetHSL(shift, 0, 0)
      halo.material.color.copy(tools.parcelTint.value)
    }
    if (order || current === 'open') tools.quantity.value = order?.quantity ?? 0
    status.value = current === 'pending' ? 1 : current === 'ready' || current === 'open' ? 2 : 0
    const target = current === 'open' ? 1 : 0
    open.value = motion ? T.MathUtils.damp(open.value, target, 3.54, dt) : target
    const progress = open.value
    const turn = T.MathUtils.smoothstep(progress, 0, 0.42)
    const raise = T.MathUtils.smoothstep(progress, 0.38, 0.98)
    lid.rotation.x = -1.783 * T.MathUtils.smoothstep(progress, 0.21, 1)
    seal.rotation.z = (turn * Math.PI) / 2
    seal.position.y = 1.35 - turn * 0.115
    contents.position.y = 1.132 + 0.238 * raise
    contents.scale.y = 0.35 + 0.65 * raise
    halo.material.opacity = raise * 0.27
    latch.material.opacity = (status.value === 2 ? 0.37 + 0.15 * Math.sin(t * 3) : 0.16) * (1 - turn)
    latch.material.color.setHex(status.value === 2 ? blue : status.value === 1 ? 0xff9638 : 0xc565ff)
  }
  return { chest, contents, seal, update }
}
