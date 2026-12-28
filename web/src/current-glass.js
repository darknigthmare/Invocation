import * as T from 'three'
import { casting } from './metalwork.js'
import { shapes } from './current-grotto.js'
import { PITCH, location, dest } from './current-rules.js'
import { attach } from './retort-cabinet.js'

const { sin, cos, PI } = Math
const halves = [-1, 1]
const tones = [0xff9a32, 0x33f6ff]
const mark = (i, c, put, z, s) => {
  if (i === 0) {
    for (let k = 0; k < 4; k++) {
      const a = (k * PI) / 2 + PI / 4
      put('box', c, 0.091 * s * sin(a), 0.091 * s * cos(a), z, 0.216 * s, 0.039 * s, 0.029 * s, 0, 0, -a)
    }
  } else {
    for (let k = 0; k < 12; k++) {
      const a = 0.932 + (k * 4.419) / 11
      put('rivet', c, 0.104 * s * cos(a), 0.104 * s * sin(a), z, 0.058 * s, 0.058 * s, 0.028 * s)
    }
  }
}

export function pad(table, m) {
  const { put, finish } = casting(table, shapes)
  for (const [j, l] of [6.231, 6.158, 6.031, 5.941, 5.758].entries())
    put('tile', [m.brass, m.blue, m.gold, m.steel, m.abyss][j], 0, 0, -0.331 + j * 0.043, l, l, 0.197)
  for (let i = 0; i < 49; i++) {
    const [x, y] = location(i)
    const layer = i % 2 ? m.abyss : m.tile
    put('tile', layer, x, y, -0.079, PITCH * 0.969, PITCH * 0.969, 0.158)
    put('rivet', m.brass, x, y, -0.007, 0.089, 0.089, 0.046)
    if (i % 7 !== 6 && i < 42) {
      put('box', m.gold, x + 0.5 * PITCH, y - 0.5 * PITCH, 0.002, 0.071, 0.071, 0.013, 0, 0, PI / 4)
    }
  }
  for (const s of halves) {
    for (let i = -3; i <= 3; i++) {
      for (const [x, y, a] of [
        [PITCH * i, 2.919 * s, 0],
        [2.919 * s, PITCH * i, PI / 2],
      ]) {
        put('box', m.brass, x, y, -0.07, 0.407, 0.071, 0.116, 0, 0, a)
        put('rivet', m.gold, x, y, -0.006, 0.086, 0.093, 0.027)
        for (const d of halves)
          put('rivet', m.pearl, x + cos(a) * d * 0.181, y + sin(a) * d * 0.181, -0.013, 0.051, 0.054, 0.042)
      }
    }
    for (const k of halves) {
      const x = 2.932 * k,
        y = 2.931 * s
      put('disk', m.brass, x, y, 0.018, 0.341, 0.133, 0.341, PI / 2)
      put('disk', m.abyss, x, y, 0.081, 0.271, 0.025, 0.271, PI / 2)
      put('bead', m.pearl, x, y, 0.103, 0.188, 0.186, 0.1)
      for (let d = 0; d < 6; d++) {
        const a = (d * PI) / 3
        put('rivet', m.gold, x + 0.114 * cos(a), y + 0.114 * sin(a), 0.117, 0.05, 0.05, 0.046)
      }
    }
  }
  finish()
}

function egg(phase, i) {
  const lit = new T.Color(tones[i])
  const hue = new T.Color(i ? 0x007fad : 0xeb451c)
  const skin = new T.MeshPhysicalMaterial({
    roughness: 0.121,
    metalness: 0.211,
    iridescence: 0.857,
    clearcoat: 1,
    clearcoatRoughness: 0.074,
    color: hue,
    emissive: lit,
    emissiveIntensity: 0.144,
  })
  skin.onBeforeCompile = (shader) => {
    shader.uniforms.pulseColor = { value: lit }
    shader.uniforms.drift = phase
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
       uniform float drift;
       uniform vec3 pulseColor;`,
      )
      .replace(
        '#include <opaque_fragment>',
        `
       vec3 viewR=normalize(vViewPosition);
       float facing=clamp(dot(viewR,normal),0.,1.);
       vec3 path=refract(-viewR,normal,.71);
       // Integrate light through five slices of the curved meniscus.
       vec3 glow=vec3(0.);
       for(int j=0;j<5;j++){
          float f=(float(j)+.5)*.2;
          vec3 q=normal+1.83*f*path;
          q.xy+=.051*sin(8.*q.yx+drift);
          float spiral=abs(length(q.xy)-(.384+.119*sin(4.5*q.z+drift*1.737)+.084*cos(q.x*11.+drift*1.867)));
          float mantle=exp(-19.*spiral);
          float heart=exp(-9.1*dot(q,q));
          glow+=pulseColor*(.284*mantle+.574*heart);
       }
       outgoingLight+=glow+.89*pulseColor*pow(1.-facing,1.67);
       #include <opaque_fragment>`,
      )
  }
  return skin
}

function stones(parent, m) {
  const pieces = []
  for (const [shape, material, w, h, d, z, tilt] of [
    ['disk', m.brass, 0.674, 0.093, 0.674, 0.051, PI / 2],
    ['disk', m.blue, 0.586, 0.072, 0.586, 0.111, PI / 2],
    ['fillet', m.gold, 0.238, 0.238, 1, 0.151, 0],
    ['bead', m.pearl, 0.441, 0.441, 0.403, 0.18, 0],
    ['fillet', m.copper, 0.176, 0.176, 0.574, 0.284, 0],
  ]) {
    const part = new T.InstancedMesh(shapes[shape](), material, 14)
    part.count = 0
    part.frustumCulled = false
    part.castShadow = part.receiveShadow = true
    parent.add(part)
    pieces.push({ part, w, h, d, z, tilt })
  }
  const pose = new T.Object3D()
  let previous
  return (rocks) => {
    const signature = rocks.join(',')
    if (previous === signature) return
    previous = signature
    for (const { part, w, h, d, z, tilt } of pieces) {
      part.count = rocks.length
      pose.rotation.x = tilt
      pose.scale.set(w, h, d)
      rocks.forEach((v, j) => {
        pose.position.set(...location(v), z)
        pose.updateMatrix()
        part.setMatrixAt(j, pose.matrix)
      })
      part.instanceMatrix.needsUpdate = true
      part.computeBoundingSphere()
    }
  }
}

function glyph(parent, i, m, tint) {
  const group = new T.Group()
  parent.add(group)
  const { put, finish } = casting(group, shapes)
  put('disk', m.blue, 0, 0, 0, 0.722, 0.041, 0.722, PI / 2)
  put('ridge', m.gold, 0, 0, 0.024, 0.357, 0.357, 0.471)
  put('fillet', tint, 0, 0, 0.042, 0.312, 0.312, 0.47)
  mark(i, tint, put, 0.062, 1.411)
  for (let j = 0; j < 8; j++) {
    const a = (PI * j) / 4
    put('box', tint, sin(a) * 0.249, cos(a) * 0.249, 0.055, 0.044, 0.032, 0.024, 0, 0, -a)
  }
  finish()
  return group
}

export function currents(parent, m, clock) {
  const blocks = stones(parent, m)
  const names = [m.amber, m.aqua]
  const channels = [0, 1].map((i) => {
    const tint = names[i]
    const g = new T.Group()
    parent.add(g)
    const droplet = attach(g, egg(clock, i), new T.SphereGeometry(0.291, 36, 24), 0, 0, 0)
    const { put, finish } = casting(g, shapes)
    put('disk', m.night, 0, 0, 0.271, 0.327, 0.023, 0.327, PI / 2)
    put('fillet', m.gold, 0, 0, 0.291, 0.164, 0.164, 0.243)
    mark(i, tint, put, 0.306, 1)
    finish()
    const door = glyph(parent, i, m, tint)
    const focus = attach(parent, tint, new T.TorusGeometry(0.343, 0.016, 8, 56), 0, 0, 0.051)
    const marker = attach(parent, tint, new T.TorusGeometry(0.191, 0.016, 6, 36), 0, 0, 0.023)
    return { g, droplet, door, focus, marker }
  })
  const from = new T.Group()
  parent.add(from)
  const { put, finish } = casting(from, shapes)
  for (let j = 0; j < 8; j++) {
    const a = (PI * j) / 4
    put('box', j % 2 ? m.amber : m.aqua, 0.321 * sin(a), 0.321 * cos(a), 0.074, 0.146, 0.039, 0.037, 0, 0, -a)
  }
  put('ridge', m.gold, 0, 0, 0.051, 0.371, 0.371, 0.611)
  finish()
  const options = Array.from({ length: 4 }, (_, j) => {
    const arrow = new T.Group()
    parent.add(arrow)
    const { put, finish } = casting(arrow, shapes)
    for (const s of halves)
      put('box', m.sign, 0.058 * s, -0.013, 0.058, 0.176, 0.044, 0.039, 0, 0, -0.733 * s)
    finish()
    arrow.rotation.z = (-j * PI) / 2
    return arrow
  })
  function choose(board, who, highlight) {
    blocks(board.rocks)
    const joined = board.goal[0] === board.goal[1]
    from.visible = joined
    if (joined) from.position.set(...location(board.goal[0]), 0)
    for (const [i, { door, focus, marker }] of channels.entries()) {
      door.visible = !joined
      door.position.set(...location(board.goal[i]), 0.028)
      focus.visible = i === who && !board.ready
      marker.visible = highlight != null && highlight >> 2 === i && dest(board, highlight) !== null
      if (marker.visible) marker.position.set(...location(dest(board, highlight)), 0.048)
    }
    for (const [j, arrow] of options.entries()) {
      const endpoint = dest(board, who * 4 + j)
      arrow.visible = endpoint !== null
      if (arrow.visible) {
        arrow.position.set(...location(endpoint), 0.059)
        if (board.goal.includes(endpoint)) {
          arrow.position.x += 0.216
          arrow.position.y += 0.215
          arrow.scale.setScalar(0.68)
        } else arrow.scale.setScalar(1)
      }
    }
  }
  return { choose, channels }
}

export function inks(m) {
  for (const [i, k] of ['amber', 'aqua'].entries()) {
    m[k] = new T.MeshStandardMaterial({
      color: tones[i],
      emissive: tones[i],
      emissiveIntensity: 2.27,
      roughness: 0.188,
      metalness: 0.341,
    })
  }
  m.sign = new T.MeshBasicMaterial({ color: 0xb8dae4 })
}
