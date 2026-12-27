import * as T from 'three'
import { pi, tau, sides, gold } from './crucible-art-stone.js'

const { sin, cos } = Math
const teal = [0x16877d, 0x337b51, 0x018ea0, 0x215468, 0x29495d]
const winter = [0x66c0ff, 0x68ffbe, 0xef276e, 0x8e4ef7, 0xe952a7]

// Petals share a swept surface with the foliage. Their local coordinates
// describe distance along the midrib and signed distance to either edge.
export function dreamGarden(root, uniforms, { curve, gem, put }, random, light) {
  const xyz = [],
    rgb = [],
    vein = [],
    faces = []
  function blade(p, a, length, width, lift, dip, z, tint, flower = false) {
    const start = xyz.length / 3,
      h = flower ? (length > 0.23 ? 8 : 5) : 4,
      w = flower ? (length > 0.23 ? 6 : 4) : 2
    const color = new T.Color(tint)
    const bend = random() - 0.5
    for (let i = 0; i <= h; i++) {
      const v = i / h
      const r = length * v
      const span = width * (0.011 + sin(pi * v) ** (flower ? 0.73 : 0.88)) * (flower ? 0.65 + 0.72 * v : 1)
      const twist = bend * v * 2
      for (let j = 0; j <= w; j++) {
        const u = (j / w) * 2 - 1
        const side = u * span * cos(twist) + r * v * bend * 0.25
        const edge = span * (sin(twist) * u + 0.27 * u * u + (flower ? 0.077 * sin(v * 19) * u * u : 0))
        xyz.push(
          p[0] + sin(a) * r + cos(a) * side,
          p[1] + cos(a) * r - sin(a) * side + lift * v - dip * v * v,
          p[2] + z * v + edge + (flower ? 0.33 : 0.1) * length * sin(v * pi),
        )
        rgb.push(color.r, color.g, color.b)
        vein.push(u, v, flower ? 1 : 0)
        const b = start + i * (w + 1) + j
        if (i && j) faces.push(b - w - 2, b - 1, b, b - w - 2, b, b - w - 1)
      }
    }
  }
  function lily(x, y, z, r, c) {
    const p = [x, y, z]
    curve([[x + 0.1, 0.08, z - 0.22], [x - 0.05, y * 0.68, z - 0.1], p], 0.018, 0x327756, 0, 6)
    for (let j = 0; j < 2; j++)
      for (let k = 0; k < 5; k++) {
        const a = ((k + 0.5 * j) * tau) / 5 + x
        const size = r * (j ? 0.73 : 1) * (0.89 + 0.15 * random())
        blade(p, a, size, size * 0.264, 0.27 * r, 0.34 * r, j ? 0.57 * r : 0.16 * r, c, true)
      }
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * tau
      const q = [x + 0.24 * r * sin(a), y + (0.26 + 0.2 * cos(a)) * r, z + 0.52 * r]
      curve([p, [x, y + r * 0.24, z + 0.32 * r], q], 0.012 * r, gold, 3, 4)
      gem(...q, r * 0.046, r * 0.071, 0xffce36, 3)
    }
    gem(x, y, z + 0.39 * r, r * 0.126, r * 0.081, 0xffce68, 3)
    light(x, y, z + 0.53 * r, r * 1.76, c)
  }
  for (const s of sides) {
    for (let i = 0; i < 94; i++) {
      const z = -2.7 + random() * 3.5
      const x = s * ((8 - z) * 0.393 + random() * 1.14)
      const y = 0.04 + random() * 0.48
      const r = 0.26 + random() * 0.76
      put(new T.IcosahedronGeometry(r * 0.54, 0).scale(1, 0.66, 1), x, y * 0.68, z, 0x233d4a)
      for (let j = 0; j < 2; j++) {
        const c = teal[Math.floor(random() * teal.length)]
        const a = s * (random() * 2.2 - 1.1)
        blade([x, y, z], a, r, r * (0.09 + 0.13 * random()), r * 0.84, r * random(), 0.28, c)
      }
    }
    for (let i = 0; i < 25; i++) {
      const z = -2.52 + random() * 3
      const x = s * ((8 - z) * 0.412 + random() * 0.41)
      const y = 0.31 + random() * 1.18
      if (i < 5 || i % 3 === 0) lily(x, y, z, 0.135 + random() * 0.21, winter[i % 5])
      const r = 0.58 + random() * 0.61
      const chain = (t) => [x + s * 0.21 * sin(4 * t), y + t * r - 0.27, z + 0.12 * t]
      curve([chain(0), chain(0.35), chain(0.69), chain(1)], 0.014, 0x457858, 0, 9)
      for (let j = 0; j < 11; j++) {
        const v = j / 11
        blade(
          chain(v),
          j % 2 ? 1.36 : -1.36,
          0.31 * (1 - v * 0.77),
          0.068 * (1 - v * 0.55),
          0.18,
          0.134,
          0.127,
          teal[i % 3],
        )
      }
    }
    lily(3.02 * s, 1.13 + 0.14 * s, 0.57, 0.53, s > 0 ? winter[2] : winter[3])
    lily(2.58 * s, 0.53 - 0.07 * s, 1.14, 0.287, winter[1])
    lily(3.49 * s, 1.82 - 0.14 * s, -0.41, 0.335, s > 0 ? winter[3] : winter[4])
    // Trailing stems with tiny, backlit bell clusters.
    for (let i = 0; i < 14; i++) {
      const x = s * (2.24 + random() * 2.8)
      const z = -2.32 + random() * 0.88
      const y = 4.83 - 0.23 * Math.abs(x)
      const stem = 0.29 + random() * (Math.abs(x) > 3.4 ? 1.43 : 0.69)
      const tendril = (t) => [x + 0.12 * sin(7 * t + i), y - stem * t, z + 0.09 * cos(5 * t)]
      curve(
        Array.from({ length: 11 }, (_, j) => tendril(j * 0.1)),
        0.021,
        0x34716b,
        0,
        11,
      )
      for (let j = 0; j < 18; j++) {
        const f = j / 18,
          p = tendril(f)
        const k = 1 - f * 0.61
        blade(p, j % 2 ? 2.16 : -2.16, k * 0.34, k * 0.096, 0.055, 0.118, 0.074, teal[(i + j) % 3])
        if (j > 11 && i % 2) {
          const c = i % 3 ? 0xa583ff : 0x68ddff
          gem(p[0] + 0.073 * sin(j * 4), p[1] - 0.08, p[2] + 0.08, 0.034, 0.091, c, 3)
          if (j === 15) light(...p, 0.62, c)
        }
      }
    }
    // Blossoms and pads near the edge of the shallow water.
    for (let i = 0; i < 13; i++) {
      const x = s * (2.18 + random() * 1.04),
        z = random() * 1.53
      const r = 0.124 + 0.19 * random()
      put(new T.CylinderGeometry(r, r, 0.017, 13).scale(1, 1, 0.76), x, 0.007 + i * 0.002, z, teal[i % 3])
      if (i % 3 === 0) lily(x, 0.09, z, 0.7 * r, i % 2 ? winter[2] : winter[3])
    }
    for (let i = 0; i < 66; i++) {
      const z = -5.4 + random() * 1.76
      const x = s * (3.52 + random() * 3.6)
      blade(
        [x, 0.03, z],
        s * (-0.714 + random() * 1.24),
        0.32 + random() * 1.69,
        0.096,
        0.81,
        0.62,
        0.34,
        0x0a5767,
      )
    }
  }
  const geo = new T.BufferGeometry()
  for (const [name, data] of Object.entries({ position: xyz, tint: rgb, rib: vein }))
    geo.setAttribute(name, new T.Float32BufferAttribute(data, 3))
  geo.setIndex(faces)
  const mat = new T.ShaderMaterial({
    uniforms,
    side: T.DoubleSide,
    vertexShader: `
 uniform float time;
 attribute vec3 tint,rib;
 varying vec3 v,c,p;
 void main(){
   v=rib;c=tint;p=position;
   p.x+=.028*v.y*v.y*sin(time*1.2+p.x+p.z*4.);
   gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
 }`,
    fragmentShader: `
 uniform sampler2D clouds;
 varying vec3 v,c,p;
 void main(){
   float a=abs(v.x),t=v.y;
   float n=texture2D(clouds,p.xy*3.).r;
   float thread=exp(-a*62.);
   float rim=smoothstep(.924,1.,a);
   float veins=sin((t-a*.192)*92.+2.45*n);
   vec3 N=normalize(cross(dFdx(p),dFdy(p)));
   float gloss=pow(max(0.,dot(N,normalize(vec3(-.2,.51,.86)))),12.);
   float edge=smoothstep(2.29,3.8,abs(p.x));
   vec3 col;
   if(v.z>.5){
     float stripe=sin(a*39.+n*1.85+t*4.);
     col=c*(.14+.27*n+.39*t+.103*stripe+.27*gloss+.15*thread+.51*rim)*(.64+.36*N.y+.18*vec3(1.,.51,.7));
     col+=vec3(.93,.73,.47)*(1.65*exp(-t*6.)+.071*rim+.029*thread);
     col*=1.-.82*step(.88,n)*smoothstep(.2,.52,t)*(1.-smoothstep(.52,.74,t));
   }else{
     float shimmer=.23+.37*t+.32*n+.21*N.y+.09*veins;
     col=c*(shimmer+.4*thread+.5*rim);
     col+=vec3(.11,.29,.37)*gloss*.43;
     col*=.43+.52*edge;
     col*=.34+.66*smoothstep(0.,1.02,p.y);
     col*=.4+.6*smoothstep(-4.,-1.,p.z); col+=vec3(.007,.032,.069)*(1.-smoothstep(-5.,-1.,p.z));
   }
   gl_FragColor=vec4(col,1.);
   #include <tonemapping_fragment>
   #include <colorspace_fragment>
 }`,
  })
  root.add(Object.assign(new T.Mesh(geo, mat), { castShadow: true }))
}
