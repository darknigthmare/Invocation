import * as T from 'three'

const tau = Math.PI * 2

// All masks are drawn locally. The random stream belongs to the architecture.
function paint(width, draw, height = width) {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const c = canvas.getContext('2d', { willReadFrequently: true })
  c.translate(width / 2, height / 2)
  c.scale(width / 2, width / 2)
  draw(c)
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function marble(rand) {
  // Seamless octaves with periodic border samples. Pack height gradients and
  // veins in the same texture to keep the stone pass to one lookup.
  const n = 512
  const values = new Float32Array(n * n)
  for (let k = 4; k <= n; k *= 2) {
    const layer = Float32Array.from({ length: k * k }, () => rand() - 0.5)
    const strength = k ** -0.25
    for (let y = 0; y < n; y++) {
      const row = (y * k) / n,
        iy = Math.floor(row),
        v = row - iy
      const a = iy * k,
        b = ((iy + 1) % k) * k
      for (let x = 0; x < n; x++) {
        const col = (x * k) / n,
          i = Math.floor(col),
          u = col - i,
          j = (i + 1) % k
        values[x + y * n] +=
          strength *
          ((layer[a + i] * (1 - u) + layer[a + j] * u) * (1 - v) +
            (layer[b + i] * (1 - u) + layer[b + j] * u) * v)
      }
    }
  }
  const bytes = new Uint8ClampedArray(n * n * 4)
  for (let i = 0; i < values.length; i++) {
    const v = values[i]
    bytes[4 * i] = 128 + (values[(i & ~(n - 1)) + ((i + 1) % n)] - v) * 410
    bytes[4 * i + 1] = 128 + (values[(i + n) % values.length] - v) * 410
    bytes[4 * i + 2] = 149 + v * 110 + 35 * Math.exp(-Math.abs(v + 0.1) * 60)
    bytes[4 * i + 3] = 255
  }
  const map = new T.DataTexture(new Uint8Array(bytes.buffer), n, n)
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.magFilter = T.LinearFilter
  map.minFilter = T.LinearMipmapLinearFilter
  map.generateMipmaps = true
  map.needsUpdate = true
  return map
}

function ring(c, radius, stroke, weight = 0.005, fill) {
  c.beginPath()
  c.arc(0, 0, radius, 0, tau)
  if (fill) {
    c.fillStyle = fill
    c.fill()
  }
  c.lineWidth = weight
  c.strokeStyle = stroke
  c.stroke()
}

function repeat(c, count, draw) {
  c.save()
  for (let i = 0; i < count; i++) {
    c.save()
    draw(i)
    c.restore()
    c.rotate(tau / count)
  }
  c.restore()
}

function star(c, n, interval, size) {
  c.beginPath()
  for (let i = 0; i <= n; i++) {
    const a = (tau * i * interval) / n
    c.lineTo(Math.sin(a) * size, -Math.cos(a) * size)
  }
  c.stroke()
}

export function sigil(rand) {
  return paint(1536, (c) => {
    c.lineJoin = 'round'
    c.lineCap = 'round'
    const ink = '#ffe4b2'

    for (const r of [0.97, 0.96, 0.93, 0.8, 0.785, 0.75, 0.49, 0.48, 0.25, 0.23, 0.17])
      ring(c, r, ink, r === 0.8 ? 0.008 : 0.004)
    repeat(c, 120, (i) => {
      c.fillStyle = ink
      c.fillRect(-0.002, 0.944, 0.004, 0.01)
      if (i % 2) c.fillRect(-0.002, 0.756, 0.004, 0.02)
    })
    repeat(c, 60, (i) => {
      c.translate(0, -0.864)
      if (i % 5 === 0) {
        ring(c, 0.03, ink)
        ring(c, 0.012, ink)
        return
      }
      // An alphabet of ligatures rather than an installed symbol font.
      c.beginPath()
      c.moveTo(0, -0.039)
      c.lineTo(0, 0.039)
      for (let k = 0; k < 3; k++) {
        const h = (k - 1) * 0.025,
          s = rand() < 0.5 ? -1 : 1
        c.moveTo(0, h)
        c.lineTo(s * 0.022, h + (rand() < 0.5 ? -0.016 : 0.016))
        if (rand() < 0.45) c.lineTo(0, h + 0.016)
      }
      c.stroke()
    })
    c.lineWidth = 0.006
    star(c, 7, 2, 0.75)
    star(c, 7, 3, 0.75)
    repeat(c, 7, () => {
      c.translate(0, -0.622)
      ring(c, 0.064, ink)
      ring(c, 0.051, ink)
      star(c, 4, 1, 0.04)
      ring(c, 0.01, ink)
    })
    c.lineWidth = 0.008
    star(c, 3, 1, 0.466)
    c.rotate(Math.PI)
    star(c, 3, 1, 0.466)
    c.lineWidth = 0.005
    repeat(c, 28, (i) => {
      c.beginPath()
      c.moveTo(0, 0.18)
      c.lineTo(0, i % 2 ? 0.22 : 0.21)
      c.stroke()
    })
    ring(c, 0.066, ink)
    c.beginPath()
    c.moveTo(-0.15, 0)
    c.quadraticCurveTo(0, 0.15, 0.15, 0)
    c.quadraticCurveTo(0, -0.15, -0.15, 0)
    c.stroke()
    ring(c, 0.016, ink, 0.01, ink)
    c.resetTransform()
    c.globalCompositeOperation = 'destination-over'
    c.shadowColor = '#ff431d'
    c.shadowBlur = 15
    c.drawImage(c.canvas, 0, 0)
  })
}

export function rose(rand) {
  return paint(1024, (c) => {
    const lead = '#081623',
      gold = '#efb76a',
      ice = '#beffff'
    ring(c, 1, lead, 0.025, lead)
    const palette = ['#26a7de', '#a2f6ff', '#5388dc', '#2b547e', '#192753', '#85dfee']
    repeat(c, 96, (i) => {
      c.translate(0, -0.927)
      c.fillStyle = i % 4 === 0 ? gold : palette[i % 6]
      c.fillRect(-0.026, -0.036, 0.052, 0.072)
    })
    for (const r of [0.98, 0.883, 0.855, 0.33]) ring(c, r, ice, 0.005)
    repeat(c, 16, (i) => {
      c.rotate(Math.PI / 16)
      c.translate(0, -0.766)
      ring(c, 0.076, ice, 0.009, i % 2 ? '#f18761' : '#4177b6')
      ring(c, 0.035, gold, 0.009, lead)
    })
    repeat(c, 16, (i) => {
      c.beginPath()
      c.moveTo(0, -0.848)
      c.bezierCurveTo(-0.16, -0.74, -0.08, -0.46, 0, -0.298)
      c.bezierCurveTo(0.08, -0.46, 0.16, -0.74, 0, -0.848)
      c.closePath()
      c.save()
      c.clip()
      c.fillStyle = ice
      c.fill()
      for (let k = 0; k < 80; k++) {
        const x = rand() * 0.19 - 0.095,
          y = -0.85 + rand() * 0.56
        c.fillStyle = palette[Math.floor(rand() * palette.length)]
        c.fillRect(x, y, 0.035, 0.075)
      }
      c.restore()
      c.lineWidth = 0.031
      c.strokeStyle = lead
      c.stroke()
      c.lineWidth = 0.004
      c.strokeStyle = ice
      c.stroke()
      c.translate(0, -0.682)
      ring(c, 0.046, lead, 0.012, i % 2 ? gold : ice)
      c.translate(0, 0.137)
      ring(c, 0.028, lead, 0.009, ice)
    })
    ring(c, 0.323, lead, 0.017, '#1c455a')
    ring(c, 0.316, gold, 0.009)
    repeat(c, 8, () => {
      c.translate(0, -0.213)
      ring(c, 0.074, ice, 0.008, '#51b5d8')
      ring(c, 0.044, lead, 0.009, ice)
    })
    ring(c, 0.156, lead, 0.016, gold)
    ring(c, 0.134, ice, 0.009, '#fff7dd')
    c.globalCompositeOperation = 'source-atop'
    for (let i = 0; i < 26000; i++) {
      c.fillStyle = rand() < 0.5 ? '#08213c33' : '#d6ecff13'
      c.fillRect(rand() * 2 - 1, rand() * 2 - 1, 0.012, 0.008)
    }
  })
}

export function banner() {
  return paint(
    256,
    (c) => {
      c.beginPath()
      c.moveTo(-1, -3)
      c.lineTo(1, -3)
      c.lineTo(1, 2.1)
      c.lineTo(0, 3)
      c.lineTo(-1, 2.1)
      c.closePath()
      c.clip()
      c.fillStyle = '#a11624'
      c.fillRect(-1, -3, 2, 6)
      const gold = '#f5b954'
      c.lineWidth = 0.1
      c.strokeStyle = gold
      c.stroke()
      c.scale(0.86, 0.95)
      c.lineWidth = 0.018
      c.stroke()
      c.translate(0, -0.7)
      ring(c, 0.7, gold, 0.03)
      ring(c, 0.62, gold, 0.015)
      star(c, 7, 3, 0.73)
      ring(c, 0.16, gold, 0.02)
      c.fillStyle = gold
      c.fillRect(-0.014, 0.68, 0.028, 2.3)
      c.translate(0, 2.1)
      star(c, 4, 1, 0.34)
      c.resetTransform()
      for (let i = 0; i < 256; i++) {
        c.fillStyle = 'rgba(12,2,8,' + (0.34 + 0.23 * Math.sin(i * 0.128) + 0.09 * Math.sin(i * 0.312)) + ')'
        c.fillRect(i, 0, 1, 768)
      }
    },
    768,
  )
}

export function glowMap() {
  return paint(128, (c) => {
    const gradient = c.createRadialGradient(0, 0, 0, 0, 0, 1)
    for (const [stop, alpha] of [
      [0, 1],
      [0.12, 0.66],
      [0.28, 0.29],
      [0.52, 0.092],
      [1, 0],
    ]) {
      gradient.addColorStop(stop, 'rgba(255,255,255,' + alpha + ')')
    }
    c.fillStyle = gradient
    c.fillRect(-1, -1, 2, 2)
  })
}

export function manuscript(rand) {
  return paint(256, (c) => {
    c.strokeStyle = '#843719'
    c.lineWidth = 0.014
    c.strokeRect(-0.9, -0.92, 1.8, 1.84)
    c.strokeRect(-0.84, -0.86, 1.68, 1.72)
    c.save()
    c.translate(0, -0.45)
    ring(c, 0.32, '#973315', 0.02)
    ring(c, 0.28, '#973315', 0.01)
    star(c, 7, 3, 0.28)
    c.restore()
    c.fillStyle = '#32100e'
    for (let i = 0; i < 10; i++)
      for (let j = 0; j < 52; j++) {
        if (rand() < 0.18) continue
        c.fillRect(j * 0.029 - 0.755, i * 0.081 - 0.045, 0.027, 0.02 + rand() * 0.037)
      }
  })
}
