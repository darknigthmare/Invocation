import * as T from 'three'

const { sin, cos, PI } = Math
const TAU = 2 * PI
const pair = [-1, 1]
const midnight = 0x100d22,
  velvet = 0x2d1650,
  glass = 0x422479,
  frost = 0x7f59b9,
  gold = 0xf2a946,
  bronze = 0x9b4924,
  ivory = 0xffedcd,
  dark = 0x080515,
  plasma = 0xff176c
const PAINT = 0,
  PORCELAIN = 1,
  METAL = 2,
  EMBER = 3

// Keep the enamel, brass inlays and eyes together in one draw per moving part.
// The fine crazing belongs to the local mask, even when it turns in the light.
function finish(clock, rage, veil) {
  const mat = new T.MeshStandardMaterial({
    vertexColors: true,
    side: T.DoubleSide,
    roughness: 0.31,
    metalness: 0.18,
    transparent: veil,
    opacity: veil ? 0.37 : 1,
    depthWrite: !veil,
    forceSinglePass: veil,
  })
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.mimicClock = clock
    shader.uniforms.mimicRage = rage
    const shared = `
      uniform float mimicClock;
      uniform float mimicRage;
      varying vec3 vMimicPosition;
      varying vec3 vMimicSurface;
    `
    shader.vertexShader =
      shared +
      'attribute vec3 mimicSurface;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      vMimicPosition=position;
      vMimicSurface=mimicSurface;
      float w=mimicSurface.y;
      float ripple=mimicClock*2.88-6.12*w+mimicSurface.z;
      transformed += w * vec3(.061*sin(ripple),.036*cos(ripple*1.6),.065*cos(ripple));
    `,
      )
    shader.fragmentShader =
      shared +
      `
      vec2 flecks(vec2 v){
        vec3 a=fract(v.xyx*vec3(.1031,.1030,.0973));
        a+=dot(a,a.yzx+33.33);
        return fract((a.xx+a.yz)*a.zy);
      }
      float craquelure(vec2 p){
        p+=vec2(.02*sin(p.y*40.),.034*cos(p.x*19.));
        vec2 st=floor(p);
        vec2 d=vec2(9.);
        for (int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
          vec2 offset=vec2(float(i),float(j));
          vec2 v=offset+flecks(st+offset)-fract(p);
          float r=dot(v,v);
          d=vec2(min(d.x,r),min(d.y,max(d.x,r)));
        }
        float aa=fwidth(p.x)+fwidth(p.y);
        return 1.-smoothstep(.005,.017+aa,d.y-d.x);
      }
    ` +
      shader.fragmentShader
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      float cover=vMimicSurface.x;
      bool shell=cover>.5&&cover<1.5;
      bool brass=cover>1.5&&cover<2.5;
      float glint=flecks(floor((vMimicPosition.xy+.4*vMimicPosition.z)*740.)).x;
      diffuseColor.rgb*=.88+.20*glint;
      if(shell) {
        float stress=.5+.5*sin(vMimicPosition.x*23.+vMimicPosition.y*18.);
        float lines=craquelure(vMimicPosition.xy*9.);
        diffuseColor.rgb*=1.-lines*(.21+.53*stress);
      }else if(vMimicSurface.y>0. && cover<.5){
        float flow=sin(vMimicSurface.y*31.-mimicClock*4.+vMimicSurface.z);
        diffuseColor.rgb*=.49+.16*flow;
        diffuseColor.a*=1.-smoothstep(.42,1.,vMimicSurface.y);
      }
    `,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `
      #include <roughnessmap_fragment>
      roughnessFactor=brass?.28:(shell?.43:.24)+.1*glint;
    `,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `
      #include <metalnessmap_fragment>
      metalnessFactor=brass?.55:(shell?.055:.24);
    `,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `
      #include <emissivemap_fragment>
      float grazing=1.-abs(dot(normal,normalize(vViewPosition)));
      vec3 sheen=brass?vec3(.67,.24,.048):vec3(.29,.084,.63);
      if(cover>2.5)totalEmissiveRadiance=diffuseColor.rgb*(3.25+mimicRage*1.29+.48*sin(mimicClock*3.));
      else if(!shell)totalEmissiveRadiance+=sheen*((.84-.35*vMimicSurface.y)*grazing*grazing+.027);
    `,
      )
  }
  return mat
}

function joint(parent, name, x = 0, y = 0, z = 0) {
  const part = new T.Group()
  part.name = name
  part.position.set(x, y, z)
  parent.add(part)
  return part
}

// Build indexed patches directly. The second and third attributes encode the
// trailing weight and wave phase of a strand, zero at its attachment.
function sculpt(parent, mat) {
  const positions = [],
    colors = [],
    attributes = [],
    indices = []
  function patch(color, kind, slices, rows, fn, phase = null) {
    const c = new T.Color(color)
    for (let i = 0; i <= rows; i++)
      for (let j = 0; j <= slices; j++) {
        const n = positions.length / 3,
          m = n + slices + 1,
          u = j / slices,
          v = i / rows
        const [x, y, z, light = 1] = fn(u, v)
        positions.push(x, y, z)
        colors.push(c.r * light, c.g * light, c.b * light)
        attributes.push(kind, phase === null ? 0 : v, phase || 0)
        if (i < rows && j < slices) indices.push(n, n + 1, m, m, n + 1, m + 1)
      }
  }
  function orb(color, kind, x, y, z, w, h, d, turn = 0, n = 12) {
    patch(color, kind, n, Math.ceil(n * 0.6), (u, v) => {
      const a = TAU * u,
        t = (v - 0.5) * PI
      const X = sin(a) * cos(t) * w,
        Y = sin(t) * h
      return [
        x + X * cos(turn) - Y * sin(turn),
        y + Y * cos(turn) + X * sin(turn),
        z + cos(a) * cos(t) * d,
        0.82 + 0.18 * sin(t),
      ]
    })
  }
  function stem(color, kind, coords, radii, steps = 12, sides = 7, phase = null) {
    const curve = new T.CatmullRomCurve3(coords.map((q) => new T.Vector3(...q)))
    const points = curve.getPoints(steps)
    const frames = curve.computeFrenetFrames(steps, false)
    patch(
      color,
      kind,
      sides,
      steps,
      (u, v) => {
        const i = Math.round(v * steps),
          s = v * (radii.length - 1)
        const j = Math.min(radii.length - 2, Math.floor(s))
        const r = T.MathUtils.lerp(radii[j], radii[j + 1], s - j)
        const point = points[i]
          .clone()
          .addScaledVector(frames.normals[i], r * cos(TAU * u))
          .addScaledVector(frames.binormals[i], r * sin(TAU * u))
        return [point.x, point.y, point.z, 0.69 + 0.26 * v + 0.16 * sin(TAU * u * 3)]
      },
      phase,
    )
  }
  function plume(color, kind, from, bow, end, width, phase = null) {
    const a = new T.Vector3(...from),
      b = new T.Vector3(...bow),
      c = new T.Vector3(...end)
    const curve = new T.QuadraticBezierCurve3(a, b, c)
    const axis = new T.Vector3(0, 0, 1)
    patch(
      color,
      kind,
      8,
      10,
      (u, v) => {
        const p = curve.getPoint(v),
          l = curve.getTangent(v).cross(axis).normalize()
        const w = width * (0.58 + 0.46 * cos(PI * v)) * sin(PI * v) ** 0.58
        p.addScaledVector(l, cos(TAU * u) * w)
        p.z += w * 0.61 * sin(TAU * u)
        return [p.x, p.y, p.z, 0.7 + 0.39 * v + 0.17 * cos(TAU * u * 4)]
      },
      phase,
    )
  }
  function done() {
    const geo = new T.BufferGeometry()
    for (const [name, array] of [
      ['position', positions],
      ['color', colors],
      ['mimicSurface', attributes],
    ])
      geo.setAttribute(name, new T.Float32BufferAttribute(array, 3))
    geo.setIndex(indices)
    geo.computeVertexNormals()
    const mesh = new T.Mesh(geo, mat)
    parent.add(mesh)
    return mesh
  }
  return { patch, orb, stem, plume, done }
}

function face(head, paint, eyes) {
  const { orb, stem, plume, patch, done } = sculpt(head, paint)
  orb(midnight, PAINT, 0, 0.033, 0.02, 0.409, 0.338, 0.317, 0, 24)
  // Narrow chin and parabolic visor, undercut at the beak.
  const contour = new T.CatmullRomCurve3(
    [
      [0.008, -0.36, 0.346],
      [0.151, -0.266, 0.352],
      [0.374, -0.115, 0.38],
      [0.435, 0.063, 0.389],
      [0.417, 0.206, 0.325],
      [0.213, 0.299, 0.267],
      [0.005, 0.329, 0.239],
    ].map((p) => new T.Vector3(...p)),
  )
  patch(ivory, PORCELAIN, 34, 32, (u, v) => {
    const { x: w, y, z } = contour.getPoint(v)
    const k = 2 * u - 1
    return [
      w * k,
      y + 0.062 * k * k,
      z - 0.17 * k * k - 0.06 * (1 - v) * k * k,
      1 - 0.42 * k * k - 0.12 * (1 - v),
    ]
  })
  for (const s of pair) {
    const p = (x, y, z) => [x * s, y, z]
    // A black, branching horn grows out of each side of the crown.
    const tree = [
      p(0.276, 0.18, 0.018),
      p(0.505, 0.282, 0.005),
      p(0.684, 0.45, -0.08),
      p(0.657, 0.66, -0.132),
    ]
    stem(midnight, PAINT, tree, [0.119, 0.083, 0.05, 0], 19, 11)
    stem(
      gold,
      METAL,
      [p(0.302, 0.155, 0.13), p(0.535, 0.26, 0.088), p(0.681, 0.446, -0.026), p(0.657, 0.66, -0.132)],
      [0.017, 0.014, 0.01, 0],
      18,
    )
    for (const [a, b, c] of [
      [p(0.442, 0.237, 0.026), p(0.416, 0.435, 0.009), p(0.498, 0.59, -0.083)],
      [p(0.598, 0.341, -0.052), p(0.811, 0.44, -0.088), p(0.868, 0.56, -0.119)],
      [p(0.69, 0.475, -0.084), p(0.756, 0.554, -0.102), p(0.769, 0.64, -0.075)],
    ])
      stem(velvet, PAINT, [a, b, c], [0.052, 0.027, 0], 9)
    for (let i = 0; i < 5; i++) {
      const x = 0.68 + 0.04 * cos(i * 2),
        y = 0.142 - i * 0.078
      plume(
        i % 2 ? velvet : glass,
        PAINT,
        p(0.24, 0.04, 0.05),
        p(0.483, y, 0.012),
        p(x, y + 0.105 - 0.089 * i, -0.126),
        0.109,
      )
      stem(
        i % 2 ? frost : gold,
        i % 2 ? PAINT : METAL,
        [p(0.35, 0.07, 0.155), p(0.526, y - 0.025, 0.067), p(x, y + 0.105 - 0.089 * i, -0.126)],
        [0.004, 0.012, 0],
        9,
        5,
      )
    }
    plume(ivory, PORCELAIN, p(0.14, 0.155, 0.293), p(0.407, 0.196, 0.269), p(0.519, 0.424, 0.133), 0.111)
    stem(
      gold,
      METAL,
      [p(0.011, 0.102, 0.41), p(0.243, 0.196, 0.388), p(0.443, 0.261, 0.227), p(0.519, 0.424, 0.133)],
      [0.019, 0.025, 0.019, 0],
      14,
    )
    stem(
      gold,
      METAL,
      [p(0.034, 0.252, 0.334), p(0.15, 0.193, 0.381), p(0.253, 0.25, 0.302), p(0.285, 0.305, 0.212)],
      [0.01, 0.006, 0.007, 0],
      14,
      5,
    )
    stem(
      bronze,
      METAL,
      [p(0.031, 0.307, 0.297), p(0.136, 0.22, 0.346), p(0.196, 0.231, 0.318)],
      [0.009, 0.006, 0],
      10,
      5,
    )
    // The eye wells, onyx borders, and pupils have independent depths.
    for (const [x, y, z, r, angle] of [
      [0.186, 0.026, 0.354, 0.146, 0.328],
      [0.299, -0.114, 0.294, 0.063, 0.552],
    ]) {
      const turn = s * angle
      const detail = r > 0.1 ? 20 : 12
      orb(bronze, METAL, s * x, y, z - 0.007, r * 1.16, r * 0.86, r * 0.57, turn, detail)
      orb(dark, PAINT, s * x, y, z + 0.004, r * 1.08, r * 0.78, r * 0.59, turn, detail)
      orb(velvet, PAINT, s * x, y, z + r * 0.368, r * 0.835, r * 0.611, r * 0.409, turn, detail)
      const eye = joint(head, 'Iris', s * x, y, z + r * 0.554)
      const pupil = sculpt(eye, paint)
      pupil.orb(plasma, EMBER, 0, 0, 0, r * 0.604, r * 0.507, r * 0.391, turn, detail)
      pupil.orb(0xff7143, EMBER, 0, 0, r * 0.186, r * 0.315, r * 0.425, r * 0.259, 0, detail - 2)
      pupil.orb(dark, PAINT, 0, 0, r * 0.404, r * 0.084, r * 0.36, r * 0.06, 0, 10)
      pupil.orb(ivory, EMBER, -r * 0.15, r * 0.15, r * 0.442, r * 0.086, r * 0.094, r * 0.023)
      pupil.done()
      eyes.push(eye)
    }
    for (let i = 0; i < 3; i++) {
      const x = 0.136 + i * 0.053
      stem(
        i === 1 ? bronze : midnight,
        i === 1 ? METAL : PAINT,
        [
          p(x, -0.069, 0.384 - 0.014 * i),
          p(x, -0.147, 0.361 - 0.015 * i),
          p(0.05 + 0.032 * i, -0.284 + 0.017 * i, 0.346 - 0.01 * i),
        ],
        [0.008, 0.014, 0],
        9,
        6,
      )
    }
    stem(
      gold,
      METAL,
      [p(0.417, 0.109, 0.203), p(0.378, -0.104, 0.219), p(0.18, -0.249, 0.188), p(0.025, -0.358, 0.333)],
      [0.013, 0.018, 0.009, 0.004],
      15,
    )
    for (let i = 0; i < 4; i++)
      orb(gold, METAL, s * (0.291 + 0.018 * i), 0.171 + i * 0.017, 0.309 - 0.013 * i, 0.011, 0.014, 0.014)
    // Gilded brow flares and hanging ornaments.
    stem(
      midnight,
      PAINT,
      [p(0.023, 0.077, 0.421), p(0.19, 0.13, 0.399), p(0.337, 0.17, 0.317), p(0.436, 0.262, 0.241)],
      [0.015, 0.031, 0.019, 0],
      12,
    )
    stem(
      gold,
      METAL,
      [p(0.34, -0.115, 0.24), p(0.389, -0.231, 0.216), p(0.393, -0.289, 0.238)],
      [0.008, 0.007, 0.006],
      8,
      5,
    )
    orb(plasma, EMBER, s * 0.393, -0.298, 0.236, 0.021, 0.041, 0.018, 0, 6)
  }
  plume(bronze, METAL, [0, 0.137, 0.35], [0, 0.001, 0.568], [0, -0.309, 0.427], 0.129)
  stem(
    gold,
    METAL,
    [
      [0, 0.194, 0.373],
      [0, 0.001, 0.525],
      [0, -0.165, 0.512],
      [0, -0.309, 0.427],
    ],
    [0.015, 0.019, 0.012, 0.002],
    17,
  )
  // A jewel seals the upper seam.
  orb(gold, METAL, 0, 0.225, 0.33, 0.079, 0.157, 0.068, 0, 8)
  orb(velvet, PAINT, 0, 0.214, 0.359, 0.059, 0.119, 0.06, 0, 8)
  orb(plasma, EMBER, 0, 0.221, 0.398, 0.033, 0.066, 0.029, 0, 8)
  done()
}

function mantle(body, paint, veil, random) {
  const { orb, stem, plume, done } = sculpt(body, paint)
  const smoke = sculpt(body, veil)
  orb(midnight, PAINT, 0, 1.08, -0.028, 0.413, 0.493, 0.29, 0, 22)
  for (const s of pair) {
    const p = (x, y, z) => [x * s, y, z]
    // Layering individual barbs keeps a serrated silhouette in profile.
    for (let i = 0; i < 8; i++) {
      const x = 0.32 + i * 0.084,
        y = 1.48 - i * 0.06
      plume(
        i % 2 ? glass : velvet,
        PAINT,
        p(0.118, y - 0.139, 0.05),
        p(x - 0.058, y + 0.042, -0.16),
        p(x, y + 0.192 + 0.036 * i, -0.215),
        0.129,
      )
      plume(
        i % 2 ? velvet : glass,
        PAINT,
        p(0.104, y, 0.066),
        p(x, y - 0.07, -0.016),
        p(x + 0.021, y - 0.335, -0.131),
        0.18,
      )
    }
    for (let i = 0; i < 6; i++) {
      const x = 0.286 + 0.075 * i,
        y = 1.403 - i * 0.035
      plume(
        i % 2 ? glass : midnight,
        PAINT,
        p(0.059, y, 0.233),
        p(x, y - 0.036, 0.195),
        p(x + 0.166, y - 0.37, 0.148),
        0.168,
      )
      plume(
        gold,
        METAL,
        p(0.163, y, 0.307),
        p(x + 0.073, y - 0.051, 0.264),
        p(x + 0.242, y + 0.031, 0.176),
        0.037,
      )
    }
    stem(
      gold,
      METAL,
      [p(0.011, 0.885, 0.247), p(0.185, 0.99, 0.318), p(0.374, 1.206, 0.318), p(0.527, 1.294, 0.245)],
      [0.013, 0.017, 0.024, 0],
      18,
    )
    for (let i = 0; i < 4; i++) {
      const y = 1.18 - i * 0.094
      stem(
        i % 2 ? bronze : glass,
        i % 2 ? METAL : PAINT,
        [
          p(0, y - 0.125, 0.251),
          p(0.173, y - 0.062, 0.298),
          p(0.258, y + 0.013, 0.256),
          p(0.335, y + 0.035, 0.213),
        ],
        [0.013, 0.037, 0.021, 0],
        14,
      )
    }
    for (let i = 0; i < 8; i++) {
      const f = i / 7,
        x = 0.096 + 0.63 * f,
        q = random() * TAU
      const y = 0.21 + 0.29 * f + 0.09 * random()
      const z = i % 2 ? -0.18 - random() * 0.16 : 0.16 + random() * 0.032
      const strand = [
        p(0.166 + 0.294 * f, 1.18, z),
        p(0.136 + 0.52 * f, 0.89, z - 0.084),
        p(x - 0.089, 0.53 + 0.103 * f, z + 0.091),
        p(x, y, z),
        p(x + 0.133, y + 0.112, z - 0.24),
      ]
      stem(i % 2 ? velvet : midnight, PAINT, strand, [0.094, 0.088, 0.034, 0.011, 0], 24, 7, q)
      smoke.stem(i % 2 ? 0xb7a6ff : 0x9b59ef, PAINT, strand, [0.121, 0.122, 0.073, 0.023, 0], 24, 7, q)
      if (i % 2 === 0) {
        const vein = strand.map(([x, y, z], i) => [x, y, z + [0.117, 0.106, 0.056, 0.011, 0][i]])
        stem(i % 4 ? gold : 0x980b7a, i % 4 ? METAL : EMBER, vein, [0, 0.009, 0.006, 0.003, 0], 24, 5, q)
      }
    }
    // Silken streamers loop around the lower body.
    for (let i = 0; i < 3; i++) {
      const q = 1.34 * i,
        z = 0.01 - i * 0.174
      const curl = [
        p(0.256, 1.302, z),
        p(0.794, 1.069, z),
        p(0.886, 0.733, z - 0.039),
        p(0.727, 0.497, z - 0.136),
        p(0.526, 0.543, z + 0.013),
        p(0.354, 0.388, z + 0.05),
        p(0.44, 0.239, z + 0.066),
      ]
      stem(midnight, PAINT, curl, [0.075, 0.068, 0.039, 0.028, 0.021, 0.014, 0], 34, 8, q)
      smoke.stem(0x986cd9, PAINT, curl, [0.095, 0.083, 0.061, 0.053, 0.041, 0.025, 0], 34, 8, q)
      if (!i)
        stem(
          gold,
          METAL,
          curl.map(([x, y, z]) => [x, y, z + 0.055]),
          [0.004, 0.012, 0.007, 0.004, 0],
          34,
          5,
          q,
        )
    }
  }
  orb(gold, METAL, 0, 1.105, 0.314, 0.181, 0.215, 0.084, 0, 8)
  orb(velvet, PAINT, 0, 1.107, 0.351, 0.127, 0.164, 0.071, 0, 9)
  orb(plasma, EMBER, 0, 1.114, 0.394, 0.071, 0.11, 0.056, 0, 8)
  orb(dark, PAINT, 0, 1.114, 0.445, 0.012, 0.068, 0.016, 0, 8)
  orb(ivory, EMBER, -0.022, 1.151, 0.447, 0.011, 0.014, 0.009, 0, 8)
  for (let i = 0; i < 3; i++)
    orb(gold, METAL, 0, 0.848 - i * 0.082, 0.285 - i * 0.021, 0.03, 0.046, 0.029, 0, 8)
  done()
  smoke.done()
}

function talons(body, paint, s) {
  const arm = joint(body, 'Shoulder', s * 0.433, 1.211, 0.026)
  const p = (x, y, z) => [x * s, y, z]
  const limb = sculpt(arm, paint)
  limb.stem(
    midnight,
    PAINT,
    [p(0, 0, 0), p(0.208, -0.259, 0.121), p(0.21, -0.243, 0.334)],
    [0.151, 0.097, 0.083],
    15,
    11,
  )
  limb.plume(glass, PAINT, p(0.018, 0.012, 0.069), p(0.191, -0.012, 0.013), p(0.329, -0.312, 0.166), 0.136)
  for (let i = 0; i < 3; i++)
    limb.orb(i === 1 ? bronze : gold, METAL, s * 0.21, -0.243, 0.251 + i * 0.036, 0.103, 0.097, 0.023)
  limb.done()
  const hand = joint(arm, 'Claws', s * 0.21, -0.243, 0.349)
  const claw = sculpt(hand, paint)
  claw.orb(velvet, PAINT, 0, 0, 0, 0.131, 0.092, 0.102)
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 0.064
    const y = 0.027 - 0.028 * Math.abs(i - 1.5)
    const tip = -0.201 + 0.037 * Math.abs(i - 1.5)
    claw.stem(
      midnight,
      PAINT,
      [p(x, y, 0.031), p(1.33 * x, 0.013, 0.129), p(x * 1.644, -0.062, 0.172), p(x * 1.62, tip, 0.174)],
      [0.044, 0.039, 0.028, 0.011],
      10,
    )
    claw.stem(
      i === 0 ? ivory : gold,
      METAL,
      [p(x * 1.517, -0.022, 0.16), p(x * 1.62, tip, 0.174), p(x * 1.27, tip - 0.061, 0.088)],
      [0.029, 0.017, 0],
      8,
    )
    claw.orb(gold, METAL, s * x * 1.33, y + 0.027, 0.128, 0.018, 0.014, 0.021)
  }
  claw.done()
  return { arm, hand, s }
}

export function createMimic(seed = 42) {
  let state = 17
  for (const digit of String(seed)) state = (Math.imul(state, 31) + digit.charCodeAt(0)) >>> 0
  const random = () => (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296
  const phase = random() * TAU
  const clock = { value: 0 },
    rage = { value: 0 }
  const paint = finish(clock, rage, false),
    veil = finish(clock, rage, true)
  const group = new T.Group()
  group.name = 'Mimic'
  const body = joint(group, 'Mantle')
  const head = joint(body, 'Mask', 0, 1.612, 0.041)
  const eyes = []
  face(head, paint, eyes)
  mantle(body, paint, veil, random)
  const hands = pair.map((s) => talons(body, paint, s))
  function update(t, dt, anger = 0) {
    const a = T.MathUtils.clamp(anger, 0, 1)
    const u = t * 1.72 + phase
    rage.value = a
    clock.value = t + phase
    body.position.y = 0.044 * sin(u) + 0.027 * a
    body.rotation.y = 0.076 * cos(u * 0.47)
    head.rotation.set(
      0.073 + 0.064 * sin(u * 0.72) - 0.148 * a,
      0.124 * sin(u * 0.53) + 0.044 * a * cos(u * 3.8),
      0.069 * cos(u * 0.848),
    )
    const blink = dt === 0 ? 1 : 1 - 0.92 * Math.pow(Math.max(0, cos(u * 0.765)), 250) * (1 - a)
    for (const eye of eyes) eye.scale.y = blink
    for (const { arm, hand, s } of hands) {
      arm.rotation.set(
        -0.081 + 0.092 * sin(u + s) - 0.456 * a,
        -s * 0.121 * a,
        s * (0.097 * sin(u * 0.64 + s) + 0.165 * a),
      )
      hand.rotation.set(
        0.204 + 0.125 * cos(u + s) + 0.385 * a,
        s * (0.089 + 0.147 * cos(u * 0.767)),
        s * 0.073,
      )
    }
  }
  update(0, 0)
  return {
    group,
    update,
    dispose() {
      group.removeFromParent()
      group.traverse((o) => o.geometry?.dispose())
      paint.dispose()
      veil.dispose()
    },
  }
}
