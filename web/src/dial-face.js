import * as T from 'three'
import { attach } from './retort-cabinet.js'
import { casting } from './metalwork.js'
import { digits, position, stop, ringRadius } from './dial-rules.js'

const { sin, cos, PI } = Math
function sheet(size) {
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const pen = canvas.getContext('2d')
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  pen.translate(size / 2, size / 2)
  pen.scale(size / 2, size / 2)
  pen.textAlign = 'center'
  pen.textBaseline = 'middle'
  return { pen, map }
}
function orb(p, r, stroke, w, fill = null, x = 0, y = 0) {
  p.beginPath()
  p.arc(x, y, r, 0, 2 * PI)
  if (fill) {
    p.fillStyle = fill
    p.fill()
  }
  p.strokeStyle = stroke
  p.lineWidth = w
  p.stroke()
}
function numerals() {
  const { pen: p, map } = sheet(1024)
  p.fillStyle = '#201325'
  p.fillRect(-1, -1, 2, 2)
  const gradient = p.createRadialGradient(0.1, -0.38, 0.2, 0, 0, 1.116)
  gradient.addColorStop(0, '#ffecb6')
  gradient.addColorStop(1, '#da9f58')
  orb(p, 0.992, '#331314', 0.03, gradient)
  orb(p, 0.925, '#c68b4b', 0.008)
  orb(p, 0.844, '#8e6029', 0.015, '#401912')
  orb(p, 0.802, '#dabb80', 0.007, '#230f13')
  for (let i = 0; i < 180; i++) {
    const a = (PI * i) / 90,
      w = i % 15 ? 0.004 : 0.01
    orb(p, 0.003, '#895124', w, null, cos(a) * 0.96, sin(a) * 0.96)
  }
  for (const d of digits) {
    const [x, y] = position(d, ringRadius / 1.211)
    orb(p, 0.149, '#ce9a5d', 0.014, '#ffe8b6', x, -y)
    orb(p, 0.128, '#ad7846', 0.004, null, x, -y)
    p.save()
    p.translate(x, -y)
    p.scale(0.001, 0.001)
    p.font = 'bold 209px Georgia, serif'
    p.fillStyle = '#221326'
    p.fillText(d, 0, 11)
    p.restore()
  }
  return new T.MeshStandardMaterial({ map, metalness: 0.18, roughness: 0.421 })
}
function enamel() {
  const { pen: p, map } = sheet(512)
  const finish = new T.MeshStandardMaterial({
    map,
    emissiveMap: map,
    emissive: 0xffffff,
    emissiveIntensity: 0.31,
    roughness: 0.244,
    metalness: 0.24,
  })
  function read(dial, active, mark) {
    const ink = active ? '#ffcd72' : '#72fce5'
    p.fillStyle = '#110d18'
    p.fillRect(-1, -1, 2, 2)
    orb(p, 0.927, ink, 0.014, '#211926')
    orb(p, 0.856, '#946541', 0.009, '#0e111f')
    for (let i = 0; i < 40; i++) {
      const a = (i * PI) / 20
      orb(p, 0.008, '#dea354', 0.005, i < mark * 4 ? ink : null, 0.879 * cos(a), 0.879 * sin(a))
    }
    p.save()
    p.scale(0.001, 0.001)
    p.font = 'bold 121px Georgia, serif'
    p.fillStyle = '#ffd191'
    p.fillText('A B Y S S E', 0, -485)
    p.font = 'bold 112px Georgia, serif'
    p.fillText('•   X   •', 0, 508)
    p.font = 'bold 466px Georgia, serif'
    for (let i = 0; i < 3; i++) {
      const x = (i - 1) * 439
      p.fillStyle = '#241d24'
      p.fillRect(x - 181, -296, 362, 592)
      p.strokeStyle = '#8c5e3a'
      p.lineWidth = 11
      p.strokeRect(x - 181, -296, 362, 592)
      p.fillStyle = ink
      p.shadowColor = ink
      p.shadowBlur = 6
      p.fillText(dial[i] ?? '·', x, 25)
      p.shadowBlur = 0
    }
    p.restore()
    map.needsUpdate = true
  }
  return { read, finish }
}

function perforated() {
  const shape = new T.Shape()
  shape.absarc(0, 0, 1.053, 0, Math.PI * 2, false)
  for (const [x, y, r] of [[0, 0, 0.528], ...digits.map((d) => [...position(d), 0.169])]) {
    const hole = new T.Path()
    hole.absarc(x, y, r, 0, Math.PI * 2, true)
    shape.holes.push(hole)
  }
  return new T.ExtrudeGeometry(shape, {
    depth: 0.043,
    bevelEnabled: true,
    bevelSize: 0.012,
    bevelThickness: 0.014,
    bevelSegments: 2,
    curveSegments: 26,
  })
}

export function dialFace(plate, m) {
  const drum = new T.Group()
  drum.name = 'Finger wheel'
  plate.add(drum)
  const { put, finish } = casting(plate)
  for (const [z, r, metal] of [
    [-0.27, 1.32, m.black],
    [-0.186, 1.29, m.brass],
    [-0.103, 1.24, m.blue],
    [-0.029, 1.216, m.gold],
    [0.078, 0.557, m.copper],
    [0.147, 0.517, m.black],
  ]) {
    put('rib', metal, 0, 0, z, 2 * r, 0.119, 2 * r, PI / 2)
    put('circ', metal === m.gold ? m.copper : m.gold, 0, 0, z + 0.061, r * 0.985, r * 0.985, r * 0.674)
  }
  for (let i = 0; i < 40; i++) {
    const a = (i * PI) / 20
    put('pin', i % 4 ? m.brass : m.wire, 1.28 * cos(a), 1.28 * sin(a), -0.143, 0.059, 0.059, 0.085, 0, 0, a)
  }
  attach(plate, numerals(), new T.CircleGeometry(1.211, 144), 0, 0, 0.043)
  attach(drum, m.brass, perforated(), 0, 0, 0.091)
  const rotary = casting(drum, { rim: () => new T.TorusGeometry(1, 0.071, 6, 36) })
  for (const digit of digits) {
    const [x, y] = position(digit)
    rotary.put('rim', m.gold, x, y, 0.149, 0.174, 0.174, 0.168)
    rotary.put('pin', m.copper, x * 0.757, y * 0.757, 0.148, 0.06, 0.076, 0.036, 0, 0, Math.atan2(y, x))
  }
  for (let i = 0; i < 54; i++) {
    const a = (i * PI) / 27
    rotary.put('pin', m.black, 0.599 * cos(a), 0.599 * sin(a), 0.149, 0.074, 0.032, 0.015, 0, 0, a)
  }
  rotary.put('circ', m.gold, 0, 0, 0.156, 1.051, 1.051, 0.91)
  rotary.finish()
  const screen = enamel()
  attach(plate, screen.finish, new T.CircleGeometry(0.469, 80), 0, 0, 0.218)
  put('circ', m.gold, 0, 0, 0.217, 0.472, 0.472, 0.912)
  put('circ', m.brass, 0, 0, 0.219, 0.449, 0.449, 0.575)
  // Finger stop immediately after digit 1.
  const a = stop - 0.211
  put('box', m.gold, 0.962 * cos(a), 0.962 * sin(a), 0.224, 0.5, 0.136, 0.096, 0, 0, a)
  put('rib', m.copper, 1.133 * cos(a), 1.133 * sin(a), 0.14, 0.136, 0.212, 0.136, PI / 2)
  put('pin', m.wire, 0.822 * cos(a), 0.822 * sin(a), 0.276, 0.082, 0.068, 0.038, 0, 0, a)
  finish()
  return {
    drum,
    read: screen.read,
    maps: [
      screen.finish.map,
      plate.children.find((o) => o.material?.map && o.material !== screen.finish)?.material.map,
    ],
  }
}
