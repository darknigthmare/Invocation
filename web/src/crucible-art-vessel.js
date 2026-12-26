import * as T from 'three'
import { pi, tau, sides, gold, brass, iron, jade, ice } from './crucible-art-stone.js'

// At all fill levels the inner wall is a cylinder of radius .80. The
// stone lip reaches .78. Nothing is parented to the animated liquid.
export function vessel(tools) {
  const bowl = new T.Group()
  const { put, column, gem, box, rod, ring, curve } = tools
  const rim = [
    [0, 0.253],
    [0.571, 0.253],
    [0.697, 0.273],
    [0.832, 0.346],
    [0.969, 0.452],
    [0.986, 0.509],
    [1.007, 0.681],
    [1.031, 0.699],
    [1.031, 0.721],
    [1.029, 0.749],
    [0.992, 0.766],
    [0.81, 0.78],
    [0.8, 0.78],
    [0.8, 0.479],
    [0.769, 0.442],
    [0, 0.442],
  ]
  put(
    new T.LatheGeometry(
      rim.map(([r, y]) => new T.Vector2(r, y)),
      96,
    ),
    0,
    0,
    0,
    jade,
  )
  column(0, 0.026, 0, 0.643, 0.052, iron, 0.629, 1, 72)
  column(0, 0.083, 0, 0.612, 0.083, gold, 0.521, 1, 72)
  column(0, 0.173, 0, 0.509, 0.143, jade, 0.347, 2, 72)
  column(0, 0.264, 0, 0.361, 0.132, brass, 0.664, 1, 72)
  // Narrow gilded marks remain visible through the translucent liquid.
  for (const r of [0.194, 0.213, 0.637, 0.663]) ring(0, 0.443, 0, r, 0.005, brass, true)
  for (let i = 0; i < 16; i++) {
    const a = (i * tau) / 16
    put(
      new T.OctahedronGeometry(1).scale(0.062, 0.002, i % 2 ? 0.144 : 0.19).rotateY(a),
      0.421 * Math.sin(a),
      0.445,
      0.421 * Math.cos(a),
      i % 2 ? brass : gold,
    )
  }
  gem(0, 0.444, 0, 0.133, 0.008, ice, 3)
  for (const [r, h, w, c] of [
    [0.617, 0.062, 0.025, gold],
    [0.557, 0.111, 0.022, iron],
    [0.443, 0.193, 0.018, brass],
    [0.437, 0.212, 0.013, gold],
    [0.692, 0.286, 0.034, brass],
    [0.759, 0.319, 0.018, gold],
    [0.911, 0.411, 0.013, brass],
    [0.95, 0.444, 0.025, gold],
    [0.977, 0.477, 0.014, iron],
    [0.987, 0.503, 0.008, gold],
    [1.009, 0.677, 0.012, gold],
    [1.016, 0.693, 0.012, iron],
    [1.031, 0.721, 0.029, gold],
    [1.019, 0.748, 0.022, brass],
    [0.993, 0.763, 0.015, gold],
    [0.915, 0.766, 0.009, gold],
    [0.88, 0.771, 0.006, gold],
    [0.813, 0.767, 0.013, gold],
  ])
    ring(0, h, 0, r, w, c, true, 1, 88)

  // A line of hammered gold leaves below the map of the heavens.
  for (let i = 0; i < 48; i++) {
    const a = (i * tau) / 48,
      u = Math.sin(a),
      v = Math.cos(a)
    put(
      new T.OctahedronGeometry(1).scale(0.052, 0.026, 0.108).rotateX(-0.551).rotateY(a),
      0.844 * u,
      0.36,
      0.844 * v,
      i % 2 ? gold : brass,
    )
    const r = 0.951
    box(r * u, 0.77, r * v, 0.037, 0.007, 0.037, i % 3 ? brass : gold, a + pi / 4)
    if (i % 3 === 0) gem(0.851 * u, 0.771, 0.851 * v, 0.019, 0.008, 0xa9f4ed, 3)
  }

  // Eight constellations. Connect neighbouring stars in short segments
  // so that no chord of the sphere sinks below the jade.
  for (let i = 0; i < 8; i++) {
    const start = (i * pi) / 4
    let previous
    for (let j = 0; j < 7; j++) {
      const a = start + 0.111 + j * 0.094
      const y = 0.583 + 0.043 * Math.sin(i * 7.31 + j * 1.847)
      const r = 0.996 + (y - 0.501) * 0.121
      const here = [r * Math.sin(a), y, r * Math.cos(a)]
      const big = j === 1 || j === 4
      gem(...here, big ? 0.019 : 0.011, big ? 0.032 : 0.015, big ? 0xffd989 : 0xbefff7, 3)
      if (previous) rod(previous, here, 0.0049, 0.0049, 0xffd686, 3, 5)
      previous = here
    }
    const u = Math.sin(start),
      v = Math.cos(start)
    put(
      new T.BoxGeometry(0.115, 0.115, 0.031).rotateZ(pi / 4).rotateY(start),
      u * 1.011,
      0.593,
      v * 1.011,
      gold,
    )
    put(
      new T.BoxGeometry(0.092, 0.092, 0.032).rotateZ(pi / 4).rotateY(start),
      u * 1.024,
      0.593,
      v * 1.024,
      iron,
    )
    gem(1.039 * u, 0.593, 1.039 * v, 0.021, 0.051, ice, 3)
  }
  for (const s of sides) {
    for (const d of sides) {
      const a = s * (d < 0 ? pi * 0.684 : pi * 0.316)
      const u = Math.sin(a),
        v = Math.cos(a)
      curve(
        [
          [u * 0.874, 0.393, v * 0.874],
          [u * 0.746, 0.287, v * 0.746],
          [u * 0.716, 0.114, v * 0.716],
          [u * 0.787, 0.083, v * 0.787],
        ],
        0.062,
        brass,
      )
      for (let j = -1; j < 2; j++) {
        const w = a + j * 0.081
        const tip = [Math.sin(w) * 0.881, 0.023, Math.cos(w) * 0.881]
        rod([u * 0.754, 0.093, v * 0.754], tip, 0.047, 0.011, gold)
      }
    }
  }
  tools.finish(bowl)
  return bowl
}
