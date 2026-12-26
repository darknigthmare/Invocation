import * as T from 'three'
import { gold, bronze, ebony } from './depot-light.js'

const tau = Math.PI * 2

// The winged scales of the guild. Each coloured pane is cut from a
// procedural mask. The deep copper tracery is separate from the glass.
function medallion(rand) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = 1024
  const c = canvas.getContext('2d')
  c.translate(512, 512)
  const lead = '#120d21',
    amber = '#ffb562',
    light = '#ffedbd'
  const palette = ['#5960ba', '#352f6c', '#1c4868', '#ca4c67', '#e6874f', '#7b3b93', '#368ea2', '#faae6e']
  function circle(x, y, r, stroke, w, fill) {
    c.beginPath()
    c.arc(x, y, r, 0, tau)
    if (fill) {
      c.fillStyle = fill
      c.fill()
    }
    c.strokeStyle = stroke
    c.lineWidth = w
    c.stroke()
  }
  function path(d, stroke, w, fill) {
    const p = new Path2D(d)
    if (fill) {
      c.fillStyle = fill
      c.fill(p)
    }
    c.strokeStyle = stroke
    c.lineWidth = w
    c.stroke(p)
  }
  circle(0, 0, 510, amber, 9, lead)
  circle(0, 0, 489, light, 4)
  for (let i = 0; i < 24; i++) {
    c.rotate(tau / 24)
    const petal = 'M0 -232 Q-123 -374 0 -478 Q123 -374 0 -232Z'
    path(petal, lead, 8, palette[i % 2 ? 0 : 1])
    path(petal, light, 2.4)
    for (let j = 0; j < 4; j++) {
      const y = -431 + j * 43
      path(`M0 ${y - 36}l33 37 -33 36 -33 -36Z`, lead, 4, palette[Math.floor(rand() * palette.length)])
    }
    circle(0, -441, 18, lead, 7, i % 3 ? amber : '#9af4ed')
    circle(0, -441, 21, light, 2)
    circle(0, -365, 13, light, 3, lead)
  }
  circle(0, 0, 313, lead, 13, lead)
  circle(0, 0, 309, amber, 6)
  const sky = c.createLinearGradient(0, -280, 0, 280)
  sky.addColorStop(0, '#2c256b')
  sky.addColorStop(0.58, '#b1466e')
  sky.addColorStop(1, '#f89445')
  circle(0, 0, 281, light, 4, sky)
  for (let i = 0; i < 60; i++) {
    c.rotate(tau / 60)
    path('M0 -279 L0 -132', lead, 3)
    path(i % 5 ? 'M0 -300 L0 -294' : 'M0 -307 L0 -284', amber, 6)
  }
  circle(0, 0, 181, lead, 12, amber)
  circle(0, 0, 166, light, 6)
  circle(0, 0, 129, lead, 5, light)
  for (const s of [-1, 1]) {
    c.save()
    c.scale(s, 1)
    // Swept raven wings framing a double balance.
    for (let i = 0; i < 5; i++) {
      const feather = `M12 24 Q91 ${-42 + i * 12} ${271 - 6 * i} ${-159 + i * 38} Q${224 - i * 13} ${19 + 42 * i} 12 68Z`
      path(feather, lead, 9, ['#234278', '#267294', '#39b1be', '#7ddce1', '#f8c573'][i])
      path(feather, amber, 2)
    }
    path('M0 -62 L128 -62 M130 -61 L64 75 H196 L130 -61', lead, 12)
    path('M0 -62 L128 -62 M130 -61 L64 75 H196 L130 -61', light, 4)
    path('M59 75 H202 Q130 200 59 75Z', lead, 9, amber)
    circle(130, -63, 12, lead, 6, light)
    c.restore()
  }
  path('M0 -244 L32 -102 L12 174 L64 208 H-64 L-12 174 L-32 -102Z', lead, 13, '#24627d')
  circle(0, -61, 47, lead, 11, amber)
  circle(0, -61, 26, light, 5, lead)
  for (let i = 0; i < 26000; i++) {
    c.fillStyle = rand() < 0.52 ? '#ffe9c917' : '#3514362b'
    c.fillRect(rand() * 1024 - 512, rand() * 1024 - 512, 6, 6)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  return map
}

export function roseWindow(root, tools, rand, billboard) {
  const { box, ring, gem, column } = tools
  const y = 3.68,
    z = -4.38
  const glass = new T.Mesh(
    new T.CircleGeometry(1.918, 96),
    new T.MeshBasicMaterial({
      map: medallion(rand),
      color: new T.Color(1.83, 1.52, 1.71),
    }),
  )
  glass.position.set(0, y, z)
  root.add(glass)
  for (const [r, w, c] of [
    [1.94, 0.087, bronze],
    [1.86, 0.014, gold],
    [2.12, 0.148, ebony],
    [2.24, 0.037, gold],
    [1.139, 0.028, bronze],
  ]) {
    ring(0, y, z + 0.035, r, w, c, false, 96)
  }
  for (let i = 0; i < 24; i++) {
    const a = (tau * (i + 0.5)) / 24
    box(1.505 * Math.sin(a), y + 1.505 * Math.cos(a), z + 0.04, 0.035, 0.761, 0.072, bronze, -a)
    gem(
      2.107 * Math.sin(a),
      y + 2.107 * Math.cos(a),
      z + 0.165,
      0.081,
      0.081,
      i % 3 ? gold : 0x9fe5eb,
      i % 3 ? 1 : 4,
    )
  }
  for (const s of [-1, 1]) {
    column(s * 2.35, 2.1, z + 0.122, 0.19, 4.2, ebony, 0.162)
    for (const h of [0.96, 1.15, 3.54, 3.68]) column(s * 2.35, h, z + 0.122, 0.232, 0.064, gold)
  }
  billboard(0, y, z + 0.31, 9.3, 9.2, 0xff8063, 0.24)
}
