// Offline conversion of tiled scans from Poly Haven, licensed under CC0.
// Input is a directory of 1K JPG diffuse / nor_gl / arm / disp and HDR
// files. No API key, account or network is required to build or play.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { FloatType } from 'three'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'

const [, , source, target] = process.argv
if (!source || !target) throw Error('node web/bake-abime.mjs SOURCE DESTINATION')
mkdirSync(target, { recursive: true })
const surfaces = [
  'dark_rock_02',
  'rock_face_03',
  'rust_coarse_01',
  'dark_wood',
  'brown_leather',
  'lichen_rock',
]

// Keep normals and colour separate. Filtering the scalar maps at half
// resolution trims the download without introducing seams in the normals.
for (const [i, id] of surfaces.entries()) {
  const get = (kind, k = kind) => {
    const files = [join(source, `${id}_${kind}_1k.jpg`), join(source, `${id}.${k}.jpg`)]
    const path = files.find((v) => existsSync(v))
    if (!path) throw Error('Missing ' + files[0])
    return path
  }
  const opts = ['-strip', '-define', 'webp:method=6', '-define', 'webp:use-sharp-yuv=true']
  function bake(name, args, quality) {
    execFileSync('convert', [
      ...args,
      ...opts,
      '-quality',
      String(quality),
      join(target, `${i}-${name}.webp`),
    ])
  }
  bake('albedo', [get('diff'), '-resize', '768x768!'], 88)
  bake('normal', [get('nor_gl', 'normal'), '-resize', '768x768!'], 94)
  // Red = ambient occlusion, green = roughness, blue = relief. The
  // metal response comes from the object, under a dielectric oxide layer.
  bake(
    'relief',
    [
      '(',
      get('arm'),
      '-channel',
      'RG',
      '-separate',
      '+channel',
      ')',
      '(',
      get('disp'),
      '-channel',
      'R',
      '-separate',
      '+channel',
      ')',
      '-set',
      'colorspace',
      'sRGB',
      '-combine',
      '-resize',
      '512x512!',
    ],
    91,
  )
}

// Downsample radiance in linear space. A tone-mapped JPG cannot retain a
// small bright window when sampled through a rough specular lobe.
const loader = new HDRLoader().setDataType(FloatType)
const readHDR = (b) => loader.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))
for (const [file, out] of [
  ['gothic_manor_02', 'vault'],
  ['qwantani_moonrise_puresky', 'moon'],
  ['kloofendal_overcast_puresky', 'sky'],
]) {
  const raw = [join(source, file + '_1k.hdr'), join(source, file + '.hdr')].find((k) => existsSync(k))
  if (!raw) throw Error('Missing ' + file)
  const { data, width, height } = readHDR(readFileSync(raw))
  if (width !== 1024 || height !== 512) throw Error('1K panorama expected')
  const w = width / 2,
    h = height / 2
  const head = Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${h} +X ${w}\n`)
  const pixels = Buffer.alloc(w * h * 4)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = (y * width + x) * 8
      const rgb = [0, 1, 2].map(
        (c) => (data[p + c] + data[p + c + 4] + data[p + c + width * 4] + data[p + c + width * 4 + 4]) / 4,
      )
      const power = Math.max(...rgb)
      if (power < 1e-31) continue
      const exp = Math.ceil(Math.log2(power))
      const k = 4 * (y * w + x)
      for (let i = 0; i < 3; i++) pixels[k + i] = Math.min(255, Math.round(rgb[i] * 255 * 2 ** -exp))
      pixels[k + 3] = exp + 128
    }
  const result = Buffer.concat([head, pixels])
  const check = readHDR(result).data
  let peak = 0,
    lux = 0
  for (let i = 0; i < check.length; i += 4) {
    const l = check[i] * 0.2126 + check[i + 1] * 0.7152 + check[i + 2] * 0.0722
    peak = Math.max(peak, l)
    lux += l / (w * h)
  }
  console.log(file, `peak ${peak}, mean ${lux}`)
  if (!(peak > 1 && lux > 0)) throw Error('HDR lost')
  writeFileSync(join(target, out + '.hdr'), result)
}
