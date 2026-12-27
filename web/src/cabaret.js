import * as T from 'three'
import { die } from './casting.js'
import { pantry } from './pantry.js'
import { office } from './office.js'

// Enamel, counter-colour and pilot light. The rig check preserves imported
// projections that predate the use of mechanical joints for these species.
export const company = {
  'JOK-1': ['duck', 0xffca4e, 0x78142c, 0xff4716],
  'JOK-2': ['toaster', 0xb91d2b, 0x2d2336, 0xff863b],
  'JOK-3': ['clerk', 0xe05137, 0x183a53, 0xffc15c],
  'DLC10-A1': ['pizza', 0xfab445, 0xad1f2c, 0xff5b13],
  'DLC10-A2': ['chair', 0xa82339, 0x501b18, 0xffc04b],
  'DLC10-A3': ['coffee', 0x2da69c, 0x562122, 0xffb840],
  'DLC10-A4': ['hen', 0xf0dcbd, 0x214465, 0x58ffed],
  'DLC10-A5': ['vacuum', 0x26857e, 0x2a2335, 0x6cf8ed],
  'DLC10-A6': ['dancer', 0xffead2, 0x54294c, 0xff61b2],
  'DLC10-B1': ['receipt', 0xf3daaa, 0x204155, 0x60efb0],
  'DLC10-B2': ['kettle', 0x295a97, 0x182b48, 0x53e6ff],
  'DLC10-B3': ['sock', 0x69489b, 0x1e2245, 0x9eefff],
  'DLC10-B4': ['notes', 0xffcc37, 0xc83552, 0xff732a],
  'DLC10-B5': ['inspector', 0xffecbd, 0x184446, 0xffb739],
  'DLC10-B6': ['ghost', 0x8bcbd9, 0x243259, 0x78edff],
}

export function cabaretFinish(shader) {
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <color_fragment>',
      `
     #include <color_fragment>
     vec3 underglaze=diffuseColor.rgb;
    `,
    )
    .replace(
      '#include <metalnessmap_fragment>',
      `
     #include <metalnessmap_fragment>
     // Faded receipts. Rows are grouped in columns with a ragged right margin.
     vec2 typeGrid=st*vec2(23.,17.);
     float stockAA=max(fwidth(typeGrid.x),fwidth(typeGrid.y));
     if(lane==10.||lane==11.){
       float edgeCurl=pow(abs(st.x-.5)*2.,5.);
       vec3 stock=underglaze*(.8+.39*grain-.16*edgeCurl);
       if(lane==10.){
         vec2 row=floor(typeGrid);
         float graphite=step(.24,fract(sin(dot(row,vec2(46.43,31.25)))*3921.5));
         graphite*=step(1.,row.x)*step(row.x,21.)*step(1.,row.y)*step(row.y,15.);
         graphite*=step(1.7,abs(row.x-15.))*step(.6,abs(row.y-11.));
         float glyph=1.-smoothstep(.06,.22+.18*stockAA,abs(fract(typeGrid.y)-.5));
         float stripe=step(.4,fract(sin(row.x*73.62)*315.87))*step(abs(row.y-2.5),1.);
         stock*=1.-.78*max(glyph*graphite,stripe)*(1.-smoothstep(.3,1.3,stockAA));
       }
       diffuseColor.rgb=stock;
       metalnessFactor=.016;
       roughnessFactor=.79;
     } else if(lane==12.){
       // Worn vitreous enamel over brass.
       float wear=smoothstep(.625,.749,grain);
       diffuseColor.rgb=mix(underglaze*(.85+.29*grain),vec3(.476,.24,.093),.65*wear);
       metalnessFactor=.09+.44*wear;
       roughnessFactor=.186+.13*grain+.24*wear;
     } else if(lane==13.){
       vec2 cord=st*vec2(52.,43.);
       cord.y+=.31*abs(fract(cord.x)-.5)*2.;
       float yarn=sin(6.283*cord.x)*.137+cos(6.283*cord.y)*.153;
       diffuseColor.rgb=underglaze*(.69+.51*grain+yarn*(1.-smoothstep(.12,.43,stockAA)));
       metalnessFactor=.008;
       roughnessFactor=.812;
     }
    `,
    )
}

const { sin, cos, PI } = Math
const halves = [-1, 1]
const noir = 0x1b1122,
  cream = 0xffeed4,
  ruby = 0xb41f38

export function castCurio(tools) {
  const {
    kind,
    anatomy,
    body,
    pose,
    moves,
    gaze,
    joint,
    bake,
    sweep,
    orb,
    brooch,
    ring,
    jewel,
    eye,
    hide,
    plate,
    fire,
    brass,
  } = tools
  const pivot = joint(body)
  gaze(pivot)
  const head = joint(pivot, 0, 1.392)
  head.name = 'Carving'
  function block(parent, color, x, y, z, w, h, d, r = 0.02, rot = 0, lane = 0) {
    const geo = die(w, h, d, r, r > 0.019 ? 2 : 1)
    if (Array.isArray(rot)) geo.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2])
    else geo.rotateZ(rot)
    bake(parent, geo.translate(x, y, z), color, false, lane)
  }
  function urn(parent, color, x, y, z, profile, lane = 0) {
    const points = profile.map(([r, y]) => new T.Vector2(r, y))
    bake(parent, new T.LatheGeometry(points, 36).translate(x, y, z), color, false, lane)
  }
  function trim(parent, color, x, y, z, r, thickness = 0.016) {
    ring(parent, color, x, y, z, r, thickness, PI / 2)
  }
  // Common winding mechanism. The cranks keep the IK and foot offsets
  // used by every animated artefact including four- and zero-legged ones.
  urn(body, plate, 0, 0.945, 0, [
    [0, -0.17],
    [0.18, -0.152],
    [0.36, -0.09],
    [0.416, -0.03],
    [0.447, 0.06],
    [0.429, 0.163],
    [0.32, 0.245],
    [0, 0.25],
  ])
  trim(body, brass, 0, 0.924, 0, 0.424, 0.024)
  trim(body, brass, 0, 0.868, 0, 0.377, 0.013)
  for (let i = 0; i < 18; i++) {
    const a = (PI * i) / 9
    orb(
      body,
      i % 3 === 0 ? fire : brass,
      0.41 * sin(a),
      0.89,
      0.41 * cos(a),
      0.02,
      0.024,
      0.02,
      0,
      i % 3 === 0,
    )
  }
  if (!((anatomy.legs ?? 4) > 0)) {
    trim(body, fire, 0, 0.805, 0, 0.243, 0.012)
    jewel(body, fire, 0, 0.787, 0, 0.077, 0.135, 0, true)
  }
  brooch(body, 0, 0.977, 0.439, 0.066)
  let mouth
  // A pair of sprung irises, or the wax seal of a blind mutation.
  function mask(dx, y, z, r, my, mz, tilt = 0.167) {
    if (anatomy.eyes ?? 2) {
      for (const s of halves) eye(head, s * dx, y, z, r, tilt * s)
    } else {
      ring(head, brass, 0, y, z + 0.03, 0.075, 0.016)
      jewel(head, fire, 0, y, z + 0.048, 0.044, 0.077, 0, true)
    }
    mouth = joint(head, 0, my, mz)
    return mouth
  }
  function spectacles(x, y, z, r) {
    for (const s of halves) {
      ring(head, brass, s * x, y, z, r, 0.013)
      sweep(
        head,
        brass,
        [
          [s * (x + r), y, z],
          [s * (x + r + 0.06), y + 0.009, z - 0.06],
          [s * (x + r + 0.085), y - 0.041, -0.06],
        ],
        [0.015, 0.013, 0.012],
      )
    }
    sweep(
      head,
      brass,
      [
        [r - x, y + 0.012, z],
        [0, y + 0.045, z],
        [x - r, y + 0.012, z],
      ],
      [0.012, 0.013, 0.012],
    )
  }
  function curl(x, y, z, h = 0.32, col = noir) {
    for (const s of halves) {
      const curve = [
        [s * x, y, z],
        [s * (x + h * 0.49), y + h * 0.35, z - 0.03],
        [s * (x + h * 0.48), y + h * 0.81, z - 0.065],
        [s * (x + h * 0.21), y + h, z - 0.084],
      ]
      sweep(head, col, curve, [h * 0.29, h * 0.19, h * 0.094, 0], true)
      orb(head, brass, s * x, y, z, h * 0.32, h * 0.245, h * 0.3)
    }
  }
  function bow(parent, y, z, col = ruby) {
    for (const s of halves) {
      orb(parent, col, 0.084 * s, y, z, 0.093, 0.052, 0.04, 0.22 * s)
      orb(parent, 0x59122b, 0.086 * s, y, z + 0.022, 0.057, 0.024, 0.025, 0.22 * s)
    }
    orb(parent, brass, 0, y, z + 0.031, 0.044, 0.037, 0.036)
  }
  function paws(radius, y, tip = 'hand', heavy = 0) {
    if (!(anatomy.arms ?? 2)) return
    for (const s of halves) {
      const arm = joint(body, radius * s, y, 0)
      arm.name = 'Arm:' + s
      orb(arm, brass, 0, 0, 0, 0.1)
      if (tip === 'wing') {
        orb(arm, hide, s * 0.108, -0.046, 0.02, 0.137, 0.14, 0.302, 0.52 * s)
        for (let i = 0; i < 4; i++) {
          const x = s * (0.166 - i * 0.031),
            y = -0.053 - 0.046 * i
          sweep(
            arm,
            i === 0 ? brass : hide,
            [
              [x, y, 0.138],
              [x + s * 0.096, y - 0.01, -0.129],
              [x + s * 0.074, y + 0.019, -0.281],
              [x, y + 0.135, -0.465 + 0.017 * i],
            ],
            [0.043, 0.064, 0.043, 0.005],
          )
        }
      } else {
        const col = tip === 'bone' ? cream : plate
        sweep(
          arm,
          col,
          [
            [0, 0, 0],
            [0.176 * s, 0.017, -0.073],
            [0.288 * s, -0.113, 0.008],
            [0.271 * s, -0.205, 0.162],
            [0.21 * s, -0.213, 0.311],
          ],
          [0.059, 0.047, 0.061, 0.041, 0.067],
          tip === 'hose',
        )
        orb(arm, brass, 0.288 * s, -0.113, 0.008, 0.072)
        orb(arm, brass, 0.216 * s, -0.214, 0.302, 0.088, 0.083, 0.045)
        const palm = joint(arm, s * 0.21, -0.218, 0.367)
        orb(palm, tip === 'bone' ? cream : hide, 0, 0, 0, 0.09, 0.078, 0.073)
        if (tip === 'block') {
          block(palm, hide, 0, 0.031, 0.053, 0.185, 0.193, 0.163, 0.02, 0.3 * s, 22)
          block(palm, 0xffca4d, 0.012 * s, 0.06, 0.134, 0.14, 0.13, 0.014, 0.006, 0.31 * s, 20)
        } else
          for (let i = -1; i <= 1; i++) {
            const x = 0.052 * i * s
            sweep(
              palm,
              tip === 'bone' ? cream : brass,
              [
                [x, 0.018, 0.017],
                [x * 1.35, 0.057, 0.091],
                [x * 1.2, 0.029 + 0.019 * i, 0.16],
                [x * 0.86, -0.034 + 0.014 * i, 0.154],
              ],
              [0.026, 0.028, 0.021, 0.006],
            )
          }
        moves.push((t, b) => {
          palm.rotation.y = s * (0.28 * sin(t * 3) + 0.55 * pose.friendly)
          palm.rotation.x = 0.18 * b + 0.7 * pose.feeding
        })
      }
      moves.push((t, b) => {
        const dance = (heavy + 0.35 * pose.playing) * sin(t * 5 + 1.1 * s)
        arm.rotation.z =
          s * (0.13 * b + 0.12 * sin(2 * t + s) + 0.75 * pose.friendly + 0.8 * dance - 0.33 * pose.sleeping)
        arm.rotation.x = 0.23 * b + 0.35 * pose.feeding + 0.16 * pose.patrolling + 0.5 * dance
        arm.rotation.y = -s * 0.18 * pose.feeding
      })
    }
  }
  const kit = {
    ...tools,
    head,
    block,
    urn,
    trim,
    mask,
    spectacles,
    curl,
    bow,
    paws,
    halves,
    cream,
    noir,
    ruby,
  }
  if (['clerk', 'dancer', 'receipt', 'sock', 'notes', 'ghost'].includes(kind)) office(kit)
  else pantry(kit)
  // The mask sits well forward of a hollow hood and of a stack of
  // broad sheets. Turn around the face plate, retaining its neutral pose.
  const forward = kind === 'ghost' || kind === 'notes' ? 0.203 : 0
  pivot.position.copy(head.position)
  pivot.position.z += forward
  pivot.userData.cap = head.userData.cap
  pivot.userData.crestDepth = -0.105 - forward
  head.position.set(0, 0, -forward)
  const seat = pivot.position.y
  moves.push((t, b) => {
    pivot.rotation.x *= head.userData.pitch ?? 0.45
    pivot.rotation.y *= head.userData.yaw ?? 0.59
    pivot.rotation.z *= 0.65
    pivot.position.y = seat + 0.021 * b + 0.041 * pose.playing * Math.abs(sin(t * 4.5))
  })
  return mouth
}
