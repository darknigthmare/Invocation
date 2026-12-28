import * as T from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'

const tiers = 6
const url = (file) => '/abime/' + file
async function read(file, signal) {
  const response = await fetch(url(file), { signal })
  if (!response.ok) throw Error(file + ' ' + response.status)
  return response
}

// Upload two texture arrays. Array slices repeat and mip independently, so
// a coarse sample cannot bleed iron filings into the next material.
// Albedo | height and tangent XY | roughness | occlusion.
export function pack(diff, norm, relief, base, finish, offset) {
  for (let i = 0; i < diff.length; i += 4) {
    const k = offset + i
    base[k] = diff[i]
    base[k + 1] = diff[i + 1]
    base[k + 2] = diff[i + 2]
    base[k + 3] = relief[i + 2]
    finish[k] = norm[i]
    finish[k + 1] = norm[i + 1]
    finish[k + 2] = relief[i + 1]
    finish[k + 3] = relief[i]
  }
}

async function tiled(size, signal) {
  const stride = size * size * 4
  const color = new Uint8Array(stride * tiers)
  const relief = new Uint8Array(stride * tiers)
  async function layer(i) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = size
    const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true })
    ctx.translate(0, size)
    ctx.scale(1, -1)
    ctx.imageSmoothingQuality = 'high'
    async function pixels(role) {
      const response = await read(`${i}-${role}.webp`, signal)
      const image = await createImageBitmap(await response.blob(), { colorSpaceConversion: 'none' })
      try {
        ctx.drawImage(image, 0, 0, size, size)
        return ctx.getImageData(0, 0, size, size).data
      } finally {
        image.close()
      }
    }
    const maps = await Promise.all(['albedo', 'normal', 'relief'].map(pixels))
    pack(...maps, color, relief, i * stride)
    canvas.width = canvas.height = 1
  }
  // Two tiles in flight at a time limit mobile decoder and readback memory.
  for (let i = 0; i < tiers; i += 2) await Promise.all([layer(i), layer(i + 1)])
  return [color, relief].map((data, index) => {
    const texture = new T.DataArrayTexture(data, size, size, tiers)
    texture.colorSpace = index ? T.NoColorSpace : T.SRGBColorSpace
    texture.wrapS = texture.wrapT = T.RepeatWrapping
    texture.magFilter = T.LinearFilter
    texture.minFilter = T.LinearMipmapLinearFilter
    texture.generateMipmaps = true
    texture.needsUpdate = true
    return texture
  })
}

async function panorama(name, signal) {
  const response = await read(name + '.hdr', signal)
  const raw = new HDRLoader().parse(await response.arrayBuffer())
  const { data, width, height, type } = raw
  // Preserve the photographed sky's dynamic range and the colour of the
  // light source, but bound its contribution to the half-float bloom pass.
  for (let i = 0; i < data.length; i += 4) {
    const peak = T.DataUtils.fromHalfFloat(Math.max(data[i], data[i + 1], data[i + 2]))
    if (peak <= 32) continue
    for (let k = i; k < i + 3; k++)
      data[k] = T.DataUtils.toHalfFloat((T.DataUtils.fromHalfFloat(data[k]) * 32) / peak)
  }
  const map = new T.DataTexture(data, width, height, T.RGBAFormat, type)
  map.colorSpace = T.LinearSRGBColorSpace
  map.wrapS = T.RepeatWrapping
  map.flipY = true
  map.magFilter = map.minFilter = T.LinearFilter
  map.mapping = T.EquirectangularReflectionMapping
  map.needsUpdate = true
  return map
}
export async function atmosphereMaps(dark, quality, signal) {
  const side = quality < 0.75 ? 256 : quality < 1 ? 512 : 768
  const [[base, finish], vault, sky, moon] = await Promise.all([
    dark ? tiled(side, signal) : [],
    dark ? panorama('vault', signal) : null,
    panorama('sky', signal),
    panorama('moon', signal),
  ])
  const resources = [base, finish, vault, sky, moon].filter(Boolean)
  return { base, finish, vault, sky, moon, dispose: () => resources.forEach((tex) => tex.dispose()) }
}
