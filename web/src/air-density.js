import * as T from 'three'

// Tileable three-dimensional value noise. One small volume per optics pass,
// shared by all rooms and independent of the random streams used by gameplay.
export function vapour() {
  let seed = 9077
  const side = 32
  const values = new Float32Array(side ** 3)
  for (const n of [4, 8, 16, 32]) {
    const field = Float32Array.from({ length: n ** 3 }, () => {
      seed = Math.imul(1664525, seed) + 1013904223
      return (seed >>> 0) / 4294967296
    })
    const step = (x) => x * x * (3 - 2 * x)
    const grid = (x, y, z) => field[(x % n) + n * ((y % n) + n * (z % n))]
    for (let i = 0; i < values.length; i++) {
      const tx = ((i % side) * n) / side,
        ty = ((Math.floor(i / side) % side) * n) / side,
        tz = (Math.floor(i / (side * side)) * n) / side
      const x = Math.floor(tx),
        y = Math.floor(ty),
        z = Math.floor(tz)
      const u = step(tx - x),
        v = step(ty - y),
        w = step(tz - z)
      const line = (a, b) => grid(x, a, b) * (1 - u) + grid(x + 1, a, b) * u
      const layer = (b) => line(y, b) * (1 - v) + line(y + 1, b) * v
      values[i] += (layer(z) * (1 - w) + layer(z + 1) * w) * (4 / n)
    }
  }
  const bytes = Uint8Array.from(values, (x) => Math.round((x * 255) / 1.875))
  const volume = new T.Data3DTexture(bytes, side, side, side)
  volume.format = T.RedFormat
  volume.minFilter = volume.magFilter = T.LinearFilter
  volume.wrapS = volume.wrapT = volume.wrapR = T.RepeatWrapping
  volume.needsUpdate = true
  return volume
}
