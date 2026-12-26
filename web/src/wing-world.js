import * as T from 'three'
import { gold, brass, iron, slate, ink, flame, ice, pi, tau, sides } from './wing-metal.js'

// Through the bottom of the astrolabe the night sky forms a slow eddy.
// The same noise field drives the polished stone and the luminous dust.
function abyss(root, uniforms) {
  const material = new T.ShaderMaterial({
    uniforms,
    vertexShader: `
      varying vec2 q;
      void main(){
        q=position.xy;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }
    `,
    fragmentShader: `
      uniform sampler2D stone;
      uniform float time;
      varying vec2 q;
      void main(){
        vec2 p=q-vec2(0.,5.);
        float r=length(p);
        float angle=r*.146+time*.018;
        mat2 turn=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
        vec2 whirl=turn*p;
        float a=texture2D(stone,.041*whirl).b;
        float b=texture2D(stone,.081*whirl+p*.01).b;
        float grain=texture2D(stone,p*.42).b;
        float fog=pow(clamp(.51*a+.55*b+.33*grain-.241,0.,1.),3.);
        vec3 blue=vec3(.018,.19,.41);
        vec3 plum=vec3(.136,.028,.33);
        vec3 color=mix(blue,plum,.53+.42*sin(p.x*.22+p.y*.47));
        float nearShaft=exp(-abs(r-7.5)*.24);
        color*=fog*(.21+nearShaft*.61);
        color+=vec3(.002,.006,.019)+vec3(.007,.03,.067)*nearShaft;
        color*=1.-.91*smoothstep(8.,18.,r);
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const floor = new T.Mesh(new T.PlaneGeometry(166, 166), material)
  floor.position.y = -6.66
  floor.rotation.x = -pi / 2
  root.add(floor)
}

function flameBowl(tools, billboard, x, y, z, r) {
  const { shaft, gem } = tools
  shaft(x, y - 0.25 * r, z, 0.21 * r, 0.52 * r, brass, 0.54 * r)
  shaft(x, y - 0.057 * r, z, 0.584 * r, 0.117 * r, gold, 0.562 * r)
  shaft(x, y, z, 0.542 * r, 0.096 * r, ink)
  for (let i = 0; i < 8; i++) {
    const a = (i * pi) / 4
    const u = x + 0.47 * r * Math.sin(a),
      v = z + 0.47 * r * Math.cos(a)
    gem(u, y + 0.109 * r, v, 0.079 * r, 0.317 * r, brass)
    const h = (0.382 + 0.166 * Math.sin(i * 12)) * r
    gem(x + 0.37 * (u - x), y + 0.21 * r, z + 0.37 * (v - z), 0.151 * r, h, flame, 3)
  }
  billboard(x, y + 0.329 * r, z, 0.86 * r, 1.43 * r, 0xffdb76, 2.1, 4)
  billboard(x, y + 0.391 * r, z, r * 3.86, r * 4.01, flame, 0.69, 1)
  billboard(x, y + 0.647 * r, z, r * 1.73, r * 1.87, 0xffb43e, 0.68, 1)
}

function armillary(root, tools, billboard) {
  const { put, gem, box, band, shaft, finish } = tools
  // Two concentric tracks, a luminous channel between iron courses,
  // and a set of small raised hour markers.
  for (const [r, y, w, c, k] of [
    [8.641, -1.23, 0.139, iron, 1],
    [8.65, -1.122, 0.027, gold, 1],
    [8.827, -1.238, 0.033, ice, 3],
    [8.986, -1.24, 0.088, brass, 1],
    [9.551, -1.253, 0.134, iron, 1],
    [9.56, -1.131, 0.031, brass, 1],
    [10.251, -1.671, 0.23, slate, 0],
    [10.262, -1.451, 0.027, brass, 1],
    [11.013, -2.14, 0.33, iron, 0],
    [11.03, -1.805, 0.048, brass, 1],
  ])
    band(0, y, 0, r, w, c, k, 120)
  for (let i = 0; i < 128; i++) {
    const a = (tau * i) / 128
    const u = Math.sin(a),
      v = Math.cos(a)
    box(u * 9.27, -1.363, v * 9.27, 0.447, 0.151, 0.669, slate, a, 0)
    box(u * 9.27, -1.266, v * 9.27, i % 4 ? 0.031 : 0.064, 0.05, i % 4 ? 0.241 : 0.435, brass, a)
    if (i % 8 === 0) {
      const x = u * 9.251,
        z = v * 9.251
      shaft(x, -1.341, z, 0.49, 0.617, iron, 0.41, 1, 8)
      shaft(x, -0.983, z, 0.43, 0.134, brass, 0.396, 1, 8)
      gem(x, -0.76, z, 0.15, 0.372, ice, 3)
      billboard(x, -0.559, z, 1.76, 1.9, ice, 0.29)
    }
  }
  root.add(finish())

  // A small floating orrery is suspended at the north of the table.
  const y = 0.381,
    z = -8.294
  for (const [r, w, c, k] of [
    [1.63, 0.081, iron, 1],
    [1.527, 0.036, gold, 1],
    [1.32, 0.024, brass, 1],
    [0.93, 0.017, ice, 3],
    [0.857, 0.031, gold, 1],
  ]) {
    put(new T.TorusGeometry(r, w, 5, 60).rotateX(-0.684), 0, y, z, c, k)
  }
  for (let i = 0; i < 48; i++) {
    const a = (tau * i) / 48
    const u = Math.sin(a),
      v = Math.cos(a)
    put(
      new T.BoxGeometry(0.033, i % 4 ? 0.094 : 0.165, 0.075).rotateZ(-a).rotateX(-0.684),
      1.417 * u,
      y + 1.098 * v,
      z - 0.897 * v,
      gold,
    )
  }
  for (const s of sides) {
    put(
      new T.TorusGeometry(0.736, 0.039, 5, 42)
        .scale(1, 0.52, 1)
        .rotateZ(s * 0.756)
        .rotateX(-0.684),
      0,
      y,
      z,
      brass,
    )
    for (let i = 0; i < 5; i++) {
      const u = 1.409 + i * 0.353
      put(
        new T.OctahedronGeometry(1).scale(0.487, 0.138, 0.136).rotateZ(0.624 * s),
        s * u,
        y + 0.177 * i,
        z - 0.169 * i,
        i % 2 ? gold : brass,
      )
    }
  }
  put(new T.IcosahedronGeometry(0.309, 1), 0, y, z, 0x8bc4ff, 3)
  const dial = finish()
  dial.geometry
    .translate(0, -y, -z)
    .scale(0.781, 0.781, 0.781)
    .translate(0, y - 0.611, z)
  billboard(0, y - 0.491, z + 0.154, 3.54, 3.54, 0x7299ff, 0.67)
  root.add(dial)
}

function shrine(root, tools, billboard, side) {
  const { shaft, band, gem, curve, finish } = tools
  // Slender buttresses line the outer ambulatory. Their high pointed
  // arches disappear into shadow outside the playable squares.
  const x = side * 11.241
  for (let i = -2; i <= 2; i++) {
    const z = i * 4.638
    shaft(x, -2.62, z, 0.691, 7.36, slate, 0.484, 0, 9)
    for (const y of [-3.1, -2.79, -0.172, 0.623, 1.057]) {
      shaft(x, y, z, 0.723, 0.214, iron, 0.656, 1, 9)
      shaft(x, y + 0.121, z, 0.739, 0.047, brass, 0.763, 1, 9)
    }
    for (const s of sides) {
      shaft(x - 0.39 * side, -0.632, z + s * 0.257, 0.121, 4.1, brass, 0.064)
      gem(x - 0.39 * side, 1.547, z + s * 0.257, 0.129, 0.481, gold)
    }
    shaft(x, 1.87, z, 0.642, 1.611, iron, 0.131, 1, 9)
    gem(x, 2.812, z, 0.213, 0.477, brass)
    if (i === 2) continue
    for (const d of sides) {
      const start = z + (1 + d) * 2.319
      for (const [u, w, c] of [
        [x, 0.245, slate],
        [x - side * 0.231, 0.048, brass],
      ]) {
        curve(
          [
            [u, 0.37, start],
            [u, 1.761, start - 0.18 * d],
            [u, 2.584, start - 0.617 * d],
            [u, 3.349, start - 1.42 * d],
            [u, 3.955, z + 2.319],
          ],
          w,
          c,
          c === slate ? 0 : 1,
          20,
        )
      }
    }
    const u = x - 0.499 * side
    shaft(u, 2.996, z + 2.319, 0.021, 1.926, brass)
    shaft(u, 2.038, z + 2.319, 0.285, 0.128, brass)
    gem(u, 1.601, z + 2.319, 0.246, 0.471, 0x77afff, 3)
    billboard(u, 1.684, z + 2.319, 3.21, 4.391, 0x77afff, 0.433)
  }
  for (const z of [-3.16, 3.16]) {
    const u = side * 8.669
    shaft(u, -2.671, z, 0.227, 7.741, slate, 0.441, 0, 8)
    shaft(u, -3.356, z, 0.366, 3.971, iron, 0.751, 0, 8)
    for (const y of [-5.287, -4.961, -2.851]) {
      shaft(u, y, z, 0.661 + 0.087 * (y + 3), 0.096, brass, 0.688 + 0.087 * (y + 3), 1, 8)
    }
    for (const [y, r, c] of [
      [-1.21, 0.901, iron],
      [-1.064, 0.921, brass],
      [-0.936, 0.842, iron],
      [-0.423, 0.73, iron],
      [-0.255, 0.713, brass],
      [0.496, 0.523, brass],
      [0.855, 0.64, iron],
    ]) {
      shaft(u, y, z, r, 0.156, c, r * 0.963, 1, 8)
    }
    for (let i = 0; i < 8; i++) {
      const a = (i * pi) / 4
      const dx = Math.cos(a) * 0.553,
        dz = Math.sin(a) * 0.553
      shaft(u + dx, 0.111, z + dz, 0.063, 1.74, brass, 0.055, 1, 6)
      gem(u + dx, 0.322, z + dz, 0.102, 0.41, gold)
    }
    flameBowl(tools, billboard, u, 1.367, z, 1.09)
    band(u, -0.556, z, 0.74, 0.03, ice, 3)
    // Two draped chains tie the lamps to the cathedral wall.
    for (const j of [0, 0.28]) {
      curve(
        [
          [u, 0.37 + j, z],
          [side * 9.367, -0.24 + j, z - 0.34],
          [side * 10.549, 0.211 + j, z - 0.94],
          [x, 1.296 + j, Math.sign(z) * 4.638],
        ],
        0.025,
        brass,
      )
    }
  }
  root.add(finish())
}

export function sanctuary(root, tools, billboard, uniforms, rand) {
  abyss(root, uniforms)
  armillary(root, tools, billboard)
  for (const s of sides) shrine(root, tools, billboard, s)
  for (let i = 0; i < 1500; i++) {
    const x = rand() * 35 - 17.5
    const z = rand() * 28 - 17
    const size = 0.034 + 0.191 * rand() ** 3
    if (Math.max(Math.abs(x), Math.abs(z)) < 6.24) continue
    billboard(x, -6.14 + 7 * rand(), z, size, size, i % 3 ? 0x99ceff : 0xffcb71, 1.43)
  }
  for (let i = 0; i < 346; i++) {
    const s = 0.051 + 0.107 * rand() ** 2
    billboard(rand() * 24 - 12, rand() * 4, rand() * 17 - 8, s, s, i % 2 ? 0xa9d2ff : 0xffc864, 0.821, 2)
  }
}
