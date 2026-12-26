import * as T from 'three'
import { pi, tau, sides, gold, bronze, iron, stone, sky } from './whisper-architecture-material.js'

// A nocturnal moth in leaded glass. The wings extend beyond the stone
// perimeter of the rose, in a second pair of narrow, fan-shaped lights.
export function nocturne(rand) {
  const canvas = document.createElement('canvas')
  canvas.width = 1536
  canvas.height = 1024
  const c = canvas.getContext('2d')
  c.translate(768, 512)
  const lead = '#080e27',
    milk = '#ffedcd',
    honey = '#efac5a',
    aqua = '#7befff'
  const panes = ['#1b436b', '#294788', '#168ea5', '#45cad7', '#473990', '#5f6aba', '#8c9fde', '#c16b84']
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
    c.lineWidth = w
    c.strokeStyle = stroke
    c.stroke(p)
  }
  function repeat(n, draw) {
    c.save()
    for (let i = 0; i < n; i++) {
      c.save()
      draw(i)
      c.restore()
      c.rotate(tau / n)
    }
    c.restore()
  }
  circle(0, 0, 492, lead, 17, lead)
  circle(0, 0, 478, honey, 5)
  repeat(96, (i) => {
    path('M-16 -468 L15 -468 L14 -436 L-14 -436Z', lead, 3, panes[(i * 5) % 7])
    if (i % 3 === 0) path('M0 -469 L11 -453 L0 -438 L-11 -453Z', milk, 2, honey)
  })
  circle(0, 0, 433, aqua, 4)
  repeat(16, (i) => {
    const d = 'M0 -422 Q-115 -363 0 -208 Q115 -363 0 -422Z'
    path(d, lead, 9, panes[i % 2 ? 1 : 4])
    path(d, aqua, 2)
    c.save()
    c.clip(new Path2D(d))
    for (let j = 0; j < 12; j++) {
      const x = ((j % 3) - 1) * 38,
        y = Math.floor(j / 3) * 40 - 347
      path(`M${x} ${y - 37}l36 36 -36 38 -36 -38Z`, lead, 5, panes[Math.floor(rand() * 7)])
    }
    c.restore()
    circle(0, -373, 24, lead, 6, i % 2 ? honey : aqua)
    circle(0, -373, 18, milk, 3, panes[i % 2 ? 7 : 2])
    circle(0, -373, 9, lead, 5, i % 2 ? milk : aqua)
    c.rotate(pi / 16)
    const cusp = 'M0 -429 Q-60 -361 0 -334 Q60 -361 0 -429Z'
    path(cusp, lead, 9, panes[i % 2 ? 2 : 5])
    path(cusp, honey, 2)
    path('M0 -394 L15 -366 L0 -346 L-15 -366Z', lead, 4, i % 2 ? milk : aqua)
  })
  const dusk = c.createLinearGradient(0, -329, 0, 313)
  dusk.addColorStop(0, '#2ea5b0')
  dusk.addColorStop(0.38, '#1c478e')
  dusk.addColorStop(0.61, '#382369')
  dusk.addColorStop(1, '#180f35')
  circle(0, 0, 292, lead, 15, dusk)
  for (const r of [297, 285, 267, 183]) circle(0, 0, r, honey, 4)
  repeat(48, (i) => {
    path('M0 -265 L0 -180', lead, 4)
    if (i % 2 === 0) path('M0 -263L17 -207L0 -189L-17 -207Z', lead, 6, i % 4 ? '#5ea1d3' : '#2790b7')
    circle(0, -277, i % 3 ? 3 : 6, milk, 2)
  })
  circle(0, 0, 161, milk, 5, '#18385c')
  repeat(12, (i) => {
    path('M0 -153 C-98 -100 -36 -60 0 -34 C36 -60 98 -100 0 -153Z', honey, 4, i % 2 ? '#156997' : '#2e396e')
  })
  for (const s of sides) {
    c.save()
    c.scale(s, 1)
    // Each small lancet shares a rib with its neighbour. Split the
    // feathers across their length into darker glass and silver tips.
    const border = 'M139 46 C264 -87 555 -97 742 -348 Q754 71 262 248 Q216 160 139 46Z'
    path(border, lead, 23, lead)
    path(border, honey, 5)
    const colors = ['#93def8', '#55b4da', '#4188c7', '#355cae', '#543c88', '#8b5a9b', '#e89070']
    for (let j = 6; j >= 0; j--) {
      const x = 723 - j * j * 8.15,
        y = -291 + j * 87 - j * j * 1.72
      const u = 162 + j * 15,
        v = 42 + j * 31
      const d = `M${u} ${v} C${u + 130} ${v - 117} ${x - 133} ${y + 166} ${x} ${y} Q${x - 73} ${y + 225} ${u} ${v + 24}Z`
      path(d, lead, 14, colors[j])
      c.save()
      c.clip(new Path2D(d))
      for (let k = 0; k < 8; k++) {
        const a = u + ((k + 0.5) * (x - u)) / 8
        path(`M${a - 48} -420Q${a + 56} 29 ${a - 38} 320`, lead, 5)
      }
      c.restore()
      path(d, milk, 2.1)
    }
    const lobe = 'M125 -1 Q309 -216 514 -146 Q441 97 202 138Z'
    path(lobe, lead, 15, '#184076')
    path(lobe, honey, 5)
    for (let j = 0; j < 3; j++) {
      const x = 284 + j * 68,
        y = 11 - j * 47
      circle(x, y, 39, lead, 8, j === 1 ? aqua : panes[5])
      circle(x, y, 32, honey, 3)
      path(`M${x} ${y - 30}l18 30 -18 30 -18 -30Z`, lead, 5, j === 1 ? milk : '#f69d67')
    }
    path('M149 63 Q190 -71 356 -140 Q242 -105 164 -39Z', honey, 4, '#37a4cd')
    c.restore()
  }
  c.globalCompositeOperation = 'source-atop'
  for (let i = 0; i < 42000; i++) {
    c.fillStyle = rand() < 0.52 ? '#ffe9c917' : '#3514362b'
    c.fillRect(rand() * 1536 - 768, rand() * 1024 - 512, 6, 6)
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}

export function windowFrame(root, tools, uniforms, billboard) {
  const { ring, column, gem, box, put, curve } = tools
  const z = -2.615,
    y = 1.83
  const light = new T.Mesh(
    new T.PlaneGeometry(5.23, 3.62),
    new T.ShaderMaterial({
      uniforms,
      vertexShader: `
      varying vec2 st;
      void main(){
        st=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
      fragmentShader: `
      varying vec2 st;
      uniform sampler2D glass,field;
      uniform float time;
      void main(){
        vec4 pane=texture2D(glass,st);
        if(pane.a<.42)discard;
        float mist=texture2D(field,st*1.4+vec2(time*.013,0.)).b;
        float rim=smoothstep(.03,.46,distance(st,vec2(.5,.4)));
        vec3 tint=pane.rgb*(.43+.75*mist+.6*rim)*(.39+.61*smoothstep(.03,.69,st.y));
        gl_FragColor=vec4(tint,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
    }),
  )
  light.position.set(0, y, z)
  root.add(light)
  for (const [r, w, d, c] of [
    [1.663, 0.037, -0.046, gold],
    [1.747, 0.097, -0.08, iron],
    [1.849, 0.065, -0.06, bronze],
    [1.971, 0.109, -0.073, stone],
    [2.013, 0.018, 0.02, gold],
  ])
    ring(0, y, z + d, r, w, c, false, undefined, 88)
  for (let i = 0; i < 48; i++) {
    const a = (tau * i) / 48
    if (Math.abs(Math.cos(a)) < 0.612) continue
    const u = Math.sin(a),
      v = Math.cos(a)
    put(
      new T.OctahedronGeometry(1).scale(0.039, 0.108, 0.076).rotateZ(-a),
      1.837 * u,
      y + 1.837 * v,
      z + 0.046,
      gold,
    )
    if (i % 3 === 0) gem(1.961 * u, y + 1.961 * v, z + 0.05, 0.041, 0.092, sky, 4)
  }
  for (const s of sides) {
    column(s * 2.589, 2.091, -2.631, 0.114, 4.76, stone)
    for (const h of [0.881, 1.08, 2.711, 3.031]) {
      column(s * 2.589, h, -2.631, 0.131, 0.094, bronze)
      column(s * 2.589, h + 0.054, -2.631, 0.134, 0.021, gold)
    }
    curve(
      [
        [s * 2.536, 2.756, z - 0.055],
        [s * 2.179, 2.229, z - 0.057],
        [s * 1.72, 1.963, z - 0.067],
      ],
      0.053,
      bronze,
    )
    billboard(s * 1.011, 2.22, z + 0.081, 4.062, 3.411, sky, 0.213)
    billboard(s * 1.734, 1.68, z + 0.098, 2.979, 3.114, 0x9284fe, 0.208)
  }
  // Small lancet above the rose and the fan vault, visible in portrait.
  for (const s of sides) {
    for (const [w, r, h, c] of [
      [0.057, 1.882, 4.745, iron],
      [0.016, 1.823, 4.672, gold],
    ]) {
      curve(
        [
          [s * (r + 0.071), 2.389, z - 0.086],
          [s * r, 2.994, z - 0.086],
          [s * r * 0.775, 3.737, z - 0.086],
          [s * r * 0.326, h - 0.225, z - 0.086],
          [0, h, z - 0.086],
        ],
        w,
        c,
        undefined,
        24,
      )
    }
    curve(
      [
        [s * 2.589, 2.685, z],
        [s * 1.996, 3.483, z],
        [s * 1.748, 4.103, z],
        [s * 0.885, 4.447, z],
        [0, 4.518, z],
      ],
      0.022,
      bronze,
    )
  }
  for (const [r, w, c] of [
    [0.213, 0.024, bronze],
    [0.179, 0.012, gold],
    [0.109, 0.011, sky],
  ]) {
    ring(0, 4.093, z, r, w, c, false, c === sky ? 4 : 1, 28)
  }
  column(0, 4.421, z, 0.013, 0.239, bronze)
  column(0, 3.857, z, 0.013, 0.071, bronze)
  gem(0, 4.093, z, 0.057, 0.128, gold)
  billboard(0, 4.095, z + 0.074, 2.687, 2.212, sky, 0.29)
  box(0, 0.109, -2.792, 5.25, 0.306, 0.13, stone)
  for (const h of [0.11, 0.213]) box(0, h, -2.686, 5.25, 0.039, 0.098, bronze)
}
