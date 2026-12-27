import * as T from 'three'
import { subsurface } from './subsurface.js'
const { sin, cos, PI } = Math
const sides = [-1, 1]
const gold = 0xffbf57,
  pearl = 0xfff3d9
// Velvet, cuticle, phosphor, interference colour, underfur.
export const butterflyColors = {
  verdigris: [0x0862bb, 0x080f34, 0x96fff8, 0x09ecbd, 0x98efe0],
  violet: [0x7233f7, 0x190a40, 0xffcbfc, 0xfd46be, 0xec99ff],
  ember: [0xd6252d, 0x280a21, 0xffef99, 0xff940a, 0xffc167],
  ivory: [0xd88b49, 0x271932, 0x9ffffa, 0xffefd2, 0xffffee],
  ash: [0x645fa3, 0x192139, 0xffe6ba, 0xbdeff2, 0xe8caaa],
  obsidian: [0x422764, 0x070b1f, 0xff8d9d, 0xcd2c42, 0x8c7ba3],
}

// Wing coordinates measure distance along the rays, fraction of the
// perimeter, and position relative to the ocellus on the unfolded wing.
function scales({ palette, phaseLight, resonance, bump, random }) {
  const mat = new T.MeshStandardMaterial({
    roughness: 0.43,
    metalness: 0.22,
    side: T.DoubleSide,
    bumpMap: bump,
    bumpScale: 0.001,
  })
  const [hide, dark, light, shift] = palette.map((x) => new T.Color(x))
  const seal = palette === butterflyColors.ember ? 1 : palette === butterflyColors.violet ? 2 : 0
  const seed = random()
  mat.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, {
      hide: { value: hide },
      ink: { value: dark },
      lamp: { value: light },
      tint: { value: shift },
      dreamTime: phaseLight,
      resonance,
      seal: { value: seal },
      seed: { value: seed },
    })
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec3 wing; varying vec3 vWing;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvWing=wing;')
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `
 #include <common>
 varying vec3 vWing;
 uniform vec3 hide,ink,lamp,tint;
 uniform float dreamTime,resonance,seal,seed;
 float band(float a,float w){
   float e=max(.5*fwidth(a),.0001);
   return 1.-smoothstep(w-e,w+e,abs(a));
 }
 float pin(vec2 p,float r){return band(length(p),r);}
 `,
      )
      .replace(
        '#include <color_fragment>',
        `
 #include <color_fragment>
 float u=vBumpMapUv.x, v=vBumpMapUv.y;
 float hind=vWing.z;
 vec2 p=vWing.xy;
 float a=atan(p.y,p.x);
 float rad=length(p);
 float cells=v*(16.-4.*hind)+.37*sin(6.*u+seed*3.)*(1.-u);
 float veins=sin(3.14159265*cells);
 float ribs=abs(veins);
 float edge=u+.034*veins*veins;
 float arch=u-.08*ribs;
 float w=.5+.5*cos(u*9.-v*7.);
 // Pigment stays on the wing. Only the iridescent coat moves with the eye.
 float pattern=3.*u-v*6.+1.9*w;
 float view=1.-abs(dot(normalize(vViewPosition),normalize(vNormal)));
 float prism=.5+.5*cos(view*7.5+pattern+.32*sin(dreamTime*1.7));
 vec3 base=mix(hide,tint,.39+.36*cos(pattern)+.24*w);
 vec3 leaf=mix(ink,base,.68*(1.-smoothstep(.72,.86,edge))+.18);
 leaf*=.37+.66*ribs+.09*cos(veins*13.);
 leaf*=.42+.58*smoothstep(.15,.83,u);
 leaf=mix(leaf,tint,.45*band(edge-.9,.049));
 leaf=mix(leaf,ink,.88*band(ribs,.112)+.5*band(edge-.83,.021));
 float lace=band(ribs-.18,.028)*.53+band(arch-.711,.007)+band(edge-.82,.004)+band(edge-.946,.006);
 float path=abs(veins)+.36*cos(18.*u+v*9.);
 lace+=band(path-.57,.037)*smoothstep(.27,.53,u)*(1.-smoothstep(.7,.82,u));
 lace+=band(u-.986,.01)+band(u-.966,.003);
 float pearls=pin(vec2(fract(3.*cells)-.5,(edge-.887)*21.),.20);
 float tears=pin(vec2(fract(cells)-.5,(arch-.55)*2.65),.176);
 float filament=band(arch-.21,.011)+band(arch-.25,.005);
 vec3 foil=vec3(1.,.51,.115);
 leaf=mix(leaf,foil,clamp(.8*lace+filament,0.,1.));
 float glow=pearls+.41*tears+.65*band(u-.999,.0045);
 // Crescent, corona or four-pointed star inside each dark eyespot.
 float petal=rad+.048*cos(10.*a);
 float wreath=band(petal-1.11,.032)+band(rad-.92,.04)+band(rad-1.23,.019);
 leaf=mix(leaf,ink,1.-smoothstep(.8,1.08,rad));
 leaf=mix(leaf,foil,min(1.,wreath));
 leaf=mix(leaf,base,band(rad-.75,.093));
 glow*=smoothstep(.86,1.,rad);
 float moon=pin(p,.525)*(1.-pin(p-vec2(.237,.135),.467));
 float sun=pin(p,.327)+band(rad-.424,.026)+band(sin(6.*a),.25)*band(rad-.527,.089);
 float star=band(sqrt(abs(p.x))+sqrt(abs(p.y)),.82);
 float symbol=seal<.5?moon:(seal<1.5?sun:star);
 glow+=symbol*1.7+band(rad-.56,.014)+.65*band(rad-.78,.021);
 glow+=pin(vec2(fract(5.73*a)-.5,(rad-1.34)*4.66),.14);
 // Overlapping rows of rounded scales catch glints as the wing turns.
 vec2 tile=vec2(78.*u,201.*v+.63*sin(u*7.));
 tile.y+=.5*mod(floor(tile.x),2.);
 float noise0=texture2D(bumpMap,(floor(tile)+.5)/128.+seed).r;
 vec2 local=fract(tile)-.5;
 float coat=band(local.x-.37+local.y*local.y,.066);
 float detail=1.-smoothstep(.35,1.3,fwidth(tile.x)+fwidth(tile.y));
 leaf*=1.+detail*(.81*(noise0-.5)-.28*coat);
 float firefly=smoothstep(.934,.992,noise0)*detail;
 glow+=firefly*(.3+.7*prism);
 glow+=.048*ribs;
 float glitter=band(fract(u*12.+.23*cells)-.5,.104)*band(ribs-.64,.13);
 glow+=glitter*smoothstep(.3,.55,u)*smoothstep(1.33,1.52,rad)*(.34+.37*prism);
 if(hind>1.5){
   float stripe=abs(2.*u-1.);
   float frill=band(stripe-.91,.085)+band(stripe-.3-.21*sin(v*12.),.037);
   leaf=mix(mix(ink,base,.26+.65*prism),foil,min(1.,frill));
   glow=band(stripe,.09)+pin(vec2(stripe-.55,fract(24.*v)-.5),.107);
   lace=frill;
 }
 diffuseColor.rgb=saturate(leaf);
 float webMask=hind>1.5?1.-lace:smoothstep(.96,1.34,rad)*(1.-saturate(wreath+lace+filament));
 `,
      )
      .replace(
        '#include <opaque_fragment>',
        `
 vec3 sheen=mix(lamp,foil,step(.5,seal)*(1.-step(1.5,seal)));
 vec3 iridescence=mix(diffuseColor.rgb,mix(hide,tint,prism),.5*ribs*webMask);
 outgoingLight+=diffuseColor.rgb*.31+iridescence*.35*prism+sheen*glow*(.85+.22*sin(dreamTime*3.-u*8.));
 outgoingLight+=lamp*(.13*view+.29*lace*view);
 outgoingLight=mix(outgoingLight,outgoingLight*vec3(.11,.62,.75)+.2*lamp*glow,resonance);
 #include <opaque_fragment>
 `,
      )
    // Thin scales between the ribs transmit light. Keep the foil tracery
    // and the symbol inside each eyespot opaque even in strong backlight.
    subsurface(
      mat,
      shader,
      'hind > 1.5 ? .68 : .23 + .66 * (1.-u) + .92 * (1.-ribs)',
      'webMask',
    )
  }
  return mat
}

const fore = [
  [0.09, 0.16],
  [0.24, 0.39],
  [0.57, 0.79],
  [1.13, 1.04],
  [1.61, 1.19],
  [1.55, 0.88],
  [1.48, 0.55],
  [1.31, 0.27],
  [0.97, 0.077],
  [0.52, -0.035],
  [0.08, -0.06],
]
const hind = [
  [0.1, 0.09],
  [0.48, 0.17],
  [0.91, 0.176],
  [1.19, 0.084],
  [1.14, -0.27],
  [0.97, -0.56],
  [0.76, -0.757],
  [0.56, -0.825],
  [0.36, -0.75],
  [0.19, -0.47],
  [0.073, -0.077],
]
function wing(ctx, root, s, rear, mat) {
  const { panel, joint, pose, moves } = ctx
  const socket = joint(root, 0.046 * s, 0, rear ? -0.147 : -0.023)
  socket.name = (rear ? 'Hindwing:' : 'Forewing:') + s
  const path = new T.CatmullRomCurve3((rear ? hind : fore).map(([x, y]) => new T.Vector3(x, y, 0)))
  const attrs = []
  const geo = panel(22, rear ? 96 : 128, (u, v) => {
    const end = path.getPointAt(v)
    const lobe = sin(PI * v * (rear ? 12 : 16))
    const span = u * (1 - 0.038 * lobe * lobe)
    const x = end.x * span,
      y = end.y * span
    attrs.push(
      (x - (rear ? 0.68 : 1.04)) / (rear ? 0.213 : 0.253),
      (y - (rear ? -0.348 : 0.54)) / (rear ? 0.211 : 0.248),
      Number(rear),
    )
    return [s * x, y, 0.085 * sin(PI * u) * sin(PI * v) + 0.023 * u * lobe * lobe - 0.046 * u * v]
  })
  geo.setAttribute('wing', new T.Float32BufferAttribute(attrs, 3))
  // The distal half follows each downstroke with a delay. Two deformed
  // poses include their own normals, keeping the scales glued to the skin.
  geo.morphAttributes.position = []
  geo.morphAttributes.normal = []
  for (const sign of [-1, 1]) {
    const target = new T.BufferGeometry()
    const p = geo.attributes.position.clone()
    target.setAttribute('position', p)
    target.setIndex(geo.index)
    for (let i = 0; i < p.count; i++) {
      const span = p.getX(i)
      const flex = sign * span * span * (rear ? 0.14 : 0.112)
      p.setXYZ(i, span * (1 - 0.009 * span * span), p.getY(i), p.getZ(i) + flex)
    }
    target.computeVertexNormals()
    geo.morphAttributes.position.push(p)
    geo.morphAttributes.normal.push(target.attributes.normal)
  }
  const mesh = new T.Mesh(geo, mat)
  mesh.name = 'Scales'
  socket.add(mesh)
  moves.push((t) => {
    const fold = pose.sleeping + 0.55 * pose.resting + 0.83 * pose.hiding
    const phase = 6.6 * t + 0.38 * sin(2.8 * t) - (rear ? 0.14 : 0)
    const beat = sin(phase)
    const curl = cos(phase) * (1 - 0.83 * fold)
    mesh.morphTargetInfluences[0] = Math.max(0, -curl)
    mesh.morphTargetInfluences[1] = Math.max(0, curl)
    socket.rotation.y =
      s *
      ((rear ? 0.21 : 0.12) +
        0.97 * fold +
        (0.334 + 0.174 * pose.playing + 0.123 * pose.agitated) * beat * (1 - 0.86 * fold))
    socket.rotation.z = s * ((rear ? -0.038 : 0.041) * beat - 0.039 * pose.bored)
  })
  return socket
}

// The train is a continuous strip swept down an inextensible spine.
// Its terminal diamond is attached to the very last cross-section.
function train(ctx, socket, s, mat) {
  const { joint, panel, moves, palette, jewel, glint, pose } = ctx
  const rows = 42,
    cols = 10
  const geo = panel(cols, rows, () => [0, 0, 0])
  const attr = new T.BufferAttribute(new Float32Array(geo.attributes.position.count * 3), 3)
  for (let i = 0; i < attr.count; i++) attr.setXYZ(i, 2, 2, 2)
  geo.setAttribute('wing', attr)
  const positions = geo.attributes.position.setUsage(T.DynamicDrawUsage)
  geo.boundingSphere = new T.Sphere(new T.Vector3(s * 0.82, -0.94, 0), 0.78)
  const mesh = new T.Mesh(geo, mat)
  mesh.name = 'Train:' + s
  socket.add(mesh)
  const tip = joint(socket)
  tip.name = 'Pendant:' + s
  jewel(tip, gold, 0, -0.013, 0, 0.043, 0.081)
  jewel(tip, palette[2], 0, -0.018, 0.018, 0.024, 0.054, 0, true)
  glint(tip, 0, -0.027, 0, 0.25)
  const width = []
  for (let i = 0; i <= rows; i++) {
    const a = i / rows
    width.push(0.021 + 0.077 * (1 - a) ** 6 + 0.046 * sin(PI * a ** 3) ** 3)
  }
  moves.push((t) => {
    let x = 0.769 * s,
      y = -0.629,
      z = -0.112
    for (let i = 0; i <= rows; i++) {
      const a = i / rows
      const phase = 3.82 * t - 6.75 * a
      const roll = 0.45 * sin(phase) + 0.28
      const yaw = s * (0.22 - 0.33 * a + 0.63 * sin(phase + 0.58) + 0.21 * pose.playing)
      const pitch = 0.48 * cos(phase)
      const bend = sin(yaw),
        reach = cos(yaw)
      if (i) {
        const step = 0.654 / rows
        x += step * bend * cos(pitch)
        y -= step * reach * cos(pitch)
        z += step * sin(pitch)
      }
      for (let j = 0; j <= cols; j++) {
        const u = (2 * j) / cols - 1
        const side = u * width[i] * cos(roll)
        positions.setXYZ(
          i * (cols + 1) + j,
          x + reach * side,
          y + bend * side,
          z + 0.013 * (1 - u * u) + u * width[i] * sin(roll),
        )
      }
      if (i === rows) {
        tip.position.set(x, y, z)
        tip.rotation.set(-pitch, -roll, yaw)
      }
    }
    positions.needsUpdate = true
    geo.computeVertexNormals()
  })
}

function antenna(ctx, parent, s) {
  const { joint, moves, sweep, orb, glint, palette, pose } = ctx
  const g = joint(parent, s * 0.077, 0.104, 0.052)
  g.name = 'Antenna:' + s
  const path = sweep(
    g,
    gold,
    [
      [0, 0, 0],
      [0.09 * s, 0.225, 0.02],
      [0.286 * s, 0.387, 0],
      [0.393 * s, 0.48, -0.033],
      [0.37 * s, 0.537, -0.06],
    ],
    [0.018, 0.01, 0.009, 0.006, 0.003],
  )
  for (let i = 0; i < 17; i++) {
    const a = i / 16
    const p = path.getPointAt(0.29 + 0.57 * a)
    const len = 0.064 * sin(PI * a) + 0.014
    sweep(
      g,
      i % 4 ? palette[4] : gold,
      [
        p.toArray(),
        [p.x + s * 0.11 * len, p.y + len * 0.75, p.z - 0.008],
        [p.x + s * 0.54 * len, p.y + len, p.z - 0.02],
      ],
      [0.006, 0.004, 0.0002],
    )
  }
  orb(g, palette[2], 0.37 * s, 0.534, -0.058, 0.023, 0.038, 0.023, s * 0.49, true)
  glint(g, 0.37 * s, 0.534, -0.06, 0.25)
  moves.push((t) => {
    g.rotation.z = s * (0.093 * sin(3.41 * t + s * 0.21) - 0.47 * pose.sleeping + 0.12 * pose.playing)
    g.rotation.x = 0.15 + 0.22 * sin(2.12 * t + s * 0.33) + 0.4 * pose.feeding
  })
}

function limb(ctx, root, s, arm) {
  const { palette, sweep, joint, jewel, pose, moves } = ctx
  const g = joint(root, s * 0.08, arm ? 0.025 : -0.133, 0.06)
  g.name = (arm ? 'Arm:' : 'Leg:') + s
  const knee = [s * (arm ? 0.22 : 0.18), arm ? -0.11 : -0.22, 0.094]
  const paw = [s * (arm ? 0.178 : 0.26), arm ? -0.276 : -0.41, 0.2]
  sweep(g, palette[1], [[0, 0, 0], [s * 0.121, -0.07, 0.043], knee], [0.038, 0.023, 0.018])
  sweep(g, gold, [knee, [s * 0.195, arm ? -0.21 : -0.32, 0.142], paw], [0.017, 0.012, 0.008])
  jewel(g, gold, ...knee, 0.027, 0.039)
  for (const d of sides)
    sweep(
      g,
      palette[0],
      [paw, [paw[0] + d * 0.013, paw[1] - 0.035, 0.213], [paw[0] + d * 0.006, paw[1] - 0.052, 0.237]],
      [0.008, 0.005, 0.0001],
    )
  jewel(g, palette[2], ...paw, 0.015, 0.037, 0, true)
  moves.push((t) => {
    g.rotation.z = s * (0.11 * cos(3 * t + s) + (arm ? 0.37 * pose.feeding : -0.25 * pose.sleeping))
    g.rotation.x = -0.11 - 0.18 * sin(2.6 * t) + (arm ? -0.78 * pose.feeding : 0)
  })
}

// Two tapered triangles per tuft, combed away from the face. The velvet
// is baked with the underlying joint instead of instancing every hair.
function velvet({ bake, random, palette }, parent, collar) {
  const xyz = [],
    uv = [],
    index = [],
    colors = []
  const base = new T.Color(palette[0]),
    tip = new T.Color(palette[4]),
    shade = new T.Color(palette[1])
  const color = new T.Color()
  const count = collar ? 1250 : 1180
  for (let k = 0; k < count; k++) {
    const h = random() * 2 - 1
    const q = 2 * PI * random()
    const x = Math.sqrt(1 - h * h) * cos(q),
      z = Math.sqrt(1 - h * h) * sin(q)
    if (!collar && z > 0.25 && h < 0.67) continue
    const px = (collar ? 0.186 : 0.2) * x,
      py = (collar ? 0.057 : 0.172) * h + (collar ? 0.044 : 0),
      pz = z * (collar ? 0.132 : 0.152)
    const size = (0.47 + 0.65 * random()) * (collar ? 0.091 : 0.028)
    const width = 0.0037 + random() * 0.0051
    const j = xyz.length / 3
    const luma = random()
    color.copy(collar ? tip : shade).lerp(base, collar ? 0.89 * luma * luma : luma * 0.53)
    for (let i = 0; i < 4; i++) {
      const a = [0, 0.21, 0.21, 1][i],
        w = [0, -1, 1, 0][i] * width
      xyz.push(
        px + x * a * size + w * cos(q),
        py + (h * 0.67 - (collar ? 0.48 : 0.03)) * a * size + w,
        pz + z * a * size - 0.45 * a * a * size + w * sin(q),
      )
      uv.push(i % 2, a)
      const shine = 0.73 + 0.63 * a
      colors.push(color.r * shine, color.g * shine, color.b * shine)
    }
    index.push(j, j + 1, j + 2, j + 2, j + 1, j + 3)
  }
  const geo = new T.BufferGeometry()
  geo.setIndex(index)
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
  geo.computeVertexNormals()
  bake(parent, geo, palette[4])
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
}

export function makeButterfly(ctx) {
  const { body, anatomy, palette, joint, orb, eye, glint, jewel, brooch, moves, gaze, sweep, pose } = ctx
  const [hide, dark, fire, shift, fur] = palette
  const root = joint(body, 0, 1.588, 0)
  root.name = 'Butterfly'
  const mat = scales(ctx)
  orb(root, dark, 0, -0.032, 0, 0.146, 0.219, 0.129)
  brooch(root, 0, -0.06, 0.131, 0.078)
  const head = joint(root, 0, 0.197, 0.11)
  gaze(head)
  velvet(ctx, root, true)
  velvet(ctx, head, false)
  orb(head, dark, 0, 0, 0, 0.209, 0.183, 0.16)
  orb(head, fur, 0, -0.086, 0.072, 0.149, 0.081, 0.083)
  for (const s of sides) {
    wing(ctx, root, s, false, mat)
    if (anatomy.wings !== 2) train(ctx, wing(ctx, root, s, true, mat), s, mat)
    if (anatomy.arms !== 0) limb(ctx, root, s, true)
    if (anatomy.legs !== 0) limb(ctx, root, s, false)
    antenna(ctx, head, s)
    for (let i = 0; i < 5; i++) {
      const a = i / 4
      const color = i % 2 ? pearl : fur
      const x = 0.171 + 0.032 * a
      sweep(
        head,
        color,
        [
          [s * 0.127, 0.025, 0.02],
          [s * x, 0.052 + 0.058 * a, 0.038],
          [s * (x + 0.021), 0.073 + 0.102 * a, 0.006],
        ],
        [0.018, 0.016, 0.0001],
      )
    }
    sweep(
      head,
      gold,
      [
        [s * 0.032, 0.038, 0.158],
        [s * 0.12, 0.079, 0.152],
        [s * 0.181, 0.083, 0.131],
        [s * 0.225, 0.127, 0.053],
      ],
      [0.005, 0.009, 0.006, 0.0001],
    )
    for (let h = 0; h < 4; h++)
      jewel(
        head,
        fire,
        s * (0.092 + h * 0.021),
        0.091 + h * 0.008,
        0.139 - 0.008 * h,
        0.006,
        0.014,
        0.61 * s,
        true,
      )
    orb(head, hide, s * 0.116, 0.049, 0.067, 0.098, 0.104, 0.079)
    eye(head, 0.108 * s, -0.012, 0.147, 0.095, 0.31 * s)
    sweep(
      head,
      gold,
      [
        [s * 0.043, -0.063, 0.16],
        [s * 0.123, -0.079, 0.163],
        [s * 0.205, -0.036, 0.133],
      ],
      [0.002, 0.007, 0.0001],
    )
    if (anatomy.eyes === 4) eye(head, 0.066 * s, 0.084, 0.133, 0.049, 0.26 * s)
    sweep(
      head,
      gold,
      [
        [0.076 * s, -0.07, 0.119],
        [s * 0.049, -0.128, 0.162],
        [s * 0.017, -0.133, 0.192],
      ],
      [0.018, 0.014, 0.001],
    )
    if (anatomy.head === 'horned') {
      const horn = joint(head)
      horn.name = 'Horn:' + s
      sweep(
        horn,
        gold,
        [
          [0.139 * s, 0.07, 0],
          [0.213 * s, 0.173, 0],
          [0.219 * s, 0.266, -0.027],
        ],
        [0.038, 0.026, 0.002],
      )
    }
  }
  brooch(head, 0, 0.052, 0.165, 0.044)
  if (anatomy.head === 'avian') {
    const beak = joint(head, 0, -0.099, 0.151)
    beak.name = 'Beak'
    jewel(beak, gold, 0, 0, 0.032, 0.058, 0.081)
  } else {
    orb(head, dark, 0, -0.094, 0.147, 0.034, 0.014, 0.014)
    sweep(
      head,
      hide,
      [
        [0, -0.091, 0.15],
        [0, -0.128, 0.184],
        [0, -0.108, 0.211],
        [0, -0.102, 0.184],
      ],
      [0.009, 0.008, 0.006, 0.002],
    )
  }
  glint(head, 0, 0.052, 0.18, 0.23)
  let parent = root
  for (let i = 0; i < 7; i++) {
    const g = joint(parent, 0, i ? -0.071 : -0.18, 0)
    g.name = 'Abdomen:' + i
    parent = g
    const r = 0.094 - 0.0096 * i
    orb(g, i % 2 ? hide : dark, 0, -0.035, 0, r, 0.069, r)
    jewel(g, gold, 0, -0.034, r, 0.47 * r, 0.048)
    jewel(g, fire, 0, -0.034, r * 1.23, 0.23 * r, 0.03, 0, true)
    if (i > 2)
      for (const s of sides) {
        const feather = anatomy.tail !== 'spined'
        jewel(
          g,
          feather ? shift : gold,
          r * s,
          -0.045,
          0,
          feather ? 0.032 : 0.014,
          feather ? 0.102 : 0.081,
          s * (feather ? 0.38 : 1.3),
        )
      }
    moves.push((t) => {
      g.rotation.x = 0.095 + 0.062 * sin(t * 3 - i * 0.52)
      g.rotation.z = 0.058 * sin(t * 2.7 - i * 0.59)
    })
  }
  moves.push((t, b) => {
    root.position.y = 1.588 + 0.035 * b - 0.029 * sin(6.6 * t)
    root.rotation.z = 0.047 * sin(1.66 * t) + 0.07 * pose.playing
    root.rotation.x = 0.043 * cos(2.6 * t) + 0.132 * pose.feeding
  })
  return { material: mat, mouth: joint(head, 0, -0.129, 0.187) }
}
