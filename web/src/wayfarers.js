import * as T from 'three'
import { die } from './casting.js'
import { lostCourt } from './lost-court.js'
import { secondHeaven } from './second-heaven.js'

// Coat, darker lining, bioluminescence, shoulder breadth, height of the neck,
// depth of the sternum. A visitor from an older catalogue may use another rig.
export const visitors = {
  'CAM-1': ['venery', 0x2d746d, 0x271a24, 0xff9637, 0.33, 0.833, 0.196],
  'CAM-2': ['diver', 0x24818e, 0x29233e, 0xffb03f, 0.356, 0.79, 0.239],
  'DLC11-A1': ['cipher', 0x6e3294, 0x202043, 0xfa97ff, 0.36, 0.867, 0.231],
  'DLC11-A2': ['leech', 0x89304c, 0x240e20, 0xffdc5e, 0.256, 0.748, 0.17],
  'DLC11-A3': ['cinder', 0x6f493d, 0x2c2129, 0xff4a16, 0.406, 0.814, 0.252],
  'DLC11-A4': ['static', 0x287fa2, 0x132546, 0x63ffff, 0.254, 0.883, 0.178],
  'DLC11-A5': ['crag', 0x415888, 0x171938, 0x92caff, 0.46, 0.747, 0.274],
  'DLC11-A6': ['chronicle', 0x24726c, 0x422c2a, 0xffc167, 0.325, 0.85, 0.218],
  'DLC11-B1': ['beacon', 0x214377, 0x162238, 0xffc155, 0.348, 0.802, 0.242],
  'DLC11-B2': ['pilot', 0xd26439, 0x29304a, 0x6efbff, 0.361, 0.818, 0.239],
  'DLC11-B3': ['glass', 0x8db6de, 0x193461, 0x99fcff, 0.316, 0.851, 0.195],
  'DLC11-B4': ['arden', 0x367855, 0x213a37, 0xff87a2, 0.269, 0.845, 0.187],
  'DLC11-B5': ['binder', 0x843442, 0x322236, 0xffd675, 0.295, 0.815, 0.195],
  'DLC11-B6': ['luna', 0x76438c, 0x171535, 0xffbc53, 0.274, 0.837, 0.188],
}

// Keep the three finishes in the existing skin atlas. The fine metallic
// filigree fades out when its repeat falls below a screen pixel.
export function visitorFinish(shader) {
  shader.fragmentShader = shader.fragmentShader
    .replace(
      '#include <color_fragment>',
      `
      #include <color_fragment>
      vec3 warpColour=diffuseColor.rgb;
    `,
    )
    .replace(
      '#include <metalnessmap_fragment>',
      `
      #include <metalnessmap_fragment>
      vec2 damask=st*vec2(12.,8.);
      float lodThread=max(fwidth(damask.x),fwidth(damask.y));
      float sheenAA=1.-smoothstep(.26,1.,lodThread);
      if (lane==14.) {
        vec2 coil=abs(fract(damask)-.5);
        float loop=abs(length(vec2(coil.x*.81,coil.y))-.29-.052*cos(17.*coil.y));
        float wire=(1.-smoothstep(.018,.049+.25*lodThread,loop))*sheenAA;
        diffuseColor.rgb=mix(warpColour*(.68+.54*grain),vec3(.606,.353,.142),.69*wire);
        roughnessFactor=.77-.48*wire;
        metalnessFactor=.06+.68*wire;
      } else if (lane==15.) {
        float reed=.5+.5*cos(6.2831853*(damask.x+st.y*.67));
        float oxide=smoothstep(.57,.74,grain);
        float patina=(.86+.44*(reed-.5)*sheenAA);
        diffuseColor.rgb=mix(warpColour*(patina+.41*grain),vec3(.097,.256,.217),.6*oxide);
        roughnessFactor=.207+.34*oxide+.13*(1.-reed)*sheenAA;
        metalnessFactor=.74-.37*oxide;
      } else if (lane==16.) {
        vec3 glassEdge=vec3(.28,.65,.92);
        float mist=pow(abs(st.y-.5)*2.,3.);
        vec3 sparks=.12+.105*cos(st.x*14.+st.y*8.+vec3(.0,2.,4.));
        diffuseColor.rgb=mix(warpColour*1.04+sparks,glassEdge,.26*mist);
        roughnessFactor=.094+.14*mist+.079*grain;
        metalnessFactor=.81;
      }
    `,
    )
}
const { PI, cos, sin } = Math
const halves = [-1, 1]
export function wayfarer(spec) {
  const {
    visitor,
    body,
    anatomy,
    pose,
    moves,
    joint,
    arm,
    foot,
    tail,
    eye,
    gaze,
    bake,
    panel,
    orb,
    jewel,
    brooch,
    ring,
    sweep,
    hide,
    plate,
    fire,
    brass,
    bone,
    black,
  } = spec
  const [kind, , , , w, h, d] = visitor
  const chest = joint(body, 0, 1.01, 0)
  const head = joint(chest, 0, h, 0.076)
  const live = spec.live
  const hard = ['chronicle', 'glass', 'crag', 'cipher', 'cinder', 'diver', 'pilot'].includes(kind)
  const organic = kind === 'leech'
  const finish = hard ? 30 : organic ? 0 : 28
  const lining = kind === 'glass' ? 32 : 30
  const shoulders = [],
    hands = []
  function block(g, c, x, y, z, width, height, depth, tilt = 0, lane = 30, bevel = 0.014) {
    bake(g, die(width, height, depth, bevel, 1).rotateZ(tilt).translate(x, y, z), c, false, lane)
  }
  function shell(g, c, x, y, z, r, ry = r, rz = r, tilt = 0, lane = 30) {
    bake(g, new T.SphereGeometry(1, 18, 12).scale(r, ry, rz).rotateZ(tilt).translate(x, y, z), c, false, lane)
  }
  function hoop(g, c, x, y, z, r, thick = 0.009, tilt = 0, glow = false, n = 32) {
    bake(g, new T.TorusGeometry(r, thick, 5, n).rotateX(tilt).translate(x, y, z), c, glow)
  }
  // Narrow, curled blades. A fold through the ridge catches the two sides
  // of the portrait light separately and retains a proper silhouette in LOD.
  function vane(g, c, a, b, width, bend = 0, lane = 30, twist = 0) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      dz = b[2] - a[2]
    const normal = 1 / (Math.hypot(dx, dy) || 1)
    const sheet = panel(6, 10, (u, v) => {
      const s = sin(v * PI)
      const r = (2 * u - 1) * width * (0.026 + 0.974 * s ** 0.65)
      const across = r * cos(twist * v) + bend * s
      return [
        a[0] + v * dx + dy * normal * across,
        a[1] + v * dy - dx * normal * across,
        a[2] + v * dz + r * sin(twist * v) + s * (width * 0.52 - 0.52 * Math.abs(r)),
      ]
    })
    bake(g, sheet, c, false, lane)
  }
  function fixed(parent, x = 0, y = 0, z = 0) {
    const o = new T.Object3D()
    o.position.set(x, y, z)
    o.userData.mould = parent
    return o
  }
  function pivot(g, name, x, y, z, animate) {
    const o = joint(g, x, y, z)
    o.name = name
    moves.push((t, b, m) => animate(o, t, b, m, pose))
    return o
  }
  const gait = kind === 'crag' ? 0.55 : kind === 'static' ? 1.36 : 1
  // Single skinned batch for flesh, boot and buckle. The sole and all toes
  // are sampled by the same step solver as the other residents.
  function shoe({ g, x, knee, ankle, toe }, s) {
    const [kx, ky, kz] = knee
    const [ax, ay, az] = ankle
    const px = x * 1.32
    const organic = kind === 'leech' || kind === 'venery' || kind === 'arden'
    const heavy = ['crag', 'pilot', 'cinder', 'cipher', 'diver'].includes(kind)
    const metal = hard ? lining : finish
    if (organic) {
      const carapace = kind === 'leech' ? bone : plate
      for (let j = 0; j < 3; j++) {
        const sx = kx + s * (j * 0.041 - 0.02)
        vane(
          g,
          j === 0 ? carapace : hide,
          [sx, ky - 0.089, kz + 0.102 - j * 0.023],
          [sx + s * 0.151, 0.901 - j * 0.079, 0.179],
          0.082,
          s * 0.018,
          j === 0 ? 30 : 28,
        )
      }
      shell(g, plate, kx, ky, kz + 0.072, 0.118, 0.121, 0.092, 0, finish)
      jewel(g, brass, kx, ky, kz + 0.161, 0.037, 0.089)
      for (let j = 0; j < 3; j++)
        hoop(
          g,
          j === 1 ? carapace : brass,
          ax,
          0.294 + j * 0.037,
          az + j * 0.035,
          0.085,
          0.011,
          1.975,
          false,
          16,
        )
      const n = kind === 'venery' ? 2 : 3
      for (let i = 0; i < n; i++) {
        const u = (i - (n - 1) * 0.5) * (0.202 / n)
        const x = px + u
        shell(g, carapace, x, 0.076, toe + 0.026, 0.054, 0.072, 0.126, -u * 0.96, metal)
        const tip = [x + 0.14 * u, 0.008, toe + (n === 2 ? 0.198 : 0.225) - 0.264 * Math.abs(u)]
        sweep(g, bone, [[x, 0.078, toe + 0.056], [x, 0.063, toe + 0.151], tip], [0.047, 0.031, 0.004])
      }
      return
    }
    const laced = ['binder', 'luna', 'beacon', 'static'].includes(kind)
    shell(g, plate, x * 1.052, 0.842, 0.091, 0.149, 0.196, 0.154, -s * 0.079, finish)
    if (laced) {
      for (let j = 0; j < 3; j++) {
        shell(
          g,
          j === 2 ? hide : plate,
          kx,
          0.702 + j * 0.067,
          0.177 - j * 0.036,
          0.152,
          0.106,
          0.147,
          -s * 0.15,
          28,
        )
        jewel(g, j === 2 ? bone : brass, kx, 0.728 + j * 0.069, 0.323 - j * 0.036, 0.014, 0.026)
      }
      hoop(g, brass, kx, ky + 0.048, kz, 0.137, 0.017, PI / 2)
      for (let j = 0; j < 4; j++) {
        const p = [kx, 0.57 - j * 0.068, kz + 0.061 - j * 0.059]
        vane(g, brass, [p[0] - 0.064, p[1], p[2]], [p[0] + 0.064, p[1] - 0.041, p[2]], 0.012, 0.003)
        vane(g, brass, [p[0] + 0.064, p[1], p[2]], [p[0] - 0.064, p[1] - 0.041, p[2]], 0.012, 0.003)
      }
    } else {
      block(g, plate, kx, 0.782, 0.227, 0.221, 0.332, 0.092, s * 0.11, metal)
      for (let i = 0; i < 3; i++) {
        const y = 0.854 - 0.048 * i
        vane(g, brass, [kx - 0.1, y, 0.279], [kx + 0.1, y, 0.279], 0.012, 0.017, 30)
      }
      const c = kind === 'glass' ? 0xabc8e8 : hide
      shell(g, plate, kx, ky, kz + 0.053, 0.142, 0.149, 0.098, 0, 30)
      if (kind === 'cipher' || kind === 'crag') {
        block(g, c, kx, ky, kz + 0.138, 0.18, 0.18, 0.064, PI / 4, metal)
      } else {
        hoop(g, brass, kx, ky, kz + 0.143, 0.091, 0.012)
        jewel(g, c, kx, ky, kz + 0.181, 0.071, 0.149)
      }
      jewel(g, brass, kx, ky, kz + 0.225, 0.027, 0.059)
      sweep(
        g,
        plate,
        [
          [kx, 0.571, kz + 0.045],
          [ax, 0.421, 0.081],
          [ax, ay, az + 0.022],
        ],
        [0.118, 0.119, 0.101],
      )
      vane(g, c, [kx, ky - 0.051, kz + 0.163], [ax, ay - 0.021, az + 0.104], 0.123, 0.013, metal)
      for (let j = 0; j < 3; j++) {
        const u = (j - 1) * 0.047
        sweep(
          g,
          brass,
          [
            [kx + u, 0.541, kz + 0.147],
            [ax + u, 0.431, 0.204],
            [ax + u, 0.316, az + 0.149],
          ],
          [0.009, 0.007, 0.003],
        )
      }
    }
    // Rounded sole, raised heel and a segmented toe cap rotate together.
    const width = heavy ? 0.244 : 0.201
    block(g, black, px, 0.039, toe + 0.036, width, 0.062, 0.343, 0, 30, 0.023)
    block(g, brass, px, 0.064, toe + 0.036, width + 0.003, 0.019, 0.347, 0, 30, 0.009)
    shell(g, plate, px, 0.107, toe + 0.038, width * 0.502, 0.086, 0.171, 0, metal)
    shell(g, plate, px, 0.209, toe - 0.047, 0.1, 0.132, 0.122, 0, finish)
    hoop(g, brass, px, 0.171, toe - 0.026, 0.103, 0.015, PI / 2)
    if (laced) {
      jewel(g, brass, px, 0.155, toe + 0.122, 0.035, 0.057)
      if (kind === 'luna')
        sweep(
          g,
          hide,
          [
            [px, 0.117, toe + 0.12],
            [px, 0.137, toe + 0.246],
            [px, 0.211, toe + 0.229],
          ],
          [0.053, 0.028, 0.003],
        )
    } else {
      for (let j = 0; j < 3; j++)
        block(
          g,
          j % 2 ? hide : plate,
          px,
          0.146 - j * 0.025,
          toe + 0.044 + j * 0.051,
          width - 0.016,
          0.077,
          0.089,
          0,
          metal,
          0.022,
        )
    }
  }
  for (const s of halves) shoe(foot(body, s * 0.194, 0, false), s)
  tail(-0.093)
  live(chest)
  shell(chest, plate, 0, 0.009, 0, 0.253, 0.181, 0.19, 0, finish)
  orb(chest, hide, 0, 0.219, -0.007, 0.205, 0.28, 0.164)
  shell(chest, hide, 0, 0.436, 0, w, 0.256, d, 0, finish)
  sweep(
    chest,
    plate,
    [
      [0, 0.44, 0],
      [0, 0.656, 0.025],
      [0, h, 0.076],
    ],
    [0.16, 0.114, 0.103],
  )
  for (const s of halves) {
    const primary = arm(chest, s, 0.546, kind === 'crag' ? 1.093 : organic ? 1.086 : 0.964)
    const { g, forearm } = primary
    g.position.x = s * (w - 0.038)
    shoulders.push(g)
    // The local X axis already includes the mirror of the left arm.
    const hand = joint(forearm, 0.32, -0.753, 0.213)
    hands.push(hand)
    shell(g, hide, 0.07, 0.06, 0, 0.178, 0.124, 0.173, -0.34, finish)
    shell(forearm, plate, 0.312, -0.489, 0.117, 0.086, 0.124, 0.099, 0.156, lining)
    jewel(forearm, brass, 0.352, -0.505, 0.207, 0.03, 0.067, 0.148)
    if (anatomy.arms === 4) {
      const pair = arm(chest, s, 0.248, 0.746)
      pair.g.position.x = s * 0.208
      moves.push((t) => {
        pair.g.rotation.z += s * (0.057 * cos(t * 2.7) + 0.073)
        pair.g.rotation.x -= 0.206
      })
    }
  }
  const belt = joint(chest, 0, 0.05, 0.01)
  belt.scale.z = 0.852
  hoop(belt, brass, 0, 0.036, 0, 0.241, 0.015, PI / 2)
  hoop(belt, brass, 0, -0.021, 0, 0.236, 0.009, PI / 2)
  for (let i = -3; i <= 3; i++) {
    const a = i * 0.416
    const l = fixed(belt, 0.25 * sin(a), 0.008, 0.25 * cos(a))
    l.rotation.y = a
    block(l, plate, 0, 0, 0, 0.091, 0.056, 0.018, 0, 30, 0.009)
    jewel(l, i === 0 ? fire : brass, 0, 0, 0.014, 0.017, 0.024, 0, i === 0)
  }
  // Lower jaw, hood and face share the tracking axis. All eye sockets are
  // retained even if the lineage crosses a helmeted and an organic parent.
  gaze(head)
  let mouth
  function mask(col = bone, x = 0.189, y = 0.223, z = 0.181, lane = 30, slant = 0.24) {
    shell(head, plate, 0, 0.021, -0.077, x * 1.169, y * 1.084, z * 0.94, 0, finish)
    shell(head, col, 0, 0.019, 0.042, x, y, z, 0, lane)
    const rows = (anatomy.eyes ?? 2) / 2
    for (const s of halves) {
      for (let j = 0; j < rows; j++) {
        const dy = j + 0.5 - rows * 0.5
        const reach = x * (0.426 + 0.069 * dy)
        const height = y * dy * 0.392
        const eyeZ = z * Math.sqrt(1 - (reach / x) ** 2 - (height / y) ** 2)
        eye(
          head,
          s * reach,
          0.042 + height,
          0.052 + eyeZ,
          Math.min(x * 0.313, y * (rows > 1 ? 0.215 : 0.274)),
          s * slant,
        )
      }
      if (anatomy.head === 'horned') {
        sweep(
          head,
          brass,
          [
            [s * x * 0.74, 0.08, -0.06],
            [s * x * 1.21, 0.183, -0.094],
            [s * x * 1.5, 0.384, 0.021],
          ],
          [0.046, 0.028, 0.002],
          true,
        )
      }
      if (anatomy.head === 'masked') {
        vane(
          head,
          plate,
          [s * x * 0.89, -0.022, 0.146],
          [s * x * 0.19, -y * 0.9, 0.159],
          0.047,
          s * 0.017,
          30,
        )
      }
    }
    const chin = joint(head, 0, -y * 0.395, 0.041 + z * 0.87)
    chin.name = 'Mandible'
    shell(chin, black, 0, 0, 0.004, 0.334 * x, 0.026, 0.018, 0, 0)
    vane(chin, col, [-x * 0.52, -0.003, 0.022], [0, -y * 0.503, 0.001], x * 0.217, -0.019, lane)
    vane(chin, col, [x * 0.52, -0.003, 0.022], [0, -y * 0.503, 0.001], x * 0.217, 0.019, lane)
    for (let i = -2; i <= 2; i++) jewel(chin, brass, i * 0.02, -0.029, 0.022, 0.006, 0.02)
    moves.push((t, b) => {
      chin.rotation.x =
        -0.048 -
        0.033 * b -
        0.18 * pose.friendly -
        0.256 * pose.agitated -
        0.18 * (1 + sin(t * 12)) * pose.feeding
      chin.position.y = -y * 0.395 + 0.037 * chin.rotation.x
    })
    mouth = joint(chin, 0, 0, 0.022)
  }
  function mantle(c = plate, length = 1.169, rip = 0.07, baseWidth = 0.7) {
    const shawl = pivot(chest, 'Train', 0, 0.562, -0.137, (o, t, b) => {
      o.rotation.x = 0.067 + 0.023 * b + 0.047 * pose.patrolling * (1 + sin(t * 4))
      o.rotation.z = 0.041 * cos(t * 1.63) + 0.104 * pose.playing
    })
    function hem(u, v) {
      const a = 2 * u - 1,
        fold = sin(38 * u + 0.764 * v)
      return [
        a * (w + v * (baseWidth - w)),
        -v * (length - rip * (Math.abs(a) + 0.77 * sin(u * 28) ** 2)),
        -0.02 - 0.222 * v + 0.098 * a * a + 0.046 * fold * (0.46 + 0.54 * v),
      ]
    }
    bake(shawl, panel(54, 16, hem), c, false, 28)
    for (const x of [0, 1]) {
      const points = Array.from({ length: 6 }, (_, i) => hem(x, i / 5))
      sweep(
        shawl,
        brass,
        points,
        points.map(() => 0.007),
      )
    }
    return shawl
  }
  const court = {
    ...spec,
    fixed,
    kind,
    chest,
    head,
    w,
    h,
    d,
    shoulders,
    hands,
    block,
    shell,
    hoop,
    vane,
    pivot,
    mask,
    mantle,
  }
  if (!lostCourt(court)) secondHeaven(court)
  if (!mouth) throw new Error('Missing visitor mask ' + kind)
  moves.push((t, b, m) => {
    const quiet = 1 - 0.6 * pose.sleeping
    chest.rotation.x = 0.043 + 0.014 * b + 0.174 * pose.feeding + 0.168 * pose.sleeping + 0.111 * pose.hungry
    chest.rotation.y = 0.118 * sin(gait * t * 0.88) * quiet + 0.14 * pose.playing * cos(t * 5)
    chest.rotation.z = 0.046 * pose.playing * sin(t * 4.3) + 0.038 * pose.patrolling * sin(t * 5.15)
    chest.scale.y = 1 + 0.022 * b + 0.035 * m
    head.rotation.x *= 0.76
    head.rotation.y *= 0.87
  })
  return mouth
}
