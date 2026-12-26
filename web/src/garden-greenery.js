import * as T from 'three'

const pi = Math.PI,
  tau = 2 * pi
const { cos, sin } = Math

// Curved folded blades. Store an entire family of leaves in one indexed
// geometry; the lengthwise crease and lighter edges catch the skylight.
function leaves(batch, style = 3) {
  const pos = [],
    tints = [],
    ix = []
  function blade(x, y, z, a, len, w, h, curve, base, tip, n = 3, roll = 0) {
    const dx = sin(a),
      dz = cos(a)
    const from = new T.Color(base),
      to = new T.Color(tip),
      c = new T.Color()
    for (let i = 0; i <= n; i++) {
      const u = i / n,
        spread = Math.sin(pi * u) ** 0.73
      const lift = h * u + curve * 4 * u * (1 - u)
      const reach = len * u
      c.copy(from).lerp(to, u)
      // Share the two pointed tips. Separate edge vertices here would
      // introduce four zero-area triangles on every blade.
      const j = pos.length / 3
      for (const k of i === 0 || i === n ? [0] : [-1, 0, 1]) {
        const d = w * k * spread
        const stripe = k === 0 ? 0.73 : 1
        pos.push(
          x + dx * reach + dz * d * cos(roll),
          y + lift + (k === 0 ? 0.28 * w * spread : d * sin(roll)),
          z + dz * reach - dx * d * cos(roll),
        )
        tints.push(stripe * c.r, stripe * c.g, stripe * c.b)
      }
      if (i === 1) {
        ix.push(j - 1, j, j + 1, j - 1, j + 1, j + 2)
      } else if (i === n) {
        ix.push(j - 3, j, j - 2, j - 2, j, j - 1)
      } else if (i) {
        ix.push(j - 3, j, j - 2, j - 2, j, j + 1, j - 2, j + 1, j - 1, j - 1, j + 1, j + 2)
      }
    }
  }
  function finish() {
    if (!ix.length) return
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
    g.setAttribute('tint', new T.Float32BufferAttribute(tints, 3))
    g.setIndex(ix)
    g.computeVertexNormals()
    batch(g, 0, style)
  }
  return { blade, finish }
}

export function plantHouse(tools) {
  const { rand, billboard, batch, flush, ball, branch, cylinder, ring, scene } = tools
  const colors = [0x4abc82, 0x498f59, 0x2da896, 0x5aa995, 0x369562, 0x86b268]
  const pick = () => colors[Math.floor(rand() * colors.length)]
  const signs = [-1, 1]
  function rosette(leaves, x, y, z, size, count, tip = pick()) {
    for (let i = 0; i < count; i++) {
      const length = (0.3 + rand() * 0.79) * size
      leaves.blade(
        x,
        y,
        z,
        i * 2.39 + z,
        length,
        0.069 * size + length * 0.1,
        (size - length) * 1.6 + 0.1 * size,
        (0.1 + 0.36 * rand()) * size,
        0x07372e,
        tip,
        3,
        rand() - 0.5,
      )
    }
  }
  function flowers(x, y, z, glow) {
    const height = rand() * 0.4 + 0.84
    cylinder(x, y + 0.5 * height, z, 0.012, height, 0x415e36, 0.009, 4)
    for (let i = 0; i < 4; i++) {
      const t = (i * tau) / 4
      ball(x + 0.058 * cos(t), y + height, z + 0.058 * sin(t), 0.068, 0.104, 0.068, glow, 5, 1.21)
    }
    billboard(x, y + height, z, 0.89, 1.32, glow, 0.57)
  }
  function ferns(x, y, z, leaves) {
    const len = 1.3 + rand() * 0.9,
      a = rand() * tau
    const dx = 0.86 * sin(a) * len,
      dz = 0.86 * cos(a) * len
    const green = pick()
    const points = []
    for (let i = 0; i <= 8; i++) {
      const t = i / 8
      const base = [x + dx * t, y + len * (1.4 * t - 0.96 * t * t), z + dz * t]
      points.push(base)
      if (!i) continue
      for (const s of signs) {
        const size = len * (0.25 - 0.15 * t)
        leaves.blade(
          ...base,
          a + s * 1.07,
          size,
          size * 0.24,
          -size * 0.24,
          size * 0.18,
          0x1d6241,
          green,
          2,
          0.26 * s,
        )
      }
    }
    branch(points, 0.017, 0.007, 0x387454, 3, 3)
  }
  function vine(x, y, z, len, leaves, light = false) {
    const path = []
    const n = Math.ceil(len * 6)
    for (let i = 0; i <= n; i++) {
      const base = [x + 0.127 * sin(i * 0.36), y - (i * len) / n, z + 0.135 * cos(i * 0.41)]
      path.push(base)
      const h = 0.14 + 0.25 * rand()
      leaves.blade(...base, i * 2.46, h * 0.79, h * 0.28, -h * 0.67, 0.035, 0x103521, pick(), 2, rand() - 0.5)
      if (light && i % 5 === 3) {
        ball(...base, 0.038, 0.071, 0.038, 0x83ffdd, 5, 2.1)
        billboard(...base, 0.72, 0.72, 0x44fbc9, 0.48)
      }
    }
    branch(path, 0.021, 0.008, 0x355837, 3, 3)
  }
  function thicket(x, z, side) {
    const fronds = leaves(batch)
    for (let i = 0; i < 10; i++) {
      const xx = x + rand() * 0.58 * side,
        zz = z + 4 * rand()
      rosette(fronds, xx, 0.33, zz, 0.52 + rand() * 0.91, 9)
      if (i % 3 === 0) ferns(xx, 0.33, zz, fronds)
      if (i % 2 === 0) flowers(xx, 0.33, zz, i % 4 === 0 ? 0xff8278 : 0x3eebdf)
    }
    for (let i = 0; i < 5; i++) {
      const x0 = side * (5.2 + 0.67 * rand()),
        y0 = 4.79 + rand() * 0.47,
        z0 = z + rand() * 4
      branch(
        [
          [side * 6.28, 5.25, z0 + 0.135],
          [x0, y0, z0 + 0.135],
        ],
        0.04,
        0.02,
        0x4d7041,
      )
      vine(x0, y0, z0, 1.77 + rand() * 2.2, fronds, i === 4)
    }
    fronds.finish()
  }
  for (const s of signs) {
    for (let i = 0; i < 5; i++) thicket(s * 5.82, -10 + i * 4, s)
    for (const z of [-8.7, -4.7, -0.7, 3.3, 7.3]) {
      const fronds = leaves(batch)
      const x = 3.91 * s
      branch(
        [
          [x, 8.82, z],
          [x, 4.52, z],
        ],
        0.02,
        0.024,
        0x9a7048,
      )
      for (let i = 0; i < 3; i++) {
        const a = (i * tau) / 3
        branch(
          [
            [x, 5.48, z],
            [x + 0.48 * sin(a), 4.52, z + 0.48 * cos(a)],
          ],
          0.016,
          0.016,
          0xb98945,
        )
      }
      cylinder(x, 4.42, z, 0.28, 0.32, 0x352a26, 0.52)
      ring(x, 4.56, z, 0.51, 0.034, 0xc1894f)
      rosette(fronds, x, 4.56, z, 0.85, 19)
      for (let j = 0; j < 5; j++)
        vine(x + 0.49 * sin(j * 1.25), 4.62, z + 0.49 * cos(j * 1.25), 0.61 + rand() * 1.42, fronds, j === 0)
      fronds.finish()
    }
    const leavesAtDoor = leaves(batch)
    for (let i = 0; i < 9; i++) {
      rosette(leavesAtDoor, s * (1.86 + rand() * 4), 0.31, 9.81, 1.2, 10)
      rosette(leavesAtDoor, s * (0.63 + rand() * 3.11), 0.19, -7.33, 1.38, 11)
    }
    leavesAtDoor.finish()
  }

  // Braided roots, two curling arms embracing the moon, filigrees of
  // smaller twigs. Keep the centre clear so the orb reads from the door.
  const behind = -8.17
  const wood = 0x774131
  for (let i = 0; i < 14; i++) {
    const a = (i * tau) / 14
    const r = 1.6 + rand() * 1.9
    const path = []
    for (let j = 0; j <= 10; j++) {
      const u = j / 10,
        phi = a + u * 0.88
      const radius = 0.51 + r * u * u
      path.push([
        radius * sin(phi) + 0.77 * Math.sign(sin(a + 0.05)) * (1 - u) ** 2,
        2.14 * (1 - u) ** 1.85 + 0.17,
        behind + radius * cos(phi) * 0.61,
      ])
    }
    branch(path, 0.19 + rand() * 0.2, 0.04, wood, 4, 7)
  }
  for (const s of signs) {
    for (let j = 0; j < 6; j++) {
      const path = []
      for (let i = 0; i <= 22; i++) {
        const t = i / 22,
          a = t * 2.94 - 0.32
        const curl = (j * tau) / 6 + t * 7.9
        path.push([
          s * (1.95 * cos(a - 1.42) + 0.28 * sin(curl) + 0.76 * t),
          0.98 + t * 5.37,
          behind + 0.46 * cos(curl) + 0.37 * sin(a),
        ])
      }
      branch(path, 0.36 + rand() * 0.09, 0.065, wood, 4, 7)
    }
    // Leafy sprays crown the arches.
    for (let j = 0; j < 8; j++) {
      const fronds = leaves(batch)
      const root = 1.86 + rand() * 0.38
      const h = 2.74 + rand() * 2.17
      const extent = 0.98 + 2.6 * rand()
      const reach = 2.1 + rand() * 2.79
      const twist = rand() * 3.9 - 1.13
      const path = [[s * (root - 0.58), h - 0.94, behind + 0.071]]
      for (let i = 0; i <= 7; i++) {
        const t = i / 7
        const p = [
          s * (root + extent * Math.pow(t, 0.68) + 0.17 * sin(t * 9)),
          h + t * reach,
          behind + t * twist,
        ]
        path.push(p)
        if (i < 2) continue
        const twig = [p]
        const d = rand() > 0.42 ? 1 : -1
        for (let l = 1; l < 4; l++) {
          const tip = [
            p[0] + s * d * l * 0.4,
            p[1] + 0.67 + 0.26 * l + 0.24 * rand(),
            p[2] + 0.42 * sin(j + l),
          ]
          twig.push(tip)
          rosette(fronds, ...tip, 0.43 + rand() * 0.43, 6, rand() > 0.62 ? 0xffaf63 : 0x80e0b0)
          if (l === 3 && rand() > 0.61) {
            ball(...tip, 0.052, 0.11, 0.052, 0xff9453, 5, 2.2)
            billboard(...tip, 1, 1.38, 0xff7223, 0.63)
          }
        }
        branch(twig, 0.085, 0.016, wood, 4, 5)
      }
      branch(path, 0.27, 0.036, wood, 4, 6)
      if (j % 2 === 0) vine(...path[5], 2.08 + rand() * 1.88, fronds, true)
      fronds.finish()
    }
  }

  // Young tendrils weave over the splintered ends of the older branches.
  const buds = leaves(batch)
  for (const s of signs) {
    for (let i = 0; i < 8; i++) {
      const tip = [s * (1.26 + rand() * 1.04), 6.37 + rand() * 0.67, behind + 0.54 * rand()]
      branch(
        [[s * 2.15, 5.08, behind + 0.66], [s * 2.08, 5.78, behind + 0.42], tip],
        0.108,
        0.019,
        wood,
        4,
        5,
      )
      rosette(buds, ...tip, 0.48 + rand() * 0.33, 8, rand() < 0.48 ? 0xd4c55f : 0x55bf99)
    }
    vine(s * 1.52, 6.45, behind + 0.38, 1.32, buds, true)
    for (let i = 0; i < 12; i++) {
      const a = (i / 11) * 1.08
      rosette(buds, s * 3.1 * sin(a), 0.33, behind + 3.1 * cos(a), 0.29 + rand() * 0.422, 10)
    }
  }
  buds.finish()

  // The plants are built once and reused across several growth cycles.
  flush()
  const palette = {
    moon: [0x217aa4, 0x97fffb, 0xdfffff],
    ember: [0xc12032, 0xff631e, 0xffd060],
    star: [0x542091, 0xd487ff, 0xfffff9],
  }
  const sprouts = {}
  for (const [kind, [base, color, tip]] of Object.entries(palette)) {
    const plant = new T.Group()
    sprouts[kind] = plant
    const fronds = leaves(batch)
    rosette(fronds, 0, 0, 0, 0.61, 20, 0x38d89e)
    for (let i = 0; i < 3; i++) {
      const phi = (i * tau) / 3,
        x = i === 0 ? 0 : 0.39 * sin(phi),
        z = i === 0 ? 0 : 0.39 * cos(phi)
      const height = i === 0 ? 1.19 : 0.64,
        size = i === 0 ? 1 : 0.53
      branch(
        [
          [0, 0, 0],
          [x - 0.061, height * 0.4, z + 0.08],
          [x + 0.062, height * 0.66, z],
          [x, height, z],
        ],
        0.047 * size,
        0.031 * size,
        0x208e71,
        3,
        6,
      )
      for (let k = 0; k < 6; k++) {
        fronds.blade(
          x,
          height * 0.32 + k * 0.081 * size,
          z,
          k * 2.4,
          0.51 * size,
          0.124 * size,
          0.23 * size,
          0.14 * size,
          0x1d5445,
          color,
          5,
          0.31,
        )
      }
      // Store each flower head's offset in its material index so that
      // the shader can unfurl its petals around the right stem.
      const petals = leaves(batch, 8 + i)
      for (let j = 0; j < 3; j++) {
        const count = kind === 'star' ? 6 : 8 + j
        for (let k = 0; k < count; k++) {
          const a = (k * tau) / count + 0.38 * j
          const radius = (0.48 - j * 0.123) * size
          const width = kind === 'star' ? 0.08 : kind === 'moon' ? 0.136 : 0.1
          const rise = (kind === 'ember' ? 0.36 : 0.081) + j * 0.16
          petals.blade(
            x,
            height,
            z,
            a,
            radius,
            width * size,
            rise * size,
            (kind === 'moon' ? 0.03 : -0.06) * size,
            base,
            j === 2 ? tip : color,
            6,
            kind === 'ember' ? 0.53 : 0.23,
          )
        }
      }
      petals.finish()
      ball(x, height + 0.19 * size, z, 0.133 * size, 0.203 * size, 0.133 * size, tip, 5, 3.2)
    }
    fronds.finish()
    flush(plant)
  }
  return tools.beds.map(([x, z]) => {
    const crop = new T.Group()
    crop.position.set(x, 1.02, z)
    scene.add(crop)
    const aura = new T.Sprite(
      new T.SpriteMaterial({
        map: tools.glow,
        depthWrite: false,
        transparent: true,
        blending: T.AdditiveBlending,
      }),
    )
    aura.position.set(x, 2.42, z)
    aura.scale.set(1.86, 1.91, 1)
    scene.add(aura)
    let active
    return (p, t) => {
      const kind = p?.kind
      if (active !== kind) {
        crop.clear()
        if (sprouts[kind]) crop.add(sprouts[kind].clone())
        active = kind
      }
      aura.visible = !!p?.ready
      if (!p) return
      const size = 0.21 + 0.79 * p.growth
      crop.scale.setScalar(size)
      if (p.ready) {
        aura.material.color.set(palette[kind][1])
        aura.material.opacity = 0.44 + 0.12 * sin(2.36 * t)
      }
    }
  })
}
