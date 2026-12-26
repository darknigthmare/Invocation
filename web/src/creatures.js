import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const { PI, sin, cos } = Math
const sides = [-1, 1]
const palettes = {
  ash: [0x6d6c78, 0x332e37, 0xff5926],
  obsidian: [0x484257, 0x201e29, 0xff301d],
  verdigris: [0x386364, 0x1c3038, 0x5effda],
  ember: [0x913f38, 0x391c28, 0xff4510],
  violet: [0x66527d, 0x291e3a, 0xf489ff],
  ivory: [0xbba68c, 0x564744, 0xff431b],
}

function randomSequence(seed) {
  let n = 1
  for (const c of String(seed)) n = Math.imul(31, n) + c.charCodeAt(0)
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0
    return n / 4294967296
  }
}

// A panel specified in two parametric coordinates. Used for the wing membranes
// as well as fluted drapery, so the folds remain continuous in profile.
function panel(width, height, point) {
  const pos = [],
    uv = [],
    indices = []
  for (let j = 0; j <= height; j++) {
    for (let i = 0; i <= width; i++) {
      const u = i / width,
        v = j / height
      pos.push(...point(u, v))
      uv.push(u, v)
      const a = i + j * (width + 1),
        b = a + width + 1
      if (i < width && j < height) indices.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

function falloff() {
  const bytes = new Uint8Array(64 * 64 * 4)
  for (let i = 0; i < bytes.length; i += 4) {
    const r = Math.hypot(((i / 4) % 64) - 31.5, (i >> 8) - 31.5) / 32
    bytes.set([255, 255, 255, 255 * Math.max(0, 1 - r) ** 2.4], i)
  }
  const map = new T.DataTexture(bytes, 64, 64)
  map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

/** Independent, deterministic portrait/scene rig. Local +Z is the gaze axis. */
export function createCreature(rig, seed = 0, anatomy = {}) {
  const random = randomSequence(seed)
  const spectral = rig === 'floating',
    avian = rig === 'flying'
  const palette =
    palettes[anatomy.palette] ??
    (spectral
      ? palettes.verdigris
      : [palettes.ember, palettes.ash, palettes.obsidian, palettes.violet][Math.floor(random() * 4)])
  const [hide, plate, flare] = palette
  const fire = spectral ? 0x5affea : flare
  const bone = 0xdec89e,
    brass = 0xc98e4c,
    black = 0x100b13
  const metallic = anatomy.surface === 'metal' || rig === 'articulated_object'
  const grain = new Uint8Array(128 * 128)
  for (let i = 0; i < grain.length; i++) grain[i] = random() * 255
  const bump = new T.DataTexture(grain, 128, 128, T.RedFormat)
  bump.wrapS = bump.wrapT = T.RepeatWrapping
  bump.magFilter = T.LinearFilter
  bump.minFilter = T.LinearMipMapLinearFilter
  bump.generateMipmaps = true
  bump.needsUpdate = true
  const surface = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: metallic ? 0.32 : 0.57,
    metalness: metallic ? 0.55 : 0.13,
    bumpMap: bump,
    bumpScale: anatomy.surface === 'smooth' ? 0.0004 : 0.0017,
  })
  // Preserve the silhouette against dark walls even away from the braziers.
  surface.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 st = vBumpMapUv;
      float grain = texture2D(bumpMap,st).r * .34 + texture2D(bumpMap,st * .36).r * .43
        + texture2D(bumpMap,st * .11).r * .23;
      float veins = (1.0-smoothstep(.26,.39,grain)) * .23;
      diffuseColor.rgb *= (.36 + grain * .85 - veins);
    `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
      float edge = pow(1.0 - clamp(dot(normalize(vViewPosition), normal), 0.0, 1.0), 3.0);
      outgoingLight += diffuseColor.rgb * 0.25 + vec3(0.13,0.20,0.29) * edge;
      #include <opaque_fragment>
    `,
      )
  }
  const lit = new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false, side: T.DoubleSide })
  const gradient = falloff()
  const aura = new T.SpriteMaterial({
    map: gradient,
    color: fire,
    blending: T.AdditiveBlending,
    depthWrite: false,
    transparent: true,
    toneMapped: false,
  })
  const shadow = new T.Mesh(
    new T.PlaneGeometry(3, 2.3),
    new T.MeshBasicMaterial({
      map: gradient,
      color: 0x000000,
      depthWrite: false,
      transparent: true,
    }),
  )
  shadow.rotation.x = -PI / 2
  shadow.position.y = 0.012
  const group = new T.Group()
  group.name = 'Creature:' + rig
  group.add(shadow)
  const moves = []
  function joint(parent, x = 0, y = 0, z = 0) {
    const g = new T.Group()
    g.position.set(x, y, z)
    parent.add(g)
    return g
  }
  const body = joint(group)
  const batches = new Map()
  function bake(parent, geo, color, glow = false) {
    const rgb = new T.Color(color)
    const p = geo.attributes.position,
      values = []
    for (let i = 0; i < p.count; i++) {
      const variation = glow ? 1 : 0.86 + random() * 0.28
      values.push(rgb.r * variation, rgb.g * variation, rgb.b * variation)
    }
    geo.setAttribute('color', new T.Float32BufferAttribute(values, 3))
    if (!batches.has(parent)) batches.set(parent, [[], []])
    batches.get(parent)[Number(glow)].push(geo)
  }
  function orb(parent, color, x, y, z, w, h = w, d = w, tilt = 0, glow = false) {
    const geo = new T.SphereGeometry(1, 14, 10)
    geo.scale(w, h, d).rotateZ(tilt).translate(x, y, z)
    bake(parent, geo, color, glow)
  }
  function glint(parent, x, y, z, size) {
    const sprite = new T.Sprite(aura)
    sprite.position.set(x, y, z)
    sprite.scale.setScalar(size)
    parent.add(sprite)
  }
  function ring(parent, color, x, y, z, radius, thickness, tilt = 0, glow = false) {
    const geo = new T.TorusGeometry(radius, thickness, 6, 48)
    geo.rotateX(tilt).translate(x, y, z)
    bake(parent, geo, color, glow)
  }
  // Sweep a tapered profile along an anatomical centerline. Rings at the
  // bases of the horns taper off towards the tips.
  function sweep(parent, color, points, radii, ridged = false, glow = false) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)))
    const steps = ridged ? 42 : points.length * (points.length <= 3 ? 3 : 6)
    const sides = ridged || radii[0] > 0.1 ? 12 : 7
    const geo = new T.TubeGeometry(path, steps, 1, sides, false)
    const pos = geo.attributes.position,
      normal = geo.attributes.normal
    for (let i = 0; i <= steps; i++) {
      const t = i / steps,
        f = t * (radii.length - 1),
        k = Math.min(Math.floor(f), radii.length - 2)
      const r = T.MathUtils.lerp(radii[k], radii[k + 1], f - k)
      const radius = r * (ridged ? 1 + 0.11 * sin(24 * PI * t) : 1)
      const p = path.getPointAt(t)
      for (let j = 0; j <= sides; j++) {
        const a = i * (sides + 1) + j
        pos.setXYZ(
          a,
          p.x + radius * normal.getX(a),
          p.y + radius * normal.getY(a),
          p.z + radius * normal.getZ(a),
        )
      }
    }
    geo.computeVertexNormals()
    bake(parent, geo, color, glow)
    return path
  }
  const spine = (g, c, base, mid, end, size) => sweep(g, c, [base, mid, end], [size, size * 0.5, 0])
  function eye(g, x, y, z, size, tilt) {
    orb(g, black, x, y, z - 0.006, size * 1.35, size * 0.67, size * 0.59, tilt)
    orb(g, fire, x, y, z + 0.012, size, size * 0.37, size * 0.44, tilt, true)
    orb(g, 0xffefce, x, y, z + 0.018 + size * 0.28, size * 0.49, size * 0.18, size * 0.18, tilt, true)
    glint(g, x, y, z + 0.022 + size * 0.45, size * 5.7)
  }
  function face(g, canine = false) {
    const count = anatomy.eyes ?? 2
    const masked = anatomy.head === 'masked' || anatomy.head === 'mask'
    orb(g, plate, 0, 0, 0, 0.165, 0.183, 0.175)
    orb(g, black, 0, -0.076, 0.109, 0.114, 0.105, 0.083)
    const horn = 0.95 + random() * 0.19
    for (const s of sides) {
      // Broad brow and cheek plate, with an inset between them for the eye.
      orb(g, hide, s * 0.071, 0.039, 0.137, 0.111, 0.049, 0.066, s * 0.4)
      if (masked) {
        sweep(
          g,
          brass,
          [
            [s * 0.02, 0.042, 0.193],
            [s * 0.105, 0.086, 0.181],
            [s * 0.191, 0.106, 0.133],
            [s * 0.216, 0.129, 0.11],
          ],
          [0.009, 0.014, 0.009, 0],
        )
        sweep(
          g,
          brass,
          [
            [s * 0.044, -0.074, 0.167],
            [s * 0.119, -0.039, 0.176],
            [s * 0.15, -0.013, 0.16],
          ],
          [0.004, 0.01, 0],
        )
      }
      sweep(
        g,
        hide,
        [
          [s * 0.15, 0, 0.067],
          [s * 0.121, -0.057, 0.128],
          [s * 0.07, -0.126, 0.165],
          [s * 0.054, -0.193, 0.155],
        ],
        [0.044, 0.039, 0.028, 0],
      )
      spine(g, plate, [s * 0.117, 0.04, 0], [s * 0.238, 0.106, -0.031], [s * 0.285, 0.195, -0.143], 0.058)
      if (canine) {
        spine(g, hide, [s * 0.1, 0.092, 0.008], [s * 0.16, 0.192, -0.027], [s * 0.175, 0.29, -0.06], 0.069)
        for (let i = 0; i < 6; i++) {
          const y = 0.095 - i * 0.053
          spine(
            g,
            i % 2 ? hide : plate,
            [s * 0.11, y, 0],
            [s * 0.185, y - 0.04, -0.045],
            [s * (0.22 + random() * 0.071), y - 0.113, -0.085],
            0.059,
          )
        }
      } else if (anatomy.head !== 'smooth') {
        sweep(
          g,
          plate,
          [
            [s * 0.093, 0.112, -0.01],
            [s * 0.22, 0.204, -0.061],
            [s * 0.235, 0.373 * horn, -0.097],
            [s * 0.161, 0.47 * horn, -0.024],
            [s * 0.165, 0.545 * horn, 0.062],
          ],
          [0.069, 0.056, 0.037, 0.021, 0],
          true,
        )
        spine(g, hide, [s * 0.06, 0.105, 0.069], [s * 0.117, 0.22, 0.053], [s * 0.098, 0.34, -0.029], 0.04)
        ring(g, brass, s * 0.217, 0.21, -0.061, 0.057, 0.009, PI / 2)
      }
      const pairs = canine ? 1 : Math.floor(count / 2)
      for (let i = 0; i < pairs; i++)
        eye(g, s * (0.068 + i * 0.019), -0.004 + i * 0.047, 0.18 - i * 0.006, i ? 0.027 : 0.048, s * 0.35)
      for (let i = 0; i < 4; i++) {
        const x = s * (0.017 + i * 0.021),
          z = canine ? 0.342 - i * 0.033 : 0.192 - i * 0.007
        spine(
          g,
          bone,
          [x, -0.096, z],
          [x, -0.119, z + 0.007],
          [x * 0.86, -0.139 - (i === 2 ? 0.043 : 0), z],
          0.012,
        )
      }
    }
    if (canine) {
      orb(g, hide, 0, -0.045, 0.21, 0.103, 0.071, 0.151)
      if (anatomy.head === 'reptilian') {
        for (let i = 0; i < 3; i++) {
          const y = 0.065 + i * 0.042
          spine(
            g,
            plate,
            [0, y, 0.137 - i * 0.037],
            [0, y + 0.045, 0.129 - i * 0.037],
            [0, y + 0.073, 0.081 - i * 0.037],
            0.031,
          )
        }
      }
      orb(g, black, 0, -0.053, 0.34, 0.068, 0.045, 0.041)
      orb(g, plate, 0, -0.152, 0.189, 0.086, 0.041, 0.14)
      orb(g, fire, 0, -0.126, 0.235, 0.072, 0.022, 0.08, 0, true)
    } else {
      if (avian) {
        spine(g, brass, [0, 0.026, 0.172], [0, -0.047, 0.286], [0, -0.168, 0.257], 0.086)
      } else {
        spine(g, masked ? brass : hide, [0, 0.101, 0.132], [0, 0, 0.175], [0, -0.089, 0.211], 0.048)
      }
      spine(g, hide, [0, -0.132, 0.136], [0, -0.189, 0.127], [0, -0.237, 0.164], 0.055)
      orb(g, fire, 0, 0.108, 0.171, 0.011, 0.036, 0.009, 0, true)
    }
  }
  function gaze(g, bias = 0) {
    const phase = random() * 6
    moves.push((t, breath, mood) => {
      g.rotation.y = bias + 0.21 * sin(t * 1.04 + phase) + 0.061 * sin(t * 2.7 + phase)
      g.rotation.x = 0.085 + breath * 0.075 - mood * 0.18
      g.rotation.z = 0.065 * sin(1.32 * t + phase)
    })
  }
  function wings(chest, offset, scale) {
    for (const s of sides) {
      const g = joint(chest, s * 0.15, offset, -0.16)
      g.scale.set(s * scale, scale, scale)
      const knuckle = [0.89, 0.66, -0.13]
      const tips = [
        [0.01, -0.36, 0],
        [0.44, -0.84, -0.19],
        [0.94, -0.97, -0.36],
        [1.35, -0.67, -0.38],
        [1.64, -0.25, -0.28],
      ]
      const arc = (p, t) => [
        T.MathUtils.lerp(knuckle[0], p[0], t) + 0.13 * sin(PI * t),
        T.MathUtils.lerp(knuckle[1], p[1], t) + 0.16 * sin(PI * t),
        T.MathUtils.lerp(knuckle[2], p[2], t) - 0.17 * sin(PI * t),
      ]
      for (let i = 1; i < tips.length; i++) {
        const before = tips[i - 1],
          after = tips[i]
        bake(
          g,
          panel(18, 12, (u, v) => {
            const bow = sin(u * PI),
              a = arc(before, v),
              b = arc(after, v)
            return [
              a[0] + u * (b[0] - a[0]),
              a[1] + u * (b[1] - a[1]) + 0.25 * bow * v ** 3,
              a[2] + u * (b[2] - a[2]) - bow * 0.098 * v + 0.015 * sin(u * PI * 6) * v,
            ]
          }),
          avian ? hide : 0x702236,
        )
        if (avian) {
          for (let j = 0; j < 6; j++) {
            const u = j / 6
            const stop = before.map((v, k) => v + u * (after[k] - v))
            const a = arc(stop, 0.571),
              b = arc(stop, 0.884),
              c = arc(stop, 1)
            spine(g, j % 2 ? plate : hide, a, b, [c[0] + 0.071, c[1] - 0.153, c[2]], 0.064)
            spine(g, brass, [a[0], a[1], a[2] + 0.057], [b[0], b[1], b[2] + 0.022], c, 0.008)
          }
        }
        const points = [0, 0.25, 0.5, 0.75, 1].map((t) => arc(after, t))
        sweep(g, plate, points, [0.055, 0.04, 0.031, 0.019, 0.004])
        const tip = points[4]
        spine(
          g,
          bone,
          tip,
          [tip[0], tip[1] - 0.053, tip[2]],
          [tip[0] - 0.031, tip[1] - 0.116, tip[2] + 0.03],
          0.017,
        )
        for (let j = 1; j <= 3; j++) {
          const v = 0.17 + j * 0.16,
            a = arc(after, v),
            b = arc(before, v + 0.26)
          spine(g, hide, a, [a[0] - 0.05, a[1] - 0.089, a[2] - 0.047], [(a[0] + b[0]) / 2, b[1], b[2]], 0.012)
        }
      }
      sweep(
        g,
        plate,
        [[0, 0, 0], [0.44, 0.095, -0.07], knuckle, [1.25, 0.67, -0.167], [1.52, 0.602, -0.185]],
        [0.103, 0.081, 0.066, 0.028, 0],
      )
      spine(g, bone, knuckle, [0.91, 0.774, -0.11], [0.87, 0.873, -0.043], 0.049)
      for (let i = 0; i < 4; i++) {
        const x = 0.48 + i * 0.093,
          y = 0.132 + i * 0.122
        spine(g, hide, [x, y, -0.09], [x - 0.025, y + 0.136, -0.12], [x - 0.086, y + 0.2, -0.132], 0.041)
      }
      moves.push((t, b) => {
        g.rotation.y = s * (0.54 + b * (avian ? 0.4 : 0.111))
        g.rotation.z = s * (avian ? 0.27 * sin(t * 3) : 0.064 * b)
      })
    }
  }
  function arm(chest, s, y, scale = 1) {
    const g = joint(chest, s * 0.29, y, 0)
    g.scale.set(s * scale, scale, scale)
    orb(g, hide, 0.043, -0.025, 0, 0.155, 0.16, 0.147)
    sweep(
      g,
      hide,
      [
        [0, 0, 0],
        [0.118, -0.134, 0.026],
        [0.212, -0.343, -0.05],
        [0.279, -0.503, 0.127],
        [0.321, -0.682, 0.173],
      ],
      [0.122, 0.116, 0.069, 0.105, 0.044],
    )
    orb(g, plate, 0.213, -0.343, -0.05, 0.081, 0.099, 0.098)
    sweep(
      g,
      plate,
      [
        [0.214, -0.348, -0.067],
        [0.314, -0.477, 0.106],
        [0.329, -0.646, 0.174],
      ],
      [0.083, 0.087, 0.039],
    )
    ring(g, brass, 0.319, -0.644, 0.164, 0.063, 0.013, 1.05)
    for (let i = 0; i < 3; i++) {
      const x = 0.02 + i * 0.057
      spine(
        g,
        plate,
        [x, 0.04, 0],
        [x * 1.35, 0.182 - i * 0.039, -0.042],
        [x * 2.35, 0.28 - i * 0.069, -0.066],
        0.061,
      )
      spine(
        g,
        plate,
        [0.282, -0.41 - i * 0.066, 0.048 + i * 0.05],
        [0.398, -0.367 - i * 0.086, 0.028 + i * 0.044],
        [0.48, -0.29 - i * 0.1, 0.02 + i * 0.049],
        0.038,
      )
    }
    orb(g, hide, 0.318, -0.733, 0.194, 0.069, 0.093, 0.079)
    for (let i = 0; i < 4; i++) {
      const x = 0.271 + i * 0.029,
        z = 0.174 + i * 0.023,
        y = -0.873 + Math.abs(1 - i) * 0.012
      sweep(
        g,
        hide,
        [
          [x, -0.747, z],
          [x + 0.009, -0.797, z + 0.021],
          [x - 0.03, y, z + 0.064],
        ],
        [0.023, 0.019, 0.013],
      )
      spine(
        g,
        bone,
        [x - 0.03, y, z + 0.063],
        [x - 0.066, y - 0.031, z + 0.072],
        [x - 0.093, y - 0.032, z + 0.055],
        0.014,
      )
    }
    spine(g, plate, [0.27, -0.711, 0.215], [0.203, -0.775, 0.24], [0.195, -0.827, 0.281], 0.032)
    moves.push((t, b, m) => {
      g.rotation.z = 0.045 * b + 0.1 * m + (spectral ? 0.21 : 0)
      g.rotation.x = 0.095 * sin(t * 1.57 + s) - 0.24 * m - (spectral ? 0.37 : 0)
    })
  }
  function foot(g, x, z, back) {
    const s = Math.sign(x),
      toe = z + (back ? 0.062 : 0.16)
    const knee = [x * 1.15, 0.632, z + (back ? 0.114 : 0.206)]
    const ankle = [x * 1.28, 0.294, z - (back ? 0.229 : 0.077)]
    orb(g, hide, x, 0.942, z, 0.138, 0.152, 0.147)
    sweep(
      g,
      hide,
      [[x, 0.995, z], knee, ankle, [x * 1.32, 0.109, toe - 0.021]],
      [0.128, 0.154, 0.106, 0.088, 0.071, 0.071],
    )
    for (let i = 0; i < 3; i++) {
      const px = x * 1.1 + s * 0.029 * i,
        py = 1.047 - 0.072 * i
      spine(
        g,
        plate,
        [px, py, 0.012 + z],
        [px + s * 0.086, py - 0.05, 0.057 + z],
        [px + s * 0.123, py - 0.182, z + 0.136],
        0.075,
      )
    }
    orb(g, plate, knee[0], knee[1], knee[2] + 0.072, 0.111, 0.139, 0.108)
    spine(
      g,
      plate,
      knee,
      [knee[0] + s * 0.035, 0.721, knee[2] + 0.07],
      [knee[0] + s * 0.052, 0.824, knee[2] + 0.222],
      0.073,
    )
    spine(g, plate, ankle, [x * 1.28, 0.362, ankle[2] - 0.082], [x * 1.27, 0.438, ankle[2] - 0.128], 0.053)
    orb(g, plate, x * 1.32, 0.098, toe, 0.116, 0.095, 0.134)
    for (let i = -1; i <= 1; i++) {
      const px = x * 1.32 + i * 0.063
      orb(g, hide, px, 0.071, toe + 0.081, 0.047, 0.061, 0.084)
      spine(
        g,
        bone,
        [px, 0.074, toe + 0.139],
        [px, 0.056, toe + 0.188],
        [px + i * 0.015, 0.005, toe + 0.232],
        0.03,
      )
    }
  }
  function tail(z) {
    if (anatomy.tail === 'none') return
    const g = joint(body, 0, 0.96, z)
    const curve = sweep(
      g,
      plate,
      [
        [0, 0, 0],
        [0.153, -0.317, -0.474],
        [0.568, -0.706, -0.589],
        [1.006, -0.692, -0.247],
        [1.169, -0.38, 0.149],
        [1.063, -0.143, 0.316],
      ],
      [0.098, 0.079, 0.059, 0.041, 0.023, 0.009],
    )
    if (anatomy.tail === 'spined') {
      for (let i = 0; i < 5; i++) {
        const { x, y, z } = curve.getPoint(0.61 + i * 0.057)
        spine(g, plate, [x, y, z], [x + 0.053, y - 0.012, z], [x + 0.104, y + 0.009, z + 0.031], 0.031)
      }
    }
    spine(g, hide, [1.117, -0.201, 0.278], [1.075, -0.142, 0.308], [0.983, 0.043, 0.461], 0.065)
    moves.push((t) => {
      g.rotation.y = 0.32 * sin(t * 1.3)
    })
  }
  function imp() {
    for (const s of sides) foot(body, s * 0.194, 0, false)
    tail(-0.093)
    const chest = joint(body, 0, 1.01, 0)
    orb(chest, plate, 0, 0, 0, 0.249, 0.19, 0.182)
    ring(chest, brass, 0, 0.023, 0, 0.215, 0.014, PI / 2)
    for (let i = -3; i <= 3; i++) {
      const x = 0.055 * i
      spine(
        chest,
        plate,
        [x, 0.04, 0.173],
        [x * 1.1, -0.102, 0.202],
        [x * 1.3, -0.252 + 0.04 * Math.abs(i), 0.247],
        0.044,
      )
    }
    sweep(
      chest,
      hide,
      [
        [0, 0, 0],
        [0, 0.218, -0.044],
        [0, 0.478, -0.027],
        [0, 0.628, 0.04],
        [0, 0.734, 0.11],
      ],
      [0.18, 0.17, 0.265, 0.194, 0.106],
    )
    for (const s of sides) {
      orb(chest, hide, s * 0.152, 0.533, 0.121, 0.19, 0.103, 0.126, s * 0.199)
      sweep(
        chest,
        plate,
        [
          [0, 0.54, 0.225],
          [s * 0.18, 0.59, 0.22],
          [s * 0.359, 0.652, 0.083],
          [s * 0.437, 0.59, 0.003],
        ],
        [0.018, 0.034, 0.057, 0],
      )
      sweep(
        chest,
        brass,
        [
          [0, 0.533, 0.251],
          [s * 0.17, 0.59, 0.241],
          [s * 0.359, 0.652, 0.138],
        ],
        [0.005, 0.009, 0],
      )
      for (let i = 0; i < 4; i++) {
        const y = 0.4 - i * 0.074
        sweep(
          chest,
          plate,
          [
            [s * (0.226 - i * 0.018), y, -0.056],
            [s * (0.185 - i * 0.02), y - 0.012, 0.116],
            [s * 0.036, y - 0.043, 0.189],
          ],
          [0.046, 0.045, 0.009],
        )
        orb(chest, hide, s * 0.054, y - 0.031, 0.133, 0.066, 0.049, 0.043)
      }
      if (anatomy.arms !== 0) arm(chest, s, 0.563)
      if (anatomy.arms === 4) arm(chest, s, 0.296, 0.73)
    }
    wings(chest, 0.536, 1)
    if (avian && anatomy.wings === 4) wings(chest, 0.236, 0.74)
    orb(chest, brass, 0, 0.524, 0.245, 0.052, 0.09, 0.019)
    orb(chest, fire, 0, 0.524, 0.262, 0.025, 0.069, 0.013, 0, true)
    glint(chest, 0, 0.524, 0.284, 0.31)
    const head = joint(chest, 0, 0.788, 0.139)
    face(head)
    gaze(head)
    moves.push((t, b, m) => {
      chest.rotation.x = b * 0.027 + 0.06
      chest.rotation.y = sin(0.96 * t) * 0.103
      chest.scale.y = 1 + 0.028 * b + 0.047 * m
    })
  }
  function cerberus() {
    tail(-0.581)
    const trunk = joint(body, 0, 1.074, 0)
    sweep(
      trunk,
      plate,
      [
        [0, 0, -0.872],
        [0, -0.025, -0.579],
        [0, 0.026, -0.197],
        [0, 0.087, 0.321],
        [0, 0.12, 0.659],
      ],
      [0.015, 0.315, 0.285, 0.443, 0.238],
    )
    for (const s of sides) {
      foot(body, s * 0.27, -0.556, true)
      foot(body, s * 0.34, 0.464, false)
      orb(trunk, hide, s * 0.24, -0.05, 0.389, 0.215, 0.351, 0.306, s * 0.24)
      orb(trunk, hide, s * 0.191, -0.052, -0.536, 0.186, 0.274, 0.267, -s * 0.2)
      for (let i = 0; i < 6; i++) {
        const z = 0.45 - i * 0.17
        spine(
          trunk,
          plate,
          [s * 0.066, 0.26, z],
          [s * 0.16, 0.445, z - 0.109],
          [s * 0.179, 0.541, z - 0.194],
          0.084,
        )
      }
    }
    for (const i of [-1, 0, 1]) {
      const x = 0.53 * i,
        y = i ? 0.351 : 0.591,
        z = i ? 0.719 : 0.916
      sweep(
        trunk,
        hide,
        [
          [0, 0, 0.287],
          [x * 0.69, y * 0.613, z * 0.71],
          [x, y, z],
        ],
        [0.295, 0.247, 0.165],
      )
      const head = joint(trunk, x, y, z)
      head.scale.setScalar(i ? 1.24 : 1.44)
      face(head, true)
      gaze(head, i * 0.513)
      ring(head, brass, 0, -0.08, -0.103, 0.18, 0.018, 0.517)
    }
    moves.push((t, b) => {
      trunk.position.y = 1.074 + b * 0.024
    })
  }
  function wraith() {
    const cowl = joint(body, 0, 1.797, 0.08)
    gaze(cowl)
    orb(cowl, black, 0, 0, 0.039, 0.219, 0.248, 0.17)
    for (const s of sides) {
      sweep(
        cowl,
        plate,
        [
          [0, 0.292, 0.077],
          [s * 0.216, 0.165, 0.135],
          [s * 0.232, -0.062, 0.129],
          [s * 0.157, -0.31, 0.102],
        ],
        [0.065, 0.083, 0.05, 0.021],
      )
      sweep(
        cowl,
        brass,
        [
          [0, 0.326, 0.126],
          [s * 0.207, 0.17, 0.22],
          [s * 0.224, -0.025, 0.184],
          [s * 0.164, -0.34, 0.12],
        ],
        [0.016, 0.013, 0.008, 0],
      )
      for (let i = 0; i < Math.floor((anatomy.eyes ?? 2) / 2); i++) {
        orb(cowl, fire, s * 0.067, -0.007 + i * 0.032, 0.205, 0.037, 0.008, 0.013, s * 0.21, true)
        glint(cowl, s * 0.067, -0.007 + i * 0.032, 0.237, 0.29)
      }
      if (anatomy.arms !== 0) arm(body, s, 1.502, 1)
    }
    if (anatomy.eyes === 1) eye(cowl, 0, 0.023, 0.218, 0.073, 0)
    if (anatomy.eyes === 0) {
      // A sealed faceplate bears a vertical sigil instead of eyes.
      ring(cowl, brass, 0, 0.02, 0.217, 0.066, 0.005)
      spine(cowl, fire, [0, 0.131, 0.218], [0, 0.01, 0.222], [0, -0.091, 0.218], 0.009)
      glint(cowl, 0, 0, 0.241, 0.287)
    }
    orb(cowl, plate, 0, 0.044, -0.058, 0.257, 0.276, 0.238)
    orb(body, plate, 0, 1.56, 0, 0.42, 0.154, 0.391)
    const halo = joint(body, 0, 1.87, -0.261)
    ring(halo, brass, 0, 0, 0, 0.5, 0.014)
    ring(halo, fire, 0, 0, 0, 0.471, 0.004, 0, true)
    for (let i = 0; i < 24; i++) {
      const angle = (i * PI) / 12,
        x = sin(angle),
        y = cos(angle),
        r = i % 2 ? 0.565 : 0.655
      spine(halo, brass, [x * 0.48, y * 0.48, 0], [x * 0.523, y * 0.523, 0.012], [x * r, y * r, 0], 0.017)
    }
    moves.push((t) => {
      halo.rotation.z = t * 0.17
    })
    for (let layer = 0; layer < 2; layer++) {
      bake(
        body,
        panel(144, 20, (u, v) => {
          const a = u * 2 * PI + (1 - v) * 0.757
          const hem = 0.16 * sin(9 * a) + 0.093 * sin(21 * a) + 0.059 * sin(37 * a)
          const r =
            0.186 +
            0.203 * v ** 4 +
            (1 - v) ** 3 * 0.324 +
            0.051 * cos(13 * a) +
            0.008 * sin(41 * a) +
            0.034 * layer
          return [
            r * sin(a),
            0.434 + 0.388 * layer + v * (1.243 - 0.388 * layer) + hem * (1 - v) ** 3,
            r * cos(a) - 0.38 * (1 - v) ** 2,
          ]
        }),
        layer ? plate : hide,
      )
    }
    for (let i = 0; i < 5; i++) {
      ring(body, brass, 0, 1.477 - i * 0.055, 0, 0.465 - i * 0.028, 0.009, 1.29)
    }
    orb(body, fire, 0, 1.29, 0.34, 0.031, 0.083, 0.039, 0, true)
    glint(body, 0, 1.29, 0.415, 0.48)
  }
  function spider() {
    orb(body, plate, 0, 1.179, -0.48, 0.616, 0.64, 0.768)
    orb(body, hide, 0, 0.944, 0.1, 0.414, 0.433, 0.562)
    for (let i = 0; i < 6; i++) {
      const z = -0.16 - i * 0.103
      for (const s of sides) {
        spine(body, hide, [0, 1.567, z], [s * 0.264, 1.71, z - 0.064], [s * 0.479, 1.838, z - 0.116], 0.091)
      }
    }
    for (const s of sides) {
      for (let i = 0; i < 4; i++) {
        const z = 0.464 - i * 0.316,
          x = s * (1.588 - 0.19 * Math.abs(i - 1.5))
        const foot = [x, 0.013, z * 2.78],
          knee = [x * 0.732, 1.985 - i * 0.121, z * 1.68]
        const limb = sweep(
          body,
          plate,
          [[s * 0.21, 0.92, z], [x * 0.566, 1.346, z * 1.356], knee, [x * 0.928, 0.892, z * 2.457], foot],
          [0.125, 0.075, 0.103, 0.059, 0],
        )
        orb(body, hide, ...knee, 0.121)
        for (let j = 0; j < 3; j++) {
          const p = limb.getPoint(0.563 + j * 0.044).toArray()
          spine(
            body,
            hide,
            p,
            [p[0] + s * 0.101, p[1] + 0.067, p[2]],
            [p[0] + s * 0.201, p[1] + 0.131, p[2]],
            0.048,
          )
        }
        spine(
          body,
          bone,
          knee,
          [knee[0] + s * 0.077, knee[1] + 0.085, knee[2]],
          [knee[0] + s * 0.15, knee[1] + 0.164, knee[2]],
          0.052,
        )
        if (i * 2 < (anatomy.eyes ?? 8))
          eye(body, s * (0.064 + 0.079 * i), 0.998 + i * 0.056, 0.646 - i * 0.052, 0.049, 0.29 * s)
      }
      sweep(
        body,
        bone,
        [
          [s * 0.19, 0.872, 0.451],
          [s * 0.23, 0.66, 0.687],
          [s * 0.097, 0.503, 0.624],
        ],
        [0.099, 0.066, 0],
      )
    }
    if (anatomy.arms === 2) {
      for (const s of sides) arm(body, s, 1.103, 0.664)
    }
    if (anatomy.tail === 'stinger') {
      sweep(
        body,
        hide,
        [
          [0, 1.3, -0.74],
          [0, 2.1, -0.971],
          [0, 2.382, -0.42],
          [0, 2.053, 0.091],
        ],
        [0.132, 0.091, 0.11, 0],
        true,
      )
    }
    moves.push((t, b) => {
      body.scale.y = size * (1 + 0.016 * b)
    })
  }
  function serpent() {
    const coils = [],
      radii = []
    for (let i = 0; i <= 32; i++) {
      const a = i / 32,
        x = 1.41 - a * 0.995
      coils.push([x * sin(a * 12.566), 0.178 + 0.427 * a, x * cos(a * 12.566)])
      radii.push(Math.min(0.181, a + 0.008))
    }
    coils.push([-0.331, 0.89, 0.217], [0.214, 1.391, -0.144], [0, 1.722, 0.186])
    radii.push(0.166, 0.184, 0.131)
    sweep(body, hide, coils, radii)
    const hood = joint(body, 0, 1.722, 0.186)
    gaze(hood)
    hood.scale.setScalar(1.295)
    for (const s of sides) {
      orb(hood, plate, s * 0.204, -0.134, -0.101, 0.206, 0.373, 0.105, -s * 0.544)
      for (let i = 0; i < 5; i++)
        spine(
          hood,
          brass,
          [0, -0.214, 0],
          [s * 0.152, -0.177 + i * 0.048, 0.013],
          [s * 0.335, -0.122 + i * 0.073, 0.01],
          0.014,
        )
    }
    face(hood)
    if (anatomy.arms === 2) {
      for (const s of sides) arm(hood, s, -0.221, 0.524)
    }
  }
  function abyss() {
    const mechanical = rig === 'articulated_object'
    const legs = anatomy.legs ?? 4
    orb(body, plate, 0, 1.263, 0, 0.524, 0.592, 0.524)
    orb(body, fire, 0, 1.28, 0.444, 0.229, 0.229, 0.139, 0, true)
    orb(body, black, 0, 1.28, 0.569, 0.041, 0.181, 0.036, 0, true)
    glint(body, 0, 1.28, 0.612, 0.936)
    for (let i = 0; i < 12; i++) {
      const a = (i * PI) / 6
      const limb = joint(body)
      limb.rotation.y = a
      if (mechanical) {
        spine(limb, brass, [0.371, 1.639, 0], [0.548, 1.873, 0], [0.725, 2.191, 0], 0.077)
        if (legs && i % (12 / legs) === 1)
          sweep(
            limb,
            brass,
            [
              [0.411, 1, 0],
              [0.773, 0.796, 0],
              [0.526, 0.347, 0],
              [0.725, 0.038, 0],
            ],
            [0.087, 0.049, 0.08, 0],
          )
      } else {
        const len = random() * 0.271
        sweep(
          limb,
          hide,
          [
            [0.324, 1.233, 0],
            [0.632, 0.813, 0.073],
            [0.799, 0.34, -0.143],
            [1.255, 0.606, 0.037],
            [1.209, 1.014 + len, 0.097],
            [0.98, 1.212 + len, 0.165],
          ],
          [0.148, 0.111, 0.084, 0.063, 0.034, 0],
        )
        moves.push((t, b) => {
          limb.rotation.y = a + 0.117 * sin(t + a)
          limb.scale.y = 1 + 0.105 * b * sin(a)
        })
      }
    }
    if (mechanical) {
      for (let i = 0; i < 3; i++) {
        const gyre = joint(body, 0, 1.259, 0)
        ring(gyre, brass, 0, 0, 0, 0.68 + i * 0.126, 0.023, PI * 0.401 + i * 0.215)
        moves.push((t) => {
          gyre.rotation.z = 0.313 * sin(t + i * 1.52)
        })
      }
    } else {
      for (let i = 0; i < 21; i++) {
        const a = (i * PI) / 10.5,
          h = 1.313 + random() * 0.229
        orb(body, hide, 0.412 * sin(a), h, 0.412 * cos(a), 0.128, 0.175, 0.105)
      }
    }
  }

  const build = {
    biped: imp,
    flying: imp,
    quadruped: cerberus,
    floating: wraith,
    serpentine: serpent,
    arachnid: spider,
    amorphous: abyss,
    articulated_object: abyss,
  }
  build[rig]()
  // Only articulated joints need separate draws, irrespective of how many
  // teeth, fingers, spines or other surface details were generated.
  for (const [parent, parts] of batches) {
    for (const [i, geometries] of parts.entries()) {
      if (!geometries.length) continue
      const mesh = new T.Mesh(mergeGeometries(geometries), i ? lit : surface)
      parent.add(mesh)
    }
  }
  batches.clear()
  if (rig === 'serpentine' || rig === 'articulated_object' || rig === 'amorphous' || rig === 'arachnid') {
    moves.push((t) => {
      body.rotation.y = 0.17 * sin(t * 0.97)
    })
  }
  const phase = random() * PI * 2
  const size = T.MathUtils.clamp((anatomy.scale_percent ?? 100) / 100, 0.75, 1.5)
  body.scale.setScalar(size)
  let mood = 0
  function update(t, dt, behavior = 'idle') {
    const target = ['agitated', 'escaped', 'patrolling'].includes(behavior)
      ? 1
      : ['seeking_energy', 'resting', 'hiding'].includes(behavior)
        ? -0.7
        : 0
    mood = T.MathUtils.damp(mood, target, 4, dt)
    const time = t + phase,
      breath = sin(2.42 * time)
    const hover = avian || spectral || rig === 'amorphous' || (rig === 'articulated_object' && !anatomy.legs)
    body.position.y = hover ? 0.13 + 0.092 * sin(time * 1.89) : 0
    shadow.material.opacity = hover ? 0.77 - body.position.y : 0.98
    aura.opacity = 0.81 + 0.16 * breath
    for (const move of moves) move(time, breath, mood)
  }
  update(0, 0)
  return {
    group,
    update,
    dispose() {
      group.removeFromParent()
      group.traverse((o) => {
        if (o.isMesh) o.geometry.dispose()
      })
      for (const asset of [bump, gradient, lit, surface, aura, shadow.material]) asset.dispose()
    },
  }
}
