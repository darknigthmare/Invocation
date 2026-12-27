import * as T from 'three'
import { markMembrane, subsurface } from './subsurface.js'

const { PI, sin, cos, exp, sqrt } = Math
const { lerp } = T.MathUtils
const gold = 0xffc167
const brass = 0x9e5d2f
const pearl = 0xfff1cf
const sides = [-1, 1]

// Dorsal hide, deep pigment, photophores, luminous margin and belly.
export const mantaColors = {
  verdigris: [0x067e95, 0x071637, 0x75fff9, 0x0ccba9, 0x8febeb],
  ember: [0xce3131, 0x3a102c, 0xffdc77, 0xff7139, 0xffb081],
  violet: [0x7331bd, 0x140b3c, 0xffadfb, 0xb18dfc, 0xd4b2ff],
  ash: [0x54667b, 0x191837, 0xf5ea91, 0x98b4bf, 0xe6e1d3],
  ivory: [0xc1bba4, 0x34264c, 0x7afffa, 0xded384, 0xe2edef],
  obsidian: [0x392859, 0x070b1a, 0xff6881, 0x823775, 0xff92ae],
}

// Pigment is attached to the two layers of the swimming disc, never to the
// camera. Its copper scallops, lateral lines and luminous rosettes follow
// the same span and chord coordinates used to build the flexible rays.
function membrane({ palette, bump, resonance, phaseLight, random }) {
  const [hide, dark, fire, margin, belly] = palette.map((c) => new T.Color(c))
  const material = new T.MeshStandardMaterial({
    roughness: 0.32,
    metalness: 0.26,
    side: T.DoubleSide,
    bumpMap: bump,
    bumpScale: 0.0018,
  })
  const seed = random() * 10
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      tideHide: { value: hide },
      tideDark: { value: dark },
      tideFire: { value: fire },
      tideEdge: { value: margin },
      tideBelly: { value: belly },
      tideSeed: { value: seed },
      tideTime: phaseLight,
      resonance,
    })
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 dorsal; varying vec2 vDorsal;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDorsal=dorsal;')
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `
      #include <common>
      varying vec2 vDorsal;
      uniform vec3 tideHide,tideDark,tideFire,tideEdge,tideBelly;
      uniform float tideSeed, tideTime, resonance;
      float narrow(float p,float w){
        float e=max(.0004,.6*fwidth(p));
        return 1.-smoothstep(w-e,w+e,abs(p));
      }
      float grainSpot(vec2 p,float size){
        vec2 cell=floor(p);
        vec3 a=fract(vec3(cell.xyx+tideSeed)*vec3(.1031,.103,.0973));
        a+=dot(a,a.yzx+33.33);
        vec3 h=fract((a.xxy+a.yxx)*a.zyx);
        float d=distance(fract(p),vec2(.5)+(h.xy-.5)*.64);
        return (1.-smoothstep(size*.31,size,d))*smoothstep(.42,.88,h.z);
      }
    `,
      )
      .replace(
        '#include <color_fragment>',
        `
      #include <color_fragment>
      vec2 uv0=vBumpMapUv;
      float u=abs(2.*uv0.x-1.);
      float v=uv0.y;
      float face=vDorsal.x;
      float rays=5.*u + .45*sin(4.*u+.75*v) + .62*(1.-v);
      float arcs=sin(3.14159265*rays);
      float wave=v+.052*arcs*arcs;
      float w=wave+.015*sin(6.2831853*rays);
      float grain=texture2D(bumpMap,uv0*vec2(4.,1.4)).r;
      float fan=cos(6.2831853*(rays*7.+.34*sin(9.*wave+u*5.)));
      float fleck=grainSpot(vec2(84.*u,v*55.),.18)+grainSpot(vec2(u*62.,v*32.),.16);
      float vein=narrow(arcs,.06)+.48*narrow(abs(arcs)-.16,.038);
      float g=sin(6.*v-3.*u);
      vec3 skin=mix(tideDark,tideHide,.18+.65*(.5+.5*g));
      skin=mix(skin,tideEdge,.32*smoothstep(.35,.91,w)+.36*(1.-smoothstep(.04,.2,v)));
      skin*=.82+.31*grain+.13*fan;
      vec3 foil=vec3(1.,.51,.115);
      skin=mix(skin,tideDark,.52*vein);
      vec2 place=vec2(fract(rays)-.5,(w-.63)*2.1);
      float rad=length(place);
      float petals=rad+.025*cos(6.*atan(place.y,place.x));
      float annulus=narrow(petals-.31,.013)+narrow(rad-.22,.02);
      float ocellus=1.-smoothstep(.145,.169,rad);
      skin=mix(skin,tideDark,1.-smoothstep(.17,.22,rad));
      float lace=narrow(wave-.86,.005)+narrow(w-.31,.005)+narrow(wave-.84,.003);
      float rim=min(v,1.-v);
      float crest=1.-smoothstep(.001,.009,rim);
      float pearls=length(vec2(fract(49.*u)-.5,(wave-.92)*23.));
      float stitch=1.-smoothstep(.09,.24,pearls);
      float wreath=abs(arcs)+.26*cos(14.*w+1.12*arcs);
      float thread=narrow(wreath-.49,.034)*smoothstep(.27,.5,v)*(1.-smoothstep(.75,.95,v));
      float frost=narrow(abs(arcs)-.31+.3*sin(13.*w),.04)*smoothstep(.1,.45,v);
      float glint=1.-smoothstep(.05,.18,length(vec2(fract((rays-.5)*8.)-.5,(w-.585)*14.)));
      skin=mix(skin,tideDark,.38*(.5+.5*fan)+.27*smoothstep(.15,.43,u));
      skin=mix(skin,foil,.46*thread+.63*glint);
      skin=mix(skin,foil,min(1.,annulus+.72*lace+crest));
      float spots=length(vec2(fract(27.*u+.2*sin(8.*u))-.5,(v-.11-.058*sin(10.*u))*15.));
      float points=(1.-smoothstep(.11,.18,spots));
      float ripples=.5+.5*cos(24.*u-3.1*tideTime+wave*3.);
      float living=.58+.42*ripples;
      float star=narrow(abs(place.x)*1.5+abs(place.y),.09);
      float shine=(.37*ocellus+.87*star+points+.47*fleck+.56*stitch+.4*frost+.72*narrow(wave-.778,.008)+
        .68*narrow(v-.038,.005)+.48*narrow(w-.37,.005))*living;
      float gills=smoothstep(.013,.06,u)*(1.-smoothstep(.11,.18,u))*(1.-smoothstep(.15,.22,abs(v-.34)));
      vec3 underside=mix(tideBelly*(.59+.09*fan),skin,smoothstep(.04,.86,u));
      vec3 under=mix(underside,tideDark,gills*narrow(cos(37.*v-u*5.),.43));
      diffuseColor.rgb=saturate(mix(under,skin,face));
    `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
      float edge=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.);
      outgoingLight+=tideFire*(shine*(.32+.94*face)+.28*edge)+
        .13*diffuseColor.rgb+foil*(.19*annulus+.25*crest);
      outgoingLight=mix(outgoingLight,outgoingLight*vec3(.25,.68,.78)+
        vec3(.08,.72,.92)*(.19+.89*edge+.24*shine),resonance);
      #include <opaque_fragment>
    `,
      )
    subsurface(
      material,
      shader,
      '.13 + 8. * vDorsal.y + .7 * vein',
      '1. - saturate(annulus + lace + crest + thread + glint + ocellus)',
    )
  }
  return material
}

// Closed section at each span station. The pectoral stroke changes the
// angle between adjacent stations, so the distance between tips contracts
// on a downstroke instead of stretching the membrane like an elastic sheet.
function disc(ctx, root) {
  const { moves, pose, phaseLight } = ctx
  const n = 64,
    m = 32,
    row = 2 * m
  const geo = new T.BufferGeometry()
  const xyz = new T.BufferAttribute(new Float32Array((2 * n + 1) * row * 3), 3).setUsage(T.DynamicDrawUsage)
  const uv = new T.BufferAttribute(new Float32Array(xyz.count * 2), 2)
  const dorsal = new T.BufferAttribute(new Float32Array(xyz.count * 2), 2)
  const indices = []
  const front = new Float32Array(n + 1),
    chord = front.slice(),
    thickness = front.slice()
  const section = []
  for (let i = 0; i <= n; i++) {
    const u = i / n
    front[i] = 0.53 - 1.11 * u ** 1.84 + 0.035 * sin(PI * u)
    chord[i] = (1.52 - 1.21 * u ** 1.34 + 0.09 * sin(u * PI * 2.7)) * Math.pow(1 - u ** 6, 0.38)
    thickness[i] = (0.032 + 0.174 * exp(-20 * u * u) + 0.054 * (1 - u)) * sqrt(1 - u)
  }
  for (let j = 0; j < row; j++) section.push({ v: 0.5 - 0.5 * cos((j * PI) / m), rise: sin((j * PI) / m) })
  for (let i = 0; i <= 2 * n; i++)
    for (let j = 0; j < row; j++) {
      const k = i * row + j
      uv.setXY(k, i / (2 * n), section[j].v)
      // Rest distance between dorsal and ventral skin at this section.
      dorsal.setXY(k, j <= m ? 1 : 0, 2 * Math.abs(section[j].rise) * thickness[Math.abs(i - n)])
      if (i === 2 * n) continue
      const next = i * row + ((j + 1) % row)
      indices.push(k, k + row, next, k + row, next + row, next)
    }
  geo.setAttribute('position', xyz)
  geo.setAttribute('uv', uv)
  geo.setAttribute('dorsal', dorsal)
  geo.setIndex(indices)
  geo.boundingSphere = new T.Sphere(new T.Vector3(), 2.6)
  const material = membrane(ctx)
  const mesh = new T.Mesh(geo, material)
  mesh.name = 'Disc'
  root.add(mesh)
  // Both surfaces share a moving midline. Reflex and camber lag the leading
  // edge a little more at the tip, giving the stroke a rearward curl.
  const restY = []
  const restZ = []
  for (let i = 0; i <= n; i++) {
    const u = i / n
    for (const { v, rise } of section) {
      const ray = sin(PI * (u * 5 + 0.45 * sin(4 * u + 0.75 * v) + 0.62 * (1 - v)))
      const scallop = 0.094 * v ** 4 * ray * ray * chord[i]
      const z = front[i] - v * chord[i] + scallop
      restY.push(rise * thickness[i] - 0.535 * z + 0.012 * ray * ray * v * (1 - u))
      restZ.push(z)
    }
  }
  moves.push((t, breath, mood) => {
    const drive = phaseLight.value * 2.28 + 0.19 * sin(phaseLight.value * 2) + 0.21
    const power = 0.47 + 0.21 * mood - 0.22 * pose.sleeping
    const step = 1.86 / n
    let dx = 0,
      dy = 0
    for (let i = 0; i <= n; i++) {
      const u = i / n
      const reach = Math.min(1, 1.8 * u)
      const angle = reach * (0.28 - 0.32 * cos(u * PI) + power * sin(drive - 3.84 * u))
      if (i > 0) {
        dx += step * cos(angle)
        dy += step * sin(angle)
      }
      const flex = 0.23 * reach * power * cos(drive - 3.84 * u) * chord[i]
      const expansion = 0.017 * breath * (1 - u)
      for (let j = 0; j < row; j++) {
        const { v, rise } = section[j]
        const y = dy + restY[i * row + j] + expansion * rise + flex * (0.5 - v)
        const z = restZ[i * row + j]
        xyz.setXYZ((n + i) * row + j, dx, y, z)
        if (i) xyz.setXYZ((n - i) * row + j, -dx, y, z)
      }
    }
    xyz.needsUpdate = true
    geo.computeVertexNormals()
  })
  return material
}

// Droplet-shaped folded sails, with a bright rachis and a darker root.
function sail(ctx, parent, base, spine, tip, rim, color, vein = gold) {
  const { panel, bake, sweep } = ctx
  const p = base.map((v, i) => lerp(v, tip[i], 0.53))
  const fabric = panel(16, 6, (u, v) => {
    const a = 4 * u * (1 - u)
    return p.map(
      (_, k) =>
        lerp(base[k], tip[k], u) +
        a * (lerp(spine[k], rim[k], v) - p[k]) +
        (k === 2 ? 0.013 * sin(v * PI * 3) * a : 0),
    )
  })
  bake(parent, fabric, color)
  const { uv, color: vertex } = fabric.attributes
  const pigment = new T.Color(),
    light = new T.Color(ctx.palette[3])
  for (let i = 0; i < uv.count; i++) {
    const u = uv.getX(i),
      v = uv.getY(i)
    pigment.fromBufferAttribute(vertex, i).lerp(light, 0.59 * u * u + 0.18 * v)
    vertex.setXYZ(i, pigment.r, pigment.g, pigment.b)
  }
  markMembrane(fabric)
  sweep(parent, vein, [base, spine, tip], [0.013, 0.009, 0])
}

function tail(ctx, root) {
  const { joint, sweep, palette, anatomy, orb, moves, jewel, glint } = ctx
  const [hide, dark, fire, margin] = palette
  const spined = anatomy.tail === 'spined'
  // Tangents move from the disc downwards into an S-shaped whip.
  const bias = [1.11, 1.01, 1.35, 1.71, 1.74, 1.39, 1.02, 0.92, 1.11]
  let parent = root
  for (let i = 0; i < bias.length; i++) {
    const segment = i === 0 ? joint(parent, 0, 0.43, -0.78) : joint(parent, 0, 0, -0.196)
    segment.name = 'Caudal:' + i
    const radius = 0.088 * exp(-i * 0.47) + 0.014
    orb(segment, hide, 0, 0, 0, radius, radius, radius)
    sweep(
      segment,
      i < 3 ? hide : dark,
      [
        [0, 0, 0.02],
        [0, 0, -0.112],
        [0, 0, -0.23],
      ],
      [radius, radius * 0.81, radius * 0.7],
    )
    const ring = new T.TorusGeometry(radius * 0.89, 0.009, 5, 16).translate(0, 0, -0.076)
    ctx.bake(segment, ring, gold)
    for (const s of sides) {
      const offset = s * radius
      sweep(
        segment,
        fire,
        [
          [offset, 0, 0],
          [0.83 * offset, 0.003, -0.12],
          [0.72 * offset, 0, -0.225],
        ],
        [0.004, 0.008, 0.004],
        false,
        true,
      )
      if (spined && i >= 1 && i < 8) {
        const len = 0.21 - 0.01 * i
        sweep(
          segment,
          gold,
          [
            [0.5 * offset, 0, 0],
            [s * len * 0.62, 0.018, -0.064],
            [s * len, 0.024, -0.216],
          ],
          [0.044, 0.02, 0],
        )
      }
      if (i === 8) {
        sail(
          ctx,
          segment,
          [0, 0, -0.03],
          [s * 0.128, 0, -0.161],
          [s * 0.195, 0, -0.39],
          [s * 0.041, -0.024, -0.21],
          margin,
        )
        jewel(segment, fire, 0, 0, -0.236, 0.042, 0.083, 0, true)
      }
    }
    if (i === 8) {
      sweep(
        segment,
        gold,
        [
          [0, 0, -0.14],
          [0, 0, -0.28],
          [0, 0, -0.46],
        ],
        [0.034, 0.052, 0],
      )
      glint(segment, 0, 0, -0.28, 0.32)
    }
    moves.push((t, breath, mood) => {
      const cycle = t * 2.35 - 0.48 * i
      segment.rotation.set(
        -(bias[i] - (bias[i - 1] ?? 0)) + 0.058 * sin(cycle),
        (0.13 + 0.032 * mood) * cos(cycle) + (i === 0 ? -0.26 : 0),
        0.09 * sin(cycle + 0.94),
      )
    })
    parent = segment
  }
}

function crown(ctx, parent) {
  const { palette, jewel, brooch, glint, sweep, orb } = ctx
  const [hide, dark, fire, edge] = palette
  for (const s of sides) {
    for (let i = 0; i < 3; i++) {
      const left = 0.04 + 0.067 * i
      const x = 0.116 + 0.151 * i
      const height = 0.584 - 0.103 * i
      const z = -0.094 - 0.07 * i
      const launch = [s * left, 0.085, 0.043]
      const tip = [s * x, height, z]
      sail(
        ctx,
        parent,
        launch,
        [s * (x + 0.021), height * 0.66, 0.077],
        tip,
        [s * (x * 0.5 - 0.045), height * 0.53, 0.132],
        i === 0 ? edge : hide,
      )
      const mid = [s * (x * 0.62), height * 0.57, 0.132]
      sweep(parent, fire, [launch, mid, tip], [0.004, 0.008, 0], false, true)
      jewel(parent, gold, ...tip, 0.021, 0.047, -s * 0.29)
    }
    sweep(
      parent,
      gold,
      [
        [0, 0.03, 0.265],
        [s * 0.066, 0.216, 0.224],
        [s * 0.208, 0.326, 0.051],
      ],
      [0.015, 0.026, 0.004],
    )
    sweep(
      parent,
      dark,
      [
        [0, 0.04, 0.274],
        [s * 0.039, 0.212, 0.226],
        [s * 0.11, 0.295, 0.12],
      ],
      [0.012, 0.011, 0],
    )
    sweep(
      parent,
      gold,
      [
        [s * 0.028, 0.052, 0.273],
        [s * 0.075, 0.194, 0.23],
        [s * 0.146, 0.354, 0.167],
        [s * 0.151, 0.524, 0.028],
      ],
      [0.003, 0.009, 0.006, 0],
    )
    sweep(
      parent,
      gold,
      [
        [s * 0.108, 0.072, 0.258],
        [s * 0.276, 0.148, 0.176],
        [s * 0.431, 0.239, -0.095],
      ],
      [0.022, 0.026, 0],
    )
    orb(parent, pearl, s * 0.124, 0.164, 0.219, 0.018)
  }
  sail(ctx, parent, [0, 0.1, 0.152], [0, 0.458, 0.16], [0, 0.639, -0.13], [0, 0.394, -0.2], edge)
  jewel(parent, gold, 0, 0.293, 0.154, 0.071, 0.202)
  jewel(parent, fire, 0, 0.308, 0.181, 0.036, 0.148, 0, true)
  brooch(parent, 0, 0.139, 0.256, 0.068)
  glint(parent, 0, 0.141, 0.32, 0.282)
}

// The paired cephalic fins arch around the mouth and unfurl while feeding.
// Each carries one soft ribbon with its own travelling wave.
function lobe(ctx, head, s) {
  const { joint, panel, bake, palette, sweep, orb, moves, pose, jewel, glint } = ctx
  const [hide, dark, fire, edge, belly] = palette
  const fin = joint(head, s * 0.225, -0.065, 0.125)
  fin.name = 'Lobe:' + s
  fin.scale.x = s
  const curve = (u, v) => {
    const spread = 0.052 + 0.09 * (1 - u) ** 1.4
    const turn = (1.68 - v) * PI * 0.84 + 0.72 * u
    return [
      0.22 * sin(u * PI * 0.91) + 0.056 * u + spread * cos(turn),
      -0.402 * u + 0.14 * u * u + 0.078 * sin(turn) * (1 - 0.55 * u),
      0.465 * u + 0.04 * sin(turn),
    ]
  }
  const geo = panel(28, 16, curve)
  bake(fin, geo, hide)
  const { color, uv } = geo.attributes
  const tint = new T.Color(hide),
    pearlTint = new T.Color(belly),
    c = new T.Color()
  for (let i = 0; i < uv.count; i++) {
    const v = uv.getY(i)
    c.copy(tint).lerp(pearlTint, 0.67 * v * v + 0.13 * sin(v * PI * 5))
    color.setXYZ(i, c.r, c.g, c.b)
  }
  for (const v of [0, 0.16, 0.89, 1]) {
    const path = Array.from({ length: 6 }, (_, i) => curve(i / 5, v))
    sweep(fin, v === 0 || v === 1 ? gold : edge, path, [0.014, 0.008, 0.001])
  }
  const end = curve(1, 0.7)
  const holder = joint(fin, ...end)
  orb(holder, gold, 0, 0, 0, 0.033, 0.036, 0.031)
  jewel(holder, fire, 0, 0, 0.021, 0.015, 0.022, 0, true)
  for (const j of [0, 1]) {
    const tendril = joint(holder)
    const length = j === 0 ? 0.709 : 0.49
    const ribbon = (t) => [
      0.121 * sin(5 * t + 1.65 * j) * Math.min(1, t * 3) + 0.046 * j * t,
      -length * t,
      -0.16 * t + 0.093 * sin(6 * t),
    ]
    const path = Array.from({ length: 8 }, (_, k) => ribbon(k / 7))
    sweep(tendril, j ? gold : dark, path, [0.016, 0.01, 0.004])
    sweep(
      tendril,
      fire,
      path.map(([x, y, z]) => [x, y, z + 0.01]),
      [0.005, 0.004, 0],
      false,
      true,
    )
    const tip = ribbon(1)
    orb(tendril, brass, ...tip, 0.019, 0.036, 0.018)
    jewel(tendril, fire, tip[0], tip[1] - 0.062, tip[2], 0.013, 0.043, 0, true)
    if (!j) glint(tendril, tip[0], tip[1] - 0.052, tip[2], 0.13)
    moves.push((t) => {
      tendril.rotation.z = 0.14 * sin(2.26 * t + j + s * 0.29)
      tendril.rotation.x = 0.18 * cos(1.7 * t + j)
    })
  }
  moves.push((t, breath, mood) => {
    fin.rotation.y = 0.093 + 0.13 * sin(1.64 * t) + 0.18 * pose.feeding
    fin.rotation.x = 0.056 * cos(t * 2.6) + 0.09 * mood - 0.09 * pose.feeding
  })
}

// Traits retained by an AQU-105 after a serpentine mutation or a cross.
// The side heads share the visitor's target, while the central mouth
// remains the sole feeding anchor.
function branch(ctx, root, s) {
  const { joint, sweep, palette, orb, gaze, eye, brooch, jewel } = ctx
  const [hide, dark, fire, margin, belly] = palette
  sweep(
    root,
    hide,
    [
      [s * 0.21, -0.08, 0.22],
      [s * 0.44, -0.264, 0.427],
      [s * 0.612, -0.167, 0.526],
    ],
    [0.129, 0.097, 0.083],
  )
  const head = joint(root, s * 0.623, -0.15, 0.539)
  gaze(head, 0.19 * s)
  orb(head, hide, 0, 0, 0, 0.151, 0.117, 0.157)
  orb(head, belly, 0, -0.055, 0.111, 0.092, 0.043, 0.116)
  orb(head, dark, 0, -0.023, 0.137, 0.097, 0.032, 0.105)
  brooch(head, 0, 0.089, 0.111, 0.03)
  for (const sign of sides) {
    jewel(head, gold, sign * 0.074, 0.027, 0.132, 0.034, 0.058, sign * 0.28)
    sweep(
      head,
      gold,
      [
        [0.06 * sign, 0.051, 0.157],
        [sign * 0.147, 0.087, 0.04],
        [0.196 * sign, 0.183, -0.066],
      ],
      [0.012, 0.03, 0],
    )
    sweep(
      head,
      margin,
      [
        [sign * 0.124, 0, 0],
        [sign * 0.175, 0.032, -0.082],
        [sign * 0.227, 0.083, -0.18],
      ],
      [0.049, 0.03, 0],
    )
    jewel(head, fire, sign * 0.091, -0.04, 0.131, 0.011, 0.029, 0.61 * sign, true)
  }
}

function flipper(ctx, root, s) {
  const { joint, sweep, palette, orb, moves, pose } = ctx
  const [hide, dark, fire] = palette
  const limb = joint(root, 0.34 * s, -0.136, 0.055)
  limb.name = 'Forefin:' + s
  limb.scale.x = s
  sweep(
    limb,
    hide,
    [
      [0, 0, 0],
      [0.191, -0.283, 0.11],
      [0.291, -0.406, 0.218],
    ],
    [0.083, 0.062, 0.047],
  )
  sail(
    ctx,
    limb,
    [0.057, -0.072, 0.043],
    [0.312, -0.211, 0.102],
    [0.453, -0.382, 0.126],
    [0.248, -0.329, 0.171],
    dark,
  )
  const hand = joint(limb, 0.291, -0.406, 0.218)
  orb(hand, gold, 0, 0, 0, 0.055, 0.063, 0.057)
  orb(hand, fire, 0, 0, 0.046, 0.026, 0.028, 0.012, 0, true)
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.108
    sweep(
      hand,
      dark,
      [
        [0, 0, 0],
        [x * 0.74, -0.112, 0.024],
        [x, -0.213, 0.093],
      ],
      [0.03, 0.024, 0.016],
    )
    sweep(
      hand,
      pearl,
      [
        [x, -0.213, 0.093],
        [x, -0.26, 0.162],
        [x * 0.77, -0.27, 0.233],
      ],
      [0.021, 0.014, 0],
    )
  }
  moves.push((t, breath) => {
    limb.rotation.x = 0.115 * sin(2 * t + s * 0.64) + 0.22 * pose.feeding
    limb.rotation.z = 0.127 * cos(2 * t + s * 0.35)
    hand.rotation.x = -0.19 * breath
  })
}

function face(ctx, root) {
  const { joint, palette, anatomy, gaze, eye, bake, panel, sweep, orb, jewel, moves, pose } = ctx
  const [hide, dark, fire, margin, belly] = palette
  const head = joint(root, 0, -0.088, 0.35)
  gaze(head)
  orb(head, hide, 0, 0, 0, 0.385, 0.185, 0.279)
  orb(head, belly, 0, -0.11, 0.039, 0.249, 0.086, 0.2)
  const jaw = joint(head, 0, -0.086, 0.164)
  jaw.name = 'Jaw'
  orb(jaw, dark, 0, -0.001, 0.013, 0.185, 0.039, 0.115)
  orb(jaw, belly, 0, -0.044, 0.012, 0.182, 0.033, 0.116)
  sweep(
    jaw,
    pearl,
    [
      [-0.169, -0.023, 0.047],
      [0, -0.049, 0.127],
      [0.169, -0.023, 0.047],
    ],
    [0.004, 0.008, 0.004],
  )
  moves.push((t, breath) => {
    jaw.rotation.x = 0.03 * breath + pose.feeding * (0.29 + 0.17 * sin(8 * t))
    head.rotation.y *= 0.44
    head.rotation.x *= 0.63
  })
  for (const s of sides) {
    const visor = panel(30, 8, (u, v) => {
      const x = 0.02 + 0.376 * u
      const y = 0.076 + 0.049 * sin(u * PI) + 0.086 * u - 0.099 * v
      const z = 0.266 * Math.sqrt(1 - u * u) + 0.022 * sin(v * PI) - 0.12 * u ** 4
      return [s * x, y, z]
    })
    bake(head, visor, dark)
    orb(head, brass, s * 0.224, 0.015, 0.218, 0.122, 0.079, 0.049, s * 0.2)
    eye(head, s * 0.224, 0.018, 0.23, 0.09, s * 0.234)
    if (anatomy.eyes === 4) {
      orb(head, gold, s * 0.102, 0.036, 0.266, 0.055, 0.034, 0.032, s * 0.239)
      eye(head, s * 0.102, 0.038, 0.278, 0.043, s * 0.239)
    }
    for (let i = 0; i < 4; i++) {
      const x = 0.138 + 0.04 * i
      const y = 0.097 + 0.018 * i
      const z = 0.266 - 0.016 * i
      jewel(head, gold, s * x, y, z, 0.013, 0.018, -s * 0.59)
      jewel(head, fire, s * x, y, z + 0.008, 0.006, 0.009, 0, true)
    }
    sweep(
      head,
      gold,
      [
        [s * 0.097, -0.037, 0.259],
        [s * 0.196, -0.066, 0.259],
        [s * 0.382, 0.021, 0.071],
      ],
      [0.006, 0.014, 0.003],
    )
    for (let i = 0; i < 3; i++) {
      const a = i * 0.037
      sweep(
        head,
        i === 1 ? margin : hide,
        [
          [s * 0.278, -0.081 + a, 0.119],
          [s * 0.37, -0.07 + a, 0.02],
          [s * (0.505 + i * 0.041), 0.08 + a, -0.271],
        ],
        [0.016, 0.049, 0],
      )
    }
    // A row of inlaid scales frames the face from either side.
    for (let i = 0; i < 6; i++)
      jewel(
        head,
        pearl,
        s * (0.291 + 0.018 * i),
        0.093 + 0.017 * i,
        0.175 - 0.037 * i,
        0.011,
        0.029,
        -0.72 * s,
      )
    lobe(ctx, head, s)
  }
  if (anatomy.head === 'reptilian') {
    const snout = joint(head, 0, -0.034, 0.254)
    snout.name = 'Rostrum'
    orb(snout, hide, 0, 0, 0, 0.11, 0.06, 0.141)
    for (const s of sides) {
      orb(snout, dark, s * 0.056, 0.024, 0.106, 0.019, 0.016, 0.018)
      jewel(snout, pearl, s * 0.094, -0.046, 0.029, 0.018, 0.062, s * 0.19)
      sweep(
        head,
        gold,
        [
          [s * 0.116, 0.089, 0.242],
          [s * 0.096, 0.209, 0.072],
          [s * 0.336, 0.229, -0.218],
        ],
        [0.021, 0.049, 0],
      )
    }
    jaw.position.z += 0.098
  } else crown(ctx, head)
  return joint(jaw, 0, 0, 0.15)
}

export function makeManta(ctx) {
  const { joint, body, moves, pose, sweep, palette, orb, jewel } = ctx
  const [hide, dark, fire, edge] = palette
  const root = joint(body, 0, 1.63, 0)
  root.name = 'Manta'
  const material = disc(ctx, root)
  for (const s of sides) {
    for (let i = 0; i < 5; i++) {
      const z = 0.21 - 0.19 * i
      const y = 0.23 - 0.52 * z - 0.009 * i
      const tip = [s * (0.18 + i * 0.052), y + 0.24 - 0.017 * i, z - 0.354]
      sail(
        ctx,
        root,
        [s * 0.115, y - 0.06, z],
        [s * 0.14, y + 0.14, z - 0.115],
        tip,
        [s * 0.23, y + 0.012, z - 0.262],
        i % 2 ? hide : dark,
      )
      orb(root, edge, s * 0.135, y + 0.024, z - 0.078, 0.045, 0.045, 0.059)
    }
    sweep(
      root,
      gold,
      [
        [s * 0.212, 0.051, 0.218],
        [s * 0.13, 0.258, -0.08],
        [s * 0.124, 0.459, -0.51],
        [0, 0.511, -0.765],
      ],
      [0.026, 0.018, 0.011, 0.003],
    )
  }
  for (let i = 0; i < 7; i++) {
    const z = 0.177 - 0.14 * i
    const y = 0.262 - 0.445 * z - 0.002 * i * i
    jewel(root, gold, 0, y, z, 0.061, 0.118)
    jewel(root, fire, 0, y + 0.031, z + 0.025, 0.031, 0.081, 0, true)
  }
  tail(ctx, root)
  const mouth = face(ctx, root)
  for (const side of sides) {
    if (ctx.anatomy.arms === 2) flipper(ctx, root, side)
    if (ctx.anatomy.head === 'triple') branch(ctx, root, side)
  }
  moves.push((t, breath, mood) => {
    root.rotation.z = 0.069 * sin(1.3 * t) + 0.07 * mood * cos(2 * t)
    root.rotation.x = 0.061 * sin(2.28 * t) + 0.094 * pose.feeding
    root.position.y = 1.63 + 0.04 * breath - 0.18 * pose.resting
  })
  return { material, mouth }
}
