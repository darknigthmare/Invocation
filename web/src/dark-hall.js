import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { variation, hull, paint, chain, catenary, fibre } from './weathered.js'
import { sectors } from './sectors.js'

const { sin, cos, PI, exp, max } = Math
const tau = 2 * PI,
  sides = [-1, 1]
const angleGap = (a, b) => Math.atan2(sin(a - b), cos(a - b))

// Normalized to the height and radius of the actual votive. A frozen lip
// leads into long ridges, ending in bulbs and a little pool at the foot.
export function runnels(full) {
  const count = full ? 28 : 12
  const drops = [
    [0.42, 0.27, 0.11],
    [1.04, 0.68, 0.143],
    [2.43, 0.34, 0.23],
    [2.79, 0.57, 0.11],
    [3.14, 0.11, 0.08],
    [4.92, 0.48, 0.12],
    [5.64, 0.8, 0.156],
  ]
  const pos = [],
    rgb = [],
    idx = []
  const rows = [
    0, 0.006, 0.014, 0.026, 0.057, 0.127, 0.237, 0.392, 0.529, 0.73, 0.886, 0.949, 0.977, 0.992, 0.981, 0.957,
    0.939,
  ]
  let index = 0
  for (let i = 0; i < rows.length; i++) {
    if (!full && [1, 4, 6, 8, 11, 13, 15].includes(i)) continue
    const t = rows[i]
    for (let k = 0; k < count; k++) {
      const a = (tau * k) / count
      let extra = 0
      for (const [at, len, spread] of drops) {
        const d = angleGap(a, at)
        const foot = 1 - t - len
        const belly = exp(-(foot * foot) * 321)
        extra += exp((-d * d) / (spread * spread)) * (belly * 0.219 + 0.163 / (1 + exp(81 * foot)))
      }
      const rough = sin(a * 8 + t * 4.3) * 0.008 + 0.015 * sin(5 * a - 0.7 * t)
      const wave = sin(a * 3 + 1.12) + 0.51 * sin(7 * a + 0.328) + 0.21 * cos(14 * a + 0.9)
      const edge = 1.62 + 0.19 * wave + 0.205 * sin(a * 5.2 + 0.63)
      const radius = [edge, edge * 0.994, edge * 0.95, 1.083][i] ?? 1.02 - 0.058 * t + rough
      const lip = [1, 0.94, 0.694, 0.47, 0.058][i - 12]
      const r = lip === undefined ? radius + extra : lip + 0.021 * wave + extra * max(0, 13 - i)
      const y = t + t ** 7 * wave * 0.021
      pos.push(r * sin(a), y, r * cos(a))
      const occlusion = (0.79 + 0.139 * wave) * (0.82 + 0.18 * cos(t * 4.54)) + 0.39 * extra + 0.153 * t
      const amber = 0.38 * exp((t - 1) * 14)
      rgb.push(occlusion + amber, occlusion * 0.837 + amber * 0.18, occlusion * 0.639)
      if (i) {
        const m = index * count + k,
          n = index * count + ((k + 1) % count)
        idx.push(m - count, n - count, m, n - count, n, m)
      }
    }
    index++
  }
  return hull(pos, idx, rgb)
}

function wax(groups, candles) {
  const blocks = new Map()
  for (const point of candles) {
    const key = [Math.floor(point.x / 3), Math.floor(point.z / 3)].join(',')
    if (!blocks.has(key)) blocks.set(key, [])
    blocks.get(key).push(point)
  }
  for (const list of blocks.values()) {
    const bound = new T.Box3()
    for (const { x, y, z, h } of list) {
      bound.expandByPoint(new T.Vector3(x, y, z))
      bound.expandByPoint(new T.Vector3(x, y + h, z))
    }
    bound.expandByScalar(0.183)
    groups.zone(bound.min.toArray(), bound.max.toArray(), 26, ({ shape, finish, place, level }) => {
      const g = shape('candle' + level, () => runnels(level === 2))
      const skin = finish('beeswax', () => {
        const m = paint('wax', 0.49, 0, true)
        m.onBeforeCompile = (shader) => {
          shader.vertexShader =
            'varying float waxHeight;\n' +
            shader.vertexShader.replace(
              '#include <begin_vertex>',
              '#include <begin_vertex>\nwaxHeight=position.y;',
            )
          shader.fragmentShader =
            'varying float waxHeight;\n' +
            shader.fragmentShader.replace(
              '#include <opaque_fragment>',
              `
            float back=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),1.38);
            float cap=exp(-max(0.,1.-waxHeight)*7.52);
            vec3 heat=vec3(.98,.475,.149);
            outgoingLight=mix(outgoingLight*.61+diffuseColor.rgb*heat*.192,heat*1.29,cap*(.62+back*.36));
            #include <opaque_fragment>`,
            )
        }
        m.customProgramCacheKey = () => 'wax-candle'
        return m
      })
      const residue = shape('residue' + level, () => new T.SphereGeometry(1, level === 2 ? 10 : 6, 5))
      const mat = finish('residue', () => paint('wax', 0.387))
      for (const { x, y, z, h, r } of list) {
        const a = sin(z * 89 + x * 36.7) * PI
        const c = new T.Color(0xe1b888).multiplyScalar(0.73 + 0.24 * cos(x * 2.7 + z * 16))
        place(g, skin, c, x, y, z, r, h, r, [0, a, 0])
        if (level === 2 && y < 0.01) {
          const rng = variation(Math.floor((x + 14) * 26111 + z * 271))
          for (let i = 0; i < 5; i++) {
            const angle = rng() * tau
            const s = r * (0.19 + 0.57 * rng()),
              spread = r * (1.15 + 0.99 * rng())
            place(
              residue,
              mat,
              c,
              x + spread * cos(angle),
              y + 0.001,
              z + spread * sin(angle),
              s,
              0.002 + 0.064 * s,
              s * (0.42 + 0.45 * rng()),
              [0, rng() * tau, 0],
            )
          }
        }
      }
    })
  }
}

// The two chapels share anchors, never the exact collapse or age.
function bindings(groups, s, back) {
  const z = 5.81 * back
  const side = s * back
  const dark = side > 0 ? 0x887057 : 0xb99d69
  const anchor = [s * 1.41, 5.17, z]
  const pier = [s * 4.68, 4.19, z - 0.48 * back]
  const end = [s * 7.64, 4.42, z + 0.2 * back]
  groups.zone([s < 0 ? -8 : -0.1, 1.56, z - 0.89], [s < 0 ? 0.1 : 8.1, 6, z + 0.89], 20, (tools) => {
    const { shape, finish, place } = tools
    const loop = shape('clasp', () => new T.TorusGeometry(1, 0.213, 6, 16))
    const steel = finish('rust', () => paint('frame', 0.46, 0.86))
    const pin = shape('pin', () => new T.OctahedronGeometry())
    const rivet = shape('rivet', () => new T.SphereGeometry(1, 9, 6))
    const first = catenary(anchor, pier, 1.67 + 0.34 * side)
    const second = catenary(pier, end, 1.17 - 0.34 * side)
    chain(tools, first, 0.044, dark, 0.31)
    chain(tools, second, 0.038, 0x806248, 0.41)
    const runner = catenary([s * 2.35, 5.75, z], [s * 4.36, 4.29, z - 0.166 * back], 0.94)
    chain(tools, runner, 0.022, 0x96734a)
    for (const [x, y, z] of [anchor, pier, end]) {
      place(loop, steel, 0xc88945, x, y, z, 0.139, 0.162, 0.135)
      place(rivet, steel, dark, x, y, z + back * 0.09, 0.089, 0.073, 0.18)
    }
    const rng = variation(91 + side * 6412 + back)
    for (const [t, h] of [
      [0.25, 0.25],
      [0.38, 0.27],
      [0.53, 0.39],
      [0.645, 0.148],
      [0.78, 0.56],
    ]) {
      const start = first.getPointAt(t)
      const foot = start.clone()
      foot.y -= h * (0.73 + rng() * 0.49)
      chain(tools, new T.LineCurve3(start, foot), 0.019, dark, t * 28)
      const { x, y, z } = foot
      const w = t === 0.53 ? 0.119 : 0.039 + rng() * 0.033
      const turn = [rng() * 0.23, 0.66 * sin(31 * t), 0.09 * cos(81 * t)]
      place(loop, steel, 0xd1a458, x, y - w, z, w, w, w, turn)
      place(pin, steel, 0xaa7b44, x, y - 2.78 * w, z, w * 0.55, w * 1.18, w * 0.31, turn)
      if (t === 0.53) place(pin, steel, 0x612323, x, y - w, z, w * 0.51, w * 0.79, w * 0.42, turn)
    }
  })
}

function roots(batch, rng, path, width, branches) {
  const steps = branches === 2 ? 24 : branches === 1 ? 13 : 6
  const start = rng() * tau
  const color = new T.Color().setHSL(0.04 + rng() * 0.035, 0.11 + rng() * 0.23, 0.063 + 0.089 * rng())
  batch.push(
    fibre(path, steps, branches ? 7 : 4, (t, a, c) => {
      const vein = cos(4 * a + 11 * t + sin(t * 16 + start))
      const ridges = sin(a * 7 - t * 18 + start)
      c.copy(color).multiplyScalar(0.69 + 0.26 * vein + 0.17 * ridges + 0.37 * (1 - t))
      const knot = 0.931 + 0.083 * sin(24 * t + start) + 0.053 * cos(47 * t)
      return width * knot * (1 + 0.11 * vein + 0.091 * ridges) * (0.01 + 0.99 * (1 - t) ** 0.687)
    }),
  )
  if (!branches) return
  const count = branches === 2 ? 5 : 2
  for (let i = 0; i < count; i++) {
    const u = 0.061 + 0.127 * rng() + (i * 0.78) / count
    const node = path.getPointAt(u)
    const v = path.getTangentAt(u)
    const a = 3 * i + start + rng() * 0.6
    const length = (5 + 13.4 * rng()) * width
    const end = node.clone().addScaledVector(v, 0.62 * length)
    end.x += length * cos(a) * 0.56
    end.y -= length * (0.38 + 0.28 * rng())
    end.z += length * sin(a) * 0.136
    end.z = T.MathUtils.clamp(end.z, -6.18, 6.18)
    end.y = max(0.017, end.y)
    const bend = node.clone().lerp(end, 0.58)
    bend.x += length * 0.143 * sin(a)
    bend.z += length * 0.092 * cos(a)
    bend.y += length * 0.243 * cos(a)
    const sprout = new T.CatmullRomCurve3([
      node,
      node.clone().lerp(bend, 0.48).addScaledVector(v, width),
      bend,
      end,
    ])
    roots(batch, rng, sprout, width * (0.19 + 0.23 * rng()), branches - 1)
  }
}

function invasion(groups, s, back) {
  const z = 5.489 * back
  groups.zone(
    [s < 0 ? -8.66 : 0, 0, z - 1.42],
    [s < 0 ? 0 : 8.66, 8.85, z + 1.42],
    21,
    ({ model, finish, level }) => {
      const tint = finish('bark', () => paint('wood', 0.736, 0.047, true))
      const seed = 53852 + 64102 * s + 48731 * back
      const batch = []
      const total = back * s === 1 ? 10 : 7
      for (let i = 0; i < total; ++i) {
        const rng = variation(seed + 293 * i)
        const offset = rng() * tau
        const end = i % 4 === 0
        const x = i < 4 ? 4.7 : 5.7 + (i - 4) * 0.459
        const route = []
        const reach = i === 0 || i === 3
        const length = reach ? 0.92 + 1.1 * rng() : 0
        const lower = end ? 0.015 : reach ? 2.36 : 1.02 + 2.7 * rng()
        for (let j = 0; j <= 9; j++) {
          const t = j / 9
          const height = (1 - t) * (6.41 + 0.212 * sin(i * 0.783)) + lower * t
          const arc = -length * sin(t * 1.72)
          route.push(
            new T.Vector3(
              (x + arc + 0.389 * cos(offset + t * 8.14) + 0.231 * sin(15.17 * t + i)) * s,
              height,
              z - back * 0.317 * sin(offset + t * 6.38),
            ),
          )
        }
        roots(batch, rng, new T.CatmullRomCurve3(route), 0.056 + 0.097 * rng(), level === 2 ? 2 : 1)
      }
      const united = mergeGeometries(batch)
      batch.forEach((g) => g.dispose())
      model(united, tint)
    },
  )
}

export function darkHall(candles) {
  const groups = sectors(0)
  wax(groups, candles)
  for (const s of sides)
    for (const back of sides) {
      bindings(groups, s, back)
      invasion(groups, s, back)
    }
  return groups
}
