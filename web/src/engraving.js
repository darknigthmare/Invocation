import * as T from 'three'
import { polish } from './polish.js'

// One periodic height field drives colour wear, slope, occlusion and the
// roughness/metal response. All samplers use UV0, also on the lathed pieces.
function grid(n, seed) {
  const values = new Float32Array(n * n)
  for (let i = 0; i < values.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    values[i] = seed / 4294967296
  }
  const at = (x, y) => values[(x & (n - 1)) + n * (y & (n - 1))]
  return (x, y) => {
    x *= n
    y *= n
    const ix = Math.floor(x),
      iy = Math.floor(y)
    let u = x - ix,
      v = y - iy
    u *= u * (3 - 2 * u)
    v *= v * (3 - 2 * v)
    return (
      (at(ix, iy) * (1 - u) + at(ix + 1, iy) * u) * (1 - v) +
      (at(ix, iy + 1) * (1 - u) + at(ix + 1, iy + 1) * u) * v
    )
  }
}
function sampler(bytes, n, albedo = false) {
  const m = new T.DataTexture(bytes, n, n, T.RGBAFormat)
  m.wrapS = m.wrapT = T.RepeatWrapping
  m.generateMipmaps = true
  m.minFilter = T.LinearMipmapLinearFilter
  m.magFilter = T.LinearFilter
  if (albedo) m.colorSpace = T.SRGBColorSpace
  m.needsUpdate = true
  return m
}
const byte = (n) => Math.min(255, Math.max(0, Math.round(255 * n)))
export function finishMaps(kind, seed = 35150, n = 256) {
  const bands = [4, 8, 16, 32, 64, 128].map((s, i) => grid(s, seed + 367 * i))
  const albedo = new Uint8Array(n * n * 4),
    normal = new Uint8Array(n * n * 4),
    orm = new Uint8Array(n * n * 4)
  const heights = new Float32Array(n * n)
  const metal = kind === 'brass',
    stone = kind === 'basalt'
  const calf = kind === 'calfskin',
    walnut = kind === 'walnut'
  const palette = calf
    ? [0.153, 0.304, 0.294]
    : walnut
      ? [0.972, 0.84, 0.697]
      : metal
        ? [1, 0.746, 0.394]
        : stone
          ? [0.215, 0.281, 0.354]
          : [0.971, 0.711, 0.403]
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const u = i / n,
        v = j / n,
        k = j * n + i
      const warp = bands[0](u, v)
      const p = bands[1](u + 0.19 * warp, v) + 0.53 * bands[2](u, v) + 0.25 * bands[3](u, v)
      const tooth = bands[4](u, v) - 0.5
      const dust = bands[5](u, v) - 0.5
      const vein = Math.pow(0.5 + 0.5 * Math.sin(2 * Math.PI * (u * 3 + v * 2 + p * 1.12)), 18)
      const ridge = Math.pow(0.5 + 0.5 * Math.cos(Math.PI * 2 * (v * 29 + 0.2 * p)), 9)
      const tarnish = Math.max(0, Math.min(1, (p - 1) * 3))
      const grain = 0.13 * tooth + 0.12 * dust
      const h = metal
        ? 0.3 + 0.14 * ridge + 0.43 * tarnish
        : stone
          ? 0.25 + p * 0.26 - 0.118 * vein
          : 0.36 + 0.19 * p + 0.116 * ridge
      const growth = walnut ? (1 + Math.sin(2 * Math.PI * (v * 25 + 0.87 * p + 0.64 * warp))) * 0.5 : 0
      const pore = calf
        ? (0.5 + 0.5 * Math.cos(2 * Math.PI * (24 * v + warp)) * Math.cos(2 * Math.PI * (24 * u + p))) ** 4
        : 0
      heights[k] = calf
        ? 0.437 + 0.058 * p - 0.086 * pore + 1.1 * grain
        : walnut
          ? 0.227 + growth * 0.165 + 0.144 * p + 0.44 * grain
          : h + grain
      const strength = calf
        ? 0.67 + 0.295 * p + 0.171 * grain - 0.17 * pore
        : walnut
          ? 0.74 + 0.16 * p - 0.283 * growth ** 6 + grain
          : metal
            ? 0.94 - tarnish * 0.36 + grain
            : stone
              ? 0.49 + 0.46 * p + 0.19 * tooth
              : 0.99 - 0.15 * p + grain
      const offset = k * 4
      for (let c = 0; c < 3; c++) {
        const trace = stone ? vein * [0.25, 0.25, 0.23][c] : metal ? tarnish * [0, 0.023, 0.078][c] : 0
        albedo[offset + c] = byte(palette[c] * strength + trace)
      }
      albedo[offset + 3] = 255
      orm[offset + 1] = byte(
        (calf
          ? 0.558 + pore * 0.173
          : walnut
            ? 0.441 - 0.113 * growth
            : metal
              ? 0.28 + 0.36 * tarnish
              : stone
                ? 0.54 - 0.137 * vein
                : 0.4) + grain,
      )
      orm[offset + 2] = byte(metal ? 0.95 - 0.44 * tarnish : 0.035)
      orm[offset + 3] = 255
    }
  const h = (i, j) => heights[((j + n) % n) * n + ((i + n) % n)]
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const k = j * n + i,
        f = metal ? 1.2 : 1.75
      const x = (h(i - 1, j) - h(i + 1, j)) * f,
        y = (h(i, j - 1) - h(i, j + 1)) * f
      const m = 0.5 / Math.hypot(x, y, 1)
      normal[k * 4] = byte(0.5 + x * m)
      normal[k * 4 + 1] = byte(0.5 + y * m)
      normal[k * 4 + 2] = byte(0.5 + m)
      normal[k * 4 + 3] = 255
      const surrounding = (h(i - 3, j) + h(i + 3, j) + h(i, j - 3) + h(i, j + 3)) * 0.25
      orm[k * 4] = byte(1 - Math.max(0, surrounding - heights[k]) * 1.9)
    }
  const packed = sampler(orm, n)
  return {
    map: sampler(albedo, n, true),
    normalMap: sampler(normal, n),
    aoMap: packed,
    roughnessMap: packed,
    metalnessMap: packed,
  }
}
export function carved(kind, seed) {
  const maps = finishMaps(kind, seed)
  const surface = new T.MeshStandardMaterial({ ...maps, metalness: 1, roughness: 1 })
  surface.onBeforeCompile = polish
  surface.addEventListener('dispose', () => {
    for (const tex of new Set(Object.values(maps))) tex.dispose()
  })
  return surface
}
